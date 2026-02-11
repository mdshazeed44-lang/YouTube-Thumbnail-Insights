-- Migration: Add pipeline columns to channels table and create pipeline_videos table
-- Run: sqlite3 data/outlier-scanner.db < server/migrations/add_pipeline_columns.sql

-- 1. Add pipeline columns to channels table
ALTER TABLE channels ADD COLUMN pipeline_status TEXT DEFAULT 'pending';
ALTER TABLE channels ADD COLUMN pipeline_source TEXT;
ALTER TABLE channels ADD COLUMN failure_reason TEXT;

-- 2. Create index on pipeline_status
CREATE INDEX IF NOT EXISTS idx_channels_pipeline_status ON channels(pipeline_status);

-- 3. Create pipeline_videos table for Stage 2 intermediate storage
CREATE TABLE IF NOT EXISTS pipeline_videos (
    video_id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    title TEXT NOT NULL,
    views INTEGER NOT NULL,
    published_at TEXT,
    duration_seconds INTEGER,
    thumbnail_url TEXT,
    is_english INTEGER DEFAULT 1,
    is_short INTEGER DEFAULT 0,
    fetched_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (channel_id) REFERENCES channels(id)
);

CREATE INDEX IF NOT EXISTS idx_pipeline_videos_channel ON pipeline_videos(channel_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_videos_fetched ON pipeline_videos(fetched_at);

-- 4. Migrate existing data
-- Channels with last_scanned_at NOT NULL → pipeline_status = 'ready'
-- Others → 'pending'
UPDATE channels SET pipeline_status = 'ready' WHERE last_scanned_at IS NOT NULL;
UPDATE channels SET pipeline_status = 'pending' WHERE last_scanned_at IS NULL;

-- Set pipeline_source for existing channels (we don't know the original source, so mark as 'legacy')
UPDATE channels SET pipeline_source = 'legacy' WHERE pipeline_source IS NULL;
