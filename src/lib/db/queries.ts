import { query, getClient } from './pool'
import type {
  Item,
  ItemWithPrice,
  PriceSnapshot,
  ScrapeRun,
  InviteCode,
  Session,
  PriceHistoryPoint,
} from './types'

// ============================================================================
// ITEMS
// ============================================================================

export async function upsertItem(data: {
  item_id: number
  name: string
  refine_level: number
  slots: number
  cards: string[]
  normalized_key: string
}): Promise<Item> {
  const cardsJson = data.cards.length > 0 ? JSON.stringify(data.cards) : null

  const result = await query(
    `
    INSERT INTO items (item_id, name, refine_level, slots, cards, normalized_key)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (normalized_key)
    DO UPDATE SET
      name = EXCLUDED.name,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
    `,
    [data.item_id, data.name, data.refine_level, data.slots, cardsJson, data.normalized_key]
  )

  return result.rows[0]
}

export async function getItems(params: {
  page: number
  limit: number
  search?: string
}): Promise<{ items: ItemWithPrice[]; total: number }> {
  const offset = (params.page - 1) * params.limit
  const searchPattern = params.search ? `%${params.search}%` : '%'

  const itemsResult = await query(
    `
    SELECT
      i.id, i.item_id, i.name, i.refine_level, i.slots, i.cards, i.normalized_key,
      i.created_at, i.updated_at,
      ps.min_price as current_min_price,
      ps.avg_price as current_avg_price,
      ps.snapshot_time as last_updated,
      ps.sample_count
    FROM items i
    LEFT JOIN LATERAL (
      SELECT min_price, avg_price, snapshot_time, sample_count
      FROM price_snapshots
      WHERE item_id = i.id
      ORDER BY snapshot_time DESC
      LIMIT 1
    ) ps ON true
    WHERE i.name ILIKE $1
    ORDER BY i.name
    LIMIT $2 OFFSET $3
    `,
    [searchPattern, params.limit, offset]
  )

  const countResult = await query(
    `SELECT COUNT(*) FROM items WHERE name ILIKE $1`,
    [searchPattern]
  )

  return {
    items: itemsResult.rows,
    total: parseInt(countResult.rows[0].count),
  }
}

export async function getItemById(id: number): Promise<ItemWithPrice | null> {
  const result = await query(
    `
    SELECT
      i.id, i.item_id, i.name, i.refine_level, i.slots, i.cards, i.normalized_key,
      i.created_at, i.updated_at,
      ps.min_price as current_min_price,
      ps.avg_price as current_avg_price,
      ps.snapshot_time as last_updated,
      ps.sample_count
    FROM items i
    LEFT JOIN LATERAL (
      SELECT min_price, avg_price, snapshot_time, sample_count
      FROM price_snapshots
      WHERE item_id = i.id
      ORDER BY snapshot_time DESC
      LIMIT 1
    ) ps ON true
    WHERE i.id = $1
    `,
    [id]
  )

  return result.rows[0] || null
}

// ============================================================================
// PRICE SNAPSHOTS
// ============================================================================

export async function createPriceSnapshot(data: {
  item_id: number
  snapshot_time: Date
  min_price: number
  avg_price: number
  max_price: number | null
  sample_count: number
}): Promise<PriceSnapshot> {
  const result = await query(
    `
    INSERT INTO price_snapshots (item_id, snapshot_time, min_price, avg_price, max_price, sample_count)
    VALUES ($1, DATE_TRUNC('hour', $2::TIMESTAMP), $3, $4, $5, $6)
    ON CONFLICT (item_id, snapshot_time)
    DO UPDATE SET
      min_price = LEAST(price_snapshots.min_price, EXCLUDED.min_price),
      avg_price = (price_snapshots.avg_price + EXCLUDED.avg_price) / 2,
      max_price = GREATEST(price_snapshots.max_price, EXCLUDED.max_price),
      sample_count = price_snapshots.sample_count + EXCLUDED.sample_count
    RETURNING *
    `,
    [data.item_id, data.snapshot_time, data.min_price, data.avg_price, data.max_price, data.sample_count]
  )

  return result.rows[0]
}

export async function getPriceHistory(
  itemId: number,
  days: number = 30
): Promise<PriceHistoryPoint[]> {
  const result = await query(
    `
    SELECT
      TO_CHAR(snapshot_time, 'YYYY-MM-DD HH24:00') as date,
      CAST(min_price AS BIGINT) as min_price,
      CAST(avg_price AS BIGINT) as avg_price,
      CAST(max_price AS BIGINT) as max_price,
      sample_count
    FROM price_snapshots
    WHERE item_id = $1
      AND snapshot_time >= NOW() - INTERVAL '1 day' * $2
    ORDER BY snapshot_time ASC
    `,
    [itemId, days]
  )

  return result.rows
}

// ============================================================================
// SCRAPE RUNS
// ============================================================================

export async function createScrapeRun(): Promise<number> {
  const result = await query(
    `
    INSERT INTO scrape_runs (started_at, status)
    VALUES (NOW(), 'running')
    RETURNING id
    `
  )

  return result.rows[0].id
}

