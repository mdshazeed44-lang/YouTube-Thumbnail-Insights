const express = require('express');
const router = express.Router();
const { transcriptToTitles } = require('../../transcript/transcriptToTitles');

router.post('/', async (req, res) => {
  const { videoUrl, count } = req.body || {};
  if (!videoUrl) return res.status(400).json({ error: 'missing_videoUrl' });
  try {
    const result = await transcriptToTitles(videoUrl, { count });
    if (result.error) return res.status(422).json(result);
    res.json(result);
  } catch (err) {
    console.error('transcript-to-titles error', err);
    res.status(500).json({ error: 'internal_error', message: err.message });
  }
});

module.exports = router;