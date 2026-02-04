const express = require('express');
const router = express.Router();
const { getTranscriptByVideoId } = require('../services/transcriptService');

// POST /api/fetch-transcript
// body: { url: string }
router.post('/fetch-transcript', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'Missing url in body' });

    // extract video id
    const m = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (!m) return res.status(400).json({ error: 'Invalid YouTube URL' });
    const videoId = m[1];

    const transcript = await getTranscriptByVideoId(videoId);
    if (!transcript) return res.status(404).json({ error: 'Transcript not found' });

    return res.json({ videoId, transcript });
  } catch (err) {
    console.error('fetch-transcript error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
