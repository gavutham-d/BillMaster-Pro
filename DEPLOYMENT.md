# 🚀 Deployment Guide — Vercel + Render + Aiven

This guide walks you through deploying BillMaster Pro completely free using:

| Service | What it hosts | Free tier |
|---------|--------------|-----------|
| **Aiven** | MySQL Database | 1 free MySQL service |
| **Render** | Node.js Backend API | 750 hrs/month free |
| **Vercel** | React Frontend | Unlimited free |

---

## 📋 Prerequisites

- GitHub account (to push code)
- Aiven account → https://aiven.io (sign up free)
- Render account → https://render.com (sign up free)
- Vercel account → https://vercel.com (sign up free)

---

## STEP 1 — Push Code to GitHub

```bash
# In the billmaster-pro/ root folder:
git init
git add .
git commit -m "Initial commit — BillMaster Pro"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/billmaster-pro.git
git branch -M main
git push -u origin main
```

---

## STEP 2 — Set Up Aiven MySQL Database

1. Go to https://console.aiven.io → **Create Service**
2. Choose **MySQL** → Select the **Free** plan
3. Choose a cloud region close to you (e.g., `google-asia-south1` for India)
4. Name it `billmaster-db` → Click **Create Service**
5. Wait ~2 minutes for provisioning

