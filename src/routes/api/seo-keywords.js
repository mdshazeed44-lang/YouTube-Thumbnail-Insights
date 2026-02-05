const express = require('express');
const router = express.Router();

const { generateSeoKeywords } = require('../../services/seoKeywords');

router.post('/api/seo-keywords', express.json(), (req, res) => {
  try {
    const { title, niche, limit } = req.body || {};

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }

    const result = generateSeoKeywords({ title, niche, limit });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      error: 'seo keywords generation failed',
      details: error && error.message ? error.message : String(error)
    });
  }
});

module.exports = router;
