# Quick Start Guide

Get up and running in 5 minutes!

## Prerequisites

- Node.js installed ✓ (you already have this)
- PostgreSQL needed (see below)

## Step 1: Install PostgreSQL

### Windows

**Download & Install:**
1. Download: https://www.postgresql.org/download/windows/
2. Run installer
3. **Remember your postgres password!**
4. Keep default port: 5432
5. Finish installation

**Verify:**
```bash
psql --version
```

If command not found, add to PATH:
- `C:\Program Files\PostgreSQL\16\bin`

## Step 2: Create Database

Open **SQL Shell (psql)** or run:

```bash
psql -U postgres
```

Then run these commands:

```sql
CREATE DATABASE urao_helper;
CREATE USER urao_user WITH PASSWORD 'changeme123';
GRANT ALL PRIVILEGES ON DATABASE urao_helper TO urao_user;
\q
```

## Step 3: Configure Environment

Create `.env` file in project root:

```bash
cp .env.example .env
```

Edit `.env` and update:

```env
# Database
DATABASE_URL=postgresql://urao_user:changeme123@localhost:5432/urao_helper

# uARO Credentials (for scraper)
UARO_USERNAME=your_uaro_username
UARO_PASSWORD=your_uaro_password
```

## Step 4: Run Migrations

```bash
psql -U urao_user -d urao_helper -f migrations/001_initial.sql
```

Enter password: `changeme123` (or whatever you set)

## Step 5: Test Database

```bash
npx tsx scripts/test-db-connection.ts
```

Should see: ✓ DATABASE SETUP COMPLETE

## Step 6: Start Application

```bash
npm run dev
```

Visit: http://localhost:3000/login

Use invite code: `INITIAL-ACCESS-2024`

## Troubleshooting

### PostgreSQL not running?

**Windows:**
1. Open Services (`services.msc`)
2. Find "postgresql-x64-16"
3. Right-click → Start
4. Set to "Automatic"

### Connection refused?

Run diagnostics:
```bash
npx tsx scripts/test-db-connection.ts
```

### Still stuck?

Check detailed guide: `DATABASE_SETUP.md`

## Next Steps

Once logged in:

1. **Test Scraper** (optional):
   ```bash
   npx tsx scripts/test-scraper-auth.ts
   ```

2. **Browse Items**: Visit /items page

3. **Trigger Manual Scrape**: Use the UI button

## Architecture Overview

```
Frontend (Next.js 16)
  ↓
API Routes (/api/items, /api/scraper)
  ↓
Database Layer (PostgreSQL)

Scraper (Background Job)
  ↓
uARO Website → Parse → Database
```

## Key Features

- ✅ Invite code authentication
- ✅ Market price tracking
- ✅ Price history charts
- ✅ Automatic hourly scraping (via cron)
- ✅ Manual scrape trigger
- ✅ Responsive UI

## Support

Issues? Check:
1. `DATABASE_SETUP.md` - Database help
2. `README.md` - General info
3. GitHub Issues
