export interface RawListing {
  merchant: string
  shopName: string
  location: string
  itemId: number // Item ID extracted from vendor page link
  itemName: string
  refineLevel: number
  cards: string[]
  slots: number
  amount: number
  price: number
}

export interface NormalizedItem {
  item_id: number
  name: string
  refineLevel: number
  slots: number
  cards: string[]
  normalizedKey: string
}

export interface PriceSnapshot {
  minPrice: number
  avgPrice: number
  maxPrice: number
  sampleCount: number
}

export interface ScraperOptions {
  maxPages?: number
  startPage?: number
  priceOrder?: 'asc' | 'desc'
}

export interface ScraperProgress {
  currentPage: number
  totalPages: number
  listingsFound: number
  itemsProcessed: number
}
