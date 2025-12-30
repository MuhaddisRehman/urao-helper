import { VendorCrawler } from './crawler'
import { PriceAggregator } from './aggregator'
import { UaroAuth } from './uaro-auth'
import type { ScraperOptions } from './types'
import * as db from '../db/queries'

export class ScraperPipeline {
  private crawler: VendorCrawler
  private aggregator: PriceAggregator
  private auth: UaroAuth | null = null
  private isRunning = false

  constructor(rateLimitMs?: number) {
    // Initialize auth if credentials are provided
    const username = process.env.UARO_USERNAME
    const password = process.env.UARO_PASSWORD
    const baseUrl = process.env.UARO_BASE_URL || 'https://uaro.net'

    if (username && password) {
      this.auth = new UaroAuth({ username, password, baseUrl })
      this.crawler = new VendorCrawler(rateLimitMs, this.auth)
    } else {
      console.warn('⚠ uARO credentials not found in environment variables')
      console.warn('  Set UARO_USERNAME and UARO_PASSWORD to enable authenticated scraping')
      this.crawler = new VendorCrawler(rateLimitMs)
    }

    this.aggregator = new PriceAggregator()
  }

  async run(options: ScraperOptions = {}): Promise<void> {
    if (this.isRunning) {
      throw new Error('Scraper is already running')
    }

    this.isRunning = true
    let runId: number | null = null

    try {
      // Create scrape run record
      runId = await db.createScrapeRun()
      console.log(`Started scrape run #${runId}`)

      // Set up progress callback
      let lastProgress = Date.now()
      this.crawler.setProgressCallback((progress) => {
        const now = Date.now()
        // Log progress every 10 seconds
        if (now - lastProgress > 10000) {
          console.log(
            `Progress: ${progress.currentPage}/${progress.totalPages} pages, ${progress.listingsFound} listings found`
          )
          lastProgress = now
        }
      })

      // Step 1: Scrape all pages
      console.log('Step 1: Scraping vendor pages...')
      const listings = await this.crawler.scrapeAllPages(options)

      if (listings.length === 0) {
        throw new Error('No listings found during scrape')
      }

      console.log(`Step 1 complete: ${listings.length} listings scraped`)

      // Step 2: Deduplicate by normalized key
      console.log('Step 2: Deduplicating listings...')
      const groupedListings = this.aggregator.deduplicateListings(listings)

      console.log(`Step 2 complete: ${groupedListings.size} unique items found`)

      // Step 3: Process each unique item
      console.log('Step 3: Processing items and creating snapshots...')
      let itemsUpdated = 0

      for (const [normalizedKey, { normalized, listings: itemListings }] of groupedListings) {
        try {
          // Upsert item
          const item = await db.upsertItem({
            item_id: normalized.item_id,
            name: normalized.name,
            refine_level: normalized.refineLevel,
            slots: normalized.slots,
            cards: normalized.cards,
            normalized_key: normalized.normalizedKey,
          })

          // Calculate price snapshot
          const snapshot = this.aggregator.calculateSnapshot(itemListings)

          // Save snapshot
          await db.createPriceSnapshot({
            item_id: item.id,
            snapshot_time: new Date(),
            min_price: snapshot.minPrice,
            avg_price: snapshot.avgPrice,
            max_price: snapshot.maxPrice,
            sample_count: snapshot.sampleCount,
          })

          itemsUpdated++

          if (itemsUpdated % 100 === 0) {
            console.log(`Processed ${itemsUpdated}/${groupedListings.size} items...`)
          }
        } catch (error) {
          console.error(`Error processing item ${normalizedKey}:`, error)
          // Continue with next item rather than failing entire scrape
        }
      }

      console.log(`Step 3 complete: ${itemsUpdated} items updated`)

      // Step 4: Get summary stats
      const stats = this.aggregator.getSummaryStats(listings)
      console.log('Scrape Summary:', {
        totalListings: stats.totalListings,
        uniqueItems: stats.uniqueItems,
        uniqueMerchants: stats.uniqueMerchants,
        priceRange: stats.priceRange,
        itemsUpdated,
      })

      // Update scrape run as completed
      await db.updateScrapeRun(runId, {
        status: 'completed',
        pages_scraped: options.maxPages || 600,
        listings_found: listings.length,
        items_updated: itemsUpdated,
      })

      console.log(`Scrape run #${runId} completed successfully`)
    } catch (error) {
      console.error('Scrape failed:', error)

      if (runId) {
        await db.updateScrapeRun(runId, {
          status: 'failed',
          error_message: error instanceof Error ? error.message : String(error),
        })
      }

      throw error
    } finally {
      this.isRunning = false
    }
  }

  getIsRunning(): boolean {
    return this.isRunning
  }
}

// Export singleton instance
export const scraper = new ScraperPipeline(
  parseInt(process.env.SCRAPER_RATE_LIMIT_MS || '2000')
)
