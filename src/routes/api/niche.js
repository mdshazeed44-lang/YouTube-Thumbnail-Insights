const express = require('express');
const router = express.Router();

const { analyzeNiche, listNiches } = require('../../niche/nicheAnalyzer');

// GET /api/niches -> { niches: [...] }
router.get('/api/niches', (req, res) => {
  try {
    return res.json({ niches: listNiches() });
  } catch (error) {
    console.error('List niches error:', error);
    return res.status(500).json({ error: 'Failed to list niches' });
  }
});

// POST /api/niche { niche, opts? } -> niche insights
router.post('/api/niche', express.json(), (req, res) => {
  try {
    const { niche, opts } = req.body || {};
    if (!niche || typeof niche !== 'string' || !niche.trim()) {
      return res.status(400).json({ error: 'niche is required' });
    }

    const result = analyzeNiche(niche.trim(), opts && typeof opts === 'object' ? opts : undefined);
    return res.json(result);
  } catch (error) {
    console.error('Niche analysis error:', error);
    return res.status(500).json({ error: 'Failed to analyze niche' });
  }
});

module.exports = router;
