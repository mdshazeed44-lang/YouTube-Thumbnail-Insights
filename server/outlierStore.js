/**
 * Outlier Store — SQLite-backed persistent storage for outlier scanner results.
 * 
 * Stores:
 * - Niche channel seed lists
 * - Scanned outlier videos with multiplier tiers
 * - Detected title patterns
 * - Cross-niche pattern matches
 * - Scan run metadata
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// ============================================
// Database Initialization
// ============================================

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read/write performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  -- Niche definitions
  CREATE TABLE IF NOT EXISTS niches (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    youtube_category_ids TEXT,  -- comma-separated YouTube category IDs
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Channels we monitor
  CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,         -- YouTube channel ID (UC...)
    name TEXT NOT NULL,
    niche_id TEXT NOT NULL,
    subscriber_count INTEGER,
    avg_weekly_uploads REAL,
    last_scanned_at TEXT,
    median_views INTEGER,        -- last calculated median
    total_videos_scanned INTEGER,
    is_active INTEGER DEFAULT 1, -- 0 = paused/removed
    added_at TEXT DEFAULT (datetime('now')),
    notes TEXT,
    detected_niche TEXT,         -- auto-detected niche
    niche_confidence TEXT DEFAULT 'low', -- detection confidence (low/medium/high)
    formulas_last_computed TEXT, -- last time formula detection ran for this channel
    FOREIGN KEY (niche_id) REFERENCES niches(id)
  );

  -- Outlier videos found during scans
  CREATE TABLE IF NOT EXISTS outliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    niche_id TEXT NOT NULL,
    title TEXT NOT NULL,
    views INTEGER NOT NULL,
    channel_median INTEGER NOT NULL,
    multiplier REAL NOT NULL,
    tier TEXT NOT NULL,           -- 'notable', 'strong', 'viral'
    recency_weight REAL DEFAULT 1.0,
    weighted_multiplier REAL,
    published_at TEXT,
    thumbnail_url TEXT,
    duration_seconds INTEGER,
    like_count INTEGER,
    comment_count INTEGER,
    detected_patterns TEXT,       -- UNUSED: patterns are computed at query time by formulaDetector.detectFormulas(), not stored per-outlier
    is_series INTEGER DEFAULT 0,
    first_seen_at TEXT DEFAULT (datetime('now')),
    last_seen_at TEXT DEFAULT (datetime('now')),
    scan_run_id TEXT,
    UNIQUE(video_id)
  );

  -- Detected title patterns
  CREATE TABLE IF NOT EXISTS patterns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pattern_type TEXT NOT NULL,   -- 'opening', 'numberFormat', 'emotionalHook', 'bracket', 'structure'
    pattern_value TEXT NOT NULL,  -- e.g. "I tried", "[N] things", "the truth about"
    first_seen_at TEXT DEFAULT (datetime('now')),
    last_seen_at TEXT DEFAULT (datetime('now')),
    total_occurrences INTEGER DEFAULT 1,
    avg_multiplier REAL,
    niches_seen_in TEXT,          -- JSON array of niche IDs
    is_cross_niche INTEGER DEFAULT 0,  -- true if seen in 2+ niches
    velocity_7d INTEGER DEFAULT 0,     -- occurrences in last 7 days
    velocity_30d INTEGER DEFAULT 0,    -- occurrences in last 30 days
    status TEXT DEFAULT 'active',      -- 'rising', 'active', 'saturated', 'declining'
    UNIQUE(pattern_type, pattern_value)
  );

  -- Cross-niche pattern matches (the "gold" — same pattern working in multiple niches)
  CREATE TABLE IF NOT EXISTS cross_niche_patterns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pattern_id INTEGER NOT NULL,
    outlier_ids TEXT NOT NULL,     -- JSON array of outlier IDs
    niches TEXT NOT NULL,          -- JSON array of niche IDs where it appeared
    niche_count INTEGER NOT NULL,
    avg_multiplier REAL,
    detected_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (pattern_id) REFERENCES patterns(id)
  );

  -- Scan run log
  CREATE TABLE IF NOT EXISTS scan_runs (
    id TEXT PRIMARY KEY,           -- UUID
    niche_id TEXT,
    started_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT,
    channels_scanned INTEGER DEFAULT 0,
    outliers_found INTEGER DEFAULT 0,
    new_outliers INTEGER DEFAULT 0,
    errors INTEGER DEFAULT 0,
    quota_used INTEGER DEFAULT 0,
    status TEXT DEFAULT 'running', -- 'running', 'completed', 'failed', 'partial'
    error_log TEXT,
    FOREIGN KEY (niche_id) REFERENCES niches(id)
  );

  -- Scanner presets (saved scan configurations)
  CREATE TABLE IF NOT EXISTS scan_presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    niche TEXT,
    channel_ids TEXT,              -- JSON array of channel IDs
    channel_names TEXT,            -- JSON array of channel names (for display)
    created_at TEXT DEFAULT (datetime('now')),
    last_used_at TEXT
  );

  -- Channel rejections (quality gate logging)
  CREATE TABLE IF NOT EXISTS channel_rejections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id TEXT NOT NULL,
    channel_name TEXT,
    reason TEXT NOT NULL,
    details TEXT,
    rejected_at TEXT DEFAULT (datetime('now'))
  );

  -- Formula detection cache (per-channel formula results)
  CREATE TABLE IF NOT EXISTS formula_cache (
    channel_id TEXT PRIMARY KEY,
    formula_data TEXT,
    computed_at TEXT DEFAULT (datetime('now')),
    outlier_count_at_compute INTEGER
  );

  -- Indexes for fast queries
  CREATE INDEX IF NOT EXISTS idx_outliers_niche ON outliers(niche_id);
  CREATE INDEX IF NOT EXISTS idx_outliers_tier ON outliers(tier);
  CREATE INDEX IF NOT EXISTS idx_outliers_multiplier ON outliers(multiplier DESC);
  CREATE INDEX IF NOT EXISTS idx_outliers_published ON outliers(published_at DESC);
  CREATE INDEX IF NOT EXISTS idx_outliers_first_seen ON outliers(first_seen_at DESC);
  CREATE INDEX IF NOT EXISTS idx_outliers_channel ON outliers(channel_id);
  CREATE INDEX IF NOT EXISTS idx_outliers_views ON outliers(views);
  CREATE INDEX IF NOT EXISTS idx_outliers_video_id ON outliers(video_id);
  CREATE INDEX IF NOT EXISTS idx_outliers_title ON outliers(title);
  CREATE INDEX IF NOT EXISTS idx_patterns_cross_niche ON patterns(is_cross_niche);
  CREATE INDEX IF NOT EXISTS idx_patterns_status ON patterns(status);
  CREATE INDEX IF NOT EXISTS idx_channels_niche ON channels(niche_id);
  CREATE INDEX IF NOT EXISTS idx_channels_active ON channels(is_active);
  CREATE INDEX IF NOT EXISTS idx_channels_subscriber_count ON channels(subscriber_count);
  CREATE INDEX IF NOT EXISTS idx_channels_last_scanned_at ON channels(last_scanned_at);
  CREATE INDEX IF NOT EXISTS idx_rejections_channel ON channel_rejections(channel_id);
`);

// ============================================
// Multiplier Tier Classification
// ============================================

function classifyTier(multiplier) {
  if (multiplier >= 10) return 'viral';
  if (multiplier >= 5) return 'strong';
  if (multiplier >= 3) return 'notable';
  return null; // Below threshold, don't store
}

// ============================================
// Prepared Statements (for performance)
// ============================================

const stmts = {
  // Niche operations
  upsertNiche: db.prepare(`
    INSERT INTO niches (id, label, youtube_category_ids) VALUES (@id, @label, @youtube_category_ids)
    ON CONFLICT(id) DO UPDATE SET label=@label, youtube_category_ids=@youtube_category_ids
  `),

  // Channel operations
  upsertChannel: db.prepare(`
    INSERT INTO channels (id, name, niche_id, subscriber_count, notes)
    VALUES (@id, @name, @niche_id, @subscriber_count, @notes)
    ON CONFLICT(id) DO UPDATE SET
      name=@name, subscriber_count=@subscriber_count, notes=@notes
  `),

  getChannelsByNiche: db.prepare(`
    SELECT * FROM channels WHERE niche_id = ? AND is_active = 1 ORDER BY name
  `),

  getAllActiveChannels: db.prepare(`
    SELECT * FROM channels WHERE is_active = 1 ORDER BY niche_id, name
  `),

  updateChannelScan: db.prepare(`
    UPDATE channels SET last_scanned_at = datetime('now'), median_views = @median_views,
    total_videos_scanned = @total_videos_scanned WHERE id = @id
  `),

  // Outlier operations
  upsertOutlier: db.prepare(`
    INSERT INTO outliers (
      video_id, channel_id, niche_id, title, views, channel_median,
      multiplier, tier, recency_weight, weighted_multiplier,
      published_at, thumbnail_url, duration_seconds, like_count, comment_count,
      detected_patterns, is_series, scan_run_id
    ) VALUES (
      @video_id, @channel_id, @niche_id, @title, @views, @channel_median,
      @multiplier, @tier, @recency_weight, @weighted_multiplier,
      @published_at, @thumbnail_url, @duration_seconds, @like_count, @comment_count,
      @detected_patterns, @is_series, @scan_run_id
    )
    ON CONFLICT(video_id) DO UPDATE SET
      views=@views, multiplier=@multiplier, tier=@tier,
      recency_weight=@recency_weight, weighted_multiplier=@weighted_multiplier,
      last_seen_at=datetime('now'), detected_patterns=@detected_patterns
  `),

  getRecentOutliers: db.prepare(`
    SELECT o.*, c.name as channel_name
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE o.first_seen_at >= datetime('now', @since)
    ORDER BY o.weighted_multiplier DESC
    LIMIT @limit
  `),

  getOutliersByNiche: db.prepare(`
    SELECT o.*, c.name as channel_name
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE o.niche_id = @niche_id
    ORDER BY o.weighted_multiplier DESC
    LIMIT @limit
  `),

  getOutliersByTier: db.prepare(`
    SELECT o.*, c.name as channel_name
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE o.tier = @tier
    AND o.first_seen_at >= datetime('now', @since)
    ORDER BY o.weighted_multiplier DESC
    LIMIT @limit
  `),

  getTopOutliers: db.prepare(`
    SELECT o.*, c.name as channel_name
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    WHERE o.first_seen_at >= datetime('now', @since)
    ORDER BY o.multiplier DESC
    LIMIT @limit
  `),

  countOutliers: db.prepare(`
    SELECT COUNT(*) as count FROM outliers
  `),

  countOutliersSince: db.prepare(`
    SELECT COUNT(*) as count FROM outliers WHERE first_seen_at >= datetime('now', ?)
  `),

  // Pattern operations
  upsertPattern: db.prepare(`
    INSERT INTO patterns (pattern_type, pattern_value, avg_multiplier, niches_seen_in, velocity_7d, velocity_30d)
    VALUES (@pattern_type, @pattern_value, @avg_multiplier, @niches_seen_in, @velocity_7d, @velocity_30d)
    ON CONFLICT(pattern_type, pattern_value) DO UPDATE SET
      last_seen_at=datetime('now'),
      total_occurrences=total_occurrences + 1,
      avg_multiplier=@avg_multiplier,
      niches_seen_in=@niches_seen_in,
      is_cross_niche=CASE WHEN json_array_length(@niches_seen_in) >= 2 THEN 1 ELSE 0 END,
      velocity_7d=@velocity_7d,
      velocity_30d=@velocity_30d
  `),

  getCrossNichePatterns: db.prepare(`
    SELECT * FROM patterns WHERE is_cross_niche = 1 ORDER BY avg_multiplier DESC LIMIT ?
  `),

  getRisingPatterns: db.prepare(`
    SELECT * FROM patterns WHERE velocity_7d > velocity_30d / 4 ORDER BY velocity_7d DESC LIMIT ?
  `),

  // Scan run operations
  insertScanRun: db.prepare(`
    INSERT INTO scan_runs (id, niche_id) VALUES (@id, @niche_id)
  `),

  completeScanRun: db.prepare(`
    UPDATE scan_runs SET
      completed_at=datetime('now'),
      channels_scanned=@channels_scanned,
      outliers_found=@outliers_found,
      new_outliers=@new_outliers,
      errors=@errors,
      quota_used=@quota_used,
      status=@status,
      error_log=@error_log
    WHERE id=@id
  `),

  getRecentScanRuns: db.prepare(`
    SELECT * FROM scan_runs ORDER BY started_at DESC LIMIT ?
  `),

  // Channel rejection logging
  logChannelRejection: db.prepare(`
    INSERT INTO channel_rejections (channel_id, channel_name, reason, details)
    VALUES (@channel_id, @channel_name, @reason, @details)
  `),

  getChannelRejections: db.prepare(`
    SELECT * FROM channel_rejections ORDER BY rejected_at DESC LIMIT ?
  `),
};

// ============================================
// Public API
// ============================================

/**
 * Seed a niche definition
 */
