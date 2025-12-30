/**
 * Test database connection
 * Run with: npx tsx scripts/test-db-connection.ts
 */

// Load environment variables FIRST before any other imports
import * as dotenv from 'dotenv'
dotenv.config()

// Now import modules that depend on env vars
import { pool } from '../lib/db/pool'

async function testConnection() {
  console.log('='.repeat(80))
  console.log('PostgreSQL Connection Test')
  console.log('='.repeat(80))

  try {
    // Check if DATABASE_URL is set
    console.log('\n[1] Checking environment variables...')
    const dbUrl = process.env.DATABASE_URL

    if (!dbUrl) {
      console.error('❌ DATABASE_URL not found in environment variables')
      console.error('\nPlease set DATABASE_URL in your .env file:')
      console.error('DATABASE_URL=postgresql://urao_user:password@localhost:5432/urao_helper')
      process.exit(1)
    }

    // Mask password in output
    const maskedUrl = dbUrl.replace(/:[^:@]+@/, ':****@')
    console.log(`✓ DATABASE_URL: ${maskedUrl}`)

    // Test connection
    console.log('\n[2] Testing database connection...')
    const result = await pool.query('SELECT NOW() as current_time, version() as pg_version')

    console.log('✓ Connection successful!')
    console.log(`  Current time: ${result.rows[0].current_time}`)
    console.log(`  PostgreSQL version: ${result.rows[0].pg_version.split(' ')[0]} ${result.rows[0].pg_version.split(' ')[1]}`)

    // Check if tables exist
    console.log('\n[3] Checking database schema...')
    const tablesResult = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `)

    if (tablesResult.rows.length === 0) {
      console.warn('⚠ No tables found in database')
      console.warn('\nYou need to run migrations:')
      console.warn('  psql -U urao_user -d urao_helper -f migrations/001_initial.sql')
    } else {
      console.log(`✓ Found ${tablesResult.rows.length} tables:`)
      tablesResult.rows.forEach((row) => {
        console.log(`  - ${row.table_name}`)
      })
    }

    // Check for invite codes
    console.log('\n[4] Checking invite codes...')
    try {
      const codesResult = await pool.query('SELECT code, is_active FROM invite_codes')

      if (codesResult.rows.length === 0) {
        console.warn('⚠ No invite codes found')
        console.warn('\nRun migrations to create initial invite code:')
        console.warn('  psql -U urao_user -d urao_helper -f migrations/001_initial.sql')
      } else {
        console.log(`✓ Found ${codesResult.rows.length} invite code(s):`)
        codesResult.rows.forEach((row) => {
          console.log(`  - ${row.code} (active: ${row.is_active})`)
        })
      }
    } catch (err) {
      console.warn('⚠ Could not query invite_codes table (table may not exist)')
      console.warn('  Run migrations to create tables')
    }

    // Success
    console.log('\n' + '='.repeat(80))
    console.log('✓ DATABASE SETUP COMPLETE')
    console.log('='.repeat(80))
    console.log('\nYour database is ready to use!')
    console.log('\nNext steps:')
    console.log('1. Start the dev server: npm run dev')
    console.log('2. Visit: http://localhost:3000/login')
    console.log('3. Use invite code: INITIAL-ACCESS-2024')

    await pool.end()
    process.exit(0)

  } catch (error: any) {
    console.error('\n' + '='.repeat(80))
    console.error('✗ DATABASE CONNECTION FAILED')
    console.error('='.repeat(80))

    if (error.code === 'ECONNREFUSED') {
      console.error('\n❌ Connection refused - PostgreSQL is not running')
      console.error('\nTroubleshooting:')
      console.error('1. Check if PostgreSQL is installed:')
      console.error('   psql --version')
      console.error('\n2. Check if PostgreSQL service is running:')
      console.error('   sc query postgresql-x64-16')
      console.error('\n3. Start PostgreSQL service:')
      console.error('   - Open Services (services.msc)')
      console.error('   - Find "postgresql-x64-16"')
      console.error('   - Right-click → Start')
      console.error('\n4. Or install PostgreSQL:')
      console.error('   https://www.postgresql.org/download/windows/')
    } else if (error.code === '3D000') {
      console.error('\n❌ Database "urao_helper" does not exist')
      console.error('\nCreate the database:')
      console.error('  psql -U postgres')
      console.error('  CREATE DATABASE urao_helper;')
      console.error('  \\q')
    } else if (error.code === '28P01') {
      console.error('\n❌ Authentication failed - wrong password')
      console.error('\nCheck your .env file:')
      console.error('  DATABASE_URL=postgresql://urao_user:YOUR_PASSWORD@localhost:5432/urao_helper')
      console.error('\nMake sure the password is correct!')
    } else {
      console.error('\nError details:')
      console.error(`Code: ${error.code}`)
      console.error(`Message: ${error.message}`)

      if (error.stack) {
        console.error('\nStack trace:')
        console.error(error.stack)
      }
    }

    console.error('\n' + '='.repeat(80))
    console.error('Need help? Check DATABASE_SETUP.md for detailed instructions')
    console.error('='.repeat(80))

    process.exit(1)
  }
}

testConnection()
