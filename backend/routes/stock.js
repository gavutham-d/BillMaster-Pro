const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db');

router.use(authenticate);

// GET /api/stock/logs
router.get('/logs', async (req, res) => {
  try {
    const { product_id, type, limit = 50 } = req.query;
    let sql = `
      SELECT sl.*, p.name AS product_name
      FROM stock_logs sl
      JOIN products p ON sl.product_id = p.id
      WHERE 1=1
    `;
    const params = [];
    if (product_id) { sql += ' AND sl.product_id = ?'; params.push(product_id); }
    if (type)       { sql += ' AND sl.type = ?';       params.push(type); }
    sql += ' ORDER BY sl.created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/stock/low
router.get('/low', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN product_categories c ON p.category_id = c.id WHERE p.stock_qty <= p.low_stock_threshold AND p.is_active = 1 ORDER BY p.stock_qty ASC'
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/stock/expiring?days=30
router.get('/expiring', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const [rows] = await db.query(
      'SELECT * FROM products WHERE expiry_date <= DATE_ADD(NOW(), INTERVAL ? DAY) AND expiry_date >= NOW() AND is_active = 1 ORDER BY expiry_date ASC',
      [days]
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/stock/expired
router.get('/expired', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE expiry_date < NOW() AND is_active = 1 ORDER BY expiry_date ASC'
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
