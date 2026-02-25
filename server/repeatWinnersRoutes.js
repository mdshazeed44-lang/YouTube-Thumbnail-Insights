/**
 * Repeat Winners & Formula Catalog API Routes
 * Channels with multiple outliers + pattern extraction across titles
 */

const { Router } = require('express');
const { db } = require('./outlierStore');
const { detectFormulas } = require('./formulaDetector');

const router = Router();

// Shared helper: apply min_views/max_views filter to an array of objects with .views
function applyViewFilter(rows, query) {
  const minViews = parseInt(query.min_views) || 0;
  const maxViews = query.max_views ? parseInt(query.max_views) : null;
  if (!minViews && !maxViews) return rows;
  return rows.filter(r => {
    const v = r.views || 0;
    if (minViews > 0 && v < minViews) return false;
    if (maxViews && v > maxViews) return false;
    return true;
  });
}

// Shared helper: parse days from query, return { days, isAllTime, since }
function parseDaysQuery(query, defaultDays = 90) {
  let days = defaultDays;
  if (query.days !== undefined) {
    const parsed = parseInt(query.days);
    days = isNaN(parsed) ? defaultDays : parsed;
  }
  const isAllTime = days === 0 || days >= 9999;
  const since = isAllTime ? null : new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  return { days, isAllTime, since };
}

// Cache for pattern analysis (channelId -> { patterns, timestamp })
const patternCache = new Map();
const CACHE_TTL = 3600000; // 1 hour in milliseconds

// Helper: Clear expired cache entries
function cleanCache() {
  const now = Date.now();
  for (const [key, value] of patternCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      patternCache.delete(key);
    }
  }
}

// Helper: Format subscriber count
function formatSubCount(count) {
  if (!count) return '0';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
}

// Helper: Pluralize words
function pluralize(count, singular, plural) {
  return count === 1 ? singular : plural || `${singular}s`;
}

