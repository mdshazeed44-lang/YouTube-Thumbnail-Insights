// analytics route
const express = require('express');
const router = express.Router();
const analytics = require('../../services/analyticsStub');

// POST /api/analytics/track { event, payload }
router.post('/track', (req, res) => {
  const { event, payload } = req.body || {};
  if (!event) return res.status(400).json({ ok: false, error: 'missing event name' });
  const e = analytics.trackEvent(event, payload || {});
  return res.json({ ok: true, event: e });
});

// GET /api/analytics/events?limit=20
router.get('/events', (req, res) => {
  const limit = parseInt(req.query.limit || '50', 10);
  const ev = analytics.getEvents(limit);
  return res.json({ ok: true, events: ev });
});

// POST /api/analytics/clear (dev only)
router.post('/clear', (req, res) => {
  analytics.clearEvents();
  return res.json({ ok: true });
});

module.exports = router;
