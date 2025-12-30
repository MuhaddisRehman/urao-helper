export interface Item {
  id: number
  item_id: number
  name: string
  refine_level: number
  slots: number
  cards: string | null
  normalized_key: string
  created_at: Date
  updated_at: Date
}

export interface PriceSnapshot {
  id: number
  item_id: number
  snapshot_time: Date
  min_price: string
  avg_price: string
  max_price: string | null
  sample_count: number
  created_at: Date
}

export interface ScrapeRun {
  id: number
  started_at: Date
  completed_at: Date | null
  status: 'running' | 'completed' | 'failed'
  pages_scraped: number
  listings_found: number
  items_updated: number
  error_message: string | null
}

export interface InviteCode {
  id: number
  code: string
  is_active: boolean
  used_count: number
  max_uses: number | null
  created_at: Date
  expires_at: Date | null
}

export interface Session {
  id: number
  session_token: string
  invite_code_id: number | null
  created_at: Date
  expires_at: Date
}

export interface ItemWithPrice extends Item {
  current_min_price: string | null
  current_avg_price: string | null
  last_updated: Date | null
  sample_count: number | null
}

export interface PriceHistoryPoint {
  date: string
  min_price: number
  avg_price: number
  max_price: number | null
  sample_count: number
}