// ── GET /api/repeat-winners/leaderboard ──
// Main channel leaderboard with filtering and sorting
router.get('/api/repeat-winners/leaderboard', (req, res) => {
  try {
    const sort = req.query.sort || 'outliers'; // outliers|win_rate|avg_multiplier|mega_viral
    const niche = req.query.niche; // comma-separated niche labels
    const sub_min = parseInt(req.query.sub_min) || 0;
    const sub_max = parseInt(req.query.sub_max) || 999999999;
    const min_tier = req.query.min_tier; // mega-viral|viral|strong|notable
    const search = req.query.search; // channel name search
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 50, 100); // Default 50 per page
    const offset = (page - 1) * limit;

    // Build WHERE clauses
    const whereClauses = ["c.pipeline_status = 'ready'"];
    const params = [];

    if (niche) {
      const niches = niche.split(',').map(n => n.trim());
      const nichePlaceholders = niches.map(() => '?').join(',');
      whereClauses.push(`n.label IN (${nichePlaceholders})`);
      params.push(...niches);
    }

    if (sub_min > 0) {
      whereClauses.push('c.subscriber_count >= ?');
      params.push(sub_min);
    }

    if (sub_max < 999999999) {
      whereClauses.push('c.subscriber_count <= ?');
      params.push(sub_max);
    }

    if (search) {
      whereClauses.push('c.name LIKE ?');
      params.push(`%${search}%`);
    }

    const whereClause = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    // Build the main query
    let query = `
      SELECT 
        c.name as channel_name,
        c.id as channel_id,
        c.subscriber_count,
        c.niche_id,
        n.label as niche,
        c.total_videos_scanned,
        COUNT(o.id) as outlier_count,
        ROUND(AVG(o.multiplier), 2) as avg_multiplier,
        MAX(o.multiplier) as max_multiplier,
        SUM(CASE WHEN o.tier='mega-viral' THEN 1 ELSE 0 END) as mega_count,
        SUM(CASE WHEN o.tier='viral' THEN 1 ELSE 0 END) as viral_count,
        SUM(CASE WHEN o.tier='strong' THEN 1 ELSE 0 END) as strong_count,
        SUM(CASE WHEN o.tier='notable' THEN 1 ELSE 0 END) as notable_count
      FROM channels c
      JOIN outliers o ON c.id = o.channel_id
      LEFT JOIN niches n ON c.niche_id = n.id
      ${whereClause}
      GROUP BY c.id
      HAVING outlier_count >= 2
    `;

    // Apply tier filter via HAVING
    if (min_tier) {
      const tierMap = {
        'mega-viral': 'mega_count > 0',
        'viral': 'viral_count > 0',
        'strong': 'strong_count > 0',
        'notable': 'notable_count > 0'
      };
      if (tierMap[min_tier]) {
        query += ` AND ${tierMap[min_tier]}`;
      }
    }

    // Apply sorting
    const sortMap = {
      'outliers': 'outlier_count DESC',
      'win_rate': '(CAST(outlier_count AS REAL) / NULLIF(c.total_videos_scanned, 0)) DESC',
      'avg_multiplier': 'avg_multiplier DESC',
      'mega_viral': 'mega_count DESC, outlier_count DESC'
    };
    const orderBy = sortMap[sort] || 'outlier_count DESC';
    query += ` ORDER BY ${orderBy}`;

    // Count total results (before pagination)
    const countQuery = `
      SELECT COUNT(*) as total
      FROM (${query})
    `;
    const countResult = db.prepare(countQuery).get(...params);
    const total = countResult.total;

    // Apply pagination
    query += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const channels = db.prepare(query).all(...params);

    // For each channel, get best hit details
    const channelsWithDetails = channels.map(ch => {
      const bestHitQuery = `
        SELECT title, video_id, multiplier
        FROM outliers
        WHERE channel_id = ?
        ORDER BY multiplier DESC
        LIMIT 1
      `;
      const bestHit = db.prepare(bestHitQuery).get(ch.channel_id);

      // Compute win_rate with proper formula
      let win_rate = 0;
      if (ch.total_videos_scanned > 0) {
        const computed = ((ch.outlier_count / ch.total_videos_scanned) * 100);
        // Cap at 99% if it calculates to 100%
        win_rate = computed >= 100 ? 99 : computed;
      }

      return {
        ...ch,
        best_hit_title: bestHit?.title || '',
        best_hit_video_id: bestHit?.video_id || '',
        best_hit_multiplier: bestHit?.multiplier || 0,
        win_rate: parseFloat(win_rate.toFixed(1)),
        subscriber_count_formatted: formatSubCount(ch.subscriber_count),
        // Add helper text for UI
        outlier_text: `${ch.outlier_count} ${pluralize(ch.outlier_count, 'outlier')}`,
        video_text: `${ch.total_videos_scanned} ${pluralize(ch.total_videos_scanned, 'video')}`,
      };
    });

    res.json({
      channels: channelsWithDetails,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('[repeat-winners/leaderboard] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/repeat-winners/channels/:channelId/patterns ──
// Winning patterns for a specific channel (cached)
router.get('/api/repeat-winners/channels/:channelId/patterns', (req, res) => {
  try {
    const { channelId } = req.params;

    // Check cache first
    cleanCache();
    const cached = patternCache.get(channelId);
    if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
      return res.json(cached.data);
    }

    // Fetch channel outliers
    const outliersQuery = `
      SELECT title, video_id, multiplier, views, tier, published_at
      FROM outliers
      WHERE channel_id = ?
      ORDER BY multiplier DESC
    `;
    const outliers = db.prepare(outliersQuery).all(channelId);

    if (outliers.length < 3) {
      return res.json({
        channel_id: channelId,
        patterns: [],
        message: 'Not enough outliers for pattern analysis (need 3+)'
      });
    }

    // Multi-tier pattern detection:
    // 1. Try formulaDetector Tier 1 patterns (specific templates like "I Tried X for Y")
    // 2. Fall back to structural patterns (Tutorial, How-To, Listicle, Question, etc.)
    // 3. Word-overlap clustering for repeated structural phrases
    const { matchTier1Pattern } = require('./formulaDetector');
    
    // Structural pattern matchers (broader than Tier 1)
    // Ordered most-specific first — a title can match multiple but gets assigned to the FIRST match
    const STRUCTURAL_PATTERNS = [
      { regex: /\b(?:game|gameplay)\b.*\b(?:tutorial|course)\b|\b(?:tutorial|course)\b.*\b(?:game|gameplay)\b/i, name: 'Game Dev Tutorial' },
      { regex: /\b(?:build|create|make|code)\b.*\b(?:app|website|project|clone|game)\b/i, name: 'Build Project' },
      { regex: /\b(?:beginner|beginners|from scratch|for beginners|complete guide|full guide)\b/i, name: 'Beginner Guide' },
      { regex: /\b(?:in \d+\s*(?:minutes?|mins?|hours?|days?))\b/i, name: 'Time-Bound' },
      { regex: /\b(?:vs\.?|versus|compared)\b/i, name: 'Comparison' },
      { regex: /\b(?:review|honest review|unboxing)\b/i, name: 'Review' },
      { regex: /\b(?:challenge|i tried|i spent|i did)\b/i, name: 'Challenge/Story' },
      { regex: /\b(?:secret|truth|exposed|reveal|finally|nobody)\b/i, name: 'Reveal/Secret' },
      { regex: /^\d+\s|\b\d+\s+(?:ways|tips|things|reasons|steps|tricks|secrets|facts|ideas|hacks|mistakes)\b/i, name: 'Listicle' },
      { regex: /\?$|\?[\s"')\]]$/, name: 'Question' },
      { regex: /\b(?:how to|how i)\b/i, name: 'How-To' },
      { regex: /\b(?:tutorial|course|crash course)\b/i, name: 'Tutorial' },
    ];
    
    // Group outliers by pattern
    const patternGroups = new Map();

    for (const outlier of outliers) {
      // Try Tier 1 first (most specific)
      let pattern = matchTier1Pattern(outlier.title);
      
      // Fall back to structural patterns
      if (!pattern) {
        for (const sp of STRUCTURAL_PATTERNS) {
          if (sp.regex.test(outlier.title)) {
            pattern = sp.name;
            break;
          }
        }
      }
      
      if (pattern) {
        if (!patternGroups.has(pattern)) {
          patternGroups.set(pattern, []);
        }
        patternGroups.get(pattern).push(outlier);
      }
    }
    
    // Tier 3: Word-overlap clustering for unmatched outliers
    // Find common 2-3 word phrases across titles
    const unmatchedOutliers = outliers.filter(o => {
      for (const [, videos] of patternGroups) {
        if (videos.some(v => v.video_id === o.video_id)) return false;
      }
      return true;
    });
    
    if (unmatchedOutliers.length >= 2) {
      // Extract common bigrams/trigrams
      const phraseCount = new Map();
      for (const o of unmatchedOutliers) {
        const words = o.title.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 2);
        for (let i = 0; i < words.length - 1; i++) {
          const bigram = `${words[i]} ${words[i+1]}`;
          if (!phraseCount.has(bigram)) phraseCount.set(bigram, []);
          phraseCount.get(bigram).push(o);
        }
      }
      // Add clusters with 2+ videos sharing a phrase
      for (const [phrase, videos] of phraseCount) {
        const uniqueVideos = [...new Map(videos.map(v => [v.video_id, v])).values()];
        if (uniqueVideos.length >= 2) {
          const patternName = phrase.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ' Theme';
          if (!patternGroups.has(patternName)) {
            patternGroups.set(patternName, uniqueVideos);
          }
        }
      }
    }

    // Build pattern results
    const patterns = Array.from(patternGroups.entries())
      .map(([template, videos]) => {
        const count = videos.length;
        const avg_multiplier = videos.reduce((sum, v) => sum + v.multiplier, 0) / count;
        const is_proven = count >= 3;

        return {
          template,
          count,
          avg_multiplier: parseFloat(avg_multiplier.toFixed(2)),
          is_proven,
          // Add helper text for UI
          count_text: `${count} ${pluralize(count, 'video')}`,
          matching_videos: videos.map(v => ({
            video_id: v.video_id,
            title: v.title,
            views: v.views,
            multiplier: v.multiplier,
            tier: v.tier,
            published_at: v.published_at
          }))
        };
      })
      .sort((a, b) => b.avg_multiplier - a.avg_multiplier);

    const result = {
      channel_id: channelId,
      patterns,
      total_outliers: outliers.length
    };

    // Cache the result
    patternCache.set(channelId, {
      data: result,
      timestamp: Date.now()
    });

    res.json(result);
  } catch (err) {
    console.error('[repeat-winners/channels/:channelId/patterns] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/repeat-winners/channels/:channelId/outliers ──
// Channel's outlier videos
router.get('/api/repeat-winners/channels/:channelId/outliers', (req, res) => {
  try {
    const { channelId } = req.params;

    const query = `
      SELECT 
        video_id,
        title,
        views,
        multiplier,
        tier,
        published_at,
        duration_seconds
      FROM outliers
      WHERE channel_id = ?
      ORDER BY multiplier DESC
    `;

    const outliers = db.prepare(query).all(channelId);

    res.json({
      channel_id: channelId,
      outliers,
      count: outliers.length
    });
  } catch (err) {
    console.error('[repeat-winners/channels/:channelId/outliers] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/repeat-winners/channels/:channelId/insights ──
// Channel analytics and insights
router.get('/api/repeat-winners/channels/:channelId/insights', (req, res) => {
  try {
    const { channelId } = req.params;

    // Get channel info
    const channelQuery = `
      SELECT 
        name,
        subscriber_count,
        median_views,
        total_videos_scanned,
        niche_id
      FROM channels
      WHERE id = ?
    `;
    const channel = db.prepare(channelQuery).get(channelId);

    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Get niche label
    const nicheQuery = `SELECT label FROM niches WHERE id = ?`;
    const niche = db.prepare(nicheQuery).get(channel.niche_id);

    // Get outlier stats
    const outliersQuery = `
      SELECT 
        COUNT(*) as outlier_count,
        tier,
        strftime('%Y-%m', published_at) as month,
        multiplier,
        published_at
      FROM outliers
      WHERE channel_id = ?
      GROUP BY tier
    `;
    const outliers = db.prepare(outliersQuery).all(channelId);

    // Tier breakdown
    const tier_breakdown = {
      'mega-viral': 0,
      'viral': 0,
      'strong': 0,
      'notable': 0
    };
    outliers.forEach(row => {
      if (tier_breakdown.hasOwnProperty(row.tier)) {
        tier_breakdown[row.tier] += row.outlier_count;
      }
    });

    const total_outliers = Object.values(tier_breakdown).reduce((a, b) => a + b, 0);

    // Most active month
    const monthQuery = `
      SELECT 
        strftime('%Y-%m', published_at) as month,
        COUNT(*) as count
      FROM outliers
      WHERE channel_id = ? AND published_at IS NOT NULL
      GROUP BY month
      ORDER BY count DESC
      LIMIT 1
    `;
    const mostActiveMonth = db.prepare(monthQuery).get(channelId);

    // Growth trend: compare recent vs older outliers
    const recentQuery = `
      SELECT AVG(multiplier) as avg_mult
      FROM (
        SELECT multiplier
        FROM outliers
        WHERE channel_id = ? AND published_at IS NOT NULL
        ORDER BY published_at DESC
        LIMIT 5
      )
    `;
    const recentAvg = db.prepare(recentQuery).get(channelId);

    const olderQuery = `
      SELECT AVG(multiplier) as avg_mult
      FROM (
        SELECT multiplier
        FROM outliers
        WHERE channel_id = ? AND published_at IS NOT NULL
        ORDER BY published_at ASC
        LIMIT 5
      )
    `;
    const olderAvg = db.prepare(olderQuery).get(channelId);

    let growth_trend = 'stable';
    if (recentAvg?.avg_mult && olderAvg?.avg_mult) {
      const diff = recentAvg.avg_mult - olderAvg.avg_mult;
      if (diff > 2) growth_trend = 'improving';
      else if (diff < -2) growth_trend = 'declining';
    }

    // Outlier rate
    const outlier_rate = channel.total_videos_scanned > 0
      ? ((total_outliers / channel.total_videos_scanned) * 100).toFixed(1)
      : '0.0';

    // Get top pattern for insight text
    const patternsQuery = `
      SELECT title
      FROM outliers
      WHERE channel_id = ?
      ORDER BY multiplier DESC
      LIMIT 10
    `;
    const topOutliers = db.prepare(patternsQuery).all(channelId);
    
    let sweetSpotInsight = null;
    if (topOutliers.length >= 3) {
      const { matchTier1Pattern } = require('./formulaDetector');
      const patternCounts = new Map();
      
      for (const outlier of topOutliers) {
        const pattern = matchTier1Pattern(outlier.title);
        if (pattern) {
          patternCounts.set(pattern, (patternCounts.get(pattern) || 0) + 1);
        }
      }
      
      if (patternCounts.size > 0) {
        const topPattern = Array.from(patternCounts.entries())
          .sort((a, b) => b[1] - a[1])[0];
        
        if (topPattern) {
          const [pattern, count] = topPattern;
          const percentage = ((count / total_outliers) * 100).toFixed(0);
          sweetSpotInsight = `This channel's sweet spot is "${pattern}" — ${percentage}% of outliers use it`;
        }
      }
    }

    if (!sweetSpotInsight) {
      sweetSpotInsight = total_outliers < 5 
        ? 'Scan more videos for deeper insights'
        : 'This channel has diverse winning patterns';
    }

    res.json({
      channel_id: channelId,
      channel_name: channel.name,
      niche: niche?.label || 'Unknown',
      median_views: channel.median_views,
      subscriber_count: channel.subscriber_count,
      total_videos_scanned: channel.total_videos_scanned,
      outlier_rate: parseFloat(outlier_rate),
      tier_breakdown,
      most_active_month: mostActiveMonth?.month || null,
      most_active_month_count: mostActiveMonth?.count || 0,
      growth_trend,
      sweet_spot_insight: sweetSpotInsight
    });
  } catch (err) {
    console.error('[repeat-winners/channels/:channelId/insights] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/repeat-winners/shared-patterns ──
// Cross-channel patterns used by 3+ repeat winner channels
router.get('/api/repeat-winners/shared-patterns', (req, res) => {
  try {
    // Get all repeat winner channels (2+ outliers)
    const channelsQuery = `
      SELECT DISTINCT c.id, c.name, c.niche_id
      FROM channels c
      JOIN outliers o ON c.id = o.channel_id
      WHERE c.pipeline_status = 'ready'
      GROUP BY c.id
      HAVING COUNT(o.id) >= 2
    `;
    const channels = db.prepare(channelsQuery).all();

    // Get all outliers from these channels
    const channelIds = channels.map(c => c.id);
    const placeholders = channelIds.map(() => '?').join(',');
    
    const outliersQuery = `
      SELECT 
        o.title,
        o.video_id,
        o.multiplier,
        o.views,
        o.channel_id,
        c.name as channel_name,
        n.label as niche
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE o.channel_id IN (${placeholders})
      ORDER BY o.multiplier DESC
    `;
    const outliers = db.prepare(outliersQuery).all(...channelIds);

    // Group by pattern and count unique channels
    const { matchTier1Pattern } = require('./formulaDetector');
    const patternMap = new Map(); // pattern -> { channels: Set, videos: [], avg_mult }

    for (const outlier of outliers) {
      const pattern = matchTier1Pattern(outlier.title);
      if (pattern) {
        if (!patternMap.has(pattern)) {
          patternMap.set(pattern, {
            channels: new Set(),
            videos: [],
            total_multiplier: 0
          });
        }
        const data = patternMap.get(pattern);
        data.channels.add(outlier.channel_id);
        data.videos.push({
          video_id: outlier.video_id,
          title: outlier.title,
          multiplier: outlier.multiplier,
          views: outlier.views,
          channel_name: outlier.channel_name,
          niche: outlier.niche
        });
        data.total_multiplier += outlier.multiplier;
      }
    }

    // Filter patterns used by 3+ channels, then get TOP 5
    const sharedPatterns = Array.from(patternMap.entries())
      .filter(([pattern, data]) => data.channels.size >= 3)
      .map(([pattern, data]) => {
        const channel_count = data.channels.size;
        const avg_multiplier = data.total_multiplier / data.videos.length;
        
        // Get channel names
        const channelNames = [...data.channels].map(chId => {
          const ch = channels.find(c => c.id === chId);
          return ch ? ch.name : 'Unknown';
        });

        // Get top 5 example titles
        const example_titles = data.videos
          .sort((a, b) => b.multiplier - a.multiplier)
          .slice(0, 5);

        return {
          pattern_template: pattern,
          channel_count,
          channels: channelNames,
          avg_multiplier: parseFloat(avg_multiplier.toFixed(2)),
          example_titles,
          // Helper text for UI
          channel_count_text: `${channel_count} ${pluralize(channel_count, 'channel')}`
        };
      })
      .sort((a, b) => b.channel_count - a.channel_count)
      .slice(0, 5); // TOP 5 patterns only

    res.json({
      patterns: sharedPatterns,
      count: sharedPatterns.length,
      total_patterns_found: patternMap.size
    });
  } catch (err) {
    console.error('[repeat-winners/shared-patterns] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/repeat-winners/niches ──
// Available niches that have repeat winners
router.get('/api/repeat-winners/niches', (req, res) => {
  try {
    const query = `
      SELECT DISTINCT n.id, n.label, COUNT(DISTINCT c.id) as channel_count
      FROM niches n
      JOIN channels c ON n.id = c.niche_id
      JOIN outliers o ON c.id = o.channel_id
      WHERE c.pipeline_status = 'ready'
      GROUP BY n.id, n.label
      HAVING COUNT(DISTINCT c.id) >= 1
      ORDER BY n.label ASC
    `;

    const niches = db.prepare(query).all();

    res.json({
      niches,
      count: niches.length
    });
  } catch (err) {
    console.error('[repeat-winners/niches] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// LEGACY ENDPOINTS (keeping for backward compatibility)
// ═══════════════════════════════════════════════════════════════════

// ── GET /api/repeat-winners ──
// Returns channels with 3+ outlier videos, sorted by outlier count then avg multiplier
router.get('/api/repeat-winners', (req, res) => {
  try {
    const minOutliers = parseInt(req.query.min) || 3;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);

    const query = `
      SELECT 
        c.id as channel_id,
        c.name as channel_name,
        c.niche_id,
        n.label as niche,
        c.last_scanned_at,
        COUNT(o.id) as outlier_count,
        ROUND(AVG(o.multiplier), 2) as avg_multiplier,
        GROUP_CONCAT(
          json_object(
            'title', o.title,
            'video_id', o.video_id,
            'multiplier', o.multiplier,
            'views', o.views,
            'published_at', o.published_at,
            'tier', o.tier
          )
        ) as outlier_titles_json
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      GROUP BY c.id
      HAVING outlier_count >= ?
      ORDER BY outlier_count DESC, avg_multiplier DESC
      LIMIT ?
    `;

    const rows = db.prepare(query).all(minOutliers, limit);

    // Parse the JSON-concatenated titles
    const channels = rows.map(row => {
      let titles = [];
      try {
        // SQLite GROUP_CONCAT with json_object creates comma-separated JSON objects
        const jsonStr = `[${row.outlier_titles_json}]`;
        titles = JSON.parse(jsonStr);
        // Sort titles by multiplier desc
        titles.sort((a, b) => b.multiplier - a.multiplier);
      } catch (e) {
        console.error('[repeat-winners] JSON parse error:', e.message);
      }

      return {
        channel_id: row.channel_id,
        channel_name: row.channel_name,
        niche_id: row.niche_id,
        niche: row.niche || 'Unknown',
        last_scanned_at: row.last_scanned_at,
        outlier_count: row.outlier_count,
        avg_multiplier: row.avg_multiplier,
        outlier_titles: titles,
      };
    });

    res.json({
      channels,
      count: channels.length,
    });
  } catch (err) {
    console.error('[repeat-winners] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/title-formulas ──
// Extract common title patterns using the new three-tier detection system
router.get('/api/title-formulas', (req, res) => {
  try {
    // Track old vs new formula counts for comparison
    const startTime = Date.now();
    
    // Fetch all outliers (use first_seen_at if published_at is NULL)
    let days = 9999; // Default: all-time (was 90 — too narrow, missed most data)
    if (req.query.days !== undefined) {
      const parsed = parseInt(req.query.days);
      days = isNaN(parsed) ? 9999 : parsed;
    }
    const isAllTime = days === 0 || days >= 9999;
    
    let query, outliers;
    
    if (isAllTime) {
      // All-time query: no date filter
      query = `
        SELECT 
          o.title,
          o.video_id,
          o.multiplier,
          o.views,
          o.channel_id,
          o.published_at,
          o.punch_score,
          c.name as channel_name,
          c.niche_id,
          n.label as niche,
          c.subscriber_count
        FROM outliers o
        JOIN channels c ON o.channel_id = c.id
        LEFT JOIN niches n ON c.niche_id = n.id
        WHERE c.pipeline_status = 'ready'
        ORDER BY o.multiplier DESC
      `;
      outliers = db.prepare(query).all();
    } else {
      // Time-filtered query
      const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
      query = `
        SELECT 
          o.title,
          o.video_id,
          o.multiplier,
          o.views,
          o.channel_id,
          o.published_at,
          o.punch_score,
          c.name as channel_name,
          c.niche_id,
          n.label as niche,
          c.subscriber_count
        FROM outliers o
        JOIN channels c ON o.channel_id = c.id
        LEFT JOIN niches n ON c.niche_id = n.id
        WHERE (o.published_at >= ? OR (o.published_at IS NULL AND o.first_seen_at >= ?))
        AND c.pipeline_status = 'ready'
        ORDER BY o.multiplier DESC
      `;
      outliers = db.prepare(query).all(since, since);
    }
    
    // Apply view range filter
    const minViews = parseInt(req.query.min_views) || 0;
    const maxViews = req.query.max_views ? parseInt(req.query.max_views) : null;
    if (minViews > 0 || maxViews) {
      outliers = outliers.filter(o => {
        if (minViews > 0 && (o.views || 0) < minViews) return false;
        if (maxViews && (o.views || 0) > maxViews) return false;
        return true;
      });
    }

    console.log(`[title-formulas] Analyzing ${outliers.length} outliers ${isAllTime ? '(all-time)' : `from last ${days} days`}${minViews > 0 || maxViews ? ` (views: ${minViews}-${maxViews || '∞'})` : ''}`);

    // Build channel data map for size breakdown
    const channelData = new Map();
    for (const outlier of outliers) {
      if (!channelData.has(outlier.channel_id)) {
        channelData.set(outlier.channel_id, {
          subscriber_count: outlier.subscriber_count || 0,
          name: outlier.channel_name,
          niche: outlier.niche
        });
      }
    }

    // Run the new three-tier detection system
    let formulas = detectFormulas(outliers, channelData);
    
    // Sort formulas based on sort parameter
    const sortBy = req.query.sort || 'best';
    if (sortBy === 'best') {
      formulas.sort((a, b) => (b.best_score || 0) - (a.best_score || 0));
    } else if (sortBy === 'multiplier') {
      formulas.sort((a, b) => b.avg_multiplier - a.avg_multiplier);
    } else if (sortBy === 'videos') {
      formulas.sort((a, b) => b.video_count - a.video_count);
    } else if (sortBy === 'channels') {
      formulas.sort((a, b) => b.channel_count - a.channel_count);
    }

    // Save formula snapshot for trend tracking + persist to patterns tables
    const { saveFormulaSnapshot, persistFormulasToDb } = require('./formulaDetector');
    saveFormulaSnapshot(formulas);
    persistFormulasToDb(formulas);
    
    const elapsedMs = Date.now() - startTime;
    
    console.log(`[title-formulas] Detection complete in ${elapsedMs}ms`);
    console.log(`[title-formulas] Found ${formulas.length} high-quality formulas`);

    // Optional channel_ids filter
    const channelIdsParam = req.query.channel_ids
    if (channelIdsParam) {
      const filterChannelIds = new Set(channelIdsParam.split(','))
      formulas = formulas.filter(f => 
        f.example_titles?.some(v => filterChannelIds.has(v.channel_id))
      )
    }

    // Optional niche filter
    const nicheParam = req.query.niche
    if (nicheParam) {
      formulas = formulas.filter(f => f.niches?.includes(nicheParam))
    }

    res.json({
      formulas,
      total_outliers_analyzed: outliers.length,
      formulas_found: formulas.length,
      detection_time_ms: elapsedMs,
      system_version: '3-tier',
    });
  } catch (err) {
    console.error('[title-formulas] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/sub-formula-videos ──
// Returns full video data for a sub-formula's parent + qualifier pattern
router.get('/api/sub-formula-videos', (req, res) => {
  try {
    const db = require('./outlierStore').getDb();
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'id required' });
    
    const sf = db.prepare('SELECT * FROM sub_formulas WHERE id = ?').get(id);
    if (!sf) return res.status(404).json({ error: 'not found' });
    
    const videoIds = JSON.parse(sf.example_video_ids || '[]');
    if (videoIds.length === 0) return res.json({ videos: [] });
    
    // Fetch in batches if needed (SQLite has variable limit)
    let videos = [];
    const batchSize = 500;
    for (let i = 0; i < videoIds.length; i += batchSize) {
      const batch = videoIds.slice(i, i + batchSize);
      const placeholders = batch.map(() => '?').join(',');
      const rows = db.prepare(`
        SELECT video_id, title, views, multiplier, channel_id, niche_id, 
               thumbnail_url, published_at
        FROM outliers WHERE video_id IN (${placeholders})
        ORDER BY multiplier DESC
      `).all(...batch);
      videos.push(...rows);
    }
    videos.sort((a, b) => b.multiplier - a.multiplier);
    
    // Also get channel names
    const channelIds = [...new Set(videos.map(v => v.channel_id))];
    const channelMap = {};
    if (channelIds.length > 0) {
      const chPlaceholders = channelIds.map(() => '?').join(',');
      const channels = db.prepare(`SELECT id, name FROM channels WHERE id IN (${chPlaceholders})`).all(...channelIds);
      channels.forEach(c => channelMap[c.id] = c.name);
    }
    
    const enriched = videos.map(v => ({
      ...v,
      channel_name: channelMap[v.channel_id] || v.channel_id,
    }));
    
    res.json({ videos: enriched, subFormula: sf });
  } catch (err) {
    console.error('[sub-formula-videos] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/sub-formulas ──
router.get('/api/sub-formulas', (req, res) => {
  try {
    const db = require('./outlierStore').getDb();
    const { parent, sort } = req.query;
    
    let query = 'SELECT * FROM sub_formulas';
    const params = [];
    
    if (parent) {
      query += ' WHERE parent_formula_id = ?';
      params.push(parent);
    }
    
    if (sort === 'multiplier') {
      query += ' ORDER BY avg_multiplier DESC';
    } else if (sort === 'niches') {
      query += ' ORDER BY niche_count DESC';
    } else {
      query += ' ORDER BY video_count DESC';
    }
    
    const rows = db.prepare(query).all(...params);
    
    // Parse JSON fields
    const subFormulas = rows.map(r => ({
      ...r,
      niches: JSON.parse(r.niches || '[]'),
      example_titles: JSON.parse(r.example_titles || '[]'),
      example_video_ids: JSON.parse(r.example_video_ids || '[]'),
    }));
    
    res.json({ subFormulas, total: subFormulas.length });
  } catch (err) {
    console.error('[sub-formulas] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/niches ──
// Returns list of all niches in the database
router.get('/api/niches', (req, res) => {
  try {
    const query = `
      SELECT DISTINCT n.id, n.label
      FROM niches n
      JOIN channels c ON n.id = c.niche_id
      JOIN outliers o ON c.id = o.channel_id
      ORDER BY n.label ASC
    `;

    const niches = db.prepare(query).all();

    res.json({
      niches,
      count: niches.length,
    });
  } catch (err) {
    console.error('[niches] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/channels/by-niche ──
// Returns channels for a given niche label, with outlier counts
router.get('/api/channels/by-niche', (req, res) => {
  try {
    const niche = req.query.niche;
    if (!niche) {
      return res.status(400).json({ error: 'niche parameter required' });
    }

    const query = `
      SELECT 
        c.id, c.name as title, c.subscriber_count,
        COUNT(o.id) as outlier_count,
        c.last_scanned_at
      FROM channels c
      JOIN niches n ON c.niche_id = n.id
      LEFT JOIN outliers o ON c.id = o.channel_id
      WHERE n.label LIKE ?
      GROUP BY c.id
      ORDER BY outlier_count DESC
      LIMIT 20
    `;

    const channels = db.prepare(query).all(`%${niche}%`);

    res.json({ channels, count: channels.length });
  } catch (err) {
    console.error('[channels/by-niche] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/niche-gaps ──
// Find formulas that work in other niches but are untapped/underused in target niche
router.get('/api/niche-gaps', (req, res) => {
  try {
    const targetNiche = req.query.niche;
    if (!targetNiche) {
      return res.status(400).json({ error: 'niche parameter is required' });
    }

    const days = parseInt(req.query.days) || 90;
    const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

    // Fetch all outliers
    const query = `
      SELECT 
        o.title,
        o.video_id,
        o.multiplier,
        o.views,
        o.channel_id,
        c.name as channel_name,
        c.niche_id,
        n.label as niche,
        o.published_at,
        c.subscriber_count
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE (o.published_at >= ? OR (o.published_at IS NULL AND o.first_seen_at >= ?))
        AND c.pipeline_status = 'ready'
      ORDER BY o.multiplier DESC
    `;

    let outliers = db.prepare(query).all(since, since);
    outliers = applyViewFilter(outliers, req.query);

    // Build channel data map for size breakdown
    const channelData = new Map();
    for (const outlier of outliers) {
      if (!channelData.has(outlier.channel_id)) {
        channelData.set(outlier.channel_id, {
          subscriber_count: outlier.subscriber_count || 0,
          name: outlier.channel_name,
          niche: outlier.niche
        });
      }
    }

    // Use the new formula detector to get all formulas
    const allFormulas = detectFormulas(outliers, channelData);
    
    // For each formula, count usage per niche (we need to rebuild this from outliers)
    const formulaNicheUsage = new Map(); // formula_template -> Map(niche -> count)
    
    for (const video of outliers) {
      const { matchTier1Pattern, normalizeTitle, clusterSimilarTitles } = require('./formulaDetector');
      const matched = matchTier1Pattern(video.title);
      
      if (matched) {
        if (!formulaNicheUsage.has(matched)) {
          formulaNicheUsage.set(matched, new Map());
        }
        const nicheMap = formulaNicheUsage.get(matched);
        const niche = video.niche || 'Unknown';
        nicheMap.set(niche, (nicheMap.get(niche) || 0) + 1);
      }
    }

    // Now categorize formulas based on target niche usage
    const untappedFormulas = [];
    const underusedFormulas = [];

    for (const formula of allFormulas) {
      const nicheMap = formulaNicheUsage.get(formula.formula_template) || new Map();
      
      // Case-insensitive niche matching — targetNiche might be 'fitness' but map keys are 'Fitness'
      let usesInTarget = 0;
      for (const [niche, count] of nicheMap.entries()) {
        if (niche.toLowerCase() === targetNiche.toLowerCase()) {
          usesInTarget += count;
        }
      }
      
      // Skip if saturated (3+ uses in target)
      if (usesInTarget >= 3) continue;
      
      // Get niches where this formula works (excluding target, case-insensitive)
      const otherNiches = formula.niches.filter(n => n.toLowerCase() !== targetNiche.toLowerCase());
      if (otherNiches.length < 2) continue;

      // Get proof videos from OTHER niches only
      const proofVideos = formula.example_titles
        .filter(ex => {
          // Find the video in outliers to check niche
          const video = outliers.find(v => v.video_id === ex.video_id);
          return video && video.niche?.toLowerCase() !== targetNiche.toLowerCase();
        })
        .slice(0, 5)
        .map(ex => {
          const video = outliers.find(v => v.video_id === ex.video_id);
          return {
            ...ex,
            niche: video?.niche || 'Unknown',
            published_at: video?.published_at,
          };
        });

      const formulaData = {
        formula_template: formula.formula_template,
        niches_working: otherNiches,
        niche_count: otherNiches.length,
        uses_in_target_niche: usesInTarget,
        total_videos: formula.video_count,
        avg_multiplier: formula.avg_multiplier,
        proof_videos: proofVideos,
        confidence_score: formula.confidence_score,
        confidence_label: formula.confidence_label,
        size_breakdown: formula.size_breakdown,
      };

      if (usesInTarget === 0 && otherNiches.length >= 3) {
        untappedFormulas.push(formulaData);
      } else if (usesInTarget <= 2) {
        underusedFormulas.push(formulaData);
      }
    }

    // Sort by niche count desc, then avg_multiplier desc
    const sortFormulas = (arr) => {
      return arr.sort((a, b) => {
        if (b.niche_count !== a.niche_count) {
          return b.niche_count - a.niche_count;
        }
        return b.avg_multiplier - a.avg_multiplier;
      });
    };

    sortFormulas(untappedFormulas);
    sortFormulas(underusedFormulas);

    res.json({
      target_niche: targetNiche,
      untapped: untappedFormulas,
      underused: underusedFormulas,
      total_formulas_analyzed: allFormulas.length,
      untapped_count: untappedFormulas.length,
      underused_count: underusedFormulas.length,
    });
  } catch (err) {
    console.error('[niche-gaps] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Local title generation fallback (no AI needed) ──
function generateLocalTitles(formula, topic, proofExamples) {
  const titles = [];
  // Extract slot names from formula
  const slots = formula.match(/\[([^\]]+)\]/g) || [];
  
  // Generate variations by filling the first slot with the topic
  // and creating natural variations
  const topicWords = topic.split(/\s+/);
  const variations = [
    topic,
    topic.charAt(0).toUpperCase() + topic.slice(1),
    topicWords.length > 1 ? topicWords.slice(0, 2).join(' ') : topic,
  ];

  for (const v of variations) {
    let filled = formula;
    let filledFirst = false;
    for (const slot of slots) {
      if (!filledFirst) {
        filled = filled.replace(slot, v);
        filledFirst = true;
      }
    }
    // Only add if no remaining brackets (all slots filled) or at most one unfilled
    const remaining = (filled.match(/\[[^\]]+\]/g) || []).length;
    if (remaining <= 1 && !titles.includes(filled)) {
      titles.push(filled);
    }
  }

  // Also try using proof examples as inspiration — swap their topic with ours
  if (proofExamples && proofExamples.length > 0) {
    for (const ex of proofExamples.slice(0, 3)) {
      const exTitle = typeof ex === 'object' ? ex.title : ex;
      if (exTitle) titles.push(`${topic}: ${exTitle.split(':').pop()?.trim() || exTitle}`);
    }
  }

  return titles.filter(t => t && t.length > 5).slice(0, 8);
}

// ── POST /api/generate-titles-from-formula ──
// Use Claude AI to generate title variations based on a proven formula
router.post('/api/generate-titles-from-formula', async (req, res) => {
  try {
    const { formula, topic, proofExamples } = req.body;

    if (!formula || typeof formula !== 'string') {
      return res.status(400).json({ error: 'formula is required' });
    }
    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ error: 'topic is required' });
    }

    // Build proof examples text
    let proofText = '';
    if (Array.isArray(proofExamples) && proofExamples.length > 0) {
      proofText = proofExamples
        .slice(0, 5)
        .map(ex => {
          if (typeof ex === 'object') {
            return `- "${ex.title}" (${ex.views ? Math.round(ex.views / 1000) + 'K' : ''}${ex.views && ex.multiplier ? ', ' : ''}${ex.multiplier ? ex.multiplier.toFixed(1) + 'x multiplier' : ''})`;
          }
          return `- "${ex}"`;
        })
        .join('\n');
    }

    // Construct prompt for Claude
    const prompt = `You are a YouTube title expert. Generate 7-10 viral title variations based on a proven formula.

Formula pattern: "${formula}"
Topic: "${topic}"

${proofText ? `Proof that this formula works (real viral titles):\n${proofText}\n` : ''}
Generate 7-10 title variations for the given topic that follow this exact formula structure.
Each title should:
- Feel natural and clickable, not forced
- Follow the formula pattern closely
- Be engaging and viral-worthy
- Be 40-70 characters when possible

Return ONLY a JSON array of strings (the titles), nothing else. Example format:
["Title 1", "Title 2", "Title 3"]`;

    // Call Claude via OpenClaw CLI (uses Claude Max auth)
    const { execSync } = require('child_process');
    const openclawPath = require('path').join(require('os').homedir(), '.npm-global/bin/openclaw');
    
    let responseText;
    try {
      const cmd = `${openclawPath} agent -m ${JSON.stringify(prompt)} --json --agent fast --thinking off --timeout 30`;
      const rawOutput = execSync(cmd, { 
        encoding: 'utf8', 
        timeout: 35000,
        env: { ...process.env, PATH: `${require('os').homedir()}/.npm-global/bin:${process.env.PATH}` },
      });
      
      const parsed = JSON.parse(rawOutput);
      const payloads = parsed?.reply?.result?.payloads || parsed?.result?.payloads || [];
      responseText = payloads[0]?.text || '';
      
      // Strip markdown code fences if present
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      if (!responseText) {
        throw new Error('Empty response from OpenClaw agent');
      }
      console.log(`[generate-titles] Got response via OpenClaw (${responseText.length} chars)`);
    } catch (clawErr) {
      console.error('[generate-titles] OpenClaw agent error:', clawErr.message);
      // Fall back to local generation
      const localTitles = generateLocalTitles(formula, topic, proofExamples);
      return res.json({
        titles: localTitles,
        formula,
        topic,
        proof_examples: proofExamples || [],
        count: localTitles.length,
        source: 'local',
      });
    }

    // Parse response
    let titles = [];
    
    try {
      // Try to parse as JSON
      titles = JSON.parse(responseText);
      if (!Array.isArray(titles)) {
        throw new Error('Response is not an array');
      }
    } catch (parseErr) {
      console.error('[generate-titles-from-formula] Parse error:', parseErr);
      // Fallback: try to extract titles from text
      const lines = responseText.split('\n').filter(l => l.trim());
      titles = lines.map(l => l.replace(/^[-*\d.]+\s*/, '').replace(/^["']|["']$/g, '').trim()).filter(Boolean);
    }

    // Validate titles
    titles = titles.filter(t => typeof t === 'string' && t.length > 0).slice(0, 10);

    if (titles.length === 0) {
      return res.status(500).json({ error: 'Failed to generate valid titles' });
    }

    res.json({
      titles,
      formula,
      topic,
      proof_examples: proofExamples || [],
      count: titles.length,
    });
  } catch (err) {
    console.error('[generate-titles-from-formula] Error:', err);
    res.status(500).json({ 
      error: 'Failed to generate titles',
      details: err.message,
    });
  }
});

// ── POST /api/generate-titles-batch ──
// Generate titles for multiple formulas in a single AI call (much faster)
router.post('/api/generate-titles-batch', async (req, res) => {
  try {
    const { formulas, topic, hook, audience } = req.body;

    if (!Array.isArray(formulas) || formulas.length === 0) {
      return res.status(400).json({ error: 'formulas array is required' });
    }
    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ error: 'topic is required' });
    }

    const formulaList = formulas.slice(0, 8).map((f, i) => {
      const examples = (f.proofExamples || []).slice(0, 2)
        .map(ex => typeof ex === 'object' ? `"${ex.title}"` : `"${ex}"`)
        .join(', ');
      return `${i + 1}. "${f.formula}" (${f.category || 'General'})${examples ? `\n   Examples: ${examples}` : ''}`;
    }).join('\n');

    const prompt = `You are a YouTube title expert. Generate viral title variations for the topic below, using each of the given formula patterns.

Topic: "${topic}"
${hook ? `Key hook/angle: "${hook}"` : ''}
${audience ? `Target audience: ${audience}` : ''}

Formula patterns:
${formulaList}

For EACH formula, generate 3 title variations that:
- Feel natural and clickable, not forced
- Follow the formula pattern closely
- Are engaging and viral-worthy
- Are 40-70 characters when possible

Return ONLY a JSON object mapping formula numbers to arrays of title strings:
{"1": ["Title A", "Title B", "Title C"], "2": ["Title D", "Title E", "Title F"], ...}`;

    const { execSync } = require('child_process');
    const openclawPath = require('path').join(require('os').homedir(), '.npm-global/bin/openclaw');
    
    let responseText;
    try {
      const cmd = `${openclawPath} agent -m ${JSON.stringify(prompt)} --json --agent fast --thinking off --timeout 45`;
      const rawOutput = execSync(cmd, { 
        encoding: 'utf8', 
        timeout: 50000,
        env: { ...process.env, PATH: `${require('os').homedir()}/.npm-global/bin:${process.env.PATH}` },
      });
      
      const parsed = JSON.parse(rawOutput);
      const payloads = parsed?.reply?.result?.payloads || parsed?.result?.payloads || [];
      responseText = payloads[0]?.text || '';
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    } catch (clawErr) {
      console.error('[generate-titles-batch] OpenClaw error:', clawErr.message);
      return res.status(500).json({ error: 'AI generation failed', details: clawErr.message });
    }

    // Parse the response
    let result = {};
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      console.error('[generate-titles-batch] Parse error:', e.message);
      return res.status(500).json({ error: 'Failed to parse AI response' });
    }

    // Map back to formula templates
    const output = formulas.slice(0, 8).map((f, i) => {
      const key = String(i + 1);
      const titles = (result[key] || []).filter(t => typeof t === 'string' && t.length > 5);
      return {
        formula: f.formula,
        category: f.category || null,
        titles,
      };
    }).filter(f => f.titles.length > 0);

    console.log(`[generate-titles-batch] Generated titles for ${output.length} formulas`);
    res.json({ results: output, topic });
  } catch (err) {
    console.error('[generate-titles-batch] Error:', err);
    res.status(500).json({ error: 'Failed to generate titles', details: err.message });
  }
});

// ── GET /api/niche-health ──
// Get per-niche statistics for dashboard
router.get('/api/niche-health', (req, res) => {
  try {
    // Get all niches with channels
    const nichesQuery = `
      SELECT DISTINCT n.id, n.label
      FROM niches n
      JOIN channels c ON n.id = c.niche_id
      WHERE c.is_active = 1 AND c.pipeline_status = 'ready'
      ORDER BY n.label ASC
    `;
    
    const niches = db.prepare(nichesQuery).all();
    
    // For each niche, get stats
    const nicheHealth = niches.map(niche => {
      // Get channel count
      const channelQuery = `
        SELECT COUNT(*) as count
        FROM channels
        WHERE niche_id = ? AND is_active = 1
      `;
      const channelResult = db.prepare(channelQuery).get(niche.id);
      const channelsMonitored = channelResult?.count || 0;
      
      // Get outlier stats
      const outlierQuery = `
        SELECT 
          COUNT(*) as total_outliers,
          ROUND(AVG(multiplier), 2) as avg_multiplier,
          MAX(last_seen_at) as last_scanned
        FROM outliers o
        JOIN channels c ON o.channel_id = c.id
        WHERE c.niche_id = ? AND c.is_active = 1 AND c.pipeline_status = 'ready'
      `;
      const outlierResult = db.prepare(outlierQuery).get(niche.id);
      
      // Get top formula in this niche
      const days = 90;
      const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
      
      const formulaQuery = `
        SELECT 
          o.title,
          o.video_id,
          o.multiplier,
          o.channel_id,
          c.name as channel_name,
          c.subscriber_count
        FROM outliers o
        JOIN channels c ON o.channel_id = c.id
        WHERE c.niche_id = ? 
          AND c.is_active = 1
          AND (o.published_at >= ? OR (o.published_at IS NULL AND o.first_seen_at >= ?))
        ORDER BY o.multiplier DESC
        LIMIT 100
      `;
      
      const nicheOutliers = db.prepare(formulaQuery).all(niche.id, since, since);
      
      let topFormula = null;
      let topFormulaMultiplier = 0;
      
      if (nicheOutliers.length > 0) {
        // Build channel data for this niche
        const channelData = new Map();
        for (const outlier of nicheOutliers) {
          if (!channelData.has(outlier.channel_id)) {
            channelData.set(outlier.channel_id, {
              subscriber_count: outlier.subscriber_count || 0,
              name: outlier.channel_name
            });
          }
        }
        
        // Detect formulas for this niche
        const { detectFormulas } = require('./formulaDetector');
        const formulas = detectFormulas(nicheOutliers, channelData);
        
        if (formulas.length > 0) {
          // Get top formula by avg_multiplier
          const sorted = formulas.sort((a, b) => b.avg_multiplier - a.avg_multiplier);
          topFormula = sorted[0].formula_template;
          topFormulaMultiplier = sorted[0].avg_multiplier;
        }
      }
      
      return {
        niche_id: niche.id,
        label: niche.label,
        channels_monitored: channelsMonitored,
        total_outliers: outlierResult?.total_outliers || 0,
        avg_multiplier: outlierResult?.avg_multiplier || 0,
        top_formula: topFormula,
        top_formula_multiplier: topFormulaMultiplier,
        last_scanned: outlierResult?.last_scanned || null,
      };
    });
    
    res.json(nicheHealth);
  } catch (err) {
    console.error('[niche-health] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/match-formula ──
// Match a title against known formulas using new Tier 1 patterns
router.get('/api/match-formula', (req, res) => {
  try {
    const { matchTier1Pattern } = require('./formulaDetector');
    
    const title = req.query.title;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title parameter is required' });
    }

    // Fetch all outliers to build formula stats
    const days = parseInt(req.query.days) || 90;
    const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
    
    const query = `
      SELECT 
        o.title,
        o.video_id,
        o.multiplier,
        o.views,
        o.channel_id,
        c.name as channel_name,
        c.niche_id,
        n.label as niche
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE (o.published_at >= ? OR (o.published_at IS NULL AND o.first_seen_at >= ?))
        AND c.pipeline_status = 'ready'
      ORDER BY o.multiplier DESC
    `;

    const outliers = db.prepare(query).all(since, since);

    // Get all formulas using the new detector
    const formulas = detectFormulas(outliers);
    
    // Try to match the input title using Tier 1 patterns
    const matchedTemplate = matchTier1Pattern(title);
    
    if (matchedTemplate) {
      // Find the formula data for this template (exact match first, then partial)
      let matchedFormula = formulas.find(f => f.formula_template === matchedTemplate);
      
      // If no exact match, try partial — e.g. "I Tried [X] for [Time Period]" should match
      // "I Tried [X] for [Time Period], Here's What Happened"
      if (!matchedFormula) {
        matchedFormula = formulas.find(f => 
          f.formula_template.startsWith(matchedTemplate) || 
          matchedTemplate.startsWith(f.formula_template)
        );
      }
      
      if (matchedFormula) {
        return res.json({
          matched: true,
          formula: matchedFormula,
        });
      }
    }

    // If no match, suggest top formulas by multiplier
    const suggestions = formulas
      .sort((a, b) => b.avg_multiplier - a.avg_multiplier)
      .slice(0, 3);

    res.json({
      matched: false,
      suggestions,
    });
  } catch (err) {
    console.error('[match-formula] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/total-analysis/formulas ──
// Run formula detection against ALL pipeline_videos, score by outlier lift
router.get('/api/total-analysis/formulas', (req, res) => {
  try {
    const startTime = Date.now();
    const { TITLE_FORMULAS } = require('./formulaDetector');

    // Get all English, non-short videos from ready channels
    const allVideos = db.prepare(`
      SELECT 
        pv.video_id, pv.title, pv.views, pv.channel_id,
        c.name as channel_name, c.niche_id, c.subscriber_count,
        n.label as niche
      FROM pipeline_videos pv
      JOIN channels c ON pv.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE pv.is_english = 1 AND pv.is_short = 0
      AND c.pipeline_status = 'ready'
    `).all();

    // Build outlier lookup set
    const outlierMap = new Map();
    const outlierRows = db.prepare(`
      SELECT video_id, multiplier, views, tier FROM outliers
    `).all();
    for (const o of outlierRows) {
      outlierMap.set(o.video_id, o);
    }

    const totalVideos = allVideos.length;
    const totalOutliers = outlierRows.length;
    const baseRate = totalOutliers / totalVideos;

    // Match each video against TITLE_FORMULAS (first match wins)
    const formulaStats = new Map(); // formula id -> stats

    for (const video of allVideos) {
      let matched = false;
      for (const formula of TITLE_FORMULAS) {
        if (formula.pattern.test(video.title)) {
          if (!formulaStats.has(formula.id)) {
            formulaStats.set(formula.id, {
              id: formula.id,
              name: formula.name,
              category: formula.category,
              broad: formula.broad || false,
              total_matches: 0,
              outlier_matches: 0,
              multiplier_sum: 0,
              channels: new Set(),
              niches: new Set(),
              examples: [],
            });
          }
          const stats = formulaStats.get(formula.id);
          stats.total_matches++;
          stats.channels.add(video.channel_id);
          if (video.niche) stats.niches.add(video.niche);

          const outlier = outlierMap.get(video.video_id);
          if (outlier) {
            stats.outlier_matches++;
            stats.multiplier_sum += outlier.multiplier;
            if (stats.examples.length < 10) {
              stats.examples.push({
                title: video.title,
                video_id: video.video_id,
                views: video.views,
                multiplier: outlier.multiplier,
                channel_name: video.channel_name,
                niche: video.niche,
              });
            }
          }
          matched = true;
          break; // first match wins
        }
      }
    }

    // Build results
    const minMatches = parseInt(req.query.min_matches) || 5;
    let formulas = [];
    for (const [id, stats] of formulaStats) {
      if (stats.total_matches < minMatches) continue;
      const outlierRate = stats.outlier_matches / stats.total_matches;
      const lift = outlierRate / baseRate;
      const avgMultiplier = stats.outlier_matches > 0
        ? stats.multiplier_sum / stats.outlier_matches
        : 0;

      // Sort examples by multiplier desc
      stats.examples.sort((a, b) => b.multiplier - a.multiplier);

      formulas.push({
        id: stats.id,
        name: stats.name,
        category: stats.category,
        broad: stats.broad,
        total_matches: stats.total_matches,
        outlier_matches: stats.outlier_matches,
        outlier_rate: Math.round(outlierRate * 1000) / 1000,
        base_rate: Math.round(baseRate * 1000) / 1000,
        lift: Math.round(lift * 100) / 100,
        avg_multiplier: Math.round(avgMultiplier * 100) / 100,
        channel_count: stats.channels.size,
        niche_count: stats.niches.size,
        niches: [...stats.niches],
        example_titles: stats.examples.slice(0, 5),
      });
    }

    // Sort
    const sortBy = req.query.sort || 'lift';
    const sortFns = {
      lift: (a, b) => b.lift - a.lift,
      total_matches: (a, b) => b.total_matches - a.total_matches,
      outlier_rate: (a, b) => b.outlier_rate - a.outlier_rate,
      avg_multiplier: (a, b) => b.avg_multiplier - a.avg_multiplier,
      outlier_matches: (a, b) => b.outlier_matches - a.outlier_matches,
    };
    formulas.sort(sortFns[sortBy] || sortFns.lift);

    const elapsedMs = Date.now() - startTime;
    console.log(`[total-analysis] ${formulas.length} formulas from ${totalVideos} videos in ${elapsedMs}ms (base rate: ${(baseRate * 100).toFixed(1)}%)`);

    res.json({
      formulas,
      total_videos: totalVideos,
      total_outliers: totalOutliers,
      base_rate: Math.round(baseRate * 1000) / 1000,
      formulas_found: formulas.length,
      detection_time_ms: elapsedMs,
    });
  } catch (err) {
    console.error('[total-analysis] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