export async function updateScrapeRun(
  id: number,
  data: {
    status: 'completed' | 'failed'
    pages_scraped?: number
    listings_found?: number
    items_updated?: number
    error_message?: string
  }
): Promise<void> {
  await query(
    `
    UPDATE scrape_runs
    SET
      completed_at = NOW(),
      status = $2,
      pages_scraped = COALESCE($3, pages_scraped),
      listings_found = COALESCE($4, listings_found),
      items_updated = COALESCE($5, items_updated),
      error_message = $6
    WHERE id = $1
    `,
    [
      id,
      data.status,
      data.pages_scraped,
      data.listings_found,
      data.items_updated,
      data.error_message,
    ]
  )
}

export async function hasScrapeRunning(): Promise<boolean> {
  const result = await query(
    `
    SELECT EXISTS(
      SELECT 1 FROM scrape_runs
      WHERE status = 'running'
      AND started_at > NOW() - INTERVAL '2 hours'
    ) as running
    `
  )

  return result.rows[0].running
}

export async function getRecentScrapeRuns(limit: number = 10): Promise<ScrapeRun[]> {
  const result = await query(
    `
    SELECT *
    FROM scrape_runs
    ORDER BY started_at DESC
    LIMIT $1
    `,
    [limit]
  )

  return result.rows
}

export async function getLatestScrapeRun(): Promise<ScrapeRun | null> {
  const result = await query(
    `
    SELECT *
    FROM scrape_runs
    ORDER BY started_at DESC
    LIMIT 1
    `
  )

  return result.rows[0] || null
}

// ============================================================================
// AUTHENTICATION - INVITE CODES
// ============================================================================

export async function getInviteCode(code: string): Promise<InviteCode | null> {
  const result = await query(
    `SELECT * FROM invite_codes WHERE code = $1`,
    [code]
  )

  return result.rows[0] || null
}

export async function incrementCodeUsage(codeId: number): Promise<void> {
  await query(
    `UPDATE invite_codes SET used_count = used_count + 1 WHERE id = $1`,
    [codeId]
  )
}

export async function createInviteCode(data: {
  code: string
  max_uses?: number
  expires_at?: Date
}): Promise<InviteCode> {
  const result = await query(
    `
    INSERT INTO invite_codes (code, max_uses, expires_at)
    VALUES ($1, $2, $3)
    RETURNING *
    `,
    [data.code, data.max_uses, data.expires_at]
  )

  return result.rows[0]
}

// ============================================================================
// AUTHENTICATION - SESSIONS
// ============================================================================

export async function createSession(data: {
  session_token: string
  invite_code_id: number
  expires_at: Date
}): Promise<Session> {
  const result = await query(
    `
    INSERT INTO sessions (session_token, invite_code_id, expires_at)
    VALUES ($1, $2, $3)
    RETURNING *
    `,
    [data.session_token, data.invite_code_id, data.expires_at]
  )

  return result.rows[0]
}

export async function getSession(token: string): Promise<Session | null> {
  const result = await query(
    `
    SELECT * FROM sessions
    WHERE session_token = $1
    AND expires_at > NOW()
    `,
    [token]
  )

  return result.rows[0] || null
}

export async function deleteSession(token: string): Promise<void> {
  await query(`DELETE FROM sessions WHERE session_token = $1`, [token])
}

export async function cleanupExpiredSessions(): Promise<void> {
  await query(`DELETE FROM sessions WHERE expires_at < NOW()`)
}

// ============================================================================
// STATISTICS
// ============================================================================

export async function getMarketStats(): Promise<{
  total_items: number
  lowest_price_item: ItemWithPrice | null
  latest_update: Date | null
  total_listings_last_scrape: number
}> {
  const totalItemsResult = await query(`SELECT COUNT(*) as count FROM items`)

  const lowestPriceResult = await query(
    `
    SELECT
      i.id, i.item_id, i.name, i.refine_level, i.slots, i.cards, i.normalized_key,
      i.created_at, i.updated_at,
      ps.min_price as current_min_price,
      ps.avg_price as current_avg_price,
      ps.snapshot_time as last_updated,
      ps.sample_count
    FROM items i
    INNER JOIN LATERAL (
      SELECT min_price, avg_price, snapshot_time, sample_count
      FROM price_snapshots
      WHERE item_id = i.id
      ORDER BY snapshot_time DESC
      LIMIT 1
    ) ps ON true
    ORDER BY CAST(ps.min_price AS BIGINT) ASC
    LIMIT 1
    `
  )

  const latestUpdateResult = await query(
    `SELECT MAX(snapshot_time) as latest FROM price_snapshots`
  )

  const latestScrapeResult = await query(
    `
    SELECT listings_found
    FROM scrape_runs
    WHERE status = 'completed'
    ORDER BY completed_at DESC
    LIMIT 1
    `
  )

  return {
    total_items: parseInt(totalItemsResult.rows[0].count),
    lowest_price_item: lowestPriceResult.rows[0] || null,
    latest_update: latestUpdateResult.rows[0].latest || null,
    total_listings_last_scrape: latestScrapeResult.rows[0]?.listings_found || 0,
  }
}
