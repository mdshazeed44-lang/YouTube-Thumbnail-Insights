const { fetchTranscriptFromYouTube, extractVideoId } = require('./transcriptService');

async function fetchTranscriptForUrl(url) {
  const videoId = extractVideoId(url);
  if (!videoId) throw new Error('Invalid YouTube URL');

  // First, try youtube-transcript-api if available
  try {
    // This package may throw TranscriptsDisabled
    // It's mocked in tests to simulate that behavior
    // eslint-disable-next-line global-require
    const yta = require('youtube-transcript-api');
    if (yta) {
      const fn = yta.get_transcript || yta.getTranscript || yta.getTranscriptForVideo || yta.get;
      if (typeof fn === 'function') {
        const tr = await fn(videoId);
        if (tr && tr.length > 0) return tr.map(t => ({ start: t.start || 0, dur: t.duration || t.dur || 0, text: t.text }));
      }
    }
  } catch (e) {
    // swallow and continue to fallback
  }

  // Fallback: use direct YouTube timedtext endpoints (handled by transcriptService)
  try {
    return await fetchTranscriptFromYouTube(url);
  } catch (e) {
    // As final fallback: try video description from watch page
    try {
      const fetch = require('node-fetch');
      const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, { timeout: 10000 });
      if (res.ok) {
        const html = await res.text();
        const m = html.match(/<meta name="description" content="([^"]+)"/i);
        if (m && m[1]) {
          const text = decodeHtmlEntities(m[1]);
          return [{ start: 0, dur: 0, text }];
        }
      }
    } catch (e2) {
      // ignore
    }
    throw e;
  }
}

function decodeHtmlEntities(str) {
  return str.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

module.exports = { fetchTranscriptForUrl };
