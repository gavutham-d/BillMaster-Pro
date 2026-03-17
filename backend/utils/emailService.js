const nodemailer = require('nodemailer');

const createTransporter = () =>
  nodemailer.createTransport({
    host:   process.env.SMTP_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: { rejectUnauthorized: false },
  });

/**
 * Send payment reminder email to a customer
 */
const sendPaymentReminder = async (customer, invoices) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[Email] SMTP not configured — skipping reminder for', customer.email);
    return { skipped: true };
  }

  const totalDue = invoices.reduce((s, i) => s + parseFloat(i.due_amount || 0), 0);
  const fmt      = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const tableRows = invoices.map(inv => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;">${inv.invoice_number}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;">${new Date(inv.invoice_date).toLocaleDateString('en-IN')}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;">₹${fmt(inv.total_amount)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#e74c3c;font-weight:bold;">₹${fmt(inv.due_amount)}</td>
    </tr>`).join('');

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
    <!-- Header -->
    <div style="background:#1e3a5f;padding:28px 32px;">
      <h2 style="margin:0;color:#fff;font-size:22px;">🧾 Payment Reminder</h2>
      <p style="margin:6px 0 0;color:#93b4d4;font-size:13px;">Friendly reminder about your pending dues</p>
    </div>
    <!-- Body -->
    <div style="padding:32px;">
      <p style="color:#333;font-size:15px;">Dear <strong>${customer.name}</strong>,</p>
      <p style="color:#555;font-size:14px;line-height:1.6;">
        We hope you are doing well. This is a gentle reminder that you have
        <strong>${invoices.length} pending invoice(s)</strong> with us.
        Kindly clear the dues at your earliest convenience.
      </p>

      <!-- Invoice Table -->
      <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;">
        <thead>
          <tr style="background:#1e3a5f;color:#fff;">
            <th style="padding:10px 12px;text-align:left;">Invoice #</th>
            <th style="padding:10px 12px;text-align:left;">Date</th>
            <th style="padding:10px 12px;text-align:left;">Total</th>
            <th style="padding:10px 12px;text-align:left;">Due</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>

      <!-- Total Due Box -->
      <div style="background:#fff3f3;border:1px solid #f5c6cb;border-radius:8px;padding:16px 20px;margin:20px 0;">
        <p style="margin:0;font-size:18px;font-weight:bold;color:#c0392b;">
          Total Due: ₹${fmt(totalDue)}
        </p>
      </div>

      <p style="color:#555;font-size:13px;line-height:1.6;">
        If you have already made the payment, please ignore this message.
        For any queries, feel free to contact us.
      </p>
      <p style="color:#333;font-size:14px;margin-top:24px;">
        Thank you,<br/>
        <strong>BillMaster Pro</strong>
      </p>
    </div>
    <!-- Footer -->
    <div style="background:#f8f9fa;padding:16px 32px;text-align:center;border-top:1px solid #eee;">
      <p style="margin:0;color:#aaa;font-size:11px;">
        This is an automated reminder. Please do not reply directly to this email.
      </p>
    </div>
  </div>
</body>
</html>`;

  const transporter = createTransporter();
  return transporter.sendMail({
    from:    `"BillMaster Pro" <${process.env.SMTP_USER}>`,
    to:      customer.email,
    subject: `⚠️ Payment Reminder — ₹${fmt(totalDue)} Due`,
    html,
  });
};

module.exports = { sendPaymentReminder };