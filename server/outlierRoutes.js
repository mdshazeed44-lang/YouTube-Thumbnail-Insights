/**
 * Outlier Scanner API Routes — Express Router.
 * Mount with: app.use(require('./server/outlierRoutes'));
 */

const express = require('express');
const { Router } = express;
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
// NEW: Uses pipeline for new/stale channels instead of direct scanning
router.post('/api/outliers/discover', async (req, res) => {
  try {
    const { channels, threshold = 3 } = req.body;
    
    if (!channels || !Array.isArray(channels) || channels.length === 0) {
      return res.status(400).json({ error: 'channels array required' });
    }

    console.log(`[outlier-discover] Checking ${channels.length} channels for cached data...`);

    const pipeline = require('./channelPipeline');
    const ONE_DAY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days — cached data is fine for viewing, user can re-scan manually
    const now = Date.now();
    
    const cachedResults = [];
    const channelsToScan = [];
    
    // Check each channel against database
    for (const channel of channels) {
      const channelId = channel.id || channel;
      const info = engine.getChannelInfo?.(channelId);
      
      if (info?.last_scanned_at && info?.pipeline_status === 'ready') {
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
      
      // Channel is new or stale — add to pipeline
      const channelName = channel.title || info?.name || channelId;
      const nicheId = info?.niche_id || 'unknown';
      
      try {
        // Import channel into pipeline (if not already exists)
        await pipeline.importChannel(channelId, channelName, nicheId, 'discover');
        console.log(`[outlier-discover] Added ${channelName} to pipeline`);
      } catch (err) {
        console.error(`[outlier-discover] Failed to add ${channelName} to pipeline:`, err.message);
      }
      
      channelsToScan.push({
        id: channelId,
        title: channelName,
      });
    }

    console.log(`[outlier-discover] Cache hits: ${cachedResults.length}, Added to pipeline: ${channelsToScan.length}`);

    // Send cached results immediately, pipeline will process the rest in background
    res.json({
      cached: cachedResults,
      toScan: channelsToScan.length,
      channelsToScan: channelsToScan.map(c => ({ id: c.id, title: c.title })),
      message: channelsToScan.length > 0 ? `${channelsToScan.length} channels added to pipeline for processing` : null,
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

// ── Dynamic Scanner Presets Endpoint ──
// GET dynamic presets with live channel counts from database
router.get('/api/scanner/presets', (req, res) => {
  try {
    const scannerPresets = require('./scannerPresets');
    const presets = scannerPresets.getDynamicPresets();
    
    res.json({ 
      presets,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[scanner-presets] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Preset Pack Outliers Endpoint (FIX A) ──
// GET outliers for a specific preset pack from local DB (NO live API calls)
router.get('/api/presets/:packId/outliers', (req, res) => {
  try {
    const { packId } = req.params;
    const threshold = parseFloat(req.query.threshold) || 3;
    const days = parseInt(req.query.days) || 90;
    
    // Load dynamic presets
    const scannerPresets = require('./scannerPresets');
    const { db } = require('./outlierStore');
    
    // Get channel IDs for this preset from the database
    const nicheIds = scannerPresets.PRESET_NICHE_MAP[packId];
    if (!nicheIds || nicheIds.length === 0) {
      return res.status(404).json({ error: 'Preset pack not found' });
    }
    
    // Query channels for this preset
    const nichePlaceholders = nicheIds.map(() => '?').join(', ');
    const channelsQuery = `
      SELECT id, name
      FROM channels
      WHERE niche_id IN (${nichePlaceholders})
        AND pipeline_status = 'ready'
    `;
    const channels = db.prepare(channelsQuery).all(...nicheIds);
    const channelIds = channels.map(c => c.id);
    
    if (channelIds.length === 0) {
      return res.json({ outliers: [], cached: [], toScan: [], channelsScanned: 0 });
    }
    
    // Query outliers from local DB for all channels in the preset pack
    const outlierPlaceholders = channelIds.map(() => '?').join(', ');
    
    const query = `
      SELECT 
        o.video_id as id,
        o.title,
        o.views as viewCount,
        o.channel_median as medianViews,
        o.multiplier,
        o.tier,
        o.published_at as publishedAt,
        o.thumbnail_url as thumbnail,
        o.duration_seconds as durationSeconds,
        o.punch_score as punchScore,
        o.channel_id as channelId,
        c.name as channelName,
        c.subscriber_count as subscriberCount,
        c.last_scanned_at,
        n.label as niche
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON o.niche_id = n.id
      WHERE o.channel_id IN (${outlierPlaceholders})
        AND o.multiplier >= ?
        AND o.published_at IS NOT NULL 
        AND o.published_at != ''
        AND o.published_at > datetime('now', '-' || ? || ' days')
      ORDER BY o.multiplier DESC
      LIMIT 200
    `;
    
    // Params: channelIds (one for each placeholder), then threshold, then days
    const params = [...channelIds, threshold, days];
    const outliers = db.prepare(query).all(...params);
    
    // Group results by channel to identify which need scanning
    const channelsWithData = new Set(outliers.map(o => o.channelId));
    const channelsWithOutliers = channelsWithData.size;
    const channelsWithoutOutliers = channelIds.length - channelsWithOutliers;
    const channelsToScan = [];
    const cachedChannels = [];
    
    for (const ch of channels) {
      if (channelsWithData.has(ch.id)) {
        cachedChannels.push({
          id: ch.id,
          title: ch.name,
          source: 'cache',
        });
      } else {
        // Check if channel exists but has no recent outliers
        const channelInfo = db.prepare(`
          SELECT id, name, last_scanned_at 
          FROM channels 
          WHERE id = ?
        `).get(ch.id);
        
        if (!channelInfo || !channelInfo.last_scanned_at) {
          // Channel has never been scanned
          channelsToScan.push({
            id: ch.id,
            title: ch.name,
          });
        }
      }
    }
    
    // Format outliers for frontend
    const formattedOutliers = outliers.map(o => ({
      ...o,
      source: 'cache',
      avgViews: o.medianViews,
    }));
    
    const uniqueChannels = new Set(outliers.map(o => o.channelId)).size;
    
    console.log(`[preset-outliers] ${packId}: ${formattedOutliers.length} outliers from ${uniqueChannels} channels (${channelsToScan.length} need scanning)`);
    
    res.json({
      outliers: formattedOutliers,
      cached: cachedChannels,
      toScan: channelsToScan,
      channelsScanned: channelIds.length,
      channelsWithOutliers: channelsWithOutliers,
      channelsWithoutOutliers: channelsWithoutOutliers,
      totalChannels: channelIds.length,
      source: 'local-db',
      lastUpdated: new Date().toISOString(),
      scannedChannelIds: channelIds, // A3: Pass scanned channel IDs for filtering
    });
  } catch (err) {
    console.error('[preset-outliers] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Average Median Views Endpoint (A5) ──
// GET average median_views across specified channels
router.get('/api/channels/avg-median', (req, res) => {
  try {
    const { channelIds } = req.query;
    
    if (!channelIds || !channelIds.trim()) {
      return res.status(400).json({ error: 'channelIds parameter required' });
    }
    
    const { db } = require('./outlierStore');
    const ids = channelIds.split(',').map(id => id.trim()).filter(Boolean);
    
    if (ids.length === 0) {
      return res.json({ avgMedian: 0, count: 0 });
    }
    
    const placeholders = ids.map(() => '?').join(', ');
    const query = `
      SELECT AVG(median_views) as avg_median, COUNT(*) as count
      FROM channels
      WHERE id IN (${placeholders})
        AND median_views > 0
    `;
    
    const result = db.prepare(query).get(...ids);
    
    res.json({
      avgMedian: result.avg_median ? Math.round(result.avg_median) : 0,
      count: result.count || 0,
    });
  } catch (err) {
    console.error('[avg-median] Error:', err);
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
        '7d': 7,
        '30d': 30,
        '90d': 90,
        '6mo': 180,
        '1yr': 365,
      };
      const days = dateMap[dateRange];
      if (days) {
        conditions.push(`published_at >= datetime('now', '-${days} days')`);
      }
    }

    // Duration filter
    const duration = req.query.duration;
    if (duration && duration !== 'all' && req.query.duration) {
      if (duration === '<5') {
        conditions.push('duration_seconds < 300');
      } else if (duration === '5-15') {
        conditions.push('duration_seconds >= 300 AND duration_seconds < 900');
      } else if (duration === '15-30') {
        conditions.push('duration_seconds >= 900 AND duration_seconds < 1800');
      } else if (duration === '30-60') {
        conditions.push('duration_seconds >= 1800 AND duration_seconds < 3600');
      } else if (duration === '60+') {
        conditions.push('duration_seconds >= 3600');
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

// ── Collections / Bookmarks API ──

// GET all collections with item counts
router.get('/api/collections', (req, res) => {
  try {
    const { db } = require('./outlierStore');
    
    const query = `
      SELECT 
        c.id,
        c.name,
        c.created_at,
        COUNT(ci.id) as item_count,
        MAX(ci.added_at) as last_added
      FROM collections c
      LEFT JOIN collection_items ci ON ci.collection_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `;
    
    const collections = db.prepare(query).all();
    res.json({ collections });
  } catch (err) {
    console.error('[collections] GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST create new collection
router.post('/api/collections', express.json(), (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Collection name is required' });
    }
    
    const { db } = require('./outlierStore');
    
    const query = `INSERT INTO collections (name) VALUES (?)`;
    const result = db.prepare(query).run(name.trim());
    
    res.json({
      id: result.lastInsertRowid,
      name: name.trim(),
      created_at: new Date().toISOString(),
      item_count: 0,
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'A collection with this name already exists' });
    }
    console.error('[collections] POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE collection
router.delete('/api/collections/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `DELETE FROM collections WHERE id = ?`;
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[collections] DELETE error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET collection items with full video data
router.get('/api/collections/:id/items', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `
      SELECT 
        ci.id as item_id,
        ci.video_id,
        ci.notes,
        ci.added_at,
        o.title,
        o.views,
        o.multiplier,
        o.channel_median,
        o.published_at,
        o.thumbnail_url,
        o.punch_score,
        c.name as channel_name,
        c.subscriber_count
      FROM collection_items ci
      LEFT JOIN outliers o ON o.video_id = ci.video_id
      LEFT JOIN channels c ON c.id = o.channel_id
      WHERE ci.collection_id = ?
      ORDER BY ci.added_at DESC
    `;
    
    const items = db.prepare(query).all(id);
    res.json({ items });
  } catch (err) {
    console.error('[collections] GET items error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST add video to collection
router.post('/api/collections/:id/items', express.json(), (req, res) => {
  try {
    const { id } = req.params;
    const { video_id, notes = '' } = req.body;
    
    if (!video_id) {
      return res.status(400).json({ error: 'video_id is required' });
    }
    
    const { db } = require('./outlierStore');
    
    const query = `INSERT INTO collection_items (collection_id, video_id, notes) VALUES (?, ?, ?)`;
    const result = db.prepare(query).run(id, video_id, notes);
    
    res.json({
      id: result.lastInsertRowid,
      collection_id: id,
      video_id,
      notes,
      added_at: new Date().toISOString(),
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'This video is already in the collection' });
    }
    console.error('[collections] POST item error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE remove video from collection
router.delete('/api/collections/:id/items/:video_id', (req, res) => {
  try {
    const { id, video_id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `DELETE FROM collection_items WHERE collection_id = ? AND video_id = ?`;
    const result = db.prepare(query).run(id, video_id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Item not found in collection' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[collections] DELETE item error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT update video notes in collection
router.put('/api/collections/:id/items/:video_id', express.json(), (req, res) => {
  try {
    const { id, video_id } = req.params;
    const { notes } = req.body;
    
    const { db } = require('./outlierStore');
    
    const query = `UPDATE collection_items SET notes = ? WHERE collection_id = ? AND video_id = ?`;
    const result = db.prepare(query).run(notes || '', id, video_id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Item not found in collection' });
    }
    
    res.json({ success: true, notes });
  } catch (err) {
    console.error('[collections] PUT item error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET export collection as CSV
router.get('/api/collections/export/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    // Get collection name
    const collection = db.prepare('SELECT name FROM collections WHERE id = ?').get(id);
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    // Get items
    const query = `
      SELECT 
        o.video_id,
        o.title,
        o.views,
        o.multiplier,
        o.published_at,
        c.name as channel_name,
        ci.notes,
        ci.added_at
      FROM collection_items ci
      LEFT JOIN outliers o ON o.video_id = ci.video_id
      LEFT JOIN channels c ON c.id = o.channel_id
      WHERE ci.collection_id = ?
      ORDER BY ci.added_at DESC
    `;
    
    const items = db.prepare(query).all(id);
    
    // Generate CSV
    let csv = 'Video ID,Title,Views,Multiplier,Published,Channel,Notes,Added to Collection\n';
    for (const item of items) {
      const title = item.title ? `"${item.title.replace(/"/g, '""')}"` : '';
      const channel = item.channel_name ? `"${item.channel_name.replace(/"/g, '""')}"` : '';
      const notes = item.notes ? `"${item.notes.replace(/"/g, '""')}"` : '';
      csv += `${item.video_id},${title},${item.views},${item.multiplier},${item.published_at},${channel},${notes},${item.added_at}\n`;
    }
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${collection.name.replace(/[^a-z0-9]/gi, '_')}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('[collections] export error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST find similar videos by title pattern
router.post('/api/find-similar', express.json(), (req, res) => {
  try {
    const { title, video_id } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }

    const { db } = require('./outlierStore');
    
    // 1. Extract keywords from the title (split, filter stopwords, get significant words)
    const stopwords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'is', 'was', 'are', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his', 'her', 'its', 'our', 'their']);
    
    const words = title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopwords.has(w));
    
    if (words.length === 0) {
      return res.json({ similar: [] });
    }

    // 2. Build a search query that looks for titles with 3+ matching keywords
    // Using LIKE for each word
    const likeConditions = words.map(() => `LOWER(outliers.title) LIKE ?`).join(' OR ');
    const likeParams = words.map(w => `%${w}%`);
    
    // 3. Also try to detect the same formula pattern (simple heuristics)
    let patternCondition = '';
    let patternParams = [];
    
    // Detect common patterns
    if (/^I\s+\w+/i.test(title)) {
      patternCondition = ` OR LOWER(outliers.title) LIKE 'i %'`;
    } else if (/^How\s+to/i.test(title)) {
      patternCondition = ` OR LOWER(outliers.title) LIKE 'how to%'`;
    } else if (/^Why\s+/i.test(title)) {
      patternCondition = ` OR LOWER(outliers.title) LIKE 'why %'`;
    } else if (/^\d+\s+/i.test(title)) {
      patternCondition = ` OR LOWER(outliers.title) LIKE '[0-9]%'`;
    } else if (/\?$/.test(title)) {
      patternCondition = ` OR outliers.title LIKE '%?'`;
    }

    // 4. Get channel subscriber tier (for similar-sized channels)
    let subTierCondition = '';
    let subTierParams = [];
    
    // Query for subscriber count
    const videoQuery = db.prepare(`
      SELECT o.subscriber_snapshot, c.subscriber_count
      FROM outliers o
      LEFT JOIN channels c ON c.id = o.channel_id
      WHERE o.video_id = ?
      LIMIT 1
    `).get(video_id);
    
    if (videoQuery) {
      const subs = videoQuery.subscriber_snapshot || videoQuery.subscriber_count || 0;
      if (subs > 0) {
        // Define tier ranges (logarithmic-ish)
        let minSubs, maxSubs;
        if (subs < 10000) {
          minSubs = 0;
          maxSubs = 50000;
        } else if (subs < 100000) {
          minSubs = 5000;
          maxSubs = 500000;
        } else if (subs < 1000000) {
          minSubs = 50000;
          maxSubs = 5000000;
        } else {
          minSubs = 100000;
          maxSubs = 100000000;
        }
        
        subTierCondition = ` AND (o.subscriber_snapshot BETWEEN ? AND ? OR c.subscriber_count BETWEEN ? AND ?)`;
        subTierParams = [minSubs, maxSubs, minSubs, maxSubs];
      }
    }

    // 5. Build final query
    const query = `
      SELECT 
        o.video_id,
        o.title,
        o.multiplier,
        o.views,
        o.channel_median,
        o.published_at,
        o.thumbnail_url,
        c.name as channel_name,
        c.subscriber_count
      FROM outliers o
      LEFT JOIN channels c ON c.id = o.channel_id
      WHERE 
        (${likeConditions}${patternCondition})
        ${video_id ? 'AND o.video_id != ?' : ''}
        ${subTierCondition}
      ORDER BY o.multiplier DESC
      LIMIT 10
    `;

    const params = [
      ...likeParams,
      ...(video_id ? [video_id] : []),
      ...subTierParams,
    ];

    const results = db.prepare(query).all(...params);

    res.json({ 
      similar: results.map(r => ({
        video_id: r.video_id,
        title: r.title,
        multiplier: r.multiplier,
        views: r.views,
        channel_median: r.channel_median,
        published_at: r.published_at,
        thumbnail_url: r.thumbnail_url,
        channel_name: r.channel_name,
        subscriber_count: r.subscriber_count,
      }))
    });
  } catch (err) {
    console.error('[find-similar] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Alerts / Trend Monitoring API ──

// GET list active watches
router.get('/api/watches', (req, res) => {
  try {
    const { db } = require('./outlierStore');
    
    const query = `
      SELECT 
        w.*,
        COUNT(a.id) as alert_count
      FROM keyword_watches w
      LEFT JOIN trend_alerts a ON a.watch_id = w.id AND a.dismissed = 0
      GROUP BY w.id
      ORDER BY w.created_at DESC
    `;
    
    const watches = db.prepare(query).all();
    res.json({ watches });
  } catch (err) {
    console.error('[watches] GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST create watch
router.post('/api/watches', express.json(), (req, res) => {
  try {
    const { keyword, min_views = 100000, niche } = req.body;
    
    if (!keyword || !keyword.trim()) {
      return res.status(400).json({ error: 'Keyword is required' });
    }
    
    const { db } = require('./outlierStore');
    
    const query = `INSERT INTO keyword_watches (keyword, min_views, niche) VALUES (?, ?, ?)`;
    const result = db.prepare(query).run(keyword.trim(), min_views, niche || null);
    
    res.json({
      id: result.lastInsertRowid,
      keyword: keyword.trim(),
      min_views,
      niche,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[watches] POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE remove watch
router.delete('/api/watches/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `DELETE FROM keyword_watches WHERE id = ?`;
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Watch not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[watches] DELETE error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET recent alerts (undismissed)
router.get('/api/alerts', (req, res) => {
  try {
    const { db } = require('./outlierStore');
    
    const query = `
      SELECT 
        a.*,
        w.keyword,
        w.min_views as threshold
      FROM trend_alerts a
      LEFT JOIN keyword_watches w ON w.id = a.watch_id
      WHERE a.dismissed = 0
      ORDER BY a.detected_at DESC
      LIMIT 50
    `;
    
    const alerts = db.prepare(query).all();
    res.json({ alerts });
  } catch (err) {
    console.error('[alerts] GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST dismiss alert
router.post('/api/alerts/:id/dismiss', (req, res) => {
  try {
    const { id } = req.params;
    const { db } = require('./outlierStore');
    
    const query = `UPDATE trend_alerts SET dismissed = 1 WHERE id = ?`;
    const result = db.prepare(query).run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('[alerts] dismiss error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST trigger alert check (manual or from scanner)
router.post('/api/alerts/check', express.json(), (req, res) => {
  try {
    const { db } = require('./outlierStore');
    
    // Get all active watches
    const watches = db.prepare('SELECT * FROM keyword_watches').all();
    
    let newAlerts = 0;
    
    for (const watch of watches) {
      // Search outliers for matching videos
      const query = `
        SELECT 
          o.video_id,
          o.title,
          o.views,
          c.name as channel_name
        FROM outliers o
        LEFT JOIN channels c ON c.id = o.channel_id
        WHERE 
          LOWER(o.title) LIKE LOWER(?)
          AND o.views >= ?
          ${watch.niche ? 'AND o.niche_id = ?' : ''}
          AND o.published_at >= datetime('now', '-7 days')
          AND NOT EXISTS (
            SELECT 1 FROM trend_alerts 
            WHERE video_id = o.video_id AND watch_id = ?
          )
        LIMIT 10
      `;
      
      const params = watch.niche
        ? [`%${watch.keyword}%`, watch.min_views, watch.niche, watch.id]
        : [`%${watch.keyword}%`, watch.min_views, watch.id];
      
      const matches = db.prepare(query).all(...params);
      
      // Create alerts for new matches
      const insertAlert = db.prepare(`
        INSERT INTO trend_alerts (watch_id, video_id, title, channel_name, views)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      for (const match of matches) {
        insertAlert.run(
          watch.id,
          match.video_id,
          match.title,
          match.channel_name,
          match.views
        );
        newAlerts++;
      }
      
      // Update last_triggered
      if (matches.length > 0) {
        db.prepare('UPDATE keyword_watches SET last_triggered = ? WHERE id = ?')
          .run(new Date().toISOString(), watch.id);
      }
    }
    
    res.json({ 
      success: true, 
      newAlerts,
      watchesChecked: watches.length 
    });
  } catch (err) {
    console.error('[alerts] check error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
