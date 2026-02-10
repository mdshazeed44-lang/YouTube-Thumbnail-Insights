/**
 * Outlier Scanner API Routes — Express Router.
 * Mount with: app.use(require('./server/outlierRoutes'));
 */

const { Router } = require('express');
const engine = require('./outlierEngine');
const storage = require('./outlierStorage');
const apiCache = require('./apiCache');

const router = Router();

// ── Pattern detection helper ──

const PATTERNS = [
  { name: 'I [verb]...', re: /^I\s+\w+ed?\b/i },
  { name: 'Why X is...', re: /^Why\s+/i },
  { name: 'How to...', re: /^How\s+to\b/i },
  { name: 'Number list', re: /^\d+\s+/i },
  { name: 'Question', re: /\?$/i },
  { name: '$Dollar amount', re: /\$[\d,]+/i },
  { name: 'Challenge/Survive', re: /\b(challenge|bet|dare|survive|last\s+to)\b/i },
  { name: 'Superlative', re: /\b(biggest|smallest|fastest|most|best|worst|first|last)\b/i },
  { name: 'Emotional hook', re: /\b(insane|shocking|unbelievable|incredible|impossible|crazy|mind[- ]?blow)/i },
  { name: 'Versus/Competition', re: /\bvs\.?\b|\bversus\b|\bfight\b|\brace\b/i },
  { name: 'Secret/Hidden', re: /\b(secret|hidden|no one|nobody|they don't)\b/i },
  { name: 'Time constraint', re: /\b\d+\s*(days?|hours?|minutes?|seconds?|months?|years?)\b/i },
  { name: 'Transformation', re: /\b(before|after|transformation|went from|turned into)\b/i },
  { name: 'Warning/Don\'t', re: /\b(warning|don't|stop|never|mistake|wrong|avoid)\b/i },
  { name: 'New/Breaking', re: /\b(just|finally|breaking|announced|revealed|leaked)\b/i },
];

function detectPatterns(outliers) {
  const results = {};
  for (const o of outliers) {
    const title = o.title || '';
    for (const p of PATTERNS) {
      if (!p.re.test(title)) continue;
      if (!results[p.name]) {
        results[p.name] = { pattern: p.name, count: 0, totalMult: 0, niches: new Set(), examples: [] };
      }
      const r = results[p.name];
      r.count++;
      r.totalMult += o.multiplier;
      if (o.niche_label || o.niche_id) r.niches.add(o.niche_label || o.niche_id);
      if (r.examples.length < 5) r.examples.push(title);
    }
  }
  return Object.values(results)
    .map(r => ({
      pattern: r.pattern,
      count: r.count,
      avg_multiplier: Math.round((r.totalMult / r.count) * 100) / 100,
      niches_found_in: [...r.niches],
      example_titles: r.examples,
    }))
    .sort((a, b) => b.count - a.count);
}

// ── Routes ──

// Scan all channels from outlier-scanner.db
router.get('/api/outliers/scan', async (req, res) => {
  try {
    console.log('[outlier-scan] Starting full scan...');
    const runId = storage.createScanRun(null);
    let channelsScanned = 0;
    let errors = 0;

    const allOutliers = await engine.scanAllChannels((cid, i, total, count) => {
      channelsScanned = i;
      if (count === 0 && i > 0) { /* no outliers is fine */ }
      console.log(`[outlier-scan] ${i}/${total} ${cid}: ${count} outliers`);
    });

    // Store outliers
    if (allOutliers.length > 0) {
      storage.upsertOutliers(allOutliers, runId);
    }

    // Update channel medians
    const channelMedians = {};
    for (const o of allOutliers) {
      if (!channelMedians[o.channel_id]) {
        channelMedians[o.channel_id] = o.channel_median;
      }
    }
    for (const [cid, median] of Object.entries(channelMedians)) {
      storage.updateChannelMedian(cid, median, 0);
    }

    storage.completeScanRun(runId, channelsScanned, allOutliers.length, allOutliers.length, errors);

    console.log(`[outlier-scan] Done. ${allOutliers.length} outliers from ${channelsScanned} channels.`);
    res.json({
      total: allOutliers.length,
      channelsScanned,
      runId,
      tiers: {
        'mega-viral': allOutliers.filter(o => o.tier === 'mega-viral').length,
        viral: allOutliers.filter(o => o.tier === 'viral').length,
        strong: allOutliers.filter(o => o.tier === 'strong').length,
        notable: allOutliers.filter(o => o.tier === 'notable').length,
      },
      outliers: allOutliers,
    });
  } catch (err) {
    console.error('[outlier-scan] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Scan single channel
router.get('/api/outliers/scan/:channelId', async (req, res) => {
  try {
    const result = await engine.scanChannelForOutliers(req.params.channelId);
    if (result.median > 0) {
      storage.updateChannelMedian(result.channelId, result.median, 0);
    }
    if (result.outliers.length > 0) {
      storage.upsertOutliers(result.outliers);
    }
    res.json(result);
  } catch (err) {
    console.error('[outlier-scan] Channel error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Query stored outliers
router.get('/api/outliers', (req, res) => {
  try {
    const { tier, niche, days = 90, limit = 50, sort = 'multiplier' } = req.query;
    const rows = storage.queryOutliers({
      tier: tier || null,
      nicheId: niche || null,
      days: parseInt(days) || 90,
      limit: Math.min(parseInt(limit) || 50, 500),
      sort,
    });
    res.json({ outliers: rows, count: rows.length });
  } catch (err) {
    console.error('[outliers] Query error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Pattern detection
router.get('/api/outliers/patterns', (req, res) => {
  try {
    const rows = storage.queryOutliers({ days: 90, limit: 500, sort: 'multiplier' });
    const patterns = detectPatterns(rows);
    res.json({ patterns, outlier_count: rows.length });
  } catch (err) {
    console.error('[outliers] Pattern error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Stats
router.get('/api/outliers/stats', (req, res) => {
  try {
    const stats = storage.getStats();
    res.json({
      total: stats.totals.total,
      channelCount: stats.channelCount,
      tiers: {
        notable: stats.totals.notable,
        strong: stats.totals.strong,
        viral: stats.totals.viral,
        'mega-viral': stats.totals.mega_viral,
      },
      top_niches: stats.topNiches,
      top_videos: stats.topVideos,
    });
  } catch (err) {
    console.error('[outliers] Stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

// API Usage Stats
router.get('/api/api-stats', (req, res) => {
  try {
    const stats = apiCache.getCacheStats();
    if (!stats) {
      return res.status(500).json({ error: 'Cache stats not available' });
    }
    res.json({
      api_calls_today: stats.api_calls_today,
      api_calls_this_week: stats.api_calls_this_week,
      cache_hit_rate: stats.cache_hit_rate,
      cache_hit_rate_week: stats.cache_hit_rate_week,
      total_cache_hits: stats.totalHits,
      cache_entries: stats.validEntries,
    });
  } catch (err) {
    console.error('[api-stats] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Batch discover endpoint — cache-first Quick Discover
// Accepts array of channel IDs, returns cached results immediately for fresh channels
// Only scans stale or new channels
router.post('/api/outliers/discover', async (req, res) => {
  try {
    const { channels, threshold = 3 } = req.body;
    
    if (!channels || !Array.isArray(channels) || channels.length === 0) {
      return res.status(400).json({ error: 'channels array required' });
    }

    console.log(`[outlier-discover] Checking ${channels.length} channels for cached data...`);

    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const now = Date.now();
    
    const cachedResults = [];
    const channelsToScan = [];
    
    // Check each channel against database
    for (const channel of channels) {
      const channelId = channel.id || channel;
      const info = engine.getChannelInfo?.(channelId);
      
      if (info?.last_scanned_at) {
        const lastScanned = new Date(info.last_scanned_at).getTime();
        const age = now - lastScanned;
        
        // If scanned < 24 hours ago, return cached outliers
        if (age < ONE_DAY_MS) {
          const cachedOutliers = storage.getOutliersByChannel(channelId);
          
          if (cachedOutliers.length > 0) {
            console.log(`[outlier-discover] Using cache for ${info.name} (scanned ${Math.round(age / 3600000)}h ago)`);
            
            cachedResults.push({
              channelId,
              channelName: info.name || channelId,
              nicheId: info.niche_id || 'unknown',
              nicheLabel: info.niche_label || null,
              median: info.median_views || 0,
              outliers: cachedOutliers.map(o => ({
                ...o,
                source: 'cache',
                channelId,
                channelName: info.name || channelId,
                avgViews: info.median_views || 0,
              })),
              source: 'cache',
              lastScanned: info.last_scanned_at,
            });
            continue;
          }
        }
      }
      
      // Channel is new or stale — needs scanning
      channelsToScan.push({
        id: channelId,
        title: channel.title || info?.name || channelId,
      });
    }

    console.log(`[outlier-discover] Cache hits: ${cachedResults.length}, Need scanning: ${channelsToScan.length}`);

    // Send cached results immediately
    res.json({
      cached: cachedResults,
      toScan: channelsToScan.length,
      channelsToScan: channelsToScan.map(c => ({ id: c.id, title: c.title })),
    });

  } catch (err) {
    console.error('[outlier-discover] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Scan Presets Endpoints ──

// GET all presets
router.get('/api/scan-presets', (req, res) => {
  try {
    const { db } = require('./outlierStore');
    const query = `
      SELECT id, name, niche, channel_ids, channel_names, created_at, last_used_at
      FROM scan_presets
      ORDER BY last_used_at DESC, created_at DESC
    `;
    
    const presets = db.prepare(query).all();
    
    // Parse JSON fields
    const parsed = presets.map(p => ({
      ...p,
      channel_ids: p.channel_ids ? JSON.parse(p.channel_ids) : [],
      channel_names: p.channel_names ? JSON.parse(p.channel_names) : [],
    }));
    
    res.json({ presets: parsed });
  } catch (err) {
    console.error('[scan-presets] GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST create new preset
router.post('/api/scan-presets', (req, res) => {
  try {
    const { name, niche, channel_ids, channel_names } = req.body;
    
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'name is required' });
    }
    
    if (!channel_ids || !Array.isArray(channel_ids) || channel_ids.length === 0) {
      return res.status(400).json({ error: 'channel_ids array is required' });
    }
    
    const { db } = require('./outlierStore');
    const query = `
      INSERT INTO scan_presets (name, niche, channel_ids, channel_names)
      VALUES (?, ?, ?, ?)
    `;
    
    const result = db.prepare(query).run(
      name,
      niche || null,
      JSON.stringify(channel_ids),
      JSON.stringify(channel_names || [])
    );
    
    res.json({
      id: result.lastInsertRowid,
      name,
      niche,
      channel_ids,
      channel_names: channel_names || [],
    });
  } catch (err) {
    console.error('[scan-presets] POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE preset
router.delete('/api/scan-presets/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `DELETE FROM scan_presets WHERE id = ?`;
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Preset not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[scan-presets] DELETE error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT update last_used_at
router.put('/api/scan-presets/:id/use', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `
      UPDATE scan_presets
      SET last_used_at = datetime('now')
      WHERE id = ?
    `;
    
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Preset not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[scan-presets] PUT error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Repeat Winners Endpoint ──
router.get('/api/repeat-winners', (req, res) => {
  try {
    const { minOutliers = 2, limit = 50, sort = 'multiplier' } = req.query;
    const winners = storage.getRepeatWinners({
      minOutliers: parseInt(minOutliers) || 2,
      limit: Math.min(parseInt(limit) || 50, 100),
      sort,
    });
    res.json({ winners });
  } catch (err) {
    console.error('[repeat-winners] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Breakout Channels Endpoint ──
router.get('/api/breakout-channels', (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const channels = storage.getBreakoutChannels({
      limit: Math.min(parseInt(limit) || 10, 50),
    });
    res.json({ channels });
  } catch (err) {
    console.error('[breakout-channels] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Advanced Filter Endpoints ──

// GET filtered outliers
router.get('/api/outliers/filtered', (req, res) => {
  try {
    const {
      minMultiplier = 1,
      maxMultiplier = 500,
      minViews = 0,
      maxViews = 1000000000,
      minSubs = 0,
      maxSubs = 10000000,
      minPunch = 0,
      maxPunch = 50,
      dateRange = 'all',
      niches = '',
      sortBy = 'multiplier',
      sortOrder = 'desc',
      limit = 50,
      offset = 0,
    } = req.query;

    const { db } = require('./outlierStore');
    
    // Build WHERE clauses
    const conditions = ['1=1'];
    const params = {};

    // Multiplier range
    if (minMultiplier && minMultiplier > 1) {
      conditions.push('multiplier >= $minMultiplier');
      params.$minMultiplier = parseFloat(minMultiplier);
    }
    if (maxMultiplier && maxMultiplier < 500) {
      conditions.push('multiplier <= $maxMultiplier');
      params.$maxMultiplier = parseFloat(maxMultiplier);
    }

    // Views range
    if (minViews && minViews > 0) {
      conditions.push('views >= $minViews');
      params.$minViews = parseInt(minViews);
    }
    if (maxViews && maxViews < 1000000000) {
      conditions.push('views <= $maxViews');
      params.$maxViews = parseInt(maxViews);
    }

    // Subscriber range
    if (minSubs && minSubs > 0) {
      conditions.push('subscriber_snapshot >= $minSubs');
      params.$minSubs = parseInt(minSubs);
    }
    if (maxSubs && maxSubs < 10000000) {
      conditions.push('subscriber_snapshot <= $maxSubs');
      params.$maxSubs = parseInt(maxSubs);
    }

    // Punch score range
    if (minPunch && minPunch > 0) {
      conditions.push('punch_score >= $minPunch');
      params.$minPunch = parseFloat(minPunch);
    }
    if (maxPunch && maxPunch < 50) {
      conditions.push('punch_score <= $maxPunch');
      params.$maxPunch = parseFloat(maxPunch);
    }

    // Date range
    if (dateRange && dateRange !== 'all') {
      const dateMap = {
        week: 7,
        month: 30,
        '3months': 90,
        '6months': 180,
        year: 365,
      };
      const days = dateMap[dateRange];
      if (days) {
        conditions.push(`published_at >= datetime('now', '-${days} days')`);
      }
    }

    // Niches filter
    if (niches && niches.trim()) {
      const nicheList = niches.split(',').map(n => n.trim()).filter(Boolean);
      if (nicheList.length > 0) {
        const nichePlaceholders = nicheList.map((_, i) => `$niche${i}`).join(', ');
        conditions.push(`niche_id IN (${nichePlaceholders})`);
        nicheList.forEach((niche, i) => {
          params[`$niche${i}`] = niche;
        });
      }
    }

    // Build query
    const whereClause = conditions.join(' AND ');
    
    // Sorting
    const allowedSortBy = ['multiplier', 'views', 'punch_score', 'published_at'];
    const sortColumn = allowedSortBy.includes(sortBy) ? sortBy : 'multiplier';
    const sortDir = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Count total
    const countQuery = `SELECT COUNT(*) as total FROM outliers WHERE ${whereClause}`;
    const countResult = db.prepare(countQuery).get(params);
    const total = countResult.total;

    // Get results
    const query = `
      SELECT *
      FROM outliers
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${sortDir}
      LIMIT $limit OFFSET $offset
    `;
    
    params.$limit = Math.min(parseInt(limit) || 50, 500);
    params.$offset = parseInt(offset) || 0;

    const results = db.prepare(query).all(params);

    res.json({
      results,
      total,
      filters_applied: {
        minMultiplier: parseFloat(minMultiplier),
        maxMultiplier: parseFloat(maxMultiplier),
        minViews: parseInt(minViews),
        maxViews: parseInt(maxViews),
        minSubs: parseInt(minSubs),
        maxSubs: parseInt(maxSubs),
        minPunch: parseFloat(minPunch),
        maxPunch: parseFloat(maxPunch),
        dateRange,
        niches: niches ? niches.split(',').map(n => n.trim()) : [],
        sortBy: sortColumn,
        sortOrder: sortDir,
      },
    });
  } catch (err) {
    console.error('[outliers/filtered] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Saved Filter Presets ──

// GET all saved filters
router.get('/api/saved-filters', (req, res) => {
  try {
    const { db } = require('./outlierStore');
    const query = `
      SELECT id, name, filter_config, created_at
      FROM saved_filters
      ORDER BY created_at DESC
    `;
    
    const filters = db.prepare(query).all();
    res.json({ filters });
  } catch (err) {
    console.error('[saved-filters] GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST create saved filter
router.post('/api/saved-filters', (req, res) => {
  try {
    const { name, filter_config } = req.body;
    
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'name is required' });
    }
    
    if (!filter_config) {
      return res.status(400).json({ error: 'filter_config is required' });
    }
    
    const { db } = require('./outlierStore');
    const query = `
      INSERT INTO saved_filters (name, filter_config)
      VALUES (?, ?)
    `;
    
    const result = db.prepare(query).run(name, filter_config);
    
    res.json({
      id: result.lastInsertRowid,
      name,
      filter_config,
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'A filter with this name already exists' });
    }
    console.error('[saved-filters] POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE saved filter
router.delete('/api/saved-filters/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `DELETE FROM saved_filters WHERE id = ?`;
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Filter not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[saved-filters] DELETE error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
