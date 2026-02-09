/**
 * Title Tester Storage — SQLite database for A/B testing video titles
 * Stores test pools, alternative titles, performance snapshots, and results
 */

const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'title-tester.db');
let db = null;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema();
  }
  return db;
}

function initSchema() {
  const db = getDb();
  
  // Testing pool - videos selected for title testing
  db.exec(`
    CREATE TABLE IF NOT EXISTS testing_pool (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL UNIQUE,
      channel_id TEXT NOT NULL,
      channel_title TEXT,
      original_title TEXT NOT NULL,
      current_title TEXT NOT NULL,
      views INTEGER NOT NULL,
      publish_date TEXT NOT NULL,
      duration_seconds INTEGER,
      thumbnail_url TEXT,
      views_per_day REAL,
      baseline_daily_rate REAL,
      added_at TEXT DEFAULT (datetime('now')),
      status TEXT DEFAULT 'pending',  -- pending, testing, completed, paused
      notes TEXT,
      UNIQUE(video_id)
    )
  `);
  
  // Title alternatives for each video
  db.exec(`
    CREATE TABLE IF NOT EXISTS title_alternatives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      title_text TEXT NOT NULL,
      score INTEGER,
      score_breakdown TEXT,  -- JSON with detailed scores
      generated_from TEXT,   -- 'ai', 'manual', 'patterns', 'outlier'
      test_order INTEGER,    -- order in test schedule (1, 2, 3...)
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (video_id) REFERENCES testing_pool(video_id) ON DELETE CASCADE
    )
  `);
  
  // Performance snapshots - captured before/after title changes
  db.exec(`
    CREATE TABLE IF NOT EXISTS performance_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      title_id INTEGER,
      snapshot_time TEXT DEFAULT (datetime('now')),
      snapshot_type TEXT,  -- 'baseline', 'test_start', 'test_end'
      views INTEGER NOT NULL,
      daily_view_rate REAL,
      watch_time_minutes REAL,
      ctr REAL,
      impressions INTEGER,
      notes TEXT,
      FOREIGN KEY (video_id) REFERENCES testing_pool(video_id) ON DELETE CASCADE,
      FOREIGN KEY (title_id) REFERENCES title_alternatives(id) ON DELETE SET NULL
    )
  `);
  
  // Test schedule - define which title tests when
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_schedule (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      title_id INTEGER NOT NULL,
      test_order INTEGER NOT NULL,
      start_time TEXT,
      end_time TEXT,
      duration_hours INTEGER DEFAULT 48,
      status TEXT DEFAULT 'scheduled',  -- scheduled, active, completed, skipped
      completed_at TEXT,
      FOREIGN KEY (video_id) REFERENCES testing_pool(video_id) ON DELETE CASCADE,
      FOREIGN KEY (title_id) REFERENCES title_alternatives(id) ON DELETE CASCADE
    )
  `);
  
  // Test results - performance comparison
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      title_id INTEGER NOT NULL,
      test_period_start TEXT NOT NULL,
      test_period_end TEXT NOT NULL,
      views_gained INTEGER,
      views_vs_baseline REAL,  -- percentage vs baseline daily rate
      avg_daily_views REAL,
      ctr_change REAL,
      is_winner INTEGER DEFAULT 0,
      confidence_level TEXT,  -- 'low', 'medium', 'high'
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (video_id) REFERENCES testing_pool(video_id) ON DELETE CASCADE,
      FOREIGN KEY (title_id) REFERENCES title_alternatives(id) ON DELETE CASCADE
    )
  `);
  
  // Change log - audit trail of all title changes
  db.exec(`
    CREATE TABLE IF NOT EXISTS change_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL,
      from_title TEXT NOT NULL,
      to_title TEXT NOT NULL,
      change_type TEXT,  -- 'test_start', 'test_end', 'manual', 'revert'
      changed_at TEXT DEFAULT (datetime('now')),
      changed_by TEXT DEFAULT 'system',
      success INTEGER,  -- 1 if change was applied successfully, 0 if placeholder
      notes TEXT,
      FOREIGN KEY (video_id) REFERENCES testing_pool(video_id) ON DELETE CASCADE
    )
  `);
  
  // Create indexes for better query performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_pool_status ON testing_pool(status);
    CREATE INDEX IF NOT EXISTS idx_pool_added ON testing_pool(added_at);
    CREATE INDEX IF NOT EXISTS idx_alternatives_video ON title_alternatives(video_id);
    CREATE INDEX IF NOT EXISTS idx_snapshots_video ON performance_snapshots(video_id);
    CREATE INDEX IF NOT EXISTS idx_schedule_video ON test_schedule(video_id);
    CREATE INDEX IF NOT EXISTS idx_schedule_status ON test_schedule(status);
    CREATE INDEX IF NOT EXISTS idx_results_video ON test_results(video_id);
    CREATE INDEX IF NOT EXISTS idx_changelog_video ON change_log(video_id);
  `);
}

// ── Video Pool Management ──

function addToTestingPool(videoData) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO testing_pool (
      video_id, channel_id, channel_title, original_title, current_title,
      views, publish_date, duration_seconds, thumbnail_url, views_per_day, baseline_daily_rate
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(video_id) DO UPDATE SET
      views = excluded.views,
      current_title = excluded.current_title,
      views_per_day = excluded.views_per_day
  `);
  
  return stmt.run(
    videoData.video_id,
    videoData.channel_id,
    videoData.channel_title,
    videoData.title,
    videoData.title,
    videoData.views,
    videoData.publish_date,
    videoData.duration_seconds,
    videoData.thumbnail_url,
    videoData.views_per_day,
    videoData.baseline_daily_rate || videoData.views_per_day
  );
}

