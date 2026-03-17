const PDFDocument = require('pdfkit');
const fs   = require('fs');
const path = require('path');

const generateInvoicePDF = async (data) => {
  return new Promise(async (resolve, reject) => {
    try {
      const db = require('../config/db');
      const [settingsRows] = await db.query('SELECT * FROM business_settings WHERE id = 1');
      const biz = settingsRows[0] || {};

      const outDir = path.join(__dirname, '../storage/invoices');
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
      const filePath = path.join(outDir, `${data.invoiceNumber}.pdf`);

      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      const W = 495; // content width (595 - 50*2)
      const BLUE = '#1e3a5f';
      const LGREY = '#f8f9fa';

      // ── Header band ────────────────────────────────────────
      doc.rect(0, 0, 595, 110).fill(BLUE);

      doc.fillColor('#ffffff')
        .fontSize(22).font('Helvetica-Bold')
        .text(biz.name || 'My Store', 50, 25);

      doc.fontSize(8).font('Helvetica')
        .text(biz.address || '', 50, 52)
        .text(`Ph: ${biz.phone || ''}  |  ${biz.email || ''}`, 50, 63)
        .text(`GSTIN: ${biz.gst_number || ''}`, 50, 74);

      doc.fontSize(26).font('Helvetica-Bold')
        .text('INVOICE', 370, 22, { align: 'right', width: 175 });

      doc.fontSize(9).font('Helvetica')
        .text(`Invoice #: ${data.invoiceNumber}`, 370, 57, { align: 'right', width: 175 })
        .text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 370, 69, { align: 'right', width: 175 });

      // ── Bill To section ────────────────────────────────────
      doc.fillColor('#888').fontSize(8).font('Helvetica-Bold').text('BILL TO', 50, 125);
      doc.fillColor('#222').fontSize(11).font('Helvetica-Bold')
        .text(data.customer?.name || 'Customer', 50, 138);
      doc.fontSize(9).font('Helvetica').fillColor('#555')
        .text(data.customer?.address || '', 50, 152)
        .text(`Phone: ${data.customer?.phone || ''}`, 50, 163)
        .text(`Email: ${data.customer?.email || ''}`, 50, 174);

      // ── Table header ───────────────────────────────────────
      const tableTop = 205;
      doc.rect(50, tableTop, W, 22).fill(BLUE);
      doc.fillColor('#fff').fontSize(8.5).font('Helvetica-Bold')
        .text('#',        55,  tableTop + 7, { width: 20 })
        .text('Product',  80,  tableTop + 7, { width: 195 })
        .text('Qty',      275, tableTop + 7, { width: 40,  align: 'right' })
        .text('Rate',     315, tableTop + 7, { width: 55,  align: 'right' })
        .text('GST',      372, tableTop + 7, { width: 50,  align: 'right' })
        .text('Amount',   425, tableTop + 7, { width: 70,  align: 'right' });

      // ── Table rows ─────────────────────────────────────────
      let y = tableTop + 28;
      (data.items || []).forEach((item, i) => {
        if (i % 2 === 0) doc.rect(50, y - 4, W, 20).fill(LGREY);
        doc.fillColor('#333').fontSize(8.5).font('Helvetica')
          .text(i + 1,                           55,  y, { width: 20 })
          .text(item.product_name,               80,  y, { width: 195 })
          .text(item.qty,                        275, y, { width: 40,  align: 'right' })
          .text(`₹${parseFloat(item.unit_price).toFixed(2)}`,  315, y, { width: 55, align: 'right' })
          .text(`₹${parseFloat(item.gst_amount).toFixed(2)}`,  372, y, { width: 50, align: 'right' })
          .text(`₹${parseFloat(item.total_price).toFixed(2)}`, 425, y, { width: 70, align: 'right' });
        y += 22;
      });

      // ── Totals ─────────────────────────────────────────────
      doc.moveTo(50, y + 5).lineTo(545, y + 5).strokeColor('#ddd').lineWidth(0.5).stroke();
      y += 14;

      const totRow = (label, val, isBold = false) => {
        doc.fillColor(isBold ? BLUE : '#555')
          .fontSize(isBold ? 10.5 : 9)
          .font(isBold ? 'Helvetica-Bold' : 'Helvetica')
          .text(label, 380, y, { width: 110 })
          .text(`₹${parseFloat(val).toFixed(2)}`, 492, y, { width: 53, align: 'right' });
        y += isBold ? 18 : 14;
      };

      totRow('Subtotal:', data.subtotal);
      if (data.discount > 0) totRow('Discount:', -data.discount);
      if (data.gst_type === 'intra') {
        totRow('CGST (2.5%):', data.totalTax / 2);
        totRow('SGST (2.5%):', data.totalTax / 2);
      } else {
        totRow('IGST (5%):', data.totalTax);
      }
      doc.moveTo(380, y).lineTo(545, y).strokeColor('#aaa').lineWidth(0.5).stroke();
      y += 6;
      totRow('TOTAL:', data.totalAmount, true);

      // ── Footer ─────────────────────────────────────────────
      doc.fillColor('#aaa').fontSize(8).font('Helvetica')
        .text('Thank you for your business!', 50, 760, { align: 'center', width: W })
        .text('This is a computer-generated invoice. No signature required.', 50, 772, { align: 'center', width: W });

      doc.end();
      stream.on('finish', () => resolve(filePath));
      stream.on('error', reject);
    } catch (err) { reject(err); }
  });
};

module.exports = { generateInvoicePDF };
