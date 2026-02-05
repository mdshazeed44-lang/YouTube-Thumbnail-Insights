const express = require('express');
const router = express.Router();

const { predictViralPotential } = require('../../viral/viralPredictor');

// POST /api/viral-predict { title }
router.post('/api/viral-predict', express.json(), (req, res) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';

  if (!title) return res.status(400).json({ error: 'title is required' });

  return res.json(predictViralPotential(title));
});

module.exports = router;
