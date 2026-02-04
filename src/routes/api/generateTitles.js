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

router.post('/api/generate-titles', express.json(), async (req, res) => {
  const { videoId, transcript, topics } = req.body || {};

  let extractedTopics = null;
  let transcriptText = '';

  if (topics && typeof topics === 'object') {
    extractedTopics = topics;
  } else if (typeof transcript === 'string' && transcript.trim()) {
    transcriptText = transcript;
    extractedTopics = extractTopics(transcriptText);
  } else if (typeof videoId === 'string' && videoId.trim()) {
    try {
      const url = `https://www.youtube.com/watch?v=${videoId.trim()}`;
      const segments = await fetchTranscriptFromYouTube(url);
      transcriptText = segmentsToText(segments);
      extractedTopics = extractTopics(transcriptText);
    } catch (e) {
      return res
        .status(404)
        .json({ error: 'transcript not found', details: e && e.message ? e.message : String(e) });
    }
  } else {
    return res.status(400).json({ error: 'provide { videoId } or { transcript } or { topics }' });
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
