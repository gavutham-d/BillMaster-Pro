const axios    = require('axios');
const fs       = require('fs');
const FormData = require('form-data');

/**
 * Send invoice details + PDF via WhatsApp Cloud API
 * @param {string} phone          - Recipient phone (digits only, e.g. "9876543210")
 * @param {string} invoiceNumber  - e.g. "INV-0001"
 * @param {number} amount         - Total invoice amount
 * @param {string|null} pdfPath   - Absolute path to PDF file (optional)
 */
const sendWhatsApp = async (phone, invoiceNumber, amount, pdfPath = null) => {
  const token   = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;

  if (!token || !phoneId) {
    console.warn('[WhatsApp] Credentials not configured — skipping send');
    return { skipped: true, reason: 'credentials_missing' };
  }

  // Normalise phone number — prepend 91 if no country code
  const to = phone.replace(/\D/g, '');
  const recipient = to.length === 10 ? `91${to}` : to;

  const apiUrl  = `https://graph.facebook.com/v18.0/${phoneId}/messages`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const fmt     = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  // 1️⃣  Text message
  await axios.post(apiUrl, {
    messaging_product: 'whatsapp',
    to: recipient,
    type: 'text',
    text: {
      preview_url: false,
      body:
        `🧾 *Invoice ${invoiceNumber}*\n\n` +
        `Dear Customer,\nYour invoice of *₹${fmt(amount)}* has been generated.\n\n` +
        `Thank you for shopping with us! 🙏\n\n` +
        `_For queries, please reply to this message._`,
    },
  }, { headers });

  // 2️⃣  Upload and send PDF document (if available)
  if (pdfPath && fs.existsSync(pdfPath)) {
    const form = new FormData();
    form.append('file', fs.createReadStream(pdfPath), {
      filename:    `${invoiceNumber}.pdf`,
      contentType: 'application/pdf',
    });
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'application/pdf');

    const uploadRes = await axios.post(
      `https://graph.facebook.com/v18.0/${phoneId}/media`,
      form,
      { headers: { ...form.getHeaders(), Authorization: `Bearer ${token}` } }
    );

    await axios.post(apiUrl, {
      messaging_product: 'whatsapp',
      to: recipient,
      type: 'document',
      document: {
        id:       uploadRes.data.id,
        filename: `${invoiceNumber}.pdf`,
        caption:  `Invoice ${invoiceNumber} — ₹${fmt(amount)}`,
      },
    }, { headers });
  }

  return { success: true, recipient };
};

module.exports = { sendWhatsApp };
