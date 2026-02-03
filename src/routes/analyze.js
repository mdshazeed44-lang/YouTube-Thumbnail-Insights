const express = require('express');
const router = express.Router();

const tt = require('../../server/transcriptToTitle');
const parseYouTubeId = tt.parseYouTubeId;
const fetchTranscript = tt.fetchTranscript;
const extractTopics = tt.extractTopics;
const generateTitlesFromTopics = tt.generateTitlesFromTopics;

// GET /analyze?url=<youtube_url>
router.get('/analyze', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url) return res.status(400).json({ error: 'url query parameter required' });

    const videoId = parseYouTubeId(url);
    if (!videoId) return res.status(400).json({ error: 'invalid youtube url or id' });

    // fetch transcript (may use cache)
    const transcript = await fetchTranscript(videoId);
    const topics = extractTopics(transcript, 5);
    const titles = generateTitlesFromTopics(topics);

    // pick top topic and sample snippet
    const topTopic = topics && topics.length > 0 ? topics[0] : null;
    const sampleSnippet = transcript ? transcript.slice(0, 300).replace(/\s+/g, ' ').trim() : null;

    return res.json({ status: 'ok', videoId, topTopic, sampleSnippet, titles });
  } catch (err) {
    if (err && err.message === 'no-transcript') {
      return res.status(404).json({ status: 'error', message: 'transcript unavailable' });
    }
    if (err && err.status === 429) {
      return res.status(429).json({ status: 'error', message: 'rate_limited' });
    }
    console.error('analyze error', err && err.stack || err);
    return res.status(500).json({ status: 'error', message: 'internal_error' });
  }
});

module.exports = router;
