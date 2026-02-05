const fetch = require('node-fetch');

// Simple in-memory cache to reduce repeat upstream calls and improve robustness
const cache = new Map(); // key -> { expires: ms, value: string|null }
const DEFAULT_TTL_MS = 1000 * 60 * 60; // 1 hour

function _makeCacheKey(videoId, options = {}) {
  // include whether apiKey or oauthToken was provided, but avoid storing full tokens in keys
  const k = [videoId, options.apiKey ? 'k' : '', options.oauthToken ? 'o' : ''].join('|');
  return k;
}

function _getCached(key) {
  const now = Date.now();
  const e = cache.get(key);
  if (!e) return undefined;
  if (e.expires <= now) {
    cache.delete(key);
    return undefined;
  }
  return e.value;
}

function _setCached(key, value, ttl = DEFAULT_TTL_MS) {
  cache.set(key, { value, expires: Date.now() + ttl });
}

async function fetchTranscriptText(videoId) {
  return fetchTranscriptTextWithOptions(videoId, {});
}

async function fetchTranscriptTextWithOptions(videoId, options = {}) {
  const { apiKey, oauthToken, timeout = 10000, cacheTtlMs } = options;

  const cacheKey = _makeCacheKey(videoId, options);
  const cached = _getCached(cacheKey);
  if (cached !== undefined) return cached;

  // 1) If we have an OAuth token, try captions.download (YouTube Data API requires OAuth for download)
  if (oauthToken) {
    try {
      // captions.download requires the captionId, so first list captions for the video
      const listUrl = `https://www.googleapis.com/youtube/v3/captions?part=id&videoId=${videoId}`;
      const listRes = await fetch(listUrl, { headers: { Authorization: `Bearer ${oauthToken}` }, timeout });
      if (listRes.ok) {
        const listJson = await listRes.json();
        if (listJson.items && listJson.items.length) {
          // pick the first caption track id
          const captionId = listJson.items[0].id;
          const downloadUrl = `https://www.googleapis.com/youtube/v3/captions/${captionId}`;
          const dlRes = await fetch(downloadUrl, {
            headers: { Authorization: `Bearer ${oauthToken}`, Accept: 'application/octet-stream' },
            timeout,
          });
          if (dlRes.ok) {
            const text = await dlRes.text();
            const cleaned = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || null;
            _setCached(cacheKey, cleaned, cacheTtlMs);
            return cleaned;
          }
        }
      }
    } catch (e) {
      // fall through to next attempt
    }
  }

  // 2) If we have an API key, attempt to fetch the video's captions via the captions list endpoint (public metadata)
  // Note: this will not return caption text, but can indicate availability. We still fall back to the proxy for text.
  if (apiKey) {
    try {
      const metaUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}&key=${apiKey}`;
      const metaRes = await fetch(metaUrl, { timeout });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        if (meta.items && meta.items.length) {
          const placeholder = meta.items.map(i => i.snippet && i.snippet.language ? `[captions:${i.snippet.language}]` : '[captions]').join(' ');
          _setCached(cacheKey, placeholder, cacheTtlMs);
          return placeholder;
        }
      }
    } catch (e) {
      // ignore and fall back
    }
  }

  // 3) Last resort: use the public third-party proxy to scrape captions (best-effort)
  try {
    const url = `https://youtubetranscript.com/?server_vid=${videoId}`;
    const res = await fetch(url, { timeout });
    if (!res.ok) return null;
    const text = await res.text();
    const stripped = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    _setCached(cacheKey, stripped || null, cacheTtlMs);
    return stripped || null;
  } catch (e) {
    return null;
  }
}

function extractVideoId(url) {
  if (!url) return null;
  const m = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

// Very small keyword extractor: return top N words by frequency after stopword removal
function extractTopics(text, topN = 8) {
  if (!text) return [];
  const stopwords = new Set(["the","and","is","in","to","of","a","that","it","for","on","with","as","are","this","be","by","an","or","from","at","you","we","i"]);
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const t of tokens) {
    if (t.length < 3) continue;
    if (stopwords.has(t)) continue;
    freq[t] = (freq[t] || 0) + 1;
  }
  const items = Object.keys(freq).map(k => ({ word: k, count: freq[k] }));
  items.sort((a,b)=>b.count - a.count);
  return items.slice(0, topN).map(x=>x.word);
}

function clearCache() {
  cache.clear();
}

module.exports = { fetchTranscriptText, fetchTranscriptTextWithOptions, extractVideoId, extractTopics, clearCache };