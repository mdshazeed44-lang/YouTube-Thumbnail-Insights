/**
 * /api/outcomes
 *
 * Track C: Outcomes Loop Groundwork (stubs)
 *
 * Endpoints:
 * - GET  /api/outcomes/health
 * - GET  /api/outcomes/list?videoId=...&limit=...
 * - POST /api/outcomes/record   { videoId, title?, performance? }
 * - POST /api/outcomes/pull     { videoId, title? }  (stub: pulls mock perf)
 */

const express = require('express');
const router = express.Router();

const outcomesStore = require('../../services/outcomesStore');
const ytAnalytics = require('../../services/youtubeAnalyticsFacade');

router.get('/api/outcomes/health', (req, res) => {
  res.json({ ok: true, service: 'outcomes', mode: 'stub' });
});

router.get('/api/outcomes/list', (req, res) => {
  try {
    const videoId = req.query.videoId || null;
    const limit = Math.min(parseInt(req.query.limit || '50', 10) || 50, 500);
    const items = outcomesStore.listOutcomes({ videoId, limit });
    res.json({ ok: true, items });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/api/outcomes/record', express.json(), (req, res) => {
  try {
    const { videoId, title, performance, meta } = req.body || {};
    if (!videoId) return res.status(400).json({ ok: false, error: 'videoId is required' });

    const row = outcomesStore.appendOutcome({
      videoId,
      title: title || null,
      performance: performance || null,
      meta: meta || null,
      source: 'manual',
    });

    res.json({ ok: true, item: row });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/api/outcomes/pull', express.json(), async (req, res) => {
  try {
    const { videoId, title } = req.body || {};
    if (!videoId) return res.status(400).json({ ok: false, error: 'videoId is required' });

    const performance = await ytAnalytics.getVideoPerformance({ videoId });
    const row = outcomesStore.appendOutcome({
      videoId,
      title: title || null,
      performance,
      source: 'pull_stub',
    });

    res.json({ ok: true, item: row, performance });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
