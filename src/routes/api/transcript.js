const express = require('express');
const router = express.Router();
const transcriptService = require('../../services/transcriptService');

// POST /api/transcript { url }
router.post('/', async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ ok: false, error: 'missing url' });
  try {
    const result = await transcriptService.fetchTranscriptFromUrl(url);
    return res.json({ ok: true, transcript: result });
  } catch (err) {
    console.error('transcript error', err);
    // Propagate upstream rate-limit info when available
    const status = err && (err.status || err.code) ? Number(err.status || err.code) : null;
    const retryAfter = err && err.retryAfter != null ? Number(err.retryAfter) : null;
    if (status === 429) {
      if (retryAfter != null && !Number.isNaN(retryAfter)) {
        // Set Retry-After header (seconds)
        res.set('Retry-After', String(Math.max(1, Math.floor(retryAfter))));
      }
      const body = { ok: false, error: 'rate_limited', retryAfter: retryAfter != null ? retryAfter : undefined };
      return res.status(429).json(body);
    }
    return res.status(500).json({ ok: false, error: err.message || 'failed' });
  }
});

module.exports = router;
