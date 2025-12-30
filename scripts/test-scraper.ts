/**
 * Test script to verify scraper functionality
 * Run with: npx tsx scripts/test-scraper.ts
 */

import { VendorCrawler } from '../lib/scraper/crawler'
import { VendorListingParser } from '../lib/scraper/parser'
import { PriceAggregator } from '../lib/scraper/aggregator'
import { writeFileSync } from 'fs'
import { join } from 'path'

async function testScraper() {
  console.log('='.repeat(80))
  console.log('uRAO Scraper Test')
  console.log('='.repeat(80))

  const parser = new VendorListingParser()
  const aggregator = new PriceAggregator()

  try {
    // Step 1: Fetch first page
    console.log('\n[1] Fetching first page from uRAO...')
    const url = 'https://uaro.net/cp/?module=merchant&action=vendors&p=1&price_order=asc'

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const html = await response.text()
    console.log(`✓ Fetched ${html.length} bytes`)

    // Save HTML for inspection
    const htmlPath = join(process.cwd(), 'test-page.html')
    writeFileSync(htmlPath, html, 'utf-8')
    console.log(`✓ Saved HTML to ${htmlPath}`)

    // Step 2: Parse listings
    console.log('\n[2] Parsing listings...')
    const listings = parser.parseListingsPage(html)
    console.log(`✓ Found ${listings.length} listings`)

    if (listings.length === 0) {
      console.warn('\n⚠ WARNING: No listings found!')
      console.warn('The HTML structure may be different than expected.')
      console.warn('Please inspect test-page.html and adjust the parser.')
      return
    }

    // Step 3: Show sample listings
    console.log('\n[3] Sample listings:')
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

    // Step 4: Test normalization
    console.log('\n[4] Testing item normalization...')
    const normalized = parser.normalizeItem(listings[0])
    console.log('First item normalized:')
    console.log(`  Item ID: ${normalized.item_id}`)
    console.log(`  Name: ${normalized.name}`)
    console.log(`  Refine: ${normalized.refineLevel}`)
    console.log(`  Cards: ${normalized.cards.join(', ') || 'None'}`)
    console.log(`  Normalized Key: ${normalized.normalizedKey}`)

    // Step 5: Test deduplication
    console.log('\n[5] Testing deduplication...')
    const grouped = aggregator.deduplicateListings(listings)
    console.log(`✓ Found ${grouped.size} unique items from ${listings.length} listings`)

    // Step 6: Test aggregation
    console.log('\n[6] Testing price aggregation...')
    const firstGroup = Array.from(grouped.values())[0]
    if (firstGroup) {
      const snapshot = aggregator.calculateSnapshot(firstGroup.listings)
      console.log(`Sample price snapshot for "${firstGroup.normalized.name}":`)
      console.log(`  Min Price: ${snapshot.minPrice.toLocaleString()} zeny`)
      console.log(`  Avg Price: ${snapshot.avgPrice.toLocaleString()} zeny`)
      console.log(`  Max Price: ${snapshot.maxPrice.toLocaleString()} zeny`)
      console.log(`  Sample Count: ${snapshot.sampleCount}`)
    }

    // Step 7: Detect total pages
    console.log('\n[7] Detecting total pages...')
    const totalPages = parser.detectTotalPages(html)
    console.log(`✓ Detected ${totalPages} total pages`)

    // Step 8: Summary stats
    console.log('\n[8] Summary Statistics:')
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
    console.log('1. Inspect test-page.html to verify HTML structure')
    console.log('2. If parser extracted data correctly, proceed with full scrape')
    console.log('3. If no data found, adjust parser selectors in lib/scraper/parser.ts')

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
testScraper()
