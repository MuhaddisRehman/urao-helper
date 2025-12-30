/**
 * Simple script to check if .env file is being loaded correctly
 * Run with: npx tsx scripts/check-env.ts
 */

import * as dotenv from 'dotenv'
import { join } from 'path'

console.log('='.repeat(80))
console.log('Environment Variable Check')
console.log('='.repeat(80))

// Check current working directory
console.log('\n[1] Current Working Directory:')
console.log(`  ${process.cwd()}`)

// Check if .env file exists
const envPath = join(process.cwd(), '.env')
console.log('\n[2] Looking for .env file at:')
console.log(`  ${envPath}`)

// Load .env file
const result = dotenv.config()

if (result.error) {
  console.error('\n❌ Error loading .env file:')
  console.error(result.error)
} else {
  console.log('\n✓ .env file loaded successfully')
}

// Check DATABASE_URL
console.log('\n[3] Checking DATABASE_URL:')
const dbUrl = process.env.DATABASE_URL

if (!dbUrl) {
  console.error('❌ DATABASE_URL is undefined or empty')
  console.log('\nAll environment variables:')
  console.log(Object.keys(process.env).filter(key => !key.startsWith('npm_')).sort())
} else {
  console.log(`✓ DATABASE_URL found: ${dbUrl.length} characters`)

  // Parse the URL
  try {
    const url = new URL(dbUrl)
    console.log('\n[4] Parsed connection details:')
    console.log(`  Protocol: ${url.protocol}`)
    console.log(`  Username: ${url.username}`)
    console.log(`  Password: ${url.password ? '***' + url.password.slice(-3) : 'MISSING'}`)
    console.log(`  Host: ${url.hostname}`)
    console.log(`  Port: ${url.port}`)
    console.log(`  Database: ${url.pathname.slice(1)}`)

    // Check for password specifically
    if (!url.password) {
      console.error('\n❌ PASSWORD IS EMPTY IN CONNECTION STRING!')
      console.error('This will cause "client password must be a string" error')
    } else {
      console.log(`\n✓ Password is present (${url.password.length} characters)`)
    }
  } catch (error) {
    console.error('\n❌ Failed to parse DATABASE_URL as URL:')
    console.error(error)
  }
}

// Check other uARO credentials
console.log('\n[5] Checking uARO credentials:')
console.log(`  UARO_USERNAME: ${process.env.UARO_USERNAME ? '✓ Set' : '❌ Not set'}`)
console.log(`  UARO_PASSWORD: ${process.env.UARO_PASSWORD ? '✓ Set' : '❌ Not set'}`)
console.log(`  UARO_BASE_URL: ${process.env.UARO_BASE_URL || 'Not set (will use default)'}`)

console.log('\n' + '='.repeat(80))