function removeFromTestingPool(videoId) {
  const db = getDb();
  return db.prepare('DELETE FROM testing_pool WHERE video_id = ?').run(videoId);
}

function getTestingPool(options = {}) {
  const db = getDb();
  const { status, limit = 100 } = options;
  
  let query = 'SELECT * FROM testing_pool';
  const params = [];
  
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY added_at DESC LIMIT ?';
  params.push(limit);
  
  return db.prepare(query).all(...params);
}

function updateVideoStatus(videoId, status, notes = null) {
  const db = getDb();
  const stmt = db.prepare('UPDATE testing_pool SET status = ?, notes = ? WHERE video_id = ?');
  return stmt.run(status, notes, videoId);
}

// ── Title Alternatives ──

function addTitleAlternative(videoId, titleText, scoreData = null) {
  const db = getDb();
  
  // Get current max test_order for this video
  const maxOrder = db.prepare(
    'SELECT COALESCE(MAX(test_order), 0) as max FROM title_alternatives WHERE video_id = ?'
  ).get(videoId);
  
  const stmt = db.prepare(`
    INSERT INTO title_alternatives (
      video_id, title_text, score, score_breakdown, generated_from, test_order
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  return stmt.run(
    videoId,
    titleText,
    scoreData?.score || null,
    scoreData ? JSON.stringify(scoreData) : null,
    scoreData?.source || 'manual',
    (maxOrder.max || 0) + 1
  );
}

function getTitleAlternatives(videoId) {
  const db = getDb();
  return db.prepare('SELECT * FROM title_alternatives WHERE video_id = ? ORDER BY test_order').all(videoId);
}

function updateTitleAlternative(titleId, updates) {
  const db = getDb();
  const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  values.push(titleId);
  
  return db.prepare(`UPDATE title_alternatives SET ${fields} WHERE id = ?`).run(...values);
}

function deleteTitleAlternative(titleId) {
  const db = getDb();
  return db.prepare('DELETE FROM title_alternatives WHERE id = ?').run(titleId);
}

function reorderTitleAlternatives(videoId, titleIds) {
  const db = getDb();
  const stmt = db.prepare('UPDATE title_alternatives SET test_order = ? WHERE id = ?');
  
  db.transaction(() => {
    titleIds.forEach((id, index) => {
      stmt.run(index + 1, id);
    });
  })();
}

// ── Performance Snapshots ──

function createSnapshot(videoId, titleId, snapshotType, performanceData) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO performance_snapshots (
      video_id, title_id, snapshot_type, views, daily_view_rate,
      watch_time_minutes, ctr, impressions, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  return stmt.run(
    videoId,
    titleId,
    snapshotType,
    performanceData.views,
    performanceData.daily_view_rate,
    performanceData.watch_time_minutes || null,
    performanceData.ctr || null,
    performanceData.impressions || null,
    performanceData.notes || null
  );
}

function getSnapshots(videoId, titleId = null) {
  const db = getDb();
  if (titleId) {
    return db.prepare('SELECT * FROM performance_snapshots WHERE video_id = ? AND title_id = ? ORDER BY snapshot_time').all(videoId, titleId);
  }
  return db.prepare('SELECT * FROM performance_snapshots WHERE video_id = ? ORDER BY snapshot_time').all(videoId);
}

// ── Test Schedule ──

function createTestSchedule(videoId, titleIds, durationHours = 48) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO test_schedule (video_id, title_id, test_order, duration_hours)
    VALUES (?, ?, ?, ?)
  `);
  
  db.transaction(() => {
    titleIds.forEach((titleId, index) => {
      stmt.run(videoId, titleId, index + 1, durationHours);
    });
  })();
}

function getTestSchedule(videoId) {
  const db = getDb();
  return db.prepare(`
    SELECT ts.*, ta.title_text, ta.score
    FROM test_schedule ts
    JOIN title_alternatives ta ON ts.title_id = ta.id
    WHERE ts.video_id = ?
    ORDER BY ts.test_order
  `).all(videoId);
}

