/**
 * Repeat Winners & Formula Catalog API Routes
 * Channels with multiple outliers + pattern extraction across titles
 */

const { Router } = require('express');
const { db } = require('./outlierStore');

const router = Router();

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
// Extract common title patterns from all outliers, group by structural similarity
router.get('/api/title-formulas', (req, res) => {
  try {
    // Fetch all outliers (use first_seen_at if published_at is NULL)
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
      ORDER BY o.multiplier DESC
    `;

    const outliers = db.prepare(query).all(since, since);

    // Pattern matching regexes
    const patterns = [
      { template: 'How I [X]', regex: /^How I\s+(.+)/i },
      { template: 'I Tried [X] For [Y]', regex: /^I Tried\s+(.+?)\s+[Ff]or\s+(.+)/i },
      { template: 'I Tried [X]', regex: /^I Tried\s+(.+)/i },
      { template: 'I [verb] [X]', regex: /^I\s+\w+ed\s+(.+)/i },
      { template: 'Meet the [X] Who [Y]', regex: /^Meet [Tt]he\s+(.+?)\s+[Ww]ho\s+(.+)/i },
      { template: 'Meet [X]', regex: /^Meet\s+(.+)/i },
      { template: 'Why [X]', regex: /^Why\s+(.+)/i },
      { template: '[X] vs [Y]', regex: /^(.+?)\s+vs\.?\s+(.+)/i },
      { template: '[Number] [X]', regex: /^(\d+)\s+(.+)/i },
      { template: 'The Truth About [X]', regex: /^The Truth About\s+(.+)/i },
      { template: 'How to [X] in [Y]', regex: /^How [Tt]o\s+(.+?)\s+in\s+(.+)/i },
      { template: 'How to [X]', regex: /^How [Tt]o\s+(.+)/i },
      { template: 'What Happens When [X]', regex: /^What Happens When\s+(.+)/i },
      { template: 'What [X]', regex: /^What\s+(.+)/i },
      { template: 'The [X]', regex: /^The\s+(.+)/i },
    ];

    // Also do simple prefix matching (first 2-3 words)
    const prefixMap = new Map();

    // Match each outlier against patterns
    const formulaMatches = new Map();

    for (const video of outliers) {
      const title = video.title || '';
      
      // Try regex patterns first
      let matched = false;
      for (const pattern of patterns) {
        if (pattern.regex.test(title)) {
          if (!formulaMatches.has(pattern.template)) {
            formulaMatches.set(pattern.template, {
              formula: pattern.template,
              videos: [],
              channels: new Set(),
              niches: new Set(),
            });
          }
          const match = formulaMatches.get(pattern.template);
          match.videos.push(video);
          match.channels.add(video.channel_id);
          match.niches.add(video.niche || 'Unknown');
          matched = true;
          break; // Only match first pattern
        }
      }

      // Prefix matching for remaining titles
      if (!matched) {
        const words = title.split(/\s+/);
        if (words.length >= 2) {
          const prefix = words.slice(0, 2).join(' ');
          if (!prefixMap.has(prefix)) {
            prefixMap.set(prefix, []);
          }
          prefixMap.get(prefix).push(video);
        }
      }
    }

    // Process prefix matches - only keep prefixes with 3+ videos from 2+ channels
    for (const [prefix, videos] of prefixMap.entries()) {
      if (videos.length >= 3) {
        const channels = new Set(videos.map(v => v.channel_id));
        if (channels.size >= 2) {
          const template = `${prefix} [X]`;
          formulaMatches.set(template, {
            formula: template,
            videos,
            channels,
            niches: new Set(videos.map(v => v.niche || 'Unknown')),
          });
        }
      }
    }

    // Calculate stats for each formula
    const formulas = Array.from(formulaMatches.values()).map(match => {
      const totalMultiplier = match.videos.reduce((sum, v) => sum + v.multiplier, 0);
      const avgMultiplier = totalMultiplier / match.videos.length;

      // Get top 5 example titles
      const examples = match.videos
        .sort((a, b) => b.multiplier - a.multiplier)
        .slice(0, 5)
        .map(v => ({
          title: v.title,
          video_id: v.video_id,
          channel_name: v.channel_name,
          multiplier: v.multiplier,
          views: v.views,
        }));

      return {
        formula_template: match.formula,
        channel_count: match.channels.size,
        video_count: match.videos.length,
        avg_multiplier: Math.round(avgMultiplier * 100) / 100,
        niches: Array.from(match.niches),
        example_titles: examples,
      };
    });

    // Sort by channel_count (cross-niche first), then avg_multiplier
    formulas.sort((a, b) => {
      if (b.channel_count !== a.channel_count) {
        return b.channel_count - a.channel_count;
      }
      return b.avg_multiplier - a.avg_multiplier;
    });

    res.json({
      formulas,
      total_outliers_analyzed: outliers.length,
      formulas_found: formulas.length,
    });
  } catch (err) {
    console.error('[title-formulas] Error:', err);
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
        o.published_at
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE (o.published_at >= ? OR (o.published_at IS NULL AND o.first_seen_at >= ?))
      ORDER BY o.multiplier DESC
    `;

    const outliers = db.prepare(query).all(since, since);

    // Pattern matching regexes (reuse from title-formulas)
    const patterns = [
      { template: 'How I [X]', regex: /^How I\s+(.+)/i },
      { template: 'I Tried [X] For [Y]', regex: /^I Tried\s+(.+?)\s+[Ff]or\s+(.+)/i },
      { template: 'I Tried [X]', regex: /^I Tried\s+(.+)/i },
      { template: 'I [verb] [X]', regex: /^I\s+\w+ed\s+(.+)/i },
      { template: 'Meet the [X] Who [Y]', regex: /^Meet [Tt]he\s+(.+?)\s+[Ww]ho\s+(.+)/i },
      { template: 'Meet [X]', regex: /^Meet\s+(.+)/i },
      { template: 'Why [X]', regex: /^Why\s+(.+)/i },
      { template: '[X] vs [Y]', regex: /^(.+?)\s+vs\.?\s+(.+)/i },
      { template: '[Number] [X]', regex: /^(\d+)\s+(.+)/i },
      { template: 'The Truth About [X]', regex: /^The Truth About\s+(.+)/i },
      { template: 'How to [X] in [Y]', regex: /^How [Tt]o\s+(.+?)\s+in\s+(.+)/i },
      { template: 'How to [X]', regex: /^How [Tt]o\s+(.+)/i },
      { template: 'What Happens When [X]', regex: /^What Happens When\s+(.+)/i },
      { template: 'What [X]', regex: /^What\s+(.+)/i },
      { template: 'The [X]', regex: /^The\s+(.+)/i },
    ];

    // Prefix matching
    const prefixMap = new Map();
    const formulaMatches = new Map();

    // Match outliers to patterns
    for (const video of outliers) {
      const title = video.title || '';
      
      let matched = false;
      for (const pattern of patterns) {
        if (pattern.regex.test(title)) {
          if (!formulaMatches.has(pattern.template)) {
            formulaMatches.set(pattern.template, {
              formula: pattern.template,
              videos: [],
              channels: new Set(),
              niches: new Map(), // niche -> count
            });
          }
          const match = formulaMatches.get(pattern.template);
          match.videos.push(video);
          match.channels.add(video.channel_id);
          
          const nicheLabel = video.niche || 'Unknown';
          match.niches.set(nicheLabel, (match.niches.get(nicheLabel) || 0) + 1);
          
          matched = true;
          break;
        }
      }

      // Prefix matching
      if (!matched) {
        const words = title.split(/\s+/);
        if (words.length >= 2) {
          const prefix = words.slice(0, 2).join(' ');
          if (!prefixMap.has(prefix)) {
            prefixMap.set(prefix, []);
          }
          prefixMap.get(prefix).push(video);
        }
      }
    }

    // Process prefix matches
    for (const [prefix, videos] of prefixMap.entries()) {
      if (videos.length >= 3) {
        const channels = new Set(videos.map(v => v.channel_id));
        if (channels.size >= 2) {
          const template = `${prefix} [X]`;
          const nicheMap = new Map();
          for (const v of videos) {
            const nicheLabel = v.niche || 'Unknown';
            nicheMap.set(nicheLabel, (nicheMap.get(nicheLabel) || 0) + 1);
          }
          
          formulaMatches.set(template, {
            formula: template,
            videos,
            channels,
            niches: nicheMap,
          });
        }
      }
    }

    // Now categorize formulas based on target niche usage
    const untappedFormulas = [];
    const underusedFormulas = [];

    for (const [template, match] of formulaMatches.entries()) {
      const usesInTarget = match.niches.get(targetNiche) || 0;
      const nicheCount = match.niches.size;
      
      // Skip if saturated (3+ uses in target)
      if (usesInTarget >= 3) continue;
      
      // Must work in at least 3 other niches for untapped, or 2 for underused
      const otherNiches = Array.from(match.niches.keys()).filter(n => n !== targetNiche);
      if (otherNiches.length < 2) continue;

      const totalMultiplier = match.videos.reduce((sum, v) => sum + v.multiplier, 0);
      const avgMultiplier = totalMultiplier / match.videos.length;

      // Get proof videos from OTHER niches (not target)
      const proofVideos = match.videos
        .filter(v => v.niche !== targetNiche)
        .sort((a, b) => b.multiplier - a.multiplier)
        .slice(0, 5)
        .map(v => ({
          title: v.title,
          video_id: v.video_id,
          channel_name: v.channel_name,
          multiplier: v.multiplier,
          views: v.views,
          niche: v.niche,
          published_at: v.published_at,
        }));

      const formulaData = {
        formula_template: template,
        niches_working: otherNiches,
        niche_count: otherNiches.length,
        uses_in_target_niche: usesInTarget,
        total_videos: match.videos.length,
        avg_multiplier: Math.round(avgMultiplier * 100) / 100,
        proof_videos: proofVideos,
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
      total_formulas_analyzed: formulaMatches.size,
      untapped_count: untappedFormulas.length,
      underused_count: underusedFormulas.length,
    });
  } catch (err) {
    console.error('[niche-gaps] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
