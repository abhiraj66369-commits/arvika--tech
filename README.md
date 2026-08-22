# 🚀 ARVIKA Tech — Complete Setup Guide (Windows)

## ✅ Login Credentials
| Role | Email | Password |
|------|-------|----------|
| CEO  | abhiraj66369@gmail.com | ArvikaAdmin@2026 |

---

## 📋 STEP 1 — Install Required Software

Install these before starting:

1. **Node.js** → https://nodejs.org → Download "LTS" version → Install with all defaults
2. **VS Code** → https://code.visualstudio.com → Download → Install
3. **Git** (optional) → https://git-scm.com

After installing Node.js, open **Command Prompt** and check:
```
node --version
npm --version
```
Both should show version numbers.

---

## 📋 STEP 2 — Extract the ZIP

1. Right-click `ARVIKA-TECH-FINAL-v17.zip`
2. Click **"Extract All..."**
3. Choose a folder like `C:\Projects\arvika`
4. Click **Extract**

You should now have:
```
C:\Projects\arvika\
├── backend\
│   ├── server.js
│   ├── .env          ← Edit this!
│   └── ...
└── frontend\
    ├── src\
    ├── .env          ← Edit this!
    └── ...
```

---

## 📋 STEP 3 — Setup Supabase (Free Database)

1. Go to **https://supabase.com** → Sign up (free)
2. Click **"New Project"**
3. Fill: Name = `arvika-tech`, Password = any strong password, Region = closest to you
4. Wait ~2 minutes for project to be ready
5. Go to: **Settings** (⚙️ icon) → **Database** → **Connection String** → **URI**
6. Copy the URI (looks like `postgresql://postgres:...@db.xxx.supabase.co:5432/postgres`)
7. **Replace `[YOUR-PASSWORD]`** in the URI with the password you set in step 3

---

## 📋 STEP 4 — Setup Cloudinary (Free Image Storage)

1. Go to **https://cloudinary.com** → Sign up (free)
2. After signup, you see the **Dashboard**
3. Note down:
   - **Cloud Name** (e.g., `dxyz123`)
   - **API Key** (e.g., `123456789012345`)
   - **API Secret** (e.g., `abcdef123456`)

---

## 📋 STEP 5 — Configure .env File

Open VS Code:
1. Press `Win + R`, type `code`, press Enter
2. Click **File** → **Open Folder** → Select `C:\Projects\arvika`

Open `backend\.env` file and fill in:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=arvika_super_secret_key_2026

# From Supabase (Step 3)
DATABASE_URL=postgresql://postgres:YOUR_SUPABASE_PASSWORD@db.YOUR_PROJECT_ID.supabase.co:5432/postgres

# From Cloudinary (Step 4)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Gmail (optional - for email replies)
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_app_password
```

Save the file (`Ctrl + S`)

---

## 📋 STEP 6 — Setup Database Tables

Open **Command Prompt** (search "cmd" in Windows Start):

```cmd
cd C:\Projects\arvika\backend
npm install
npm run setup-db
```

You should see:
```
✅ users table
✅ projects table
✅ payments table (upgraded)
✅ attendance table
✅ salary_records table
✅ payments type constraint fixed
✅ payments status constraint fixed
✅ CEO user seeded!
🎉 Database setup complete!
```

---

## 📋 STEP 7 — Install Frontend Dependencies

Open a **NEW** Command Prompt window:

```cmd
cd C:\Projects\arvika\frontend
npm install
```

---

## 📋 STEP 8 — Start the App

You need **TWO** Command Prompt windows open at the same time:

**Window 1 — Backend:**
```cmd
cd C:\Projects\arvika\backend
npm run dev
```
You should see: `🚀 ARVIKA Tech v3 API: https://arvika-tech-4ttr.onrender.com/api`

**Window 2 — Frontend:**
```cmd
cd C:\Projects\arvika\frontend
npm run dev
```
You should see: `Local: http://localhost:5173/`

---

## 📋 STEP 9 — Open in Browser

Go to: **http://localhost:5173**

Login with:
- **CEO:** abhiraj66369@gmail.com / ArvikaAdmin@2026

---

## 📋 STEP 10 — Test Everything is Working

| Test | What to check |
|------|--------------|
| Login | CEO login works |
| Create Project | CEO → Projects → + New Project |
| Upload Payment Proof | Client login → My Projects → Payment Plan → Upload Screenshot |
| Salary | CEO → Salary → Pay Salary button opens modal |
| Attendance | Employee login → Attendance → Mark Present/Late |
| Chat | Any dashboard → Messages tab |

---

## ❓ Common Errors & Fixes

### Error: "Cannot find module"
```cmd
cd backend && npm install
cd ../frontend && npm install
```

### Error: "Database connection failed"
- Check your `DATABASE_URL` in `.env` is correct
- Make sure Supabase project is running (not paused)

### Error: "payments_type_check"
```cmd
cd backend
npm run setup-db
```
This fixes the database constraint automatically.

### Port already in use
Change `PORT=5001` in backend `.env`

---

## 📁 Public Media Files (Add Your Own)

Put these in `frontend\public\` folder:
- `logo.png` — Your company logo
- `upi-qr.png` — Your UPI QR code
- `ceo.png` — CEO photo

---

## 🌐 Deploy to Internet (Optional)

**Backend → Railway (free):**
1. https://railway.app → Connect GitHub → Deploy backend folder
2. Add all .env variables in Railway dashboard

**Frontend → Vercel (free):**
1. https://vercel.com → Connect GitHub → Deploy frontend folder
2. Add: `VITE_API_URL=https://your-railway-url.up.railway.app/api`

