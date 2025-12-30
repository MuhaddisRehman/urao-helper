import type { RawListing, NormalizedItem, PriceSnapshot } from './types'
import { VendorListingParser } from './parser'

export class PriceAggregator {
  private parser: VendorListingParser

  constructor() {
    this.parser = new VendorListingParser()
  }

  /**
   * Deduplicate listings by normalized item key
   * Groups listings by canonical item representation
   */
  deduplicateListings(
    listings: RawListing[]
  ): Map<string, { normalized: NormalizedItem; listings: RawListing[] }> {
    const groupedListings = new Map<
      string,
      { normalized: NormalizedItem; listings: RawListing[] }
    >()

    for (const listing of listings) {
      const normalized = this.parser.normalizeItem(listing)
      const key = normalized.normalizedKey

      if (!groupedListings.has(key)) {
        groupedListings.set(key, {
          normalized,
          listings: [],
        })
      }

      groupedListings.get(key)!.listings.push(listing)
    }

    return groupedListings
  }

  /**
   * Calculate price snapshot from listings
   */
  calculateSnapshot(listings: RawListing[]): PriceSnapshot {
    if (listings.length === 0) {
      throw new Error('Cannot calculate snapshot from empty listings')
    }

    const prices = listings.map((l) => l.price)

    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)
    const avgPrice = Math.floor(prices.reduce((sum, p) => sum + p, 0) / prices.length)

    return {
      minPrice,
      avgPrice,
      maxPrice,
      sampleCount: listings.length,
    }
  }

  /**
   * Get summary statistics for the scraped data
   */
  getSummaryStats(listings: RawListing[]): {
    totalListings: number
    uniqueItems: number
    uniqueMerchants: number
    priceRange: { min: number; max: number }
  } {
    const uniqueItems = new Set<string>()
    const uniqueMerchants = new Set<string>()
    let minPrice = Infinity
    let maxPrice = -Infinity

    for (const listing of listings) {
      const normalized = this.parser.normalizeItem(listing)
      uniqueItems.add(normalized.normalizedKey)
      uniqueMerchants.add(listing.merchant)

      if (listing.price < minPrice) minPrice = listing.price
      if (listing.price > maxPrice) maxPrice = listing.price
    }

    return {
      totalListings: listings.length,
      uniqueItems: uniqueItems.size,
      uniqueMerchants: uniqueMerchants.size,
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice === -Infinity ? 0 : maxPrice,
      },
    }
  }
}
