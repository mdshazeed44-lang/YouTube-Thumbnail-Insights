const express = require('express');
const router = express.Router();

const { getRetitleSuggestions } = require('../../services/retitleSuggester');

router.post('/api/retitle-suggestions', express.json({ limit: '256kb' }), (req, res) => {
  try {
    const { title, videoAge, currentViews, niche } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }

    const out = getRetitleSuggestions({
      title: title.trim(),
      videoAge: typeof videoAge === 'string' ? videoAge.trim() : undefined,
      currentViews: typeof currentViews === 'number' ? currentViews : undefined,
      niche: typeof niche === 'string' ? niche.trim() : undefined
    });

    return res.json(out);
  } catch (e) {
    return res.status(500).json({
      error: 'failed_to_generate_retitle_suggestions',
      details: e && e.message ? e.message : String(e)
    });
  }
});

module.exports = router;
