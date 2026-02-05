const express = require('express');
const router = express.Router();
const { analyzeTitles } = require('../../creator/fingerprint');

// POST /api/creator-fingerprint
// body: { titles: string[] }
router.post('/', (req, res) => {
  const { titles } = req.body || {};
  if (!Array.isArray(titles)) return res.status(400).json({ error: 'titles must be an array of strings' });

  try {
    const profile = analyzeTitles(titles);
    return res.json({ ok: true, profile });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
