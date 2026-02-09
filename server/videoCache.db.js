/**
 * Video Cache Database — SQLite schema and accessors for cached video data.
 * 
 * Uses the same better-sqlite3 driver as outlierStore.js.
 * Stores in data/video-cache.db (separate from outlier-scanner.db).
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'video-cache.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ============================================
// Schema
// ============================================

db.exec(`
  CREATE TABLE IF NOT EXISTS video_cache (
    video_id        TEXT PRIMARY KEY,
    channel_id      TEXT NOT NULL,
    title           TEXT,
    views           INTEGER,
    duration_seconds INTEGER,
    published_at    TEXT,
    is_short        INTEGER DEFAULT 0,
    thumbnail_url   TEXT,
    first_seen      TEXT DEFAULT CURRENT_TIMESTAMP,
    last_updated    TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_video_cache_channel_id ON video_cache(channel_id);
  CREATE INDEX IF NOT EXISTS idx_video_cache_is_short ON video_cache(is_short);
  CREATE INDEX IF NOT EXISTS idx_video_cache_last_updated ON video_cache(last_updated);
`);

// ============================================
// Prepared Statements
// ============================================

const upsertVideo = db.prepare(`
  INSERT INTO video_cache (video_id, channel_id, title, views, duration_seconds, published_at, is_short, thumbnail_url, first_seen, last_updated)
  VALUES (@video_id, @channel_id, @title, @views, @duration_seconds, @published_at, @is_short, @thumbnail_url, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT(video_id) DO UPDATE SET
    title = @title,
    views = @views,
    duration_seconds = @duration_seconds,
    published_at = @published_at,
    is_short = @is_short,
    thumbnail_url = @thumbnail_url,
    last_updated = CURRENT_TIMESTAMP
`);

const getVideosByChannel = db.prepare(`
  SELECT * FROM video_cache
  WHERE channel_id = ? AND is_short = 0
  ORDER BY published_at DESC
`);

const getAllVideosByChannel = db.prepare(`
  SELECT * FROM video_cache
  WHERE channel_id = ?
  ORDER BY published_at DESC
`);

const getVideo = db.prepare(`
  SELECT * FROM video_cache WHERE video_id = ?
`);

const getChannelCount = db.prepare(`
  SELECT COUNT(DISTINCT channel_id) as count FROM video_cache
`);

const getTotalVideos = db.prepare(`
  SELECT COUNT(*) as count FROM video_cache
`);

const getShortsCount = db.prepare(`
  SELECT COUNT(*) as count FROM video_cache WHERE is_short = 1
`);

const getDateRange = db.prepare(`
  SELECT MIN(published_at) as oldest, MAX(published_at) as newest FROM video_cache
`);

// Bulk upsert wrapped in transaction
const upsertMany = db.transaction((videos) => {
  for (const v of videos) {
    upsertVideo.run(v);
  }
});

// ============================================
// Exports
// ============================================

module.exports = {
  db,
  upsertVideo,
  upsertMany,
  getVideosByChannel,
  getAllVideosByChannel,
  getVideo,
  getChannelCount,
  getTotalVideos,
  getShortsCount,
  getDateRange,
};
