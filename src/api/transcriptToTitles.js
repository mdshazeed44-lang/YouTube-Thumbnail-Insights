const express = require('express');
const router = express.Router();
const { fetchTranscriptTextWithOptions, extractVideoId, extractTopics } = require('../services/transcriptService');
const resolveAuthOptions = require('../utils/resolveAuthOptions');

// POST /api/transcript-to-topics
// body: { url: string, apiKey?: string, oauthToken?: string }
router.post('/transcript-to-topics', async (req, res) => {
  const { url } = req.body || {};
  const explicitApiKey = req.body && req.body.apiKey;
  const explicitOauthToken = req.body && req.body.oauthToken;

  const videoId = extractVideoId(url);
  if (!videoId) return res.status(400).json({ error: 'invalid_url', message: 'Could not parse YouTube video id from url' });

  const auth = resolveAuthOptions(req, explicitApiKey, explicitOauthToken);

  try {
    const transcript = await fetchTranscriptTextWithOptions(videoId, auth);
    if (!transcript) return res.status(404).json({ error: 'no_transcript', message: 'Transcript not available for this video (or all fetch methods failed)' });

    const topics = extractTopics(transcript, 8);

    // generate scored title candidates using the scorer service
    const { generateCandidates } = require('../services/titleScorer');
    const candidates = generateCandidates(transcript, topics, { videoId });

    res.json({ videoId, topics, candidates });
  } catch (err) {
    // handle rate limiting and other upstream errors gracefully
    const status = err && err.status ? err.status : 500;
    if (status === 429) {
      const retryAfter = err && err.retryAfter ? err.retryAfter : null;
      return res.status(429).json({ error: 'rate_limited', message: 'Upstream rate limit encountered. Please retry after some time.', retryAfter });
    }
    console.error('transcript-to-topics error:', err);
    res.status(status).json({ error: 'server_error', message: err.message || 'Unexpected error while fetching transcript' });
  }
});

function capitalize(s){ return s.charAt(0).toUpperCase()+s.slice(1); }

module.exports = router;