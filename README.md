# 🏪 BillMaster Pro
### Complete Billing & Inventory Management System

> Production-ready billing system for small & medium retail businesses.
> React + Vite frontend | Node.js + Express backend | MySQL database
> Deploy free: **Vercel** (frontend) + **Render** (backend) + **Aiven** (MySQL)

---

## ✨ Features

| Module | What's included |
|--------|----------------|
| 🔐 Auth | JWT login, Admin / Staff roles |
| 📦 Inventory | Products, categories, barcode, expiry, auto stock deduction |
| 📊 Stock | Real-time levels, low-stock alerts, expiry alerts, history |
| 👥 Customers | Profiles, credit balance, purchase history |
| 🧾 Billing | GST invoices (CGST/SGST/IGST), PDF generation |
| 💳 Payments | Partial payments, credit limits, payment history |
| 📈 Reports | 7 report types, Excel .xlsx export |
| 📧 Email | Daily payment reminders via Gmail SMTP + node-cron |
| 📱 WhatsApp | Invoice delivery via WhatsApp Cloud API |
| 🌐 i18n | English & Tamil language toggle |

---

## 🗂️ Project Structure

```
billmaster-pro/
├── frontend/                    # React + Vite (deploy → Vercel)
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx              # All pages + components
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vercel.json              # SPA routing
│   ├── .env.example
│   └── package.json
│
├── backend/                     # Node.js + Express (deploy → Render)
│   ├── server.js
│   ├── database.sql             # MySQL schema + seed
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js             # MySQL pool (SSL-ready for Aiven)
│   ├── middleware/auth.js       # JWT middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── customers.js
│   │   ├── invoices.js          # + PDF + WhatsApp send
│   │   ├── payments.js
│   │   ├── reports.js           # + Excel export
│   │   ├── stock.js
│   │   └── settings.js
│   ├── utils/
│   │   ├── pdfGenerator.js      # PDFKit invoice
│   │   ├── excelGenerator.js    # ExcelJS reports
│   │   ├── whatsapp.js          # WhatsApp Cloud API
│   │   └── emailService.js      # Nodemailer
│   ├── jobs/
│   │   ├── reminderJob.js       # Cron: 10AM daily reminders
│   │   └── expiryJob.js         # Cron: 8AM daily expiry check
│   └── storage/
│       ├── invoices/            # PDF output
│       └── reports/             # Excel output
│
├── render.yaml                  # Render deploy config
├── .gitignore
├── DEPLOYMENT.md                # Full deploy guide
└── README.md
```

---

## 🚀 Local Development

### 1. Database setup
```bash
mysql -u root -p -e "CREATE DATABASE billmaster;"
mysql -u root -p billmaster < backend/database.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Set DB_HOST=localhost, DB_SSL=false, fill DB_USER/DB_PASS
npm install
npm run dev          # → http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000
npm install
npm run dev          # → http://localhost:5173
```

### 4. Login
```
Email:    admin@store.com
Password: admin123
```

---

## 🌐 Production Deployment (Free)

**See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete step-by-step guide.**

Quick summary:
1. Push to GitHub
2. **Aiven** — Create free MySQL, run `database.sql`
3. **Render** — Deploy `backend/` as a Web Service, add env vars
4. **Vercel** — Deploy `frontend/`, set `VITE_API_URL` to your Render URL

---

## 🔌 Key API Endpoints

```
POST   /api/auth/login
GET    /api/products?search=&low_stock=true
POST   /api/products
GET    /api/customers
POST   /api/customers
GET    /api/invoices
POST   /api/invoices                        ← creates PDF + deducts stock
POST   /api/invoices/:id/send-whatsapp
GET    /api/invoices/:id/pdf
POST   /api/payments
GET    /api/reports/dashboard
GET    /api/reports/daily?export=excel
GET    /api/reports/monthly?month=1&year=2024&export=excel
GET    /api/stock/low
GET    /api/stock/expiring?days=7
GET    /api/settings
```

---

## 🛡️ Security

- JWT auth (12h expiry) on all routes
- Bcrypt password hashing (10 rounds)
- Rate limiting (300 req/15min; 20 req/15min on auth)
- Helmet.js security headers
- Parameterized SQL queries
- DB transactions for invoice creation
- SSL for Aiven MySQL

---

## 📄 License

MIT — free for personal and commercial use.
