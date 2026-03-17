const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db');

router.use(authenticate);

// POST /api/payments — record a payment against an invoice
router.post('/', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { invoice_id, amount, payment_mode = 'cash', reference = '', notes = '' } = req.body;
    if (!invoice_id || !amount) return res.status(400).json({ success: false, message: 'invoice_id and amount are required' });

    const [inv] = await conn.query('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [invoice_id]);
    if (!inv[0]) return res.status(404).json({ success: false, message: 'Invoice not found' });
    if (inv[0].payment_status === 'paid') return res.status(400).json({ success: false, message: 'Invoice is already fully paid' });

    const newPaid  = parseFloat(inv[0].paid_amount) + parseFloat(amount);
    const newDue   = parseFloat(inv[0].total_amount) - newPaid;
    const newStatus = newDue <= 0.01 ? 'paid' : 'partial';

    await conn.query(
      'UPDATE invoices SET paid_amount=?, due_amount=?, payment_status=? WHERE id=?',
      [newPaid, Math.max(0, newDue), newStatus, invoice_id]
    );
    await conn.query(
      'INSERT INTO payments (invoice_id, customer_id, amount, payment_mode, reference, notes, recorded_by) VALUES (?,?,?,?,?,?,?)',
      [invoice_id, inv[0].customer_id, amount, payment_mode, reference, notes, req.user.id]
    );

    // Reduce credit balance if the invoice was a credit sale
    if (inv[0].payment_mode === 'credit') {
      await conn.query('UPDATE customers SET credit_balance = GREATEST(0, credit_balance - ?) WHERE id = ?', [amount, inv[0].customer_id]);
    }

    await conn.commit();
    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: { status: newStatus, paid: newPaid, remaining: Math.max(0, newDue) },
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/payments?invoice_id=&customer_id=
router.get('/', async (req, res) => {
  try {
    const { invoice_id, customer_id } = req.query;
    let sql = 'SELECT p.*, c.name AS customer_name FROM payments p JOIN customers c ON p.customer_id = c.id WHERE 1=1';
    const params = [];
    if (invoice_id)  { sql += ' AND p.invoice_id = ?';  params.push(invoice_id); }
    if (customer_id) { sql += ' AND p.customer_id = ?'; params.push(customer_id); }
    sql += ' ORDER BY p.payment_date DESC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
