const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db');

router.use(authenticate);

// GET /api/customers
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let sql = 'SELECT * FROM customers WHERE is_active = 1';
    const params = [];
    if (search) {
      sql += ' AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY name ASC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/customers/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM customers WHERE id = ? AND is_active = 1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Customer not found' });
    const [invoices] = await db.query(
      'SELECT * FROM invoices WHERE customer_id = ? ORDER BY invoice_date DESC LIMIT 20',
      [req.params.id]
    );
    const [payments] = await db.query(
      'SELECT * FROM payments WHERE customer_id = ? ORDER BY payment_date DESC LIMIT 20',
      [req.params.id]
    );
    res.json({ success: true, data: { ...rows[0], invoices, payments } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/customers
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, address, credit_limit } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Customer name is required' });
    const [result] = await db.query(
      'INSERT INTO customers (name, phone, email, address, credit_limit) VALUES (?,?,?,?,?)',
      [name, phone || null, email || null, address || null, credit_limit || 0]
    );
    res.status(201).json({ success: true, data: { id: result.insertId }, message: 'Customer created' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT /api/customers/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, phone, email, address, credit_limit } = req.body;
    await db.query(
      'UPDATE customers SET name=?, phone=?, email=?, address=?, credit_limit=? WHERE id=?',
      [name, phone, email, address, credit_limit, req.params.id]
    );
    res.json({ success: true, message: 'Customer updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE /api/customers/:id (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await db.query('UPDATE customers SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
