const express = require('express');
const router = express.Router();

const retrieverSingleton = require('../../services/retrieverSingleton');
const { computeFingerprint, suggestTitlesForCreator } = require('../../services/creatorFingerprint');

// Basic in-memory cache (per channelId) to avoid recomputing fingerprints frequently.
// NOTE: This is intentionally simple for local/dev. If/when we add OAuth, we can key by the
// authenticated channel and persist in Redis.
const TTL_MS = 10 * 60 * 1000; // 10 minutes
const cache = new Map(); // channelId -> { ts, fingerprint, sampleTitles }

function getCached(channelId) {
  const key = String(channelId || '').trim();
  if (!key) return null;
  const hit = cache.get(key);
  if (!hit) return null;
  if ((Date.now() - hit.ts) > TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit;
}

// POST /api/creator-fingerprint
// Body: { channelId } OR { titles: string[] }
// Optional: { topic } -> include style-based suggestions
//
// TODO(OAuth): Accept an authenticated creator context instead of raw channelId.
router.post('/api/creator-fingerprint', express.json(), async (req, res) => {
  try {
    const { channelId, titles, topic } = req.body || {};

    let sourceTitles = [];
    let fromCache = false;

    if (channelId) {
      const cached = getCached(channelId);
      if (cached) {
        sourceTitles = cached.sampleTitles || [];
        fromCache = true;
        const suggestions = topic ? suggestTitlesForCreator(topic, cached.fingerprint, { count: 10 }) : [];
        return res.json({
          ok: true,
          channelId: String(channelId),
          fromCache,
          fingerprint: cached.fingerprint,
          sampleTitles: cached.sampleTitles,
          suggestions
        });
      }

      // Pull title history from retriever.
      // NOTE: retriever entries are { title, date, ... }.
      const retriever = retrieverSingleton.get({});
      const entries = await retriever.getTitles(String(channelId).trim(), { limit: 200 });
      sourceTitles = (entries || []).map(e => e && e.title).filter(Boolean);

      if (sourceTitles.length === 0) {
        return res.status(404).json({ error: 'No stored titles for this channelId. Seed the retriever first (or provide { titles }).' });
      }

      const fingerprint = computeFingerprint(sourceTitles);
      const sampleTitles = sourceTitles.slice(0, 80);
      cache.set(String(channelId).trim(), { ts: Date.now(), fingerprint, sampleTitles });

      const suggestions = topic ? suggestTitlesForCreator(topic, fingerprint, { count: 10 }) : [];
      return res.json({
        ok: true,
        channelId: String(channelId),
        fromCache: false,
        fingerprint,
        sampleTitles,
        suggestions
      });
    }

    if (Array.isArray(titles)) {
      const cleaned = titles.map(t => String(t || '').trim()).filter(Boolean);
      const fingerprint = computeFingerprint(cleaned);
      const suggestions = topic ? suggestTitlesForCreator(topic, fingerprint, { count: 10 }) : [];
      return res.json({ ok: true, fingerprint, sampleTitles: cleaned.slice(0, 80), suggestions });
    }

    return res.status(400).json({ error: 'Provide { channelId } or { titles: string[] }' });
  } catch (err) {
    console.error('creator-fingerprint error', err);
    return res.status(500).json({ error: err && err.message ? err.message : 'internal' });
  }
});

module.exports = router;
