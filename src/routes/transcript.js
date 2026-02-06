const express = require('express');
const { loadEnv } = require('../../server/env');
const transcriptService = require('../services/transcriptService');

// Allow this router to run standalone (e.g. in tests) by loading .env.local.
loadEnv();

const router = express.Router();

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

    // Prefer YouTube Data API (when key is configured) but fall back to proxy inside the service.
    const apiKey = process.env.YOUTUBE_API_KEY ? String(process.env.YOUTUBE_API_KEY) : null;
    const transcriptText = await transcriptService.fetchTranscriptTextWithOptions(videoId, { apiKey });

    if (!transcriptText) return res.status(404).json({ error: 'Transcript not found' });

    // Keep response shape compatible with older callers/tests.
    const transcript = [{ text: transcriptText, offset: 0 }];

    return res.json({ videoId, transcript, transcriptText });
  } catch (err) {
    console.error('fetch-transcript error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
