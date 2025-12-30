/**
 * Run the scraper to populate the database
 * This will fetch vendor listings and store them in the database
 *
 * Run with: npx tsx scripts/run-scraper.ts
 */

import * as dotenv from 'dotenv'
dotenv.config()

import { ScraperPipeline } from '../lib/scraper/pipeline'

async function runScraper() {
  console.log('='.repeat(80))
  console.log('uRAO Market Scraper')
  console.log('='.repeat(80))

  const scraper = new ScraperPipeline(2000) // 2 second delay between requests

  try {
    console.log('\n[1] Starting scraper...')
    console.log('This will scrape vendor listings and populate the database.')
    console.log('With rate limiting, this may take a few minutes.\n')

    // Run scraper - fetch first 5 pages for testing
    const result = await scraper.run({
      maxPages: 5, // Start with just 5 pages for testing
      startPage: 1,
      priceOrder: 'asc'
    })

    console.log('\n' + '='.repeat(80))
    console.log('✓ SCRAPE COMPLETED')
    console.log('='.repeat(80))
    console.log(`\nPages scraped: ${result.pagesScraped}`)
    console.log(`Listings found: ${result.listingsScraped}`)
    console.log(`Unique items: ${result.uniqueItems}`)
    console.log(`Database items: ${result.itemsStored}`)
    console.log(`Price snapshots: ${result.snapshotsCreated}`)
    console.log(`Duration: ${(result.durationMs / 1000).toFixed(1)}s`)

    console.log('\n✓ Database populated successfully!')
    console.log('\nNext steps:')
    console.log('1. Visit http://localhost:3000/items')
    console.log('2. You should now see items in the database')
    console.log('3. Click on an item to view price history')
    console.log('\nTo scrape more pages, run again with higher maxPages')

  } catch (error) {
    console.error('\n' + '='.repeat(80))
    console.error('✗ SCRAPE FAILED')
    console.error('='.repeat(80))
    console.error('\nError:', error)

    if (error instanceof Error && error.stack) {
      console.error('\nStack trace:')
      console.error(error.stack)
    }

    process.exit(1)
  }
}

// Run scraper
runScraper()
