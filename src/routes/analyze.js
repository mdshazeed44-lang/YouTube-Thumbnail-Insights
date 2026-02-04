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

// GET /api/channel/:id/fingerprint
// Returns a basic creator fingerprint computed from cached/tracked channel titles.
const path = require('path');
const fs = require('fs');
const creatorFingerprint = require('../creator_fingerprint');

router.get('/api/channel/:id/fingerprint', async (req, res) => {
  try {
    const channelId = req.params.id;
    if (!channelId) return res.status(400).json({ error: 'channel id required' });

    // Default fetch: read tracked-channels.json and return titles if available
    // Allow tests to override tracked channels path via env var
    const trackedPath = process.env.TRACKED_CHANNELS_PATH || path.join(__dirname, '..', '..', 'data', 'tracked-channels.json');
    let tracked = [];
    try {
      tracked = JSON.parse(fs.readFileSync(trackedPath, 'utf8'));
    } catch (e) {
      console.warn('Failed to read tracked channels file', e.message);
    }

    const entry = tracked.find(c => c.id === channelId);
    if (!entry || !Array.isArray(entry.videos) || entry.videos.length === 0) {
      return res.status(404).json({ error: 'no cached titles for channel', sample: creatorFingerprint.extractFingerprint([]) });
    }

    const titles = entry.videos.map(v => v.title).filter(Boolean);
    const fingerprintCache = require('../fingerprint_cache');

    // Use per-channel fingerprint cache so UI can know when payload is served from cache
    const { fingerprint, fromCache } = fingerprintCache.getCachedFingerprint(channelId, trackedPath, titles);

    // Cache-control short TTL (30 minutes)
    res.set('Cache-Control', 'public, max-age=1800');
    return res.json({ channelId, fingerprint, sample_size: fingerprint.sample_size, fromCache });
  } catch (err) {
    console.error('fingerprint error', err && err.stack || err);
    return res.status(500).json({ error: 'internal_error' });
  }
});

module.exports = router;