function seedNiche(id, label, categoryIds = []) {
  stmts.upsertNiche.run({
    id,
    label,
    youtube_category_ids: categoryIds.join(','),
  });
}

/**
 * Add or update a channel in a niche
 */
function seedChannel(channelId, name, nicheId, subscriberCount = null, notes = '') {
  stmts.upsertChannel.run({
    id: channelId,
    name,
    niche_id: nicheId,
    subscriber_count: subscriberCount,
    notes,
  });
}

/**
 * Get all active channels for a niche
 */
function getChannelsByNiche(nicheId) {
  return stmts.getChannelsByNiche.all(nicheId);
}

/**
 * Get all active channels across all niches
 */
function getAllActiveChannels() {
  return stmts.getAllActiveChannels.all();
}

/**
 * Update channel after a scan
 */
function updateChannelScan(channelId, medianViews, totalVideosScanned) {
  stmts.updateChannelScan.run({
    id: channelId,
    median_views: medianViews,
    total_videos_scanned: totalVideosScanned,
  });
}

/**
 * Store an outlier video. Returns true if it was new (not seen before).
 */
function storeOutlier(outlier) {
  const tier = classifyTier(outlier.multiplier);
  if (!tier) return false; // Below 3x threshold

  // Hard filter: reject any video under 3 minutes (Shorts/clips)
  if (outlier.duration_seconds && outlier.duration_seconds > 0 && outlier.duration_seconds < 180) return false;
  if (/#shorts?/i.test(outlier.title || '')) return false;

  // Music/compilation noise filter
  const title = (outlier.title || '').toLowerCase();
  const musicNoise = /music\s+mix|workout\s+music|motivation\s+music|gym\s+motivation|music\s+release|best\s+songs|\bedm\b|bass\s+remix|\bncs\b|copyright\s+free|royalty\s+free|\blo-?fi\b|hour\s+mix|trap\s+music|playlist\s+20\d\d|motivation\s+20\d\d|fitness\s+motivation\s+#|remix\s+20\d\d|workout\s+20\d\d|who\s+win\?|music\s+20\d\d/i;
  if (musicNoise.test(outlier.title || '')) return false;
  // Too-short titles (song names, not content)
  if ((outlier.title || '').replace(/[^\w\s]/g, '').trim().length <= 20) {
    if (!/^(how|why|what|the |i |top |best |stop |no |my |this|every|from)/i.test(outlier.title || '')) return false;
  }

  // Check if it already exists
  const existing = db.prepare('SELECT video_id FROM outliers WHERE video_id = ?').get(outlier.video_id);
  const isNew = !existing;

  stmts.upsertOutlier.run({
    video_id: outlier.video_id,
    channel_id: outlier.channel_id,
    niche_id: outlier.niche_id,
    title: outlier.title,
    views: outlier.views,
    channel_median: outlier.channel_median,
    multiplier: outlier.multiplier,
    tier,
    recency_weight: outlier.recency_weight || 1.0,
    weighted_multiplier: outlier.weighted_multiplier || outlier.multiplier,
    published_at: outlier.published_at || null,
    thumbnail_url: outlier.thumbnail_url || null,
    duration_seconds: outlier.duration_seconds || null,
    like_count: outlier.like_count || null,
    comment_count: outlier.comment_count || null,
    detected_patterns: outlier.detected_patterns ? JSON.stringify(outlier.detected_patterns) : null,
    is_series: outlier.is_series ? 1 : 0,
    scan_run_id: outlier.scan_run_id || null,
  });

  return isNew;
}

/**
 * Store multiple outliers in a transaction (fast batch insert)
 */
function storeOutliersBatch(outliers) {
  let newCount = 0;
  const batchInsert = db.transaction((items) => {
    for (const outlier of items) {
      if (storeOutlier(outlier)) newCount++;
    }
  });
  batchInsert(outliers);
  return newCount;
}

/**
 * Get recent outliers (for daily digest)
 * @param {string} since - SQLite time modifier, e.g. '-1 day', '-7 days'
 * @param {number} limit
 */
function getRecentOutliers(since = '-1 day', limit = 50) {
  return stmts.getRecentOutliers.all({ since, limit });
}

/**
 * Get top outliers by raw multiplier
 */
function getTopOutliers(since = '-1 day', limit = 15) {
  return stmts.getTopOutliers.all({ since, limit });
}

/**
 * Get outliers filtered by niche
 */
function getOutliersByNiche(nicheId, limit = 50) {
  return stmts.getOutliersByNiche.all({ niche_id: nicheId, limit });
}

/**
 * Get outliers filtered by tier
 */
function getOutliersByTier(tier, since = '-7 days', limit = 50) {
  return stmts.getOutliersByTier.all({ tier, since, limit });
}

/**
 * Get database stats
 */
function getStats() {
  const totalOutliers = stmts.countOutliers.get().count;
  const last24h = stmts.countOutliersSince.get('-1 day').count;
  const last7d = stmts.countOutliersSince.get('-7 days').count;
  const last30d = stmts.countOutliersSince.get('-30 days').count;
  const channelCount = db.prepare('SELECT COUNT(*) as count FROM channels WHERE is_active = 1').get().count;
  const nicheCount = db.prepare('SELECT COUNT(*) as count FROM niches').get().count;
  const patternCount = db.prepare('SELECT COUNT(*) as count FROM patterns').get().count;
  const crossNicheCount = db.prepare('SELECT COUNT(*) as count FROM patterns WHERE is_cross_niche = 1').get().count;
  const recentRuns = stmts.getRecentScanRuns.all(5);

  return {
    totalOutliers,
    last24h,
    last7d,
    last30d,
    channelCount,
    nicheCount,
    patternCount,
    crossNicheCount,
    recentRuns,
  };
}

/**
 * Advanced query: get outliers with flexible filters
 */
function queryOutliers({ niche, tier, since, minMultiplier, pattern, limit = 50, offset = 0 } = {}) {
  let sql = `
    SELECT o.*, c.name as channel_name, n.label as niche_label
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    JOIN niches n ON o.niche_id = n.id
    WHERE 1=1
  `;
  const params = [];

  if (niche) {
    sql += ` AND o.niche_id = ?`;
    params.push(niche);
  }
  if (tier) {
    sql += ` AND o.tier = ?`;
    params.push(tier);
  }
  if (since) {
    sql += ` AND o.first_seen_at >= datetime('now', ?)`;
    params.push(since);
  }
  if (minMultiplier) {
    sql += ` AND o.multiplier >= ?`;
    params.push(minMultiplier);
  }
  if (pattern) {
    sql += ` AND o.detected_patterns LIKE ?`;
    params.push(`%${pattern}%`);
  }

  sql += ` ORDER BY o.weighted_multiplier DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  return db.prepare(sql).all(...params);
}

// ============================================
// Scan Run Management
// ============================================

function startScanRun(runId, nicheId) {
  stmts.insertScanRun.run({ id: runId, niche_id: nicheId });
}

function completeScanRun(runId, stats) {
  stmts.completeScanRun.run({
    id: runId,
    channels_scanned: stats.channelsScanned || 0,
    outliers_found: stats.outliersFound || 0,
    new_outliers: stats.newOutliers || 0,
    errors: stats.errors || 0,
    quota_used: stats.quotaUsed || 0,
    status: stats.status || 'completed',
    error_log: stats.errorLog || null,
  });
}

function getRecentScanRuns(limit = 10) {
  return stmts.getRecentScanRuns.all(limit);
}

// ============================================
// Pattern Storage
// ============================================

function storePattern(patternType, patternValue, avgMultiplier, nichesSeen) {
  stmts.upsertPattern.run({
    pattern_type: patternType,
    pattern_value: patternValue,
    avg_multiplier: avgMultiplier,
    niches_seen_in: JSON.stringify(nichesSeen),
    velocity_7d: 1,
    velocity_30d: 1,
  });
}

function getCrossNichePatterns(limit = 20) {
  return stmts.getCrossNichePatterns.all(limit);
}

function getRisingPatterns(limit = 20) {
  return stmts.getRisingPatterns.all(limit);
}

// ============================================
// Cleanup / Maintenance
// ============================================

/**
 * Remove outliers older than N days to keep the DB lean
 */
function pruneOldOutliers(daysOld = 180) {
  const result = db.prepare(`
    DELETE FROM outliers WHERE first_seen_at < datetime('now', '-${daysOld} days')
  `).run();
  return result.changes;
}

/**
 * Close the database (for graceful shutdown)
 */
function close() {
  db.close();
}

module.exports = {
  // DB access
  getDb: () => db,
  
  // Niche/channel seeding
  seedNiche,
  seedChannel,
  getChannelsByNiche,
  getAllActiveChannels,
  updateChannelScan,

  // Outlier storage
  classifyTier,
  storeOutlier,
  storeOutliersBatch,

  // Outlier queries
  getRecentOutliers,
  getTopOutliers,
  getOutliersByNiche,
  getOutliersByTier,
  queryOutliers,

  // Patterns
  storePattern,
  getCrossNichePatterns,
  getRisingPatterns,

  // Scan runs
  startScanRun,
  completeScanRun,
  getRecentScanRuns,

  // Stats & maintenance
  getStats,
  pruneOldOutliers,
  close,

  // Channel rejection logging
  logChannelRejection: (channelId, channelName, reason, details) => {
    stmts.logChannelRejection.run({
      channel_id: channelId,
      channel_name: channelName,
      reason,
      details: typeof details === 'string' ? details : JSON.stringify(details),
    });
  },
  getChannelRejections: (limit = 50) => stmts.getChannelRejections.all(limit),

  // Direct DB access for advanced queries
  db,
};
