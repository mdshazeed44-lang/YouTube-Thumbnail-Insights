/**
 * My Channel DB — SQLite-backed storage for personal title/thumbnail A/B tests
 * 
 * Tracks:
 * - Test definitions with video URL and title
 * - Multiple variants (A, B, C, D) per test
 * - Screenshots (thumbnails, analytics)
 * - Performance metrics (impressions, CTR, views, AVD)
 * - Formula performance aggregation
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');

// Use the same database as outlierStore
const db = new Database(DB_PATH);

// Enable WAL mode
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  -- My personal title/thumbnail tests
  CREATE TABLE IF NOT EXISTS my_tests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_url TEXT,
    video_title TEXT,
    niche TEXT,
    status TEXT DEFAULT 'active',  -- active, completed, abandoned
    created_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT,
    notes TEXT
  );

  -- Variants for each test (A, B, C, etc.)
  CREATE TABLE IF NOT EXISTS test_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    test_id INTEGER REFERENCES my_tests(id),
    variant_label TEXT,  -- "A", "B", "C"
    title_text TEXT,
    formula_tag TEXT,  -- which formula template this uses
    screenshot_path TEXT,
    impressions INTEGER,
    ctr REAL,  -- click-through rate %
    views INTEGER,
    avg_view_duration TEXT,
    is_winner BOOLEAN DEFAULT 0,
    logged_at TEXT DEFAULT (datetime('now'))
  );

  -- Screenshots for variants (thumbnails, analytics screenshots, etc.)
  CREATE TABLE IF NOT EXISTS test_screenshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    test_id INTEGER REFERENCES my_tests(id),
    variant_id INTEGER REFERENCES test_variants(id),
    screenshot_type TEXT,  -- 'thumbnail', 'analytics', 'title'
    file_path TEXT,
    uploaded_at TEXT DEFAULT (datetime('now'))
  );

  -- My connected YouTube channel for personalized title generation
  CREATE TABLE IF NOT EXISTS my_channel (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    handle TEXT UNIQUE,
    channel_id TEXT,
    channel_name TEXT,
    subscriber_count INTEGER,
    recent_titles TEXT,  -- JSON array of last 50 titles
    style_summary TEXT,  -- Claude-generated style analysis JSON
    detected_niche TEXT,
    avatar_url TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    last_refreshed TEXT
  );

  -- Saved generated titles
  CREATE TABLE IF NOT EXISTS saved_titles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_text TEXT,
    source TEXT,  -- 'channel_style' or 'outlier_formula'
    formula_used TEXT,
    topic TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  -- Indexes
  CREATE INDEX IF NOT EXISTS idx_my_tests_status ON my_tests(status);
  CREATE INDEX IF NOT EXISTS idx_my_tests_created ON my_tests(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_test_variants_test ON test_variants(test_id);
  CREATE INDEX IF NOT EXISTS idx_test_screenshots_test ON test_screenshots(test_id);
  CREATE INDEX IF NOT EXISTS idx_test_screenshots_variant ON test_screenshots(variant_id);
  CREATE INDEX IF NOT EXISTS idx_saved_titles_created ON saved_titles(created_at DESC);
`);

// ============================================
// Prepared Statements
// ============================================

const stmts = {
  // Test CRUD
  insertTest: db.prepare(`
    INSERT INTO my_tests (video_url, video_title, niche, status, notes)
    VALUES (@video_url, @video_title, @niche, @status, @notes)
  `),

  getTestById: db.prepare(`
    SELECT * FROM my_tests WHERE id = ?
  `),

  getAllTests: db.prepare(`
    SELECT * FROM my_tests ORDER BY created_at DESC
  `),

  getTestsByStatus: db.prepare(`
    SELECT * FROM my_tests WHERE status = ? ORDER BY created_at DESC
  `),

  updateTest: db.prepare(`
    UPDATE my_tests 
    SET status = @status, notes = @notes, completed_at = @completed_at
    WHERE id = @id
  `),

  // Variant CRUD
  insertVariant: db.prepare(`
    INSERT INTO test_variants (test_id, variant_label, title_text, formula_tag, screenshot_path)
    VALUES (@test_id, @variant_label, @title_text, @formula_tag, @screenshot_path)
  `),

  getVariantsByTest: db.prepare(`
    SELECT * FROM test_variants WHERE test_id = ? ORDER BY variant_label
  `),

  updateVariant: db.prepare(`
    UPDATE test_variants
    SET impressions = @impressions, ctr = @ctr, views = @views, 
        avg_view_duration = @avg_view_duration, is_winner = @is_winner
    WHERE id = @id
  `),

  clearWinners: db.prepare(`
    UPDATE test_variants SET is_winner = 0 WHERE test_id = ?
  `),

  // Screenshot CRUD
  insertScreenshot: db.prepare(`
    INSERT INTO test_screenshots (test_id, variant_id, screenshot_type, file_path)
    VALUES (@test_id, @variant_id, @screenshot_type, @file_path)
  `),

  getScreenshotsByTest: db.prepare(`
    SELECT * FROM test_screenshots WHERE test_id = ?
  `),

  getScreenshotsByVariant: db.prepare(`
    SELECT * FROM test_screenshots WHERE variant_id = ?
  `),

  // Analytics
  getFormulaPerformance: db.prepare(`
    SELECT 
      tv.formula_tag,
      COUNT(DISTINCT tv.test_id) as test_count,
      SUM(CASE WHEN tv.is_winner = 1 THEN 1 ELSE 0 END) as win_count,
      ROUND(AVG(tv.ctr), 2) as avg_ctr
    FROM test_variants tv
    JOIN my_tests mt ON tv.test_id = mt.id
    WHERE mt.status = 'completed' AND tv.formula_tag IS NOT NULL AND tv.ctr IS NOT NULL
    GROUP BY tv.formula_tag
    HAVING test_count > 0
    ORDER BY win_count DESC, avg_ctr DESC
  `),

  // My Channel CRUD
  insertMyChannel: db.prepare(`
    INSERT OR REPLACE INTO my_channel (handle, channel_id, channel_name, subscriber_count, recent_titles, avatar_url, last_refreshed)
    VALUES (@handle, @channel_id, @channel_name, @subscriber_count, @recent_titles, @avatar_url, datetime('now'))
  `),

  getMyChannel: db.prepare(`
    SELECT * FROM my_channel LIMIT 1
  `),

  updateMyChannelStyle: db.prepare(`
    UPDATE my_channel
    SET style_summary = @style_summary, last_refreshed = datetime('now')
    WHERE id = @id
  `),

  deleteMyChannel: db.prepare(`
    DELETE FROM my_channel WHERE id = @id
  `),

  // Saved Titles CRUD
  insertSavedTitle: db.prepare(`
    INSERT INTO saved_titles (title_text, source, formula_used, topic)
    VALUES (@title_text, @source, @formula_used, @topic)
  `),

  getAllSavedTitles: db.prepare(`
    SELECT * FROM saved_titles ORDER BY created_at DESC
  `),

  deleteSavedTitle: db.prepare(`
    DELETE FROM saved_titles WHERE id = @id
  `),

  deleteAllSavedTitles: db.prepare(`
    DELETE FROM saved_titles
  `),
};

// ============================================
// Public API
// ============================================

/**
 * Create a new test with variants
 */
