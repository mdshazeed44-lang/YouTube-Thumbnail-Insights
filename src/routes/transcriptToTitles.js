const express = require('express');

const { fetchTranscriptFromYouTube } = require('../transcriptService');
const { extractTopics, generateTitlesFromTopics } = require('../../server/transcriptTopics');

const router = express.Router();

// Simple in-memory cache for transcript-to-titles results to allow quick subsequent calls
const transcriptTitlesCache = {}; // videoId -> { fetchedAt, result }
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

function parseYouTubeVideoId(input) {
  if (!input || typeof input !== 'string') return null;
  const s = input.trim();
  if (!s) return null;

  // Direct ID
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;

  // Common URL patterns
  const m = s.match(/(?:v=|youtu\.be\/|\/v\/|embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];

  // Try parsing as URL
  try {
    const u = new URL(s);
    const v = u.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;

    const pathMatch = u.pathname.match(/([A-Za-z0-9_-]{11})/);
    if (pathMatch) return pathMatch[1];
  } catch (_) {
    // ignore
  }

  return null;
}

function topicHighlightsForTitle(title, topics) {
  const lower = String(title || '').toLowerCase();
  return (topics || [])
    .filter(t => t && t.term && lower.includes(String(t.term).toLowerCase()))
    .map(t => ({ term: t.term, count: t.count }));
}

router.post('/api/transform/transcript-to-titles', async (req, res) => {
  const body = req.body || {};

  const input = body.url || body.videoId || body.id || body.video || null;
  const videoId = parseYouTubeVideoId(input);

  if (!videoId) {
    return res.status(400).json({ status: 'error', message: 'missing_or_invalid_youtube_url_or_video_id' });
  }

  const scoreTitle = req.app && req.app.locals && req.app.locals.scoreTitle;
  if (typeof scoreTitle !== 'function') {
    // This should never happen in normal server startup; keep error explicit for easier debugging.
    return res.status(500).json({ status: 'error', message: 'score_function_unavailable' });
  }

  try {
    // Check cache first
    const cached = transcriptTitlesCache[videoId];
    const now = Date.now();
    if (cached && (now - cached.fetchedAt) < CACHE_TTL) {
      // Return cached result with a fromCache flag for clients/tests
      const cachedCopy = JSON.parse(JSON.stringify(cached.result));
      cachedCopy.fromCache = true;
      return res.json(cachedCopy);
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const transcriptSegments = await fetchTranscriptFromYouTube(videoUrl);

    const topics = extractTopics(transcriptSegments, 5);
    const rawTitles = generateTitlesFromTopics(topics);

    const titles = (rawTitles || []).map((t) => {
      const title = String(t || '').trim();
      const scoreData = scoreTitle(title);
      return {
        title,
        score: scoreData && typeof scoreData.score === 'number' ? scoreData.score : null,
        topicHighlights: topicHighlightsForTitle(title, topics)
      };
    }).filter(t => t.title);

    titles.sort((a, b) => (b.score || 0) - (a.score || 0));

    const result = {
      status: 'ok',
      videoId,
      topics,
      titles,
      fromCache: false
    };

    // Cache the result
    transcriptTitlesCache[videoId] = { fetchedAt: now, result };

    return res.json(result);
  } catch (err) {
    const msg = (err && err.message) ? err.message : String(err);

    if (/invalid youtube url/i.test(msg)) {
      return res.status(400).json({ status: 'error', message: 'missing_or_invalid_youtube_url_or_video_id' });
    }

    if (/transcript not found/i.test(msg) || msg === 'Transcript not found') {
      return res.status(404).json({ status: 'error', message: 'transcript_unavailable' });
    }

    console.error('transcript-to-titles error', err && (err.stack || err));
    return res.status(500).json({ status: 'error', message: 'internal_error' });
  }
});

module.exports = router;
module.exports.parseYouTubeVideoId = parseYouTubeVideoId;
