const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Database path
const DB_PATH = path.join(__dirname, '..', 'data', 'title_tester.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Create tables
function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS channels (
      channel_id TEXT PRIMARY KEY,
      channel_handle TEXT,
      channel_name TEXT,
      channel_thumbnail TEXT,
      subscriber_count INTEGER,
      video_count INTEGER,
      added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_sync TIMESTAMP,
      oauth_status TEXT DEFAULT 'none'
    );

    CREATE TABLE IF NOT EXISTS videos (
      video_id TEXT PRIMARY KEY,
      channel_id TEXT REFERENCES channels(channel_id),
      original_title TEXT NOT NULL,
      current_title TEXT,
      description TEXT,
      tags TEXT,
      published_at TIMESTAMP,
      duration_seconds INTEGER,
      total_views INTEGER,
      likes INTEGER,
      comments INTEGER,
      baseline_vpd REAL,
      current_title_score REAL,
      opportunity_score REAL,
      in_test_pool BOOLEAN DEFAULT 0,
      thumbnail TEXT,
      last_synced TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alternatives (
      alt_id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT REFERENCES videos(video_id),
      title TEXT NOT NULL,
      score REAL,
      test_order INTEGER DEFAULT 999,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS test_rounds (
      round_id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT REFERENCES videos(video_id),
      channel_id TEXT REFERENCES channels(channel_id),
      test_title TEXT NOT NULL,
      test_title_score REAL,
      previous_title TEXT,
      status TEXT DEFAULT 'queued',
      started_at TIMESTAMP,
      reindex_ends_at TIMESTAMP,
      measurement_ends_at TIMESTAMP,
      ended_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS snapshots (
      snapshot_id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_id INTEGER REFERENCES test_rounds(round_id),
      video_id TEXT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      total_views INTEGER,
      daily_views INTEGER,
      likes INTEGER,
      comments INTEGER
    );

    CREATE TABLE IF NOT EXISTS results (
      result_id INTEGER PRIMARY KEY AUTOINCREMENT,
      round_id INTEGER REFERENCES test_rounds(round_id),
      video_id TEXT,
      baseline_vpd REAL,
      test_vpd REAL,
      views_gained INTEGER,
      expected_views INTEGER,
      lift_views INTEGER,
      lift_percent REAL,
      verdict TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      channel_id TEXT,
      video_id TEXT,
      action TEXT,
      old_value TEXT,
      new_value TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_videos_channel ON videos(channel_id);
    CREATE INDEX IF NOT EXISTS idx_videos_pool ON videos(in_test_pool);
    CREATE INDEX IF NOT EXISTS idx_alternatives_video ON alternatives(video_id);
    CREATE INDEX IF NOT EXISTS idx_test_rounds_video ON test_rounds(video_id);
    CREATE INDEX IF NOT EXISTS idx_test_rounds_channel ON test_rounds(channel_id);
    CREATE INDEX IF NOT EXISTS idx_test_rounds_status ON test_rounds(status);
    CREATE INDEX IF NOT EXISTS idx_snapshots_round ON snapshots(round_id);
    CREATE INDEX IF NOT EXISTS idx_results_round ON results(round_id);
  `);
}

initDatabase();

// Migration: add thumbnail column if missing
try {
  db.prepare('SELECT thumbnail FROM videos LIMIT 1').get();
} catch (e) {
  db.exec('ALTER TABLE videos ADD COLUMN thumbnail TEXT');
  console.log('[titleTesterDb] Migrated: added thumbnail column to videos');
}

// Audit logging helper
function logAudit(channelId, videoId, action, oldValue, newValue) {
  const stmt = db.prepare(`
    INSERT INTO audit_log (channel_id, video_id, action, old_value, new_value)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(channelId || null, videoId || null, action, oldValue || null, newValue || null);
}

// Channel operations
const channelOps = {
  add(channel) {
    const stmt = db.prepare(`
      INSERT INTO channels (channel_id, channel_handle, channel_name, channel_thumbnail, subscriber_count, video_count)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(channel_id) DO UPDATE SET
        channel_handle = excluded.channel_handle,
        channel_name = excluded.channel_name,
        channel_thumbnail = excluded.channel_thumbnail,
        subscriber_count = excluded.subscriber_count,
        video_count = excluded.video_count
    `);
    stmt.run(
      channel.channel_id,
      channel.channel_handle,
      channel.channel_name,
      channel.channel_thumbnail,
      channel.subscriber_count,
      channel.video_count
    );
    logAudit(channel.channel_id, null, 'channel_added', null, channel.channel_name);
  },

  getAll() {
    const stmt = db.prepare('SELECT * FROM channels ORDER BY added_at DESC');
    return stmt.all();
  },

  getById(channelId) {
    const stmt = db.prepare('SELECT * FROM channels WHERE channel_id = ?');
    return stmt.get(channelId);
  },

  remove(channelId) {
    const channel = channelOps.getById(channelId);
    const stmt = db.prepare('DELETE FROM channels WHERE channel_id = ?');
    stmt.run(channelId);
    if (channel) {
      logAudit(channelId, null, 'channel_removed', channel.channel_name, null);
    }
  },

  updateLastSync(channelId) {
    const stmt = db.prepare('UPDATE channels SET last_sync = CURRENT_TIMESTAMP WHERE channel_id = ?');
    stmt.run(channelId);
  }
};

// Video operations
const videoOps = {
  upsert(video) {
    // Check if video exists and has original_title (WRITE-ONCE enforcement)
    const existing = db.prepare('SELECT video_id, original_title FROM videos WHERE video_id = ?').get(video.video_id);
    
    if (existing && existing.original_title && !video.original_title) {
      // Existing video has original_title set, preserve it
      video.original_title = existing.original_title;
    }

    const stmt = db.prepare(`
      INSERT INTO videos (
        video_id, channel_id, original_title, current_title, description, tags,
        published_at, duration_seconds, total_views, likes, comments,
        baseline_vpd, current_title_score, opportunity_score, in_test_pool, thumbnail, last_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(video_id) DO UPDATE SET
        current_title = excluded.current_title,
        description = excluded.description,
        tags = excluded.tags,
        total_views = excluded.total_views,
        likes = excluded.likes,
        comments = excluded.comments,
        baseline_vpd = excluded.baseline_vpd,
        current_title_score = excluded.current_title_score,
        opportunity_score = excluded.opportunity_score,
        in_test_pool = COALESCE(videos.in_test_pool, excluded.in_test_pool),
        thumbnail = excluded.thumbnail,
        last_synced = CURRENT_TIMESTAMP
    `);

    stmt.run(
      video.video_id,
      video.channel_id,
      video.original_title || null,
      video.current_title || null,
      video.description || null,
      video.tags ? (typeof video.tags === 'string' ? video.tags : JSON.stringify(video.tags)) : null,
      video.published_at || null,
      video.duration_seconds || null,
      video.total_views || 0,
      video.likes || 0,
      video.comments || 0,
      video.baseline_vpd || null,
      video.current_title_score || null,
      video.opportunity_score || null,
      video.in_test_pool ? 1 : 0,
      video.thumbnail || null
    );
  },

  getByChannel(channelId) {
    const stmt = db.prepare(`
      SELECT * FROM videos 
      WHERE channel_id = ? 
      ORDER BY opportunity_score DESC NULLS LAST
    `);
    return stmt.all(channelId);
  },

  updateEngagement(videoId, likes, comments) {
    const stmt = db.prepare(`
      UPDATE videos SET likes = ?, comments = ?, last_synced = CURRENT_TIMESTAMP
      WHERE video_id = ?
    `);
    stmt.run(likes, comments, videoId);
  },

  getPoolVideos() {
    const stmt = db.prepare(`
      SELECT v.*, c.channel_name, c.channel_thumbnail
      FROM videos v
      LEFT JOIN channels c ON v.channel_id = c.channel_id
      WHERE v.in_test_pool = 1
      ORDER BY v.channel_id, v.opportunity_score DESC
    `);
    return stmt.all();
  },

  getById(videoId) {
    const stmt = db.prepare('SELECT * FROM videos WHERE video_id = ?');
    return stmt.get(videoId);
  },

  addToPool(videoId) {
    const stmt = db.prepare('UPDATE videos SET in_test_pool = 1 WHERE video_id = ?');
    stmt.run(videoId);
    logAudit(null, videoId, 'added_to_pool', null, null);
  },

  removeFromPool(videoId) {
    const stmt = db.prepare('UPDATE videos SET in_test_pool = 0 WHERE video_id = ?');
    stmt.run(videoId);
    logAudit(null, videoId, 'removed_from_pool', null, null);
  },

  setOriginalTitle(videoId, title) {
    // WRITE-ONCE: Only set if not already set
    const existing = db.prepare('SELECT original_title FROM videos WHERE video_id = ?').get(videoId);
    if (existing && existing.original_title) {
      return false; // Already set, do not overwrite
    }
    const stmt = db.prepare('UPDATE videos SET original_title = ? WHERE video_id = ?');
    stmt.run(title, videoId);
    logAudit(null, videoId, 'original_title_locked', null, title);
    return true;
  }
};

// Alternative titles operations
const alternativeOps = {
  add(videoId, title, score) {
    const stmt = db.prepare(`
      INSERT INTO alternatives (video_id, title, score)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(videoId, title, score);
    logAudit(null, videoId, 'alternative_added', null, title);
    return result.lastInsertRowid;
  },

  getByVideo(videoId) {
    const stmt = db.prepare(`
      SELECT * FROM alternatives 
      WHERE video_id = ? 
      ORDER BY test_order ASC, score DESC, created_at ASC
    `);
    return stmt.all(videoId);
  },

  remove(altId) {
    const alt = db.prepare('SELECT * FROM alternatives WHERE alt_id = ?').get(altId);
    const stmt = db.prepare('DELETE FROM alternatives WHERE alt_id = ?');
    stmt.run(altId);
    if (alt) {
      logAudit(null, alt.video_id, 'alternative_removed', alt.title, null);
    }
  },

  reorder(altId, newOrder) {
    const stmt = db.prepare('UPDATE alternatives SET test_order = ? WHERE alt_id = ?');
    stmt.run(newOrder, altId);
  }
};

// Test rounds operations
const testOps = {
  createRounds(videoId, channelId, alternatives) {
    const video = videoOps.getById(videoId);
    if (!video) return [];

    // Set original title (WRITE-ONCE)
    videoOps.setOriginalTitle(videoId, video.current_title);

    const stmt = db.prepare(`
      INSERT INTO test_rounds (video_id, channel_id, test_title, test_title_score, previous_title, status)
      VALUES (?, ?, ?, ?, ?, 'queued')
    `);

    const roundIds = [];
    for (const alt of alternatives) {
      const result = stmt.run(videoId, channelId, alt.title, alt.score, video.current_title);
      roundIds.push(result.lastInsertRowid);
    }

    logAudit(channelId, videoId, 'tests_queued', null, `${alternatives.length} rounds`);
    return roundIds;
  },

  getAll(filters = {}) {
    let query = `
      SELECT tr.*, v.current_title, v.original_title, v.total_views,
             c.channel_name, c.channel_thumbnail
      FROM test_rounds tr
      LEFT JOIN videos v ON tr.video_id = v.video_id
      LEFT JOIN channels c ON tr.channel_id = c.channel_id
      WHERE 1=1
    `;

    const params = [];

    if (filters.channel_id) {
      query += ' AND tr.channel_id = ?';
      params.push(filters.channel_id);
    }

    if (filters.status) {
      query += ' AND tr.status = ?';
      params.push(filters.status);
    }

    query += ' ORDER BY tr.round_id DESC';

    const stmt = db.prepare(query);
    return stmt.all(...params);
  },

  getById(roundId) {
    const stmt = db.prepare(`
      SELECT tr.*, v.current_title, v.original_title, v.total_views,
             c.channel_name, c.channel_thumbnail
      FROM test_rounds tr
      LEFT JOIN videos v ON tr.video_id = v.video_id
      LEFT JOIN channels c ON tr.channel_id = c.channel_id
      WHERE tr.round_id = ?
    `);
    return stmt.get(roundId);
  },

  countActiveByChannel(channelId) {
    const stmt = db.prepare(`
      SELECT COUNT(*) as count 
      FROM test_rounds 
      WHERE channel_id = ? AND status = 'active'
    `);
    const result = stmt.get(channelId);
    return result ? result.count : 0;
  },

  updateStatus(roundId, status) {
    const stmt = db.prepare('UPDATE test_rounds SET status = ? WHERE round_id = ?');
    stmt.run(status, roundId);
  }
};

// Snapshots operations
const snapshotOps = {
  add(roundId, videoId, stats) {
    const stmt = db.prepare(`
      INSERT INTO snapshots (round_id, video_id, total_views, daily_views, likes, comments)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(roundId, videoId, stats.total_views, stats.daily_views, stats.likes, stats.comments);
  },

  getByRound(roundId) {
    const stmt = db.prepare(`
      SELECT * FROM snapshots 
      WHERE round_id = ? 
      ORDER BY timestamp ASC
    `);
    return stmt.all(roundId);
  }
};

// Results operations
const resultOps = {
  add(result) {
    const stmt = db.prepare(`
      INSERT INTO results (
        round_id, video_id, baseline_vpd, test_vpd, views_gained,
        expected_views, lift_views, lift_percent, verdict
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      result.round_id,
      result.video_id,
      result.baseline_vpd,
      result.test_vpd,
      result.views_gained,
      result.expected_views,
      result.lift_views,
      result.lift_percent,
      result.verdict
    );
  },

  getAll(filters = {}) {
    let query = `
      SELECT r.*, tr.test_title, tr.previous_title, v.original_title,
             c.channel_name, c.channel_thumbnail
      FROM results r
      LEFT JOIN test_rounds tr ON r.round_id = tr.round_id
      LEFT JOIN videos v ON r.video_id = v.video_id
      LEFT JOIN channels c ON tr.channel_id = c.channel_id
      WHERE 1=1
    `;

    const params = [];

    if (filters.channel_id) {
      query += ' AND c.channel_id = ?';
      params.push(filters.channel_id);
    }

    query += ' ORDER BY r.created_at DESC';

    const stmt = db.prepare(query);
    return stmt.all(...params);
  },

  getAggregate() {
    const stmt = db.prepare(`
      SELECT 
        COUNT(*) as total_tests,
        SUM(CASE WHEN lift_percent > 0 THEN 1 ELSE 0 END) as wins,
        AVG(lift_percent) as avg_lift,
        SUM(lift_views) as total_extra_views
      FROM results
    `);
    const result = stmt.get();
    
    return {
      total_tests: result.total_tests || 0,
      wins: result.wins || 0,
      win_rate: result.total_tests > 0 ? Math.round((result.wins / result.total_tests) * 100) : 0,
      avg_lift: result.avg_lift || 0,
      total_extra_views: result.total_extra_views || 0
    };
  }
};

// Audit log operations
const auditOps = {
  getAll(limit = 100) {
    const stmt = db.prepare(`
      SELECT * FROM audit_log 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    return stmt.all(limit);
  }
};

// Status summary
function getStatus() {
  const channels = db.prepare('SELECT COUNT(*) as count FROM channels').get();
  const poolVideos = db.prepare('SELECT COUNT(*) as count FROM videos WHERE in_test_pool = 1').get();
  const queued = db.prepare("SELECT COUNT(*) as count FROM test_rounds WHERE status = 'queued'").get();
  const active = db.prepare("SELECT COUNT(*) as count FROM test_rounds WHERE status = 'active'").get();
  const complete = db.prepare("SELECT COUNT(*) as count FROM test_rounds WHERE status = 'complete'").get();

  return {
    channels: channels.count,
    pool_videos: poolVideos.count,
    queued_tests: queued.count,
    active_tests: active.count,
    complete_tests: complete.count
  };
}

module.exports = {
  db,
  channelOps,
  videoOps,
  alternativeOps,
  testOps,
  snapshotOps,
  resultOps,
  auditOps,
  getStatus,
  logAudit
};
