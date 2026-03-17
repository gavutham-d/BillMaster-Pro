const router = require('express').Router();
const { authenticate, adminOnly } = require('../middleware/auth');
const db = require('../config/db');

router.use(authenticate);

// GET /api/settings
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM business_settings WHERE id = 1');
    res.json({ success: true, data: rows[0] || {} });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT /api/settings — admin only
router.put('/', adminOnly, async (req, res) => {
  try {
    const { name, address, phone, email, gst_number, pan_number, cgst_rate, sgst_rate, igst_rate, currency, invoice_prefix } = req.body;
    await db.query(`
      INSERT INTO business_settings (id, name, address, phone, email, gst_number, pan_number, cgst_rate, sgst_rate, igst_rate, currency, invoice_prefix)
      VALUES (1,?,?,?,?,?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE
        name=VALUES(name), address=VALUES(address), phone=VALUES(phone),
        email=VALUES(email), gst_number=VALUES(gst_number), pan_number=VALUES(pan_number),
        cgst_rate=VALUES(cgst_rate), sgst_rate=VALUES(sgst_rate), igst_rate=VALUES(igst_rate),
        currency=VALUES(currency), invoice_prefix=VALUES(invoice_prefix)`,
      [name, address, phone, email, gst_number, pan_number, cgst_rate || 2.5, sgst_rate || 2.5, igst_rate || 5, currency || 'INR', invoice_prefix || 'INV']
    );
    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/settings/categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM product_categories ORDER BY name');
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/settings/categories
router.post('/categories', adminOnly, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Category name required' });
    const [result] = await db.query('INSERT INTO product_categories (name, description) VALUES (?,?)', [name, description]);
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Category already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
