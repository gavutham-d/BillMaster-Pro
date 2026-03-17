const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const db = require('../config/db');
const { generateExcel } = require('../utils/excelGenerator');

router.use(authenticate);

const buildSalesQuery = (from, to) => ({
  sql: `
    SELECT i.invoice_number, i.invoice_date, c.name AS customer, c.phone,
           i.subtotal, i.total_tax, i.discount, i.total_amount,
           i.paid_amount, i.due_amount, i.payment_status, i.payment_mode
    FROM invoices i
    LEFT JOIN customers c ON i.customer_id = c.id
    WHERE i.invoice_date BETWEEN ? AND ?
    ORDER BY i.invoice_date DESC
  `,
  params: [from, to],
});

const buildSummary = (rows) => ({
  totalSales:    rows.reduce((s, r) => s + parseFloat(r.total_amount), 0),
  totalTax:      rows.reduce((s, r) => s + parseFloat(r.total_tax), 0),
  totalDiscount: rows.reduce((s, r) => s + parseFloat(r.discount || 0), 0),
  totalInvoices: rows.length,
  paidCount:     rows.filter(r => r.payment_status === 'paid').length,
  unpaidCount:   rows.filter(r => r.payment_status === 'unpaid').length,
});

// GET /api/reports/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const weekStart = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const [[todaySales]]  = await db.query(`SELECT COALESCE(SUM(total_amount),0) AS v FROM invoices WHERE invoice_date = ?`, [today]);
    const [[weekSales]]   = await db.query(`SELECT COALESCE(SUM(total_amount),0) AS v FROM invoices WHERE invoice_date >= ?`, [weekStart]);
    const [[monthSales]]  = await db.query(`SELECT COALESCE(SUM(total_amount),0) AS v FROM invoices WHERE MONTH(invoice_date)=MONTH(NOW()) AND YEAR(invoice_date)=YEAR(NOW())`);
    const [[annualSales]] = await db.query(`SELECT COALESCE(SUM(total_amount),0) AS v FROM invoices WHERE YEAR(invoice_date)=YEAR(NOW())`);
    const [[profit]]      = await db.query(`SELECT COALESCE(SUM(ii.qty*(ii.unit_price-p.purchase_price)),0) AS v FROM invoice_items ii JOIN products p ON ii.product_id=p.id JOIN invoices i ON ii.invoice_id=i.id WHERE YEAR(i.invoice_date)=YEAR(NOW())`);
    const [[totalInv]]    = await db.query(`SELECT COUNT(*) AS v FROM invoices`);
    const [[stockVal]]    = await db.query(`SELECT COALESCE(SUM(selling_price*stock_qty),0) AS v FROM products WHERE is_active=1`);
    const [[lowStock]]    = await db.query(`SELECT COUNT(*) AS v FROM products WHERE stock_qty<=low_stock_threshold AND is_active=1`);
    const [[expiring]]    = await db.query(`SELECT COUNT(*) AS v FROM products WHERE expiry_date<=DATE_ADD(NOW(),INTERVAL 30 DAY) AND expiry_date>=NOW() AND is_active=1`);

    const [monthlySeries] = await db.query(`
      SELECT DATE_FORMAT(invoice_date,'%Y-%m') AS month, SUM(total_amount) AS sales
      FROM invoices WHERE invoice_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY month ORDER BY month ASC
    `);

    const [topProducts] = await db.query(`
      SELECT p.name, SUM(ii.qty) AS sold, SUM(ii.total_price) AS revenue
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.invoice_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY p.id ORDER BY sold DESC LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        todaySales:    todaySales.v,  weekSales:  weekSales.v,
        monthSales:    monthSales.v,  annualSales: annualSales.v,
        totalProfit:   profit.v,      totalInvoices: totalInv.v,
        stockValue:    stockVal.v,    lowStockCount: lowStock.v,
        expiringCount: expiring.v,    monthlySeries, topProducts,
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/daily?export=excel
router.get('/daily', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { sql, params } = buildSalesQuery(today, today);
    const [rows] = await db.query(sql, params);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, `Daily_Sales_${today}`,
        ['Invoice No','Date','Customer','Phone','Subtotal','Tax','Discount','Total','Paid','Due','Status','Mode']);
      return res.download(file, `Daily_Sales_${today}.xlsx`);
    }
    res.json({ success: true, data: rows, summary: buildSummary(rows) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/weekly?export=excel
router.get('/weekly', async (req, res) => {
  try {
    const to   = new Date().toISOString().split('T')[0];
    const from = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const { sql, params } = buildSalesQuery(from, to);
    const [rows] = await db.query(sql, params);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, `Weekly_Sales_${from}_${to}`,
        ['Invoice No','Date','Customer','Phone','Subtotal','Tax','Discount','Total','Paid','Due','Status','Mode']);
      return res.download(file, `Weekly_Sales.xlsx`);
    }
    res.json({ success: true, data: rows, summary: buildSummary(rows) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/monthly?month=1&year=2024&export=excel
router.get('/monthly', async (req, res) => {
  try {
    const month = req.query.month || (new Date().getMonth() + 1);
    const year  = req.query.year  || new Date().getFullYear();
    const from  = `${year}-${String(month).padStart(2,'0')}-01`;
    const to    = new Date(year, month, 0).toISOString().split('T')[0];
    const { sql, params } = buildSalesQuery(from, to);
    const [rows] = await db.query(sql, params);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, `Monthly_Sales_${year}_${month}`,
        ['Invoice No','Date','Customer','Phone','Subtotal','Tax','Discount','Total','Paid','Due','Status','Mode']);
      return res.download(file, `Monthly_Sales_${year}_${month}.xlsx`);
    }
    res.json({ success: true, data: rows, summary: buildSummary(rows) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/annual?year=2024&export=excel
router.get('/annual', async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const { sql, params } = buildSalesQuery(`${year}-01-01`, `${year}-12-31`);
    const [rows] = await db.query(sql, params);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, `Annual_Sales_${year}`,
        ['Invoice No','Date','Customer','Phone','Subtotal','Tax','Discount','Total','Paid','Due','Status','Mode']);
      return res.download(file, `Annual_Sales_${year}.xlsx`);
    }
    res.json({ success: true, data: rows, summary: buildSummary(rows) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/products?export=excel
router.get('/products', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.name AS product, cat.name AS category,
             SUM(ii.qty) AS qty_sold,
             SUM(ii.total_price) AS revenue,
             SUM(ii.qty * p.purchase_price) AS cost,
             SUM(ii.total_price) - SUM(ii.qty * p.purchase_price) AS profit
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      LEFT JOIN product_categories cat ON p.category_id = cat.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.invoice_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY p.id ORDER BY qty_sold DESC
    `);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, 'Product_Sales_Report',
        ['Product','Category','Qty Sold','Revenue','Cost','Profit']);
      return res.download(file, 'Product_Sales.xlsx');
    }
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/credit?export=excel
router.get('/credit', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.name AS customer, c.phone, c.email,
             c.credit_balance AS due_amount, c.credit_limit,
             COUNT(i.id) AS unpaid_invoices,
             MAX(i.invoice_date) AS last_invoice
      FROM customers c
      LEFT JOIN invoices i ON c.id = i.customer_id AND i.payment_status != 'paid'
      WHERE c.credit_balance > 0 AND c.is_active = 1
      GROUP BY c.id ORDER BY c.credit_balance DESC
    `);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, 'Credit_Report',
        ['Customer','Phone','Email','Due Amount','Credit Limit','Unpaid Invoices','Last Invoice']);
      return res.download(file, 'Credit_Report.xlsx');
    }
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/profit?export=excel
router.get('/profit', async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const [rows] = await db.query(`
      SELECT DATE_FORMAT(i.invoice_date,'%Y-%m') AS month,
             SUM(i.total_amount) AS revenue,
             SUM(ii.qty * p.purchase_price) AS cost,
             SUM(i.total_amount) - SUM(ii.qty * p.purchase_price) AS profit,
             COUNT(DISTINCT i.id) AS invoices
      FROM invoices i
      JOIN invoice_items ii ON i.id = ii.invoice_id
      JOIN products p ON ii.product_id = p.id
      WHERE YEAR(i.invoice_date) = ?
      GROUP BY month ORDER BY month ASC
    `, [year]);
    if (req.query.export === 'excel') {
      const file = await generateExcel(rows, `Profit_Report_${year}`,
        ['Month','Revenue','Cost','Profit','Invoices']);
      return res.download(file, `Profit_Report_${year}.xlsx`);
    }
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