function createTest({ video_url, video_title, niche, variants = [], notes = '' }) {
  const insertTestWithVariants = db.transaction((data) => {
    const result = stmts.insertTest.run({
      video_url: data.video_url || null,
      video_title: data.video_title || '',
      niche: data.niche || null,
      status: 'active',
      notes: data.notes || '',
    });

    const testId = result.lastInsertRowid;

    // Insert variants
    for (const variant of data.variants) {
      stmts.insertVariant.run({
        test_id: testId,
        variant_label: variant.variant_label,
        title_text: variant.title_text,
        formula_tag: variant.formula_tag || null,
        screenshot_path: variant.screenshot_path || null,
      });
    }

    return testId;
  });

  const testId = insertTestWithVariants({ video_url, video_title, niche, variants, notes });
  return getTestById(testId);
}

/**
 * Get a single test by ID with its variants and screenshots
 */
function getTestById(id) {
  const test = stmts.getTestById.get(id);
  if (!test) return null;

  const variants = stmts.getVariantsByTest.all(id);
  const screenshots = stmts.getScreenshotsByTest.all(id);

  return {
    ...test,
    variants,
    screenshots,
  };
}

/**
 * Get all tests, optionally filtered by status
 */
function getAllTests(status = null) {
  const tests = status 
    ? stmts.getTestsByStatus.all(status)
    : stmts.getAllTests.all();

  // Attach variants and screenshots to each test
  return tests.map(test => {
    const variants = stmts.getVariantsByTest.all(test.id);
    const screenshots = stmts.getScreenshotsByTest.all(test.id);
    return { ...test, variants, screenshots };
  });
}

/**
 * Update test status/notes
 */
function updateTest(id, { status, notes, completed_at }) {
  const test = stmts.getTestById.get(id);
  if (!test) throw new Error('Test not found');

  stmts.updateTest.run({
    id,
    status: status !== undefined ? status : test.status,
    notes: notes !== undefined ? notes : test.notes,
    completed_at: completed_at || (status === 'completed' ? new Date().toISOString() : test.completed_at),
  });

  return getTestById(id);
}

/**
 * Update variant metrics
 */
