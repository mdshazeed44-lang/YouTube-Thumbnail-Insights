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
    return res.status(500).json({ ok: false, error: err.message || 'failed' });
  }
});

module.exports = router;
