const express = require('express');
const router = express.Router();

const { extractTopics } = require('../../topicExtractor');
const { fetchTranscriptFromYouTube } = require('../../transcriptService');

function segmentsToText(segments) {
  if (!Array.isArray(segments)) return '';
  return segments
    .map(s => (s && s.text ? String(s.text) : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

router.post('/api/extract-topics', express.json(), async (req, res) => {
  const { transcript, videoId } = req.body || {};

  let text = '';

  if (typeof transcript === 'string' && transcript.trim()) {
    text = transcript;
  } else if (typeof videoId === 'string' && videoId.trim()) {
    try {
      const url = `https://www.youtube.com/watch?v=${videoId.trim()}`;
      const segments = await fetchTranscriptFromYouTube(url);
      text = segmentsToText(segments);
    } catch (e) {
      return res.status(404).json({ error: 'transcript not found', details: e && e.message ? e.message : String(e) });
    }
  } else {
    return res.status(400).json({ error: 'provide { transcript } or { videoId }' });
  }

  const topics = extractTopics(text);
  return res.json(topics);
});

module.exports = router;
