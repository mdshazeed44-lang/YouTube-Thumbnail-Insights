const express = require('express');
const router = express.Router();

const { scorecardTitle } = require('../../scorecard/titleScorecard');

router.post('/api/scorecard', express.json(), (req, res) => {
  const body = req.body || {};

  // Single title
  if (typeof body.title === 'string') {
    const title = body.title.trim();
    if (!title) return res.status(400).json({ error: 'title is required' });
    return res.json(scorecardTitle(title));
  }

  // Batch titles
  if (Array.isArray(body.titles)) {
    const titles = body.titles
      .filter((t) => typeof t === 'string')
      .map((t) => t.trim())
      .filter(Boolean);

    if (titles.length === 0) return res.status(400).json({ error: 'titles must be a non-empty string[]' });

    return res.json({
      results: titles.map((t) => scorecardTitle(t))
    });
  }

  return res.status(400).json({ error: 'provide { title } or { titles: [...] }' });
});

module.exports = router;
