const express = require('express');
const { parseTranscript } = require('../transcriptParser');
const { logTranscriptFetchAttempt } = require('../transcriptFetchAnalytics');

// Extract videoId from YouTube URL
function extractVideoId(url) {
  const m = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtu.be\/([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtube.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function defaultTranscriptFetcher(videoId, url) {
  // Prefer `youtube-transcript` when installed, but fall back to the internal timedtext fetcher.
  try {
    // Lazy-require so tests can virtual-mock this package even if it's not installed.
    // eslint-disable-next-line global-require
    const { getTranscript } = require('youtube-transcript');
    return getTranscript(videoId);
  } catch (e) {
    // eslint-disable-next-line global-require
    const { fetchTranscriptFromYouTube } = require('../transcriptService');
    return fetchTranscriptFromYouTube(url);
  }
}

/**
 * Create router for POST /api/fetchTranscript
 *
 * @param {Object} [deps]
 * @param {(videoId: string) => Promise<Array<{text: string, offset?: number, duration?: number, start?: number, dur?: number}>>} [deps.transcriptFetcher]
 * @param {Map<string, { ts: number, payload: any }>} [deps.cache]
 * @param {number} [deps.cacheTtlMs]
 */
function createFetchTranscriptRouter(deps = {}) {
  const transcriptFetcher = deps.transcriptFetcher || defaultTranscriptFetcher;
  const cache = deps.cache || new Map();
  const cacheTtlMs = Number.isFinite(deps.cacheTtlMs) ? deps.cacheTtlMs : 60 * 60 * 1000; // 1h

  const router = express.Router();
  router.post('/api/fetchTranscript', async (req, res) => {
    try {
      const { url } = req.body || {};
      if (!url) return res.status(400).json({ error: 'url required' });

      const videoId = extractVideoId(url);
      if (!videoId) return res.status(400).json({ error: 'invalid YouTube URL' });

      const cached = cache.get(videoId);
      if (cached && (Date.now() - cached.ts) < cacheTtlMs) {
        return res.json({ ...cached.payload, fromCache: true });
      }

      // Attempt to fetch captions (injected for testability)
      let rawTranscript;
      try {
        rawTranscript = await transcriptFetcher(videoId, url);
      } catch (err) {
        logTranscriptFetchAttempt({ success: false, method: 'failed', videoId, timestamp: new Date().toISOString() });
        return res.status(404).json({
          error: 'transcript_not_found',
          message: 'No auto-captions available. Please paste transcript manually.'
        });
      }

      // Parse transcript in whichever format the fetcher returns (JSON → JSON3 → XML)
      const parsed = parseTranscript(rawTranscript);
      const transcript = parsed.segments;
      logTranscriptFetchAttempt({
        success: Array.isArray(transcript) && transcript.length > 0,
        method: parsed.method,
        videoId,
        timestamp: new Date().toISOString()
      });

      // Consolidate transcript text
      const transcriptText = transcript.map(l => l.text).join(' ');

      // Basic topic extraction: simple keyword frequency (placeholder for ML)
      const words = transcriptText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      const stop = new Set(['the', 'and', 'is', 'in', 'to', 'a', 'of', 'it', 'you', 'that', 'i', 'we', 'for', 'on', 'this', 'with', 'as', 'are', 'be', 'they', 'not']);
      const freqs = {};
      for (const w of words) if (!stop.has(w) && w.length > 3) freqs[w] = (freqs[w] || 0) + 1;
      const topics = Object.entries(freqs).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);

      // Generate simple title candidates (placeholder generator)
      const candidates = [];
      const top = topics.slice(0, 3);
      if (top.length) {
        candidates.push(`${top.join(' + ')} — What You Need to Know`);
        candidates.push(`How to ${top[0]} Without ${top[1] || 'the struggle'}`);
        candidates.push(`I Tried ${top[0]} for 7 Days — Here's What Happened`);
      } else {
        candidates.push('Watch This: Key Takeaways');
        candidates.push('Top Insights from This Video');
      }

      const payload = {
        videoId,
        transcript,
        transcriptParseMethod: parsed.method,
        transcriptText: transcriptText.slice(0, 20000),
        topics,
        candidates
      };

      cache.set(videoId, { ts: Date.now(), payload });
      return res.json({ ...payload, fromCache: false });
    } catch (err) {
      console.error('fetchTranscript error', err);
      return res.status(500).json({ error: 'internal_error' });
    }
  });

  // Expose for tests if needed
  router._cache = cache;
  router._transcriptFetcher = transcriptFetcher;

  return router;
}

module.exports = createFetchTranscriptRouter();
module.exports.createRouter = createFetchTranscriptRouter;
module.exports.extractVideoId = extractVideoId;
