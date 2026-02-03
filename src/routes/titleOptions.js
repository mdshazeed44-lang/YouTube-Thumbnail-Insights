const express = require('express');
const router = express.Router();
const transcriptCache = require('../services/transcriptCache');
const titleGenerator = require('../services/titleGenerator');

// GET /api/title-options?url=<youtube_url>
router.get('/', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: 'Missing url query parameter' });

  try {
    // Try cache first to avoid live HTTP in tests
    const transcript = await transcriptCache.get(url);
    if (!transcript) return res.status(404).json({ error: 'Transcript not found in cache' });

    // Generate title candidates (uses existing titleGenerator service)
    const titles = await titleGenerator.fromTranscript(transcript.text, { max: 10 });

    // Basic scoring already done by titleGenerator; return compact JSON
    const top = titles.slice(0, 5).map(t => ({ title: t.text, score: t.score }));

    const snippet = transcript.text.split('\n').slice(0,3).join(' ');
    res.json({ titles: top, topTopic: transcript.topTopic || null, snippet });
  } catch (err) {
    console.error('title-options error', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
