/**
 * /api/youtube-analytics (STUB)
 *
 * Purpose: expose non-breaking endpoints for the UI while OAuth + Analytics
 * integration is being built safely.
 *
 * - GET /api/youtube-analytics/status
 * - GET /api/youtube-analytics/video/:videoId
 */

const express = require('express');
const router = express.Router();

const analyticsService = require('../../services/analyticsService');
const ytAnalytics = require('../../services/youtubeAnalyticsFacade');

router.get('/api/youtube-analytics/status', (req, res) => {
  const oauth = analyticsService.getConnectionStatus();
  res.json({
    ok: true,
    stub: true,
    oauth,
    connected: ytAnalytics.isConnected(),
    message: 'Stub status endpoint. Replace with real YouTube Analytics readiness checks.'
  });
});

router.get('/api/youtube-analytics/video/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;
    const performance = await ytAnalytics.getVideoPerformance({ videoId });
    res.json({ ok: true, stub: true, performance });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

module.exports = router;
