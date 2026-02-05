// analytics route
const express = require('express');
const router = express.Router();
const analytics = require('../../services/analyticsStub');

// POST /api/analytics/event
// body: { type: string, payload: object }
router.post('/event', (req, res) => {
  const { type, payload } = req.body || {};
  if (!type) return res.status(400).json({ ok: false, error: 'missing type' });
  const ev = analytics.recordEvent({ type, payload });
  return res.json({ ok: true, event: ev });
});

// GET /api/analytics/events?limit=50&since=...
router.get('/events', (req, res) => {
  const limit = parseInt(req.query.limit || '50', 10);
  const since = req.query.since;
  const list = analytics.listEvents({ limit, since });
  return res.json({ ok: true, events: list });
});

module.exports = router;
