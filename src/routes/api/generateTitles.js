const express = require('express');
const router = express.Router();

const { extractTopics } = require('../../topicExtractor');
const { fetchTranscriptFromYouTube } = require('../../transcriptService');
const { generateTitlesFromExtractedTopics } = require('../../titleGenerator');

function segmentsToText(segments) {
  if (!Array.isArray(segments)) return '';
  return segments
    .map((s) => (s && s.text ? String(s.text) : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractVideoIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  // common YouTube URL formats
  // https://www.youtube.com/watch?v=VIDEOID
  // https://youtu.be/VIDEOID
  // https://www.youtube.com/shorts/VIDEOID
  try {
    const u = new URL(url, 'https://example.com');
    if (u.hostname && (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be'))) {
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.split('/').filter(Boolean)[0] || null;
      }
      if (u.pathname && u.pathname.startsWith('/shorts/')) {
        return u.pathname.split('/').pop() || null;
      }
      const v = u.searchParams.get('v');
      if (v) return v;
    }
  } catch (e) {
    // fallback regex
    const m = String(url).match(/(?:v=|youtu\.be\/|\/shorts\/)([A-Za-z0-9_-]{6,20})/);
    return m ? m[1] : null;
  }
  return null;
}

router.post('/api/generate-titles', express.json(), async (req, res) => {
  const { videoId, videoUrl, transcript, topics } = req.body || {};

  let extractedTopics = null;
  let transcriptText = '';
  let vid = null;

  if (topics && typeof topics === 'object') {
    extractedTopics = topics;
  } else if (typeof transcript === 'string' && transcript.trim()) {
    transcriptText = transcript;
    extractedTopics = extractTopics(transcriptText);
  } else {
    // accept videoId or videoUrl (UI currently posts videoUrl)
    vid = typeof videoId === 'string' && videoId.trim() ? videoId.trim() : null;
    if (!vid && typeof videoUrl === 'string' && videoUrl.trim()) {
      vid = extractVideoIdFromUrl(videoUrl.trim());
    }

    if (vid) {
      try {
        const url = `https://www.youtube.com/watch?v=${vid}`;
        const segments = await fetchTranscriptFromYouTube(url);
        transcriptText = segmentsToText(segments);
        extractedTopics = extractTopics(transcriptText);
      } catch (e) {
        return res
          .status(404)
          .json({ error: 'transcript not found', details: e && e.message ? e.message : String(e) });
      }
    } else {
      return res.status(400).json({ error: 'provide { videoId } or { videoUrl } or { transcript } or { topics }' });
    }
  }

  const result = generateTitlesFromExtractedTopics(extractedTopics);

  // If server-level scoring function exists, re-score using it (keeps UI consistency)
  const scoreTitle = req.app && req.app.locals && req.app.locals.scoreTitle;
  if (typeof scoreTitle === 'function' && result && Array.isArray(result.titles)) {
    result.titles = result.titles
      .map((t) => {
        const scoreData = scoreTitle(String(t.title || ''));
        const score = scoreData && typeof scoreData.score === 'number' ? scoreData.score : t.score;
        return { ...t, score };
      })
      .sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  const payload = { status: 'ok', topics: extractedTopics, ...result };

  // Back-compat: older callers expect `suggestions` (string[])
  if (!payload.suggestions) {
    payload.suggestions = Array.isArray(payload.titles) ? payload.titles.map((t) => t.title) : [];
  }

  return res.json(payload);
});

module.exports = router;
