/**
 * Repeat Winners & Formula Catalog API Routes
 * Channels with multiple outliers + pattern extraction across titles
 */

const { Router } = require('express');
const { db } = require('./outlierStore');
const { detectFormulas } = require('./formulaDetector');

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
    let days = 90;
    if (req.query.days !== undefined) {
      const parsed = parseInt(req.query.days);
      days = isNaN(parsed) ? 90 : parsed;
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
    
    console.log(`[title-formulas] Analyzing ${outliers.length} outliers ${isAllTime ? '(all-time)' : `from last ${days} days`}`);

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
    const formulas = detectFormulas(outliers, channelData);
    
    // Save formula snapshot for trend tracking
    const { saveFormulaSnapshot } = require('./formulaDetector');
    saveFormulaSnapshot(formulas);
    
    const elapsedMs = Date.now() - startTime;
    
    console.log(`[title-formulas] Detection complete in ${elapsedMs}ms`);
    console.log(`[title-formulas] Found ${formulas.length} high-quality formulas`);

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

    const outliers = db.prepare(query).all(since, since);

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

    // Check for Anthropic API key
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'Anthropic API key not configured. Please add ANTHROPIC_API_KEY to .env.local' 
      });
    }

    // Import Anthropic SDK
    const Anthropic = require('@anthropic-ai/sdk');
    const anthropic = new Anthropic({ apiKey });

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

    // Call Claude API
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    // Parse response
    const responseText = message.content[0].text.trim();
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

module.exports = router;
