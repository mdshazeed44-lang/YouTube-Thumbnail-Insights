/**
 * API routes for the persistent outlier scanner.
 * Mount these in server.js: app.use('/api/scanner', require('./server/outlierRoutes'))
 */

const express = require('express');
const router = express.Router();
const store = require('./outlierStore');

// ============================================
// GET /api/scanner/stats
// Overall scanner statistics
// ============================================
router.get('/stats', (req, res) => {
  try {
    const stats = store.getStats();
    res.json(stats);
  } catch (err) {
    console.error('[scanner] Stats error:', err);
    res.status(500).json({ error: 'Failed to get scanner stats' });
  }
});

// ============================================
// GET /api/scanner/outliers
// Query outliers with flexible filters
// Query params: niche, tier, since, minMultiplier, pattern, limit, offset
// ============================================
router.get('/outliers', (req, res) => {
  try {
    const { niche, tier, since, minMultiplier, pattern, limit, offset } = req.query;
    const outliers = store.queryOutliers({
      niche,
      tier,
      since: since || '-7 days',
      minMultiplier: minMultiplier ? parseFloat(minMultiplier) : undefined,
      pattern,
      limit: limit ? parseInt(limit) : 50,
      offset: offset ? parseInt(offset) : 0,
    });
    res.json({ outliers, count: outliers.length });
  } catch (err) {
    console.error('[scanner] Outlier query error:', err);
    res.status(500).json({ error: 'Failed to query outliers' });
  }
});

// ============================================
// GET /api/scanner/outliers/top
// Get top outliers for the daily digest
// Query params: since (default -1 day), limit (default 15)
// ============================================
router.get('/outliers/top', (req, res) => {
  try {
    const since = req.query.since || '-1 day';
    const limit = parseInt(req.query.limit) || 15;
    const outliers = store.getTopOutliers(since, limit);
    res.json({ outliers, count: outliers.length, since });
  } catch (err) {
    console.error('[scanner] Top outliers error:', err);
    res.status(500).json({ error: 'Failed to get top outliers' });
  }
});

// ============================================
// GET /api/scanner/outliers/recent
// Get recently found outliers (recency-weighted)
// ============================================
router.get('/outliers/recent', (req, res) => {
  try {
    const since = req.query.since || '-1 day';
    const limit = parseInt(req.query.limit) || 50;
    const outliers = store.getRecentOutliers(since, limit);
    res.json({ outliers, count: outliers.length });
  } catch (err) {
    console.error('[scanner] Recent outliers error:', err);
    res.status(500).json({ error: 'Failed to get recent outliers' });
  }
});

// ============================================
// GET /api/scanner/outliers/niche/:nicheId
// Get outliers for a specific niche
// ============================================
router.get('/outliers/niche/:nicheId', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const outliers = store.getOutliersByNiche(req.params.nicheId, limit);
    res.json({ outliers, count: outliers.length, niche: req.params.nicheId });
  } catch (err) {
    console.error('[scanner] Niche outlier error:', err);
    res.status(500).json({ error: 'Failed to get niche outliers' });
  }
});

// ============================================
// GET /api/scanner/outliers/tier/:tier
// Get outliers by tier: notable, strong, viral
// ============================================
router.get('/outliers/tier/:tier', (req, res) => {
  try {
    const since = req.query.since || '-7 days';
    const limit = parseInt(req.query.limit) || 50;
    const outliers = store.getOutliersByTier(req.params.tier, since, limit);
    res.json({ outliers, count: outliers.length, tier: req.params.tier });
  } catch (err) {
    console.error('[scanner] Tier outlier error:', err);
    res.status(500).json({ error: 'Failed to get tier outliers' });
  }
});

// ============================================
// GET /api/scanner/channels
// Get all monitored channels, optionally by niche
// ============================================
router.get('/channels', (req, res) => {
  try {
    const { niche } = req.query;
    const channels = niche
      ? store.getChannelsByNiche(niche)
      : store.getAllActiveChannels();
    res.json({ channels, count: channels.length });
  } catch (err) {
    console.error('[scanner] Channel list error:', err);
    res.status(500).json({ error: 'Failed to get channels' });
  }
});

// ============================================
// GET /api/scanner/patterns/cross-niche
// Get patterns that work across multiple niches
// ============================================
router.get('/patterns/cross-niche', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const patterns = store.getCrossNichePatterns(limit);
    res.json({ patterns, count: patterns.length });
  } catch (err) {
    console.error('[scanner] Cross-niche pattern error:', err);
    res.status(500).json({ error: 'Failed to get cross-niche patterns' });
  }
});

// ============================================
// GET /api/scanner/patterns/rising
// Get patterns that are trending up
// ============================================
router.get('/patterns/rising', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const patterns = store.getRisingPatterns(limit);
    res.json({ patterns, count: patterns.length });
  } catch (err) {
    console.error('[scanner] Rising pattern error:', err);
    res.status(500).json({ error: 'Failed to get rising patterns' });
  }
});

// ============================================
// GET /api/scanner/runs
// Get recent scan run history
// ============================================
router.get('/runs', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const runs = store.getRecentScanRuns(limit);
    res.json({ runs, count: runs.length });
  } catch (err) {
    console.error('[scanner] Scan runs error:', err);
    res.status(500).json({ error: 'Failed to get scan runs' });
  }
});

module.exports = router;
