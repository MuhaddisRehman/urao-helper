/**
 * Test script to verify scraper functionality with authentication
 * Run with: npx tsx scripts/test-scraper-auth.ts
 *
 * Required environment variables:
 * - UARO_USERNAME
 * - UARO_PASSWORD
 */

import { VendorListingParser } from '../lib/scraper/parser'
import { PriceAggregator } from '../lib/scraper/aggregator'
import { UaroAuth } from '../lib/scraper/uaro-auth'
import { writeFileSync } from 'fs'
import { join } from 'path'
import * as dotenv from 'dotenv'

// Load environment variables from .env file
dotenv.config()

async function testAuthenticatedScraper() {
  console.log('='.repeat(80))
  console.log('uRAO Scraper Test (with Authentication)')
  console.log('='.repeat(80))

  const parser = new VendorListingParser()
  const aggregator = new PriceAggregator()

  // Check for credentials
  const username = process.env.UARO_USERNAME
  const password = process.env.UARO_PASSWORD
  const baseUrl = process.env.UARO_BASE_URL || 'https://uaro.net'

  if (!username || !password) {
    console.error('\n❌ Error: uARO credentials not found!')
    console.error('Please set the following environment variables:')
    console.error('  - UARO_USERNAME')
    console.error('  - UARO_PASSWORD')
    console.error('\nYou can either:')
    console.error('1. Create a .env file with these variables')
    console.error('2. Set them in your shell: export UARO_USERNAME=your_username')
    process.exit(1)
  }

  try {
    // Step 1: Authenticate
    console.log('\n[1] Authenticating with uARO...')
    console.log(`Username: ${username}`)
    console.log(`Base URL: ${baseUrl}`)

    const auth = new UaroAuth({ username, password, baseUrl })
    await auth.login()

    console.log('✓ Authentication successful!')

    // Step 2: Fetch first page
    console.log('\n[2] Fetching vendor listings page...')
    const url = `${baseUrl}/cp/?module=merchant&action=vendors&p=1&price_order=asc`

    const response = await auth.fetch(url)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const html = await response.text()
    console.log(`✓ Fetched ${html.length} bytes`)

    // Save HTML for inspection
    const htmlPath = join(process.cwd(), 'test-page-auth.html')
    writeFileSync(htmlPath, html, 'utf-8')
    console.log(`✓ Saved HTML to ${htmlPath}`)

    // Step 3: Parse listings
    console.log('\n[3] Parsing listings...')
    const listings = parser.parseListingsPage(html)
    console.log(`✓ Found ${listings.length} listings`)

    if (listings.length === 0) {
      console.warn('\n⚠ WARNING: No listings found!')
      console.warn('The HTML structure may be different than expected.')
      console.warn('Please inspect test-page-auth.html and adjust the parser.')
      console.warn('\nLooking for table structure in HTML...')

      // Simple check for table
      if (html.includes('<table')) {
        console.log('✓ Found <table> tags in HTML')
      } else {
        console.log('✗ No <table> tags found - page might use different structure')
      }

      return
    }

    // Step 4: Show sample listings
    console.log('\n[4] Sample listings:')
    console.log('-'.repeat(80))

    const samplesToShow = Math.min(5, listings.length)
    for (let i = 0; i < samplesToShow; i++) {
      const listing = listings[i]
      console.log(`\nListing #${i + 1}:`)
      console.log(`  Merchant: ${listing.merchant}`)
      console.log(`  Shop: ${listing.shopName}`)
      console.log(`  Location: ${listing.location}`)
      console.log(`  Item: ${listing.itemName}`)
      console.log(`  Refine: +${listing.refineLevel || 0}`)
      console.log(`  Slots: [${listing.slots}]`)
      console.log(`  Cards: ${listing.cards.length > 0 ? listing.cards.join(', ') : 'None'}`)
      console.log(`  Amount: ${listing.amount}`)
      console.log(`  Price: ${listing.price.toLocaleString()} zeny`)
    }

    // Step 5: Test normalization
    console.log('\n[5] Testing item normalization...')
    const normalized = parser.normalizeItem(listings[0])
    console.log('First item normalized:')
    console.log(`  Item ID: ${normalized.item_id}`)
    console.log(`  Name: ${normalized.name}`)
    console.log(`  Refine: ${normalized.refineLevel}`)
    console.log(`  Cards: ${normalized.cards.join(', ') || 'None'}`)
    console.log(`  Normalized Key: ${normalized.normalizedKey}`)

    // Step 6: Test deduplication
    console.log('\n[6] Testing deduplication...')
    const grouped = aggregator.deduplicateListings(listings)
    console.log(`✓ Found ${grouped.size} unique items from ${listings.length} listings`)

    // Step 7: Test aggregation
    console.log('\n[7] Testing price aggregation...')
    const firstGroup = Array.from(grouped.values())[0]
    if (firstGroup) {
      const snapshot = aggregator.calculateSnapshot(firstGroup.listings)
      console.log(`Sample price snapshot for "${firstGroup.normalized.name}":`)
      console.log(`  Min Price: ${snapshot.minPrice.toLocaleString()} zeny`)
      console.log(`  Avg Price: ${snapshot.avgPrice.toLocaleString()} zeny`)
      console.log(`  Max Price: ${snapshot.maxPrice.toLocaleString()} zeny`)
      console.log(`  Sample Count: ${snapshot.sampleCount}`)
    }

    // Step 8: Detect total pages
    console.log('\n[8] Detecting total pages...')
    const totalPages = parser.detectTotalPages(html)
    console.log(`✓ Detected ${totalPages} total pages`)

    // Step 9: Summary stats
    console.log('\n[9] Summary Statistics:')
    console.log('-'.repeat(80))
    const stats = aggregator.getSummaryStats(listings)
    console.log(`  Total Listings: ${stats.totalListings}`)
    console.log(`  Unique Items: ${stats.uniqueItems}`)
    console.log(`  Unique Merchants: ${stats.uniqueMerchants}`)
    console.log(`  Price Range: ${stats.priceRange.min.toLocaleString()} - ${stats.priceRange.max.toLocaleString()} zeny`)

    // Final result
    console.log('\n' + '='.repeat(80))
    console.log('✓ TEST COMPLETED SUCCESSFULLY')
    console.log('='.repeat(80))
    console.log('\nNext steps:')
    console.log('1. Inspect test-page-auth.html to verify HTML structure')
    console.log('2. If parser extracted data correctly, proceed with full scrape')
    console.log('3. If no data found, adjust parser selectors in lib/scraper/parser.ts')
    console.log('\nTo run full scrape:')
    console.log('  npx tsx -e "import(\\"./lib/scraper/index.js\\").then(m => m.scraper.run())"')

  } catch (error) {
    console.error('\n' + '='.repeat(80))
    console.error('✗ TEST FAILED')
    console.error('='.repeat(80))
    console.error('\nError:', error)

    if (error instanceof Error) {
      console.error('\nStack trace:')
      console.error(error.stack)
    }

    process.exit(1)
  }
}

// Run test
testAuthenticatedScraper()
