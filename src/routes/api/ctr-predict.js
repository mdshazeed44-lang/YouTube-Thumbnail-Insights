const express = require('express');
const router = express.Router();

const { predictCtr, getSupportedNiches } = require('../../services/ctrPredictor');

// POST /api/ctr-predict
// Body: { title: string, niche?: string, thumbnailScore?: number }
router.post('/api/ctr-predict', express.json(), (req, res) => {
  try {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';

    if (!title) return res.status(400).json({ error: 'title is required' });

    const niche = typeof body.niche === 'string' ? body.niche : undefined;
    const thumbnailScore = typeof body.thumbnailScore === 'number' ? body.thumbnailScore : undefined;

    const result = predictCtr({ title, niche, thumbnailScore });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: 'CTR prediction failed', details: err.message });
  }
});

// Optional convenience endpoint used by UI/debugging
router.get('/api/ctr-predict/niches', (req, res) => {
  try {
    return res.json({ niches: getSupportedNiches() });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to get niches' });
  }
});

module.exports = router;