### Get Connection Details
In your Aiven MySQL service:
- Click **Overview** tab
- Note these values (you'll need them for Render):
  ```
  Host:     your-service.aivencloud.com
  Port:     (shown — usually 24016 or similar)
  User:     avnadmin
  Password: (shown in Overview)
  Database: defaultdb  ← rename or use this
  ```

### Run the Database Schema
1. In Aiven, click **Quick Connect** → choose **MySQL Workbench** or **mysqlsh**
2. Or use the built-in **Query Editor** in the Aiven console
3. Create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS billmaster;
   USE billmaster;
   ```
4. Open `backend/database.sql` from your project
5. Copy the entire contents and paste into the Aiven Query Editor → **Run**

> ✅ You should see all tables created with the seed data (admin user + categories)

---

## STEP 3 — Deploy Backend to Render

1. Go to https://render.com → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   ```
   Name:           billmaster-api
   Root Directory: backend
   Runtime:        Node
   Build Command:  npm install
   Start Command:  npm start
   ```
4. Scroll down to **Environment Variables** → Add ALL of these:

   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `5000` |
   | `JWT_SECRET` | *(click Generate)* or paste a long random string |
   | `DB_HOST` | *(from Aiven — your host)* |
   | `DB_PORT` | *(from Aiven — your port)* |
   | `DB_USER` | `avnadmin` |
   | `DB_PASS` | *(from Aiven — your password)* |
   | `DB_NAME` | `billmaster` |
   | `DB_SSL` | `true` |
   | `ALLOWED_ORIGINS` | `https://your-app.vercel.app` *(fill after Step 4)* |
   | `SMTP_HOST` | `smtp.gmail.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | *(your Gmail address)* |
   | `SMTP_PASS` | *(your Gmail App Password — see below)* |
   | `WHATSAPP_TOKEN` | *(your WhatsApp token — optional)* |
   | `WHATSAPP_PHONE_ID` | *(your phone number ID — optional)* |

5. Click **Create Web Service** → Render will build & deploy
6. Wait ~3 minutes → your API will be live at:
   ```
   https://billmaster-api.onrender.com
   ```
7. Test it: visit `https://billmaster-api.onrender.com/health`
   - Should return: `{"status":"ok","ts":"..."}`

> ⚠️ **Important**: On the free Render plan, the service sleeps after 15 min of inactivity. First request after sleep takes ~30s. Upgrade to a paid plan ($7/mo) for always-on.

---

## STEP 4 — Deploy Frontend to Vercel

1. Go to https://vercel.com → **Add New Project**
2. Import your GitHub repo
3. Configure:
   ```
   Framework Preset: Vite
   Root Directory:   frontend
   Build Command:    npm run build
   Output Directory: dist
   ```
4. Under **Environment Variables**, add:

   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://billmaster-api.onrender.com` |

5. Click **Deploy** → Vercel builds & deploys in ~1 minute
6. Your app is live at:
   ```
   https://billmaster-pro.vercel.app
   ```
   (or your custom domain)

---

## STEP 5 — Connect Frontend ↔ Backend (CORS)

After getting your Vercel URL, go back to **Render**:

1. Open your `billmaster-api` service → **Environment**
2. Update `ALLOWED_ORIGINS` to your actual Vercel URL:
   ```
   https://billmaster-pro.vercel.app
   ```
3. Click **Save Changes** → Render auto-redeploys

---

## STEP 6 — Test the Full Deployment

1. Visit your Vercel URL
2. Login with: `admin@store.com` / `admin123`
3. Test: Create a product → Create a customer → Generate an invoice

---

## 📧 Gmail App Password Setup

To enable email reminders:

1. Go to https://myaccount.google.com
2. **Security** → **2-Step Verification** → Enable it
3. **Security** → **App Passwords**
4. Select App: **Mail** | Device: **Other** → type "BillMaster"
5. Click **Generate** → Copy the 16-character password
6. Paste it as `SMTP_PASS` in Render environment variables

---

## 📱 WhatsApp Cloud API Setup

1. Go to https://developers.facebook.com → **My Apps** → **Create App**
2. Type: **Business** → Add **WhatsApp** product
3. In **WhatsApp → API Setup**:
   - Note your **Phone Number ID**
   - Generate a **Temporary Access Token** (or permanent via System Users)
4. Add a test phone number to your sandbox
5. Add to Render env vars:
   - `WHATSAPP_TOKEN` = your access token
   - `WHATSAPP_PHONE_ID` = your phone number ID

---

## 🔄 Keeping the Backend Awake (Free Render)

Render free tier sleeps after 15 min. Use a free uptime monitor:

**Option A — UptimeRobot (free)**
1. Go to https://uptimerobot.com → Sign up free
2. Add Monitor → HTTP → `https://billmaster-api.onrender.com/health`
3. Set interval: **5 minutes**
4. This pings your API every 5 minutes, keeping it awake

**Option B — Cron-Job.org (free)**
1. Go to https://cron-job.org → Sign up
2. Create a cron job to `GET https://billmaster-api.onrender.com/health`
3. Schedule: every 5 minutes

---

## 🗄️ Database Backups (Aiven)

Aiven free tier includes automatic daily backups:
- Go to your Aiven service → **Backups** tab
- Manual backup: Click **Take Backup Now**
- Restore: Select backup → **Restore**

---

## 📊 Scaling Beyond Free Tier

| Need | Upgrade |
|------|---------|
| Always-on backend | Render Starter ($7/mo) |
| More DB storage | Aiven Startup ($19/mo) |
| Custom domain | Free on both Vercel & Render |
| More bandwidth | Vercel Pro ($20/mo) |

---

## 🐛 Common Issues & Fixes

### "CORS Error" on frontend
- Check `ALLOWED_ORIGINS` in Render matches exactly your Vercel URL (no trailing slash)
- Redeploy Render after changing env vars

### "Can't connect to database"
- Verify `DB_SSL=true` for Aiven (it requires SSL)
- Check your Aiven service is running (not paused)
- Ensure IP is not blocked — Aiven free tier allows all IPs by default

### "Invalid token" after login
- Ensure `JWT_SECRET` is the same value in Render env (not empty)

### Frontend shows blank page
- Check browser console for errors
- Verify `VITE_API_URL` is set correctly in Vercel (no trailing slash)
- Confirm Render backend is online: visit `/health` endpoint

### PDF generation fails on Render
- PDFs are stored on Render's ephemeral disk — they reset on restart
- For production, consider storing PDFs in AWS S3 or Cloudinary

---

## ✅ Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] Aiven MySQL created and schema imported
- [ ] Render backend deployed with all env vars
- [ ] `/health` endpoint returns OK
- [ ] Vercel frontend deployed with `VITE_API_URL`
- [ ] Render `ALLOWED_ORIGINS` updated with Vercel URL
- [ ] Login test: admin@store.com / admin123
- [ ] Create a test invoice end-to-end
- [ ] (Optional) Gmail App Password configured
- [ ] (Optional) WhatsApp API token configured
- [ ] (Optional) UptimeRobot monitoring set up