function updateTestScheduleItem(scheduleId, updates) {
  const db = getDb();
  const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  values.push(scheduleId);
  
  return db.prepare(`UPDATE test_schedule SET ${fields} WHERE id = ?`).run(...values);
}

function getActiveTests() {
  const db = getDb();
  return db.prepare(`
    SELECT ts.*, tp.original_title, tp.channel_title, ta.title_text,
           tp.thumbnail_url, tp.views
    FROM test_schedule ts
    JOIN testing_pool tp ON ts.video_id = tp.video_id
    JOIN title_alternatives ta ON ts.title_id = ta.id
    WHERE ts.status = 'active'
    ORDER BY ts.start_time DESC
  `).all();
}

// ── Test Results ──

function saveTestResult(videoId, titleId, resultData) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO test_results (
      video_id, title_id, test_period_start, test_period_end,
      views_gained, views_vs_baseline, avg_daily_views, ctr_change,
      is_winner, confidence_level, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  return stmt.run(
    videoId,
    titleId,
    resultData.test_period_start,
    resultData.test_period_end,
    resultData.views_gained,
    resultData.views_vs_baseline,
    resultData.avg_daily_views,
    resultData.ctr_change || null,
    resultData.is_winner ? 1 : 0,
    resultData.confidence_level || 'medium',
    resultData.notes || null
  );
}

function getTestResults(videoId) {
  const db = getDb();
  return db.prepare(`
    SELECT tr.*, ta.title_text
    FROM test_results tr
    JOIN title_alternatives ta ON tr.title_id = ta.id
    WHERE tr.video_id = ?
    ORDER BY tr.created_at DESC
  `).all(videoId);
}

function markWinner(videoId, titleId) {
  const db = getDb();
  
  db.transaction(() => {
    // Clear all winners for this video
    db.prepare('UPDATE test_results SET is_winner = 0 WHERE video_id = ?').run(videoId);
    // Set new winner
    db.prepare('UPDATE test_results SET is_winner = 1 WHERE video_id = ? AND title_id = ?').run(videoId, titleId);
  })();
}

// ── Change Log ──

function logTitleChange(videoId, fromTitle, toTitle, changeType, success = false, notes = null) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO change_log (video_id, from_title, to_title, change_type, success, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  return stmt.run(videoId, fromTitle, toTitle, changeType, success ? 1 : 0, notes);
}

function getChangeLog(videoId = null, limit = 50) {
  const db = getDb();
  if (videoId) {
    return db.prepare('SELECT * FROM change_log WHERE video_id = ? ORDER BY changed_at DESC LIMIT ?').all(videoId, limit);
  }
  return db.prepare('SELECT * FROM change_log ORDER BY changed_at DESC LIMIT ?').all(limit);
}

// ── Dashboard & Stats ──

function getDashboardStats() {
  const db = getDb();
  
  const totalVideos = db.prepare('SELECT COUNT(*) as count FROM testing_pool').get();
  const activeTests = db.prepare('SELECT COUNT(*) as count FROM test_schedule WHERE status = "active"').get();
  const completedTests = db.prepare('SELECT COUNT(*) as count FROM test_schedule WHERE status = "completed"').get();
  const totalAlternatives = db.prepare('SELECT COUNT(*) as count FROM title_alternatives').get();
  
  return {
    total_videos: totalVideos.count,
    active_tests: activeTests.count,
    completed_tests: completedTests.count,
    total_alternatives: totalAlternatives.count
  };
}

function getRecentActivity(limit = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM change_log
    ORDER BY changed_at DESC
    LIMIT ?
  `).all(limit);
}

// ── Safety Checks ──

function canAddVideoToTest() {
  const db = getDb();
  const activeCount = db.prepare('SELECT COUNT(*) as count FROM testing_pool WHERE status IN ("testing", "pending")').get();
  return activeCount.count < 3;  // Max 3 simultaneous tests
}

function getActiveTestCount() {
  const db = getDb();
  const result = db.prepare('SELECT COUNT(*) as count FROM testing_pool WHERE status IN ("testing", "pending")').get();
  return result.count;
}

module.exports = {
  getDb,
  initSchema,
  
  // Pool
  addToTestingPool,
  removeFromTestingPool,
  getTestingPool,
  updateVideoStatus,
  
  // Alternatives
  addTitleAlternative,
  getTitleAlternatives,
  updateTitleAlternative,
  deleteTitleAlternative,
  reorderTitleAlternatives,
  
  // Snapshots
  createSnapshot,
  getSnapshots,
  
  // Schedule
  createTestSchedule,
  getTestSchedule,
  updateTestScheduleItem,
  getActiveTests,
  
  // Results
  saveTestResult,
  getTestResults,
  markWinner,
  
  // Change Log
  logTitleChange,
  getChangeLog,
  
  // Dashboard
  getDashboardStats,
  getRecentActivity,
  
  // Safety
  canAddVideoToTest,
  getActiveTestCount,
};
