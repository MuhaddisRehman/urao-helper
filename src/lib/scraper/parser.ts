import * as cheerio from 'cheerio'
import type { RawListing, NormalizedItem } from './types'

export class VendorListingParser {
  /**
   * Parse vendor listings from HTML page
   * NOTE: This parser may need adjustment based on actual HTML structure
   * from https://uaro.net/cp/?module=merchant&action=vendors
   */
  parseListingsPage(html: string): RawListing[] {
    const $ = cheerio.load(html)
    const listings: RawListing[] = []

    // Target the vendor listings table specifically
    // HTML structure: <table class="horizontal-table"><tbody><tr>...
    $('table.horizontal-table tbody tr').each((_, row) => {
      try {
        const $row = $(row)
        const cells = $row.find('td')

        // Expected 8 columns: Merchant, Shop, Position, Icon, Item, Amount, Price, Cards
        if (cells.length < 8) return

        // Parse each column based on actual HTML structure:
        // [0] Merchant name
        // [1] Shop name
        // [2] Location (map x y)
        // [3] Item icon (img tag)
        // [4] Item name with link (<a class="link-to-item">)
        // [5] Amount
        // [6] Price
        // [7] Cards
        const merchant = cells.eq(0).text().trim()
        const shopName = cells.eq(1).text().trim()
        const location = cells.eq(2).text().trim().replace(/\s+/g, ' ') // Clean up whitespace

        // Extract item name and ID from link
        const itemLink = cells.eq(4).find('a.link-to-item')
        const itemName = itemLink.text().trim()
        const itemHref = itemLink.attr('href') || ''
        const itemIdMatch = itemHref.match(/id=(\d+)/)
        const itemId = itemIdMatch ? parseInt(itemIdMatch[1]) : 0

        const amountText = cells.eq(5).text().trim()
        const priceText = cells.eq(6).text().trim()

        // Skip invalid rows
        if (!merchant || !itemName || !priceText || !itemId) return

        // Parse item name for refine level, cards, slots
        const { name, refineLevel, cards: itemCards, slots } = this.parseItemInfo(itemName)

        // Parse cards from Cards column
        const cardsColumn = cells.eq(7)
        const cardsList: string[] = []

        // Check if cards are listed or "None"
        if (!cardsColumn.find('.not-applicable').length) {
          // Cards exist - extract from list items
          cardsColumn.find('li').each((_, li) => {
            const cardName = $(li).text().trim()
            if (cardName) cardsList.push(cardName)
          })
        }

        // Merge cards from item name and cards column, sort for normalization
        const allCards = [...itemCards, ...cardsList]
          .filter((c, i, arr) => arr.indexOf(c) === i) // Remove duplicates
          .sort()

        // Parse amount and price
        const amount = parseInt(amountText.replace(/[^0-9]/g, '')) || 1
        const price = parseInt(priceText.replace(/[^0-9]/g, ''))

        if (isNaN(price) || price <= 0) return

        listings.push({
          merchant,
          shopName,
          location,
          itemId,
          itemName: name,
          refineLevel,
          cards: allCards,
          slots,
          amount,
          price,
        })
      } catch (error) {
        console.error('Error parsing row:', error)
      }
    })

    return listings
  }

  /**
   * Parse item information to extract name, refine level, cards
   * Examples:
   * - "+7 Excalibur [1]" -> name: Excalibur, refine: 7, slots: 1
   * - "Valkyrie Helm [1] (Card1, Card2)" -> name: Valkyrie Helm, cards: [Card1, Card2]
   */
  private parseItemInfo(itemInfo: string): {
    name: string
    refineLevel: number
    cards: string[]
    slots: number
  } {
    let name = itemInfo
    let refineLevel = 0
    let cards: string[] = []
    let slots = 0

    // Extract refine level (e.g., "+7", "+10")
    const refineMatch = itemInfo.match(/\+(\d+)\s+/)
    if (refineMatch) {
      refineLevel = parseInt(refineMatch[1])
      name = name.replace(/\+\d+\s+/, '')
    }

    // Extract cards (e.g., "(Card1, Card2)")
    const cardsMatch = itemInfo.match(/\(([^)]+)\)/)
    if (cardsMatch) {
      cards = cardsMatch[1]
        .split(',')
        .map((c) => c.trim())
        .filter((c) => c.length > 0)
        .sort() // Sort alphabetically for normalization
      name = name.replace(/\([^)]+\)/, '').trim()
    }

    // Extract slots (e.g., "[1]", "[2]")
    const slotsMatch = itemInfo.match(/\[(\d+)\]/)
    if (slotsMatch) {
      slots = parseInt(slotsMatch[1])
      name = name.replace(/\[\d+\]/, '').trim()
    }

    return { name, refineLevel, cards, slots }
  }

  /**
   * Normalize item to canonical form for deduplication
   * Format: {itemId}_{refine}_{cards_sorted}
   */
  normalizeItem(listing: RawListing): NormalizedItem {
    // Use item ID extracted from vendor page link
    const item_id = listing.itemId

    // Sort cards alphabetically for consistent normalization
    const sortedCards = [...listing.cards].sort()

    // Generate normalized key
    const cardsStr = sortedCards.length > 0 ? sortedCards.join(',') : ''
    const normalizedKey = `${item_id}_${listing.refineLevel}_${cardsStr}`

    return {
      item_id,
      name: listing.itemName,
      refineLevel: listing.refineLevel,
      slots: listing.slots,
      cards: sortedCards,
      normalizedKey,
    }
  }

  /**
   * Extract item ID from item name
   * This is a placeholder - you may need to:
   * 1. Parse from data attributes in HTML
   * 2. Fetch from a separate API endpoint
   * 3. Maintain a lookup table
   * 4. Use a hash function as fallback
   */
  private extractItemId(itemName: string): number {
    // Option 1: If HTML has data-item-id attribute, extract from there
    // Option 2: Use a simple hash as fallback (not ideal but works)
    let hash = 0
    for (let i = 0; i < itemName.length; i++) {
      const char = itemName.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash)
  }

  /**
   * Detect total pages from pagination HTML
   */
  detectTotalPages(html: string): number {
    const $ = cheerio.load(html)

    // Look for pagination links
    // Adjust selector based on actual HTML structure
    const paginationLinks = $('a[href*="&p="]')
    let maxPage = 1

    paginationLinks.each((_, link) => {
      const href = $(link).attr('href')
      if (!href) return

      const pageMatch = href.match(/[?&]p=(\d+)/)
      if (pageMatch) {
        const page = parseInt(pageMatch[1])
        if (page > maxPage) maxPage = page
      }
    })

    // Also check for "last page" text
    const lastPageText = $('.pagination .last, .pagination-last').text()
    const lastPageMatch = lastPageText.match(/(\d+)/)
    if (lastPageMatch) {
      const page = parseInt(lastPageMatch[1])
      if (page > maxPage) maxPage = page
    }

    return maxPage
  }
}
