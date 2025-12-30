# PostgreSQL Setup Guide for Windows

## Quick Setup (Recommended)

### Option 1: PostgreSQL Installer

1. **Download PostgreSQL**
   - Go to: https://www.postgresql.org/download/windows/
   - Download the latest version (16.x)
   - Or direct link: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads

2. **Install PostgreSQL**
   - Run the installer
   - Remember the password you set for the `postgres` user!
   - Default port: `5432` (keep this)
   - Install Stack Builder: No (not needed)

3. **Verify Installation**
   ```bash
   # Open Command Prompt or PowerShell
   psql --version
   ```

### Option 2: Docker (Alternative)

If you prefer Docker:

```bash
docker run --name urao-postgres \
  -e POSTGRES_PASSWORD=yourpassword \
  -e POSTGRES_DB=urao_helper \
  -p 5432:5432 \
  -d postgres:16
```

## Database Setup

### Step 1: Create Database & User

Open **SQL Shell (psql)** from Start Menu or run:

```bash
psql -U postgres
```

Enter your postgres password, then run:

```sql
-- Create database
CREATE DATABASE urao_helper;

-- Create user
CREATE USER urao_user WITH PASSWORD 'your_secure_password';

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE urao_helper TO urao_user;

-- Exit psql
\q
```

### Step 2: Configure Environment Variables

Edit your `.env` file:

```env
DATABASE_URL=postgresql://urao_user:your_secure_password@localhost:5432/urao_helper
```

**Important:** Replace `your_secure_password` with the password you created!

### Step 3: Run Migrations

```bash
# Using psql
psql -U urao_user -d urao_helper -f migrations/001_initial.sql

# Or using PowerShell
Get-Content migrations/001_initial.sql | psql -U urao_user -d urao_helper
```

When prompted, enter your `urao_user` password.

### Step 4: Verify Setup

Run the test script:

```bash
npx tsx scripts/test-db-connection.ts
```

## Common Issues

### Issue 1: "psql: command not found"

PostgreSQL bin folder not in PATH.

**Fix:**
1. Find PostgreSQL installation (usually `C:\Program Files\PostgreSQL\16\bin`)
2. Add to System PATH:
   - Search "Environment Variables" in Windows
   - Edit "Path" variable
   - Add: `C:\Program Files\PostgreSQL\16\bin`
   - Restart terminal

### Issue 2: "ECONNREFUSED"

PostgreSQL service not running.

**Fix:**
1. Open Services (`services.msc`)
2. Find "postgresql-x64-16" (or similar)
3. Right-click → Start
4. Set Startup Type to "Automatic"

### Issue 3: "password authentication failed"

Wrong password in DATABASE_URL.

**Fix:**
- Double-check password in `.env` file
- Ensure no special characters need URL encoding
- If password has `@` or `:`, URL-encode them

### Issue 4: "database does not exist"

Database not created yet.

**Fix:**
```bash
psql -U postgres
CREATE DATABASE urao_helper;
\q
```

## Verify Everything Works

```bash
# Test connection
npx tsx scripts/test-db-connection.ts

# Check tables
psql -U urao_user -d urao_helper -c "\dt"

# Check initial invite code
psql -U urao_user -d urao_helper -c "SELECT code FROM invite_codes;"
```

You should see:
- Connection successful ✓
- 5 tables created ✓
- Initial invite code: `INITIAL-ACCESS-2024` ✓

## Next Steps

Once database is working:
1. Test the login page: http://localhost:3000/login
2. Use invite code: `INITIAL-ACCESS-2024`
3. You're ready to go!

## Troubleshooting

If still having issues, run diagnostics:

```bash
# Check if PostgreSQL is running
sc query postgresql-x64-16

# Check if port 5432 is in use
netstat -an | findstr :5432

# Test connection manually
psql -U urao_user -d urao_helper -c "SELECT version();"
```

Need help? Check the error message and refer to the issues above.
