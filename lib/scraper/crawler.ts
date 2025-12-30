import { RateLimiter } from './rate-limiter'
import { VendorListingParser } from './parser'
import { UaroAuth } from './uaro-auth'
import type { RawListing, ScraperOptions, ScraperProgress } from './types'

export class VendorCrawler {
  private baseUrl = 'https://uaro.net/cp/?module=merchant&action=vendors'
  private rateLimiter: RateLimiter
  private parser: VendorListingParser
  private auth: UaroAuth | null = null
  private onProgress?: (progress: ScraperProgress) => void

  constructor(rateLimitMs: number = 2000, auth?: UaroAuth) {
    this.rateLimiter = new RateLimiter(rateLimitMs)
    this.parser = new VendorListingParser()
    this.auth = auth || null
  }

  setProgressCallback(callback: (progress: ScraperProgress) => void) {
    this.onProgress = callback
  }

  async scrapeAllPages(options: ScraperOptions = {}): Promise<RawListing[]> {
    const { maxPages = 600, startPage = 1, priceOrder = 'asc' } = options

    console.log('Starting scrape...')

    // First, detect total pages
    let totalPages = maxPages
    try {
      await this.rateLimiter.throttle()
      const firstPageHtml = await this.fetchPage(1, priceOrder)
      const detected = this.parser.detectTotalPages(firstPageHtml)
      if (detected > 0) {
        totalPages = Math.min(detected, maxPages)
      }
      console.log(`Detected ${totalPages} pages to scrape`)
    } catch (error) {
      console.error('Failed to detect total pages, using default:', error)
    }

    const allListings: RawListing[] = []
    const seenListings = new Set<string>()

    for (let page = startPage; page <= totalPages; page++) {
      try {
        await this.rateLimiter.throttle()

        console.log(`Scraping page ${page}/${totalPages}...`)

        const html = await this.fetchPage(page, priceOrder)
        const listings = this.parser.parseListingsPage(html)

        // Deduplicate listings within the scrape
        let newListings = 0
        for (const listing of listings) {
          const key = `${listing.itemName}_${listing.merchant}_${listing.price}`
          if (!seenListings.has(key)) {
            seenListings.add(key)
            allListings.push(listing)
            newListings++
          }
        }

        if (this.onProgress) {
          this.onProgress({
            currentPage: page,
            totalPages,
            listingsFound: allListings.length,
            itemsProcessed: seenListings.size,
          })
        }

        console.log(
          `Page ${page}: Found ${listings.length} listings (${newListings} new, ${allListings.length} total)`
        )

        // If no listings found on this page, we might have reached the end
        if (listings.length === 0 && page > 1) {
          console.log('No listings found on this page, stopping early')
          break
        }
      } catch (error) {
        console.error(`Error scraping page ${page}:`, error)

        // Try to continue with next page rather than failing entire scrape
        if (page < totalPages) {
          console.log('Continuing to next page...')
          continue
        }
      }
    }

    console.log(`Scrape complete: ${allListings.length} total listings found`)
    return allListings
  }

  private async fetchPage(page: number, order: 'asc' | 'desc'): Promise<string> {
    const url = `${this.baseUrl}&p=${page}&price_order=${order}`

    return await this.rateLimiter.withRetry(async () => {
      let response: Response

      if (this.auth) {
        // Use authenticated fetch
        response = await this.auth.fetch(url)
      } else {
        // Fallback to unauthenticated fetch
        response = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            Accept:
              'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Cache-Control': 'no-cache',
            Pragma: 'no-cache',
          },
        })
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return await response.text()
    })
  }
}
