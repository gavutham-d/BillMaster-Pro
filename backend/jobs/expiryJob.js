const cron = require('node-cron');
const db   = require('../config/db');

// Run every day at 8:00 AM IST
cron.schedule('0 8 * * *', async () => {
  console.log(`[CRON ${new Date().toISOString()}] Running daily expiry check...`);
  try {
    const [exp7]  = await db.query(`SELECT id, name, expiry_date, stock_qty FROM products WHERE expiry_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY) AND is_active=1`);
    const [exp30] = await db.query(`SELECT id, name, expiry_date, stock_qty FROM products WHERE expiry_date BETWEEN DATE_ADD(NOW(), INTERVAL 8 DAY) AND DATE_ADD(NOW(), INTERVAL 30 DAY) AND is_active=1`);
    const [expired] = await db.query(`SELECT id, name, expiry_date, stock_qty FROM products WHERE expiry_date < NOW() AND is_active=1`);

    if (exp7.length)    console.warn(`[EXPIRY] ⚠️  ${exp7.length} product(s) expiring within 7 days:`,  exp7.map(p => p.name).join(', '));
    if (exp30.length)   console.info(`[EXPIRY] 📅  ${exp30.length} product(s) expiring within 30 days`);
    if (expired.length) console.error(`[EXPIRY] 🔴  ${expired.length} EXPIRED product(s):`, expired.map(p => p.name).join(', '));

    // Optional: auto-flag expired products by setting a remark in stock_logs
    for (const p of expired) {
      const [existing] = await db.query(
        `SELECT id FROM stock_logs WHERE product_id=? AND type='damaged' AND DATE(created_at)=CURDATE()`,
        [p.id]
      );
      if (!existing.length) {
        await db.query(
          `INSERT INTO stock_logs (product_id, type, qty_change, qty_before, qty_after, notes) VALUES (?,?,0,?,?,'Auto-flagged: product expired')`,
          [p.id, 'damaged', p.stock_qty, p.stock_qty]
        );
      }
    }

    console.log(`[CRON] Expiry check done. Expiring7: ${exp7.length}, Expiring30: ${exp30.length}, Expired: ${expired.length}`);
  } catch (err) {
    console.error('[CRON] Expiry job error:', err.message);
  }
}, { timezone: 'Asia/Kolkata' });

console.log('[CRON] Expiry check job scheduled (daily 8:00 AM IST)');