function updateVariantMetrics(variantId, { impressions, ctr, views, avg_view_duration, is_winner }) {
  // If marking as winner, clear other winners in the same test
  if (is_winner) {
    const variant = db.prepare('SELECT test_id FROM test_variants WHERE id = ?').get(variantId);
    if (variant) {
      stmts.clearWinners.run(variant.test_id);
    }
  }

  stmts.updateVariant.run({
    id: variantId,
    impressions: impressions !== undefined ? impressions : null,
    ctr: ctr !== undefined ? ctr : null,
    views: views !== undefined ? views : null,
    avg_view_duration: avg_view_duration !== undefined ? avg_view_duration : null,
    is_winner: is_winner ? 1 : 0,
  });

  // Return the updated variant
  return db.prepare('SELECT * FROM test_variants WHERE id = ?').get(variantId);
}

/**
 * Add screenshot to a test/variant
 */
function addScreenshot({ test_id, variant_id, screenshot_type, file_path }) {
  const result = stmts.insertScreenshot.run({
    test_id,
    variant_id: variant_id || null,
    screenshot_type,
    file_path,
  });

  return {
    id: result.lastInsertRowid,
    test_id,
    variant_id,
    screenshot_type,
    file_path,
  };
}

/**
 * Get formula performance stats across all completed tests
 */
function getFormulaPerformance() {
  const results = stmts.getFormulaPerformance.all();
  
  return results.map(row => ({
    formula_tag: row.formula_tag,
    test_count: row.test_count,
    win_count: row.win_count,
    win_rate: row.test_count > 0 ? Math.round((row.win_count / row.test_count) * 100) : 0,
    avg_ctr: row.avg_ctr,
  }));
}

/**
 * Get database stats
 */
function getStats() {
  const totalTests = db.prepare('SELECT COUNT(*) as count FROM my_tests').get().count;
  const activeTests = db.prepare("SELECT COUNT(*) as count FROM my_tests WHERE status = 'active'").get().count;
  const completedTests = db.prepare("SELECT COUNT(*) as count FROM my_tests WHERE status = 'completed'").get().count;
  const totalVariants = db.prepare('SELECT COUNT(*) as count FROM test_variants').get().count;

  return {
    totalTests,
    activeTests,
    completedTests,
    totalVariants,
  };
}

// ============================================
// My Channel API
// ============================================

/**
 * Connect a YouTube channel
 */
function connectMyChannel({ handle, channel_id, channel_name, subscriber_count, recent_titles, avatar_url }) {
  const result = stmts.insertMyChannel.run({
    handle,
    channel_id,
    channel_name,
    subscriber_count,
    recent_titles: JSON.stringify(recent_titles || []),
    avatar_url: avatar_url || null,
  });

  return getMyChannel();
}

/**
 * Get connected channel info
 */
function getMyChannel() {
  const channel = stmts.getMyChannel.get();
  if (!channel) return null;

  return {
    ...channel,
    recent_titles: channel.recent_titles ? JSON.parse(channel.recent_titles) : [],
    style_summary: channel.style_summary ? JSON.parse(channel.style_summary) : null,
  };
}

/**
 * Update channel style analysis
 */
function updateMyChannelStyle(id, styleSummary) {
  stmts.updateMyChannelStyle.run({
    id,
    style_summary: JSON.stringify(styleSummary),
  });

  return getMyChannel();
}

/**
 * Disconnect channel
 */
function disconnectMyChannel(id) {
  stmts.deleteMyChannel.run({ id });
  return { success: true };
}

// ============================================
// Saved Titles API
// ============================================

/**
 * Save a generated title
 */
function saveTitle({ title_text, source, formula_used, topic }) {
  const result = stmts.insertSavedTitle.run({
    title_text,
    source,
    formula_used: formula_used || null,
    topic: topic || null,
  });

  return {
    id: result.lastInsertRowid,
    title_text,
    source,
    formula_used,
    topic,
  };
}

/**
 * Get all saved titles
 */
function getSavedTitles() {
  return stmts.getAllSavedTitles.all();
}

/**
 * Delete a saved title
 */
function deleteSavedTitle(id) {
  stmts.deleteSavedTitle.run({ id });
  return { success: true };
}

/**
 * Delete all saved titles
 */
function clearSavedTitles() {
  stmts.deleteAllSavedTitles.run();
  return { success: true };
}

module.exports = {
  createTest,
  getTestById,
  getAllTests,
  updateTest,
  updateVariantMetrics,
  addScreenshot,
  getFormulaPerformance,
  getStats,
  connectMyChannel,
  getMyChannel,
  updateMyChannelStyle,
  disconnectMyChannel,
  saveTitle,
  getSavedTitles,
  deleteSavedTitle,
  clearSavedTitles,
  db,
};
