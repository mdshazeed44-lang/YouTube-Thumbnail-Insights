const express = require('express');
const router = express.Router();

const { scoreEmotionTitle } = require('../../services/emotionScorer');

router.post('/api/emotion-score', express.json(), (req, res) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';

  if (!title) return res.status(400).json({ error: 'title is required' });

  try {
    return res.json(scoreEmotionTitle(title));
  } catch (e) {
    return res.status(500).json({ error: 'emotion_score_failed', message: String(e && e.message ? e.message : e) });
  }
});

module.exports = router;
