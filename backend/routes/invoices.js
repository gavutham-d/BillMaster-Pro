const router  = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db      = require('../config/db');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { sendWhatsApp }       = require('../utils/whatsapp');

router.use(authenticate);

// GET /api/invoices
router.get('/', async (req, res) => {
  try {
    const { status, customer_id, from_date, to_date, limit = 50, offset = 0 } = req.query;
    let sql = `
      SELECT i.*, c.name AS customer_name, c.phone AS customer_phone
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (status)      { sql += ' AND i.payment_status = ?'; params.push(status); }
    if (customer_id) { sql += ' AND i.customer_id = ?';    params.push(customer_id); }
    if (from_date)   { sql += ' AND i.invoice_date >= ?';  params.push(from_date); }
    if (to_date)     { sql += ' AND i.invoice_date <= ?';  params.push(to_date); }
    sql += ' ORDER BY i.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/invoices/:id
router.get('/:id', async (req, res) => {
  try {
    const [inv] = await db.query(`
      SELECT i.*, c.name AS customer_name, c.phone, c.email, c.address AS customer_address
      FROM invoices i LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = ?`, [req.params.id]);
    if (!inv[0]) return res.status(404).json({ success: false, message: 'Invoice not found' });
    const [items]    = await db.query('SELECT * FROM invoice_items WHERE invoice_id = ?', [req.params.id]);
    const [payments] = await db.query('SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC', [req.params.id]);
    res.json({ success: true, data: { ...inv[0], items, payments } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/invoices — create invoice with transaction
router.post('/', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { customer_id, items, payment_mode = 'cash', gst_type = 'intra', notes = '', discount = 0 } = req.body;
    if (!customer_id || !Array.isArray(items) || items.length === 0)
      return res.status(400).json({ success: false, message: 'customer_id and items[] are required' });

    // Auto-generate invoice number
    const [last] = await conn.query('SELECT invoice_number FROM invoices ORDER BY id DESC LIMIT 1 FOR UPDATE');
    const lastNum = last[0] ? parseInt(last[0].invoice_number.replace(/\D/g, '')) : 0;
    const invoiceNumber = `INV-${String(lastNum + 1).padStart(4, '0')}`;

    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const [prod] = await conn.query('SELECT * FROM products WHERE id = ? AND is_active = 1 FOR UPDATE', [item.product_id]);
      if (!prod[0]) throw new Error(`Product ID ${item.product_id} not found`);
      if (prod[0].stock_qty < item.qty) throw new Error(`Insufficient stock for "${prod[0].name}" (available: ${prod[0].stock_qty})`);

      const lineTotal  = parseFloat(prod[0].selling_price) * item.qty;
      const gstAmount  = lineTotal * (parseFloat(prod[0].gst_rate) / 100);
      subtotal += lineTotal;

      processedItems.push({
        product_id:   prod[0].id,
        product_name: prod[0].name,
        qty:          item.qty,
        unit_price:   prod[0].selling_price,
        gst_rate:     prod[0].gst_rate,
        gst_amount:   gstAmount,
        total_price:  lineTotal + gstAmount,
        stock_before: prod[0].stock_qty,
      });
    }

    const totalTax    = processedItems.reduce((s, i) => s + i.gst_amount, 0);
    const totalAmount = subtotal + totalTax - parseFloat(discount);
    const isPaid      = payment_mode !== 'credit';

    const [invResult] = await conn.query(`
      INSERT INTO invoices
        (invoice_number, customer_id, user_id, invoice_date, subtotal, discount,
         cgst, sgst, igst, total_tax, total_amount, paid_amount, due_amount,
         payment_mode, payment_status, gst_type, notes)
      VALUES (?,?,?,CURDATE(),?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        invoiceNumber, customer_id, req.user.id,
        subtotal, discount,
        gst_type === 'intra' ? totalTax / 2 : 0,
        gst_type === 'intra' ? totalTax / 2 : 0,
        gst_type === 'inter' ? totalTax : 0,
        totalTax, totalAmount,
        isPaid ? totalAmount : 0,
        isPaid ? 0 : totalAmount,
        payment_mode,
        isPaid ? 'paid' : 'unpaid',
        gst_type, notes,
      ]
    );

    const invoiceId = invResult.insertId;

    for (const item of processedItems) {
      await conn.query(
        'INSERT INTO invoice_items (invoice_id, product_id, product_name, qty, unit_price, gst_rate, gst_amount, total_price) VALUES (?,?,?,?,?,?,?,?)',
        [invoiceId, item.product_id, item.product_name, item.qty, item.unit_price, item.gst_rate, item.gst_amount, item.total_price]
      );
      const newQty = item.stock_before - item.qty;
      await conn.query('UPDATE products SET stock_qty = ? WHERE id = ?', [newQty, item.product_id]);
      await conn.query(
        'INSERT INTO stock_logs (product_id, type, qty_change, qty_before, qty_after, reference, created_by) VALUES (?,?,?,?,?,?,?)',
        [item.product_id, 'sale', -item.qty, item.stock_before, newQty, invoiceNumber, req.user.id]
      );
    }

    // If credit sale, increase customer credit balance
    if (payment_mode === 'credit') {
      await conn.query('UPDATE customers SET credit_balance = credit_balance + ? WHERE id = ?', [totalAmount, customer_id]);
    }

    await conn.commit();

    // Async PDF generation (non-blocking)
    setImmediate(async () => {
      try {
        const [custRows] = await db.query('SELECT * FROM customers WHERE id = ?', [customer_id]);
        const pdfPath = await generateInvoicePDF({
          invoiceId, invoiceNumber, customer: custRows[0],
          items: processedItems, subtotal, totalTax, totalAmount,
          gst_type, discount,
        });
        await db.query('UPDATE invoices SET pdf_path = ? WHERE id = ?', [pdfPath, invoiceId]);
      } catch (e) { console.error('[PDF]', e.message); }
    });

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully',
      data: { id: invoiceId, invoiceNumber, totalAmount },
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/invoices/:id/send-whatsapp
router.post('/:id/send-whatsapp', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT i.*, c.phone FROM invoices i JOIN customers c ON i.customer_id = c.id WHERE i.id = ?',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Invoice not found' });
    if (!rows[0].phone) return res.status(400).json({ success: false, message: 'Customer has no phone number' });

    const result = await sendWhatsApp(rows[0].phone, rows[0].invoice_number, rows[0].total_amount, rows[0].pdf_path);
    await db.query('UPDATE invoices SET whatsapp_sent = 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'WhatsApp message sent', data: result });
  } catch (err) {
  console.error('[WhatsApp Error]', err.response?.data || err.message);
  res.status(500).json({ success: false, message: err.response?.data?.error?.message || err.message });
}
});

// GET /api/invoices/:id/pdf — download PDF
router.get('/:id/pdf', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT pdf_path, invoice_number FROM invoices WHERE id = ?', [req.params.id]);
    if (!rows[0] || !rows[0].pdf_path) return res.status(404).json({ success: false, message: 'PDF not ready yet' });
    res.download(rows[0].pdf_path, `${rows[0].invoice_number}.pdf`);
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/invoices/:id/send-reminder
router.post('/:id/send-reminder', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.*, c.name, c.email, c.phone FROM invoices i
       JOIN customers c ON i.customer_id = c.id WHERE i.id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Invoice not found' });
    if (!rows[0].email) return res.status(400).json({ success: false, message: 'Customer has no email address' });

    const { sendPaymentReminder } = require('../utils/emailService');
    await sendPaymentReminder(
      { name: rows[0].name, email: rows[0].email },
      [{ invoice_number: rows[0].invoice_number, invoice_date: rows[0].invoice_date,
         total_amount: rows[0].total_amount, due_amount: rows[0].due_amount }]
    );
    res.json({ success: true, message: 'Reminder sent successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
