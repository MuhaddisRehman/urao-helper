import { Pool } from 'pg'
import * as dotenv from 'dotenv'

// Load environment variables
// In production (Next.js), this is handled by the framework
// In scripts, we need to load it ourselves
dotenv.config()

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  min: parseInt(process.env.DATABASE_POOL_MIN || '2'),
  max: parseInt(process.env.DATABASE_POOL_MAX || '10'),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err)
  process.exit(-1)
})

export async function query(text: string, params?: any[]) {
  const start = Date.now()
  const res = await pool.query(text, params)
  const duration = Date.now() - start

  if (process.env.NODE_ENV === 'development') {
    console.log('Executed query', { text, duration, rows: res.rowCount })
  }

  return res
}

export async function getClient() {
  const client = await pool.connect()
  const originalQuery = client.query
  const originalRelease = client.release

  const timeout = setTimeout(() => {
    console.error('A client has been checked out for more than 5 seconds!')
  }, 5000)

  client.query = (...args: any[]) => {
    return originalQuery.apply(client, args as any)
  }

  client.release = () => {
    clearTimeout(timeout)
    client.query = originalQuery
    client.release = originalRelease
    return originalRelease.apply(client)
  }

  return client
}
