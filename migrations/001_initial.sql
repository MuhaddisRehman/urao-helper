-- uRAO Market Price Logger - Initial Schema Migration
-- Created: 2025-12-30

-- Items table: Canonical normalized item definitions
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  refine_level INTEGER DEFAULT 0,
  slots INTEGER DEFAULT 0,
  cards TEXT,
  normalized_key VARCHAR(500) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_items_item_id ON items(item_id);
CREATE INDEX IF NOT EXISTS idx_items_name ON items(name);
CREATE INDEX IF NOT EXISTS idx_items_normalized_key ON items(normalized_key);

-- Price snapshots table: Aggregated hourly price data
CREATE TABLE IF NOT EXISTS price_snapshots (
  id SERIAL PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  snapshot_time TIMESTAMP NOT NULL,
  min_price BIGINT NOT NULL,
  avg_price BIGINT NOT NULL,
  max_price BIGINT,
  sample_count INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (item_id, snapshot_time)
);

CREATE INDEX IF NOT EXISTS idx_price_snapshots_item_snapshot ON price_snapshots(item_id, snapshot_time DESC);
CREATE INDEX IF NOT EXISTS idx_price_snapshots_snapshot_time ON price_snapshots(snapshot_time DESC);

-- Scrape runs table: Track scraper execution history
CREATE TABLE IF NOT EXISTS scrape_runs (
  id SERIAL PRIMARY KEY,
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  status VARCHAR(50) NOT NULL,
  pages_scraped INTEGER DEFAULT 0,
  listings_found INTEGER DEFAULT 0,
  items_updated INTEGER DEFAULT 0,
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_scrape_runs_started_at ON scrape_runs(started_at DESC);

-- Invite codes table: Simple authentication
CREATE TABLE IF NOT EXISTS invite_codes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  used_count INTEGER DEFAULT 0,
  max_uses INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_invite_codes_code ON invite_codes(code);

-- Sessions table: Track authenticated users
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  invite_code_id INTEGER REFERENCES invite_codes(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_session_token ON sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- Insert initial invite code for first-time access
INSERT INTO invite_codes (code, is_active, max_uses, expires_at)
VALUES ('INITIAL-ACCESS-2024', true, null, null)
ON CONFLICT (code) DO NOTHING;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at on items
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
