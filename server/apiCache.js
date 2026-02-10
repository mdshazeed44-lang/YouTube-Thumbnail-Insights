/**
 * API Cache — Intelligent caching wrapper to reduce redundant YouTube API calls.
 * 
 * Usage:
 *   const result = await cachedApiCall('channel:UCxxx', 168, async () => {
 *     return await fetchChannelData();
 *   });
 */

const Database = require('better-sqlite3');
const path = require('path');

const CACHE_DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
let db;

try {
  db = new Database(CACHE_DB_PATH);
  db.pragma('journal_mode = WAL');
  
  // Create api_cache table
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_cache (
      cache_key TEXT PRIMARY KEY,
      data TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT,
      hit_count INTEGER DEFAULT 0
    );
    
    -- Indexes for efficient cache lookups
    CREATE INDEX IF NOT EXISTS idx_api_cache_expires ON api_cache(expires_at);
  `);
  
  // Create api_log table
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      endpoint TEXT,
      cache_hit BOOLEAN,
      timestamp TEXT DEFAULT (datetime('now'))
    )
  `);
  
  console.log('[apiCache] Cache tables initialized');
} catch (err) {
  console.error('[apiCache] Failed to initialize cache database:', err.message);
}

/**
 * Cached API call wrapper.
 * 
 * @param {string} cacheKey - Unique key for this API call (e.g., 'channel:UCxxx')
 * @param {number} ttlHours - Time-to-live in hours
 * @param {Function} fetchFunction - Async function that makes the actual API call
 * @returns {Promise<any>} - Cached or fresh data
 */
async function cachedApiCall(cacheKey, ttlHours, fetchFunction) {
  if (!db) {
    console.warn('[apiCache] Cache not available, calling API directly');
    return await fetchFunction();
  }
  
  try {
    // Step 1: Check cache for valid entry
    const cached = db.prepare(`
      SELECT data, expires_at, hit_count 
      FROM api_cache 
      WHERE cache_key = ? AND datetime(expires_at) > datetime('now')
    `).get(cacheKey);
    
    if (cached) {
      // Cache HIT — update hit count and log
      db.prepare('UPDATE api_cache SET hit_count = hit_count + 1 WHERE cache_key = ?').run(cacheKey);
      db.prepare('INSERT INTO api_log (endpoint, cache_hit) VALUES (?, 1)').run(cacheKey);
      
      console.log(`[apiCache] HIT: ${cacheKey} (hits: ${cached.hit_count + 1})`);
      return JSON.parse(cached.data);
    }
    
    // Step 2: Cache MISS — fetch from API
    console.log(`[apiCache] MISS: ${cacheKey} — fetching from API`);
    const freshData = await fetchFunction();
    
    if (freshData === null || freshData === undefined) {
      console.warn(`[apiCache] Fetch returned null/undefined for ${cacheKey}, not caching`);
      db.prepare('INSERT INTO api_log (endpoint, cache_hit) VALUES (?, 0)').run(cacheKey);
      return freshData;
    }
    
    // Step 3: Store in cache
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlHours * 3600 * 1000).toISOString();
    
    db.prepare(`
      INSERT INTO api_cache (cache_key, data, expires_at, created_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(cache_key) DO UPDATE SET
        data = excluded.data,
        expires_at = excluded.expires_at,
        created_at = datetime('now'),
        hit_count = 0
    `).run(cacheKey, JSON.stringify(freshData), expiresAt);
    
    // Log cache miss
    db.prepare('INSERT INTO api_log (endpoint, cache_hit) VALUES (?, 0)').run(cacheKey);
    
    console.log(`[apiCache] STORED: ${cacheKey} (TTL: ${ttlHours}h, expires: ${expiresAt})`);
    return freshData;
    
  } catch (err) {
    console.error(`[apiCache] Error with cache key ${cacheKey}:`, err.message);
    console.warn('[apiCache] Falling back to direct API call');
    
    // On cache error, still try to make the API call
    try {
      return await fetchFunction();
    } catch (fetchErr) {
      console.error(`[apiCache] Fetch function also failed:`, fetchErr.message);
      throw fetchErr;
    }
  }
}

/**
 * Invalidate a specific cache key.
 */
function invalidateCache(cacheKey) {
  if (!db) return;
  try {
    db.prepare('DELETE FROM api_cache WHERE cache_key = ?').run(cacheKey);
    console.log(`[apiCache] Invalidated: ${cacheKey}`);
  } catch (err) {
    console.error(`[apiCache] Failed to invalidate ${cacheKey}:`, err.message);
  }
}

/**
 * Invalidate all cache entries matching a pattern (e.g., 'channel:%').
 */
function invalidateCachePattern(pattern) {
  if (!db) return;
  try {
    const result = db.prepare('DELETE FROM api_cache WHERE cache_key LIKE ?').run(pattern);
    console.log(`[apiCache] Invalidated ${result.changes} entries matching: ${pattern}`);
  } catch (err) {
    console.error(`[apiCache] Failed to invalidate pattern ${pattern}:`, err.message);
  }
}

/**
 * Get cache statistics.
 */
function getCacheStats() {
  if (!db) return null;
  
  try {
    const totalEntries = db.prepare('SELECT COUNT(*) as count FROM api_cache').get().count;
    const validEntries = db.prepare(`
      SELECT COUNT(*) as count FROM api_cache 
      WHERE datetime(expires_at) > datetime('now')
    `).get().count;
    const totalHits = db.prepare('SELECT SUM(hit_count) as sum FROM api_cache').get().sum || 0;
    
    // API calls today
    const today = new Date().toISOString().split('T')[0];
    const callsToday = db.prepare(`
      SELECT COUNT(*) as count FROM api_log 
      WHERE DATE(timestamp) = ?
    `).get(today).count;
    
    const cacheHitsToday = db.prepare(`
      SELECT COUNT(*) as count FROM api_log 
      WHERE DATE(timestamp) = ? AND cache_hit = 1
    `).get(today).count;
    
    // API calls this week
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const callsThisWeek = db.prepare(`
      SELECT COUNT(*) as count FROM api_log 
      WHERE timestamp >= ?
    `).get(weekAgo).count;
    
    const cacheHitsThisWeek = db.prepare(`
      SELECT COUNT(*) as count FROM api_log 
      WHERE timestamp >= ? AND cache_hit = 1
    `).get(weekAgo).count;
    
    return {
      totalEntries,
      validEntries,
      totalHits,
      api_calls_today: callsToday,
      cache_hits_today: cacheHitsToday,
      api_calls_this_week: callsThisWeek,
      cache_hits_this_week: cacheHitsThisWeek,
      cache_hit_rate: callsToday > 0 ? Math.round((cacheHitsToday / callsToday) * 100) : 0,
      cache_hit_rate_week: callsThisWeek > 0 ? Math.round((cacheHitsThisWeek / callsThisWeek) * 100) : 0,
    };
  } catch (err) {
    console.error('[apiCache] Failed to get stats:', err.message);
    return null;
  }
}

/**
 * Clean up expired cache entries.
 */
function cleanExpiredCache() {
  if (!db) return;
  try {
    const result = db.prepare(`
      DELETE FROM api_cache WHERE datetime(expires_at) <= datetime('now')
    `).run();
    if (result.changes > 0) {
      console.log(`[apiCache] Cleaned up ${result.changes} expired cache entries`);
    }
  } catch (err) {
    console.error('[apiCache] Failed to clean expired cache:', err.message);
  }
}

module.exports = {
  cachedApiCall,
  invalidateCache,
  invalidateCachePattern,
  getCacheStats,
  cleanExpiredCache,
};
