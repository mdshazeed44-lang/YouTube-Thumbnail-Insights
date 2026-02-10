/**
 * Formula Cache — Intelligent caching for expensive formula detection operations.
 * 
 * Prevents redundant Tier 2 pairwise comparisons by:
 * - Only re-running when new outliers have been added
 * - Capping Tier 2 comparisons at 50 titles per channel
 * - Only running Tier 2 on channels with 5+ outliers
 * - Storing results in formula_cache table
 */

const { db } = require('./outlierStore');
const { detectFormulas, clusterSimilarTitles } = require('./formulaDetector');

/**
 * Check if formula detection needs to run for a channel.
 * 
 * @param {string} channelId
 * @returns {boolean} - True if formulas need recomputation
 */
function needsFormulaUpdate(channelId) {
  // Get current outlier count for channel
  const currentCount = db.prepare(`
    SELECT COUNT(*) as count FROM outliers WHERE channel_id = ?
  `).get(channelId)?.count || 0;
  
  // Get cached formula data
  const cached = db.prepare(`
    SELECT outlier_count_at_compute, computed_at FROM formula_cache WHERE channel_id = ?
  `).get(channelId);
  
  // If no cache, needs computation
  if (!cached) return currentCount >= 5; // Only compute if 5+ outliers
  
  // If new outliers have been added since last computation
  if (currentCount > cached.outlier_count_at_compute) return true;
  
  // If cache is older than 30 days, recompute
  const cachedDate = new Date(cached.computed_at);
  const daysSinceCompute = (Date.now() - cachedDate.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceCompute > 30) return true;
  
  return false;
}

/**
 * Get cached formulas for a channel, or compute if needed.
 * 
 * @param {string} channelId
 * @param {boolean} forceRefresh - Force recomputation even if cached
 * @returns {Object|null} - Formula results or null if not enough data
 */
function getChannelFormulas(channelId, forceRefresh = false) {
  // Check if we need to update
  if (!forceRefresh && !needsFormulaUpdate(channelId)) {
    // Return cached data
    const cached = db.prepare(`
      SELECT formula_data FROM formula_cache WHERE channel_id = ?
    `).get(channelId);
    
    if (cached && cached.formula_data) {
      try {
        return JSON.parse(cached.formula_data);
      } catch (err) {
        console.error(`[formulaCache] Error parsing cached data for ${channelId}:`, err.message);
        // Fall through to recompute
      }
    }
  }
  
  // Fetch outliers for this channel
  const outliers = db.prepare(`
    SELECT 
      o.*,
      c.name as channel_name,
      n.label as niche
    FROM outliers o
    JOIN channels c ON o.channel_id = c.id
    LEFT JOIN niches n ON o.niche_id = n.id
    WHERE o.channel_id = ?
    ORDER BY o.published_at DESC
  `).all(channelId);
  
  // Need at least 5 outliers for meaningful formula detection
  if (outliers.length < 5) {
    console.log(`[formulaCache] Channel ${channelId} has only ${outliers.length} outliers, skipping`);
    return null;
  }
  
  // Cap at 50 titles for Tier 2 (performance optimization)
  const titlesToAnalyze = outliers.slice(0, 50);
  
  console.log(`[formulaCache] Computing formulas for channel ${channelId} (${titlesToAnalyze.length} outliers)`);
  
  // Run formula detection
  const formulas = detectFormulas(titlesToAnalyze, { channelId });
  
  // Cache the results
  const formulaData = JSON.stringify({
    formulas,
    channelId,
    outlierCount: outliers.length,
    computedAt: new Date().toISOString(),
  });
  
  db.prepare(`
    INSERT INTO formula_cache (channel_id, formula_data, outlier_count_at_compute)
    VALUES (?, ?, ?)
    ON CONFLICT(channel_id) DO UPDATE SET
      formula_data = excluded.formula_data,
      computed_at = datetime('now'),
      outlier_count_at_compute = excluded.outlier_count_at_compute
  `).run(channelId, formulaData, outliers.length);
  
  // Also update channels table
  db.prepare(`
    UPDATE channels SET formulas_last_computed = datetime('now') WHERE id = ?
  `).run(channelId);
  
  console.log(`[formulaCache] Cached ${formulas.length} formulas for channel ${channelId}`);
  
  return { formulas, channelId, outlierCount: outliers.length };
}

/**
 * Get formulas for multiple channels efficiently (batch operation).
 * Only computes formulas for channels that need updates.
 * 
 * @param {string[]} channelIds
 * @param {boolean} forceRefresh
 * @returns {Map<string, Object>} - channelId -> formula results
 */
function getMultiChannelFormulas(channelIds, forceRefresh = false) {
  const results = new Map();
  
  let computed = 0;
  let cached = 0;
  let skipped = 0;
  
  for (const channelId of channelIds) {
    if (!forceRefresh && !needsFormulaUpdate(channelId)) {
      // Use cached
      const cachedData = db.prepare(`
        SELECT formula_data FROM formula_cache WHERE channel_id = ?
      `).get(channelId);
      
      if (cachedData && cachedData.formula_data) {
        try {
          results.set(channelId, JSON.parse(cachedData.formula_data));
          cached++;
          continue;
        } catch (err) {
          // Fall through to recompute
        }
      }
    }
    
    // Compute fresh
    const formulas = getChannelFormulas(channelId, forceRefresh);
    if (formulas) {
      results.set(channelId, formulas);
      computed++;
    } else {
      skipped++;
    }
  }
  
  console.log(`[formulaCache] Batch results: ${cached} cached, ${computed} computed, ${skipped} skipped`);
  
  return results;
}

/**
 * Invalidate cache for a specific channel (force recomputation on next request).
 */
function invalidateChannelCache(channelId) {
  db.prepare(`DELETE FROM formula_cache WHERE channel_id = ?`).run(channelId);
  console.log(`[formulaCache] Invalidated cache for channel ${channelId}`);
}

/**
 * Get cache statistics.
 */
function getCacheStats() {
  const totalCached = db.prepare(`SELECT COUNT(*) as count FROM formula_cache`).get()?.count || 0;
  
  const needsUpdate = db.prepare(`
    SELECT COUNT(DISTINCT o.channel_id) as count
    FROM outliers o
    LEFT JOIN formula_cache fc ON o.channel_id = fc.channel_id
    WHERE fc.channel_id IS NULL OR (
      SELECT COUNT(*) FROM outliers WHERE channel_id = o.channel_id
    ) > fc.outlier_count_at_compute
  `).get()?.count || 0;
  
  const avgOutliersPerChannel = db.prepare(`
    SELECT AVG(outlier_count_at_compute) as avg FROM formula_cache
  `).get()?.avg || 0;
  
  return {
    totalCached,
    needsUpdate,
    avgOutliersPerChannel: Math.round(avgOutliersPerChannel),
  };
}

module.exports = {
  needsFormulaUpdate,
  getChannelFormulas,
  getMultiChannelFormulas,
  invalidateChannelCache,
  getCacheStats,
};
