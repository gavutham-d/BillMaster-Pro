const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db');

router.use(authenticate);

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const { search, category, low_stock, expiring } = req.query;
    let sql = `
      SELECT p.*, c.name AS category_name
      FROM products p
      LEFT JOIN product_categories c ON p.category_id = c.id
      WHERE p.is_active = 1
    `;
    const params = [];
    if (search)            { sql += ' AND p.name LIKE ?';  params.push(`%${search}%`); }
    if (category)          { sql += ' AND p.category_id = ?'; params.push(category); }
    if (low_stock === 'true') sql += ' AND p.stock_qty <= p.low_stock_threshold';
    if (expiring === '30') sql += ' AND p.expiry_date <= DATE_ADD(NOW(), INTERVAL 30 DAY) AND p.expiry_date >= NOW()';
    if (expiring === '7')  sql += ' AND p.expiry_date <= DATE_ADD(NOW(), INTERVAL 7 DAY) AND p.expiry_date >= NOW()';
    sql += ' ORDER BY p.name ASC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/products/categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM product_categories ORDER BY name');
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN product_categories c ON p.category_id = c.id WHERE p.id = ?',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/products
router.post('/', async (req, res) => {
  try {
    const { category_id, name, barcode, purchase_price, selling_price, stock_qty, unit, expiry_date, gst_rate, hsn_code, low_stock_threshold, description } = req.body;
    if (!name || !category_id)
      return res.status(400).json({ success: false, message: 'Product name and category are required' });

    const [result] = await db.query(
      `INSERT INTO products
        (category_id, name, description, barcode, purchase_price, selling_price, stock_qty, unit, expiry_date, gst_rate, hsn_code, low_stock_threshold)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [category_id, name, description || null, barcode || null, purchase_price || 0, selling_price || 0, stock_qty || 0, unit || 'pcs', expiry_date || null, gst_rate || 5, hsn_code || null, low_stock_threshold || 10]
    );

    if (stock_qty > 0) {
      await db.query(
        'INSERT INTO stock_logs (product_id, type, qty_change, qty_before, qty_after, notes, created_by) VALUES (?,?,?,?,?,?,?)',
        [result.insertId, 'purchase', stock_qty, 0, stock_qty, 'Initial stock', req.user.id]
      );
    }

    res.status(201).json({ success: true, data: { id: result.insertId }, message: 'Product created successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ success: false, message: 'Barcode already exists' });
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/products/:id
router.put('/:id', async (req, res) => {
  try {
    const { category_id, name, barcode, purchase_price, selling_price, stock_qty, unit, expiry_date, gst_rate, hsn_code, description } = req.body;

    const [oldRows] = await db.query('SELECT stock_qty FROM products WHERE id = ?', [req.params.id]);
    if (!oldRows[0]) return res.status(404).json({ success: false, message: 'Product not found' });

    await db.query(
      `UPDATE products SET category_id=?, name=?, description=?, barcode=?, purchase_price=?, selling_price=?, stock_qty=?, unit=?, expiry_date=?, gst_rate=?, hsn_code=?
       WHERE id=?`,
      [category_id, name, description, barcode, purchase_price, selling_price, stock_qty, unit, expiry_date || null, gst_rate, hsn_code, req.params.id]
    );

    const oldQty = oldRows[0].stock_qty;
    if (oldQty !== parseInt(stock_qty)) {
      const diff = stock_qty - oldQty;
      await db.query(
        'INSERT INTO stock_logs (product_id, type, qty_change, qty_before, qty_after, notes, created_by) VALUES (?,?,?,?,?,?,?)',
        [req.params.id, 'adjustment', diff, oldQty, stock_qty, 'Manual adjustment', req.user.id]
      );
    }

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE /api/products/:id (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await db.query('UPDATE products SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
