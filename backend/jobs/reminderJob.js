const cron = require('node-cron');
const db   = require('../config/db');
const { sendPaymentReminder } = require('../utils/emailService');

// Run every day at 10:00 AM
cron.schedule('0 10 * * *', async () => {
  console.log(`[CRON ${new Date().toISOString()}] Starting daily payment reminder job...`);
  try {
    // Find customers with overdue invoices and a valid email
    const [customers] = await db.query(`
      SELECT DISTINCT c.id, c.name, c.email, c.phone
      FROM customers c
      JOIN invoices i ON c.id = i.customer_id
      WHERE i.payment_status IN ('unpaid','partial')
        AND c.email IS NOT NULL
        AND c.email != ''
        AND c.is_active = 1
    `);

    let sent = 0, failed = 0;
    for (const customer of customers) {
      try {
        const [invoices] = await db.query(
          `SELECT * FROM invoices WHERE customer_id = ? AND payment_status IN ('unpaid','partial') ORDER BY invoice_date ASC`,
          [customer.id]
        );
        if (invoices.length > 0) {
          await sendPaymentReminder(customer, invoices);
          sent++;
          console.log(`[CRON] ✉️  Reminder sent → ${customer.email}`);
        }
      } catch (e) {
        failed++;
        console.error(`[CRON] ✗ Failed for ${customer.email}:`, e.message);
      }
    }
    console.log(`[CRON] Reminder job done. Sent: ${sent}, Failed: ${failed}`);
  } catch (err) {
    console.error('[CRON] Reminder job error:', err.message);
  }
}, { timezone: 'Asia/Kolkata' });

console.log('[CRON] Payment reminder job scheduled (daily 10:00 AM IST)');
