const fetch = require('node-fetch');
const { google } = require('googleapis');

// Simple in-memory cache to reduce repeat upstream calls and improve robustness
const cache = new Map(); // key -> { expires: ms, value: string|null }
const DEFAULT_TTL_MS = 1000 * 60 * 60; // 1 hour

function _makeCacheKey(videoId, options = {}) {
  // include whether apiKey or oauthToken was provided, but avoid storing full tokens in keys
  const k = [videoId, options.apiKey ? 'k' : '', options.oauthToken ? 'o' : '', options.oauthClient ? 'c' : ''].join('|');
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

function _parseRetryAfter(headers) {
  if (!headers) return null;
  const v = headers['retry-after'] || headers['Retry-After'];
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function _asUpstreamError(err, status, retryAfter) {
  const e = err instanceof Error ? err : new Error(String(err || 'Upstream error'));
  if (status) e.status = status;
  if (retryAfter != null) e.retryAfter = retryAfter;
  return e;
}

function _extractStatusAndRetryAfter(err) {
  const status = err?.status || err?.code || err?.response?.status || null;
  const retryAfter = err?.retryAfter != null
    ? err.retryAfter
    : _parseRetryAfter(err?.response?.headers);
  return { status, retryAfter };
}

function _isPermissionError(status) {
  return status === 401 || status === 403;
}

function _cleanCaptionText(raw) {
  if (!raw) return null;
  const s = String(raw).replace(/\r/g, '');

  // If it's XML/HTML-ish, do a simple tag strip.
  const noTags = s.replace(/<[^>]*>/g, ' ');

  // Remove WebVTT/SRT line noise (timestamps, sequence numbers, headers)
  const lines = noTags.split('\n');
  const kept = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    if (t === 'WEBVTT') continue;
    if (/^\d+$/.test(t)) continue;
    if (/^\d{2}:\d{2}:\d{2}[\.,]\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}[\.,]\d{3}/.test(t)) continue;
    if (/^\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2}:\d{2}\.\d{3}/.test(t)) continue;
    if (/^NOTE\s+/i.test(t)) continue;
    kept.push(t);
  }

  const joined = kept.join(' ').replace(/\s+/g, ' ').trim();
  return joined || null;
}

async function _youtubeApiClient({ oauthClient, oauthToken } = {}) {
  if (oauthClient) {
    return google.youtube({ version: 'v3', auth: oauthClient });
  }
  if (oauthToken) {
    // Bare token: create a minimal OAuth2 client. No refresh capability unless caller passes oauthClient.
    const c = new google.auth.OAuth2();
    c.setCredentials({ access_token: oauthToken });
    return google.youtube({ version: 'v3', auth: c });
  }
  return google.youtube({ version: 'v3' });
}

async function _maybeRefreshOAuthClient(oauthClient) {
  if (!oauthClient) return false;
  if (typeof oauthClient.getAccessToken === 'function') {
    try {
      await oauthClient.getAccessToken();
      return true;
    } catch (_) {
      // fall through
    }
  }
  if (typeof oauthClient.refreshAccessToken === 'function') {
    try {
      await oauthClient.refreshAccessToken();
      return true;
    } catch (_) {
      // ignore
    }
  }
  return false;
}

async function _downloadCaptionsViaYouTubeDataApi(videoId, options = {}) {
  const { apiKey, oauthToken, oauthClient } = options;

  // Build client
  const yt = await _youtubeApiClient({ oauthClient, oauthToken });

  // Captions.list
  let listResp;
  try {
    listResp = await yt.captions.list({
      part: ['id', 'snippet'],
      videoId,
      ...(apiKey ? { key: apiKey } : {}),
    });
  } catch (err) {
    const { status, retryAfter } = _extractStatusAndRetryAfter(err);
    if (status === 429) throw _asUpstreamError(err, 429, retryAfter);

    // If token expired and we have an oauthClient capable of refreshing, retry once
    if (_isPermissionError(status) && oauthClient) {
      const refreshed = await _maybeRefreshOAuthClient(oauthClient);
      if (refreshed) {
        listResp = await yt.captions.list({
          part: ['id', 'snippet'],
          videoId,
          ...(apiKey ? { key: apiKey } : {}),
        });
      } else {
        throw err;
      }
    } else {
      throw err;
    }
  }

  const items = listResp?.data?.items || [];
  if (!items.length) return null;

  // Prefer English if available
  const pick =
    items.find((i) => i?.snippet?.language === 'en') ||
    items.find((i) => i?.snippet?.language?.startsWith('en')) ||
    items[0];

  const captionId = pick?.id;
  if (!captionId) return null;

  // Captions.download - attempt to download actual content.
  // Note: This generally requires OAuth, but we attempt with apiKey when provided (may work for some public cases).
  let dlResp;
  try {
    dlResp = await yt.captions.download(
      {
        id: captionId,
        tfmt: 'vtt',
        ...(apiKey ? { key: apiKey } : {}),
      },
      { responseType: 'text' }
    );
  } catch (err) {
    const { status, retryAfter } = _extractStatusAndRetryAfter(err);
    if (status === 429) throw _asUpstreamError(err, 429, retryAfter);

    // Retry once after refresh if possible
    if (_isPermissionError(status) && oauthClient) {
      const refreshed = await _maybeRefreshOAuthClient(oauthClient);
      if (!refreshed) throw err;

      dlResp = await yt.captions.download(
        {
          id: captionId,
          tfmt: 'vtt',
          ...(apiKey ? { key: apiKey } : {}),
        },
        { responseType: 'text' }
      );
    } else {
      throw err;
    }
  }

  const raw = dlResp?.data;
  return _cleanCaptionText(raw);
}

async function fetchTranscriptText(videoId) {
  return fetchTranscriptTextWithOptions(videoId, {});
}

async function fetchTranscriptTextWithOptions(videoId, options = {}) {
  const {
    apiKey,
    oauthToken,
    oauthClient,
    timeout = 10000,
    cacheTtlMs,
  } = options;

  const cacheKey = _makeCacheKey(videoId, options);
  const cached = _getCached(cacheKey);
  if (cached !== undefined) return cached;

  // 1) YouTube Data API captions download (OAuth preferred, apiKey attempted when available)
  //    If rate-limited (429) we propagate (do not fall back, to avoid hammering).
  //    If permission denied (401/403) or not found/no captions, we fall back.
  try {
    if (oauthToken || oauthClient || apiKey) {
      const text = await _downloadCaptionsViaYouTubeDataApi(videoId, { apiKey, oauthToken, oauthClient });
      if (text) {
        _setCached(cacheKey, text, cacheTtlMs);
        return text;
      }
    }
  } catch (err) {
    const { status, retryAfter } = _extractStatusAndRetryAfter(err);
    if (status === 429) throw _asUpstreamError(err, 429, retryAfter);
    if (_isPermissionError(status)) {
      // fall back
    } else {
      // non-permission errors should still allow fallback (best-effort)
    }
  }

  // 2) Last resort: use the public third-party proxy to scrape captions (best-effort)
  try {
    const url = `https://youtubetranscript.com/?server_vid=${videoId}`;
    const res = await fetch(url, { timeout });

    if (res.status === 429) {
      const retryAfter = res.headers && typeof res.headers.get === 'function'
        ? _parseRetryAfter({ 'retry-after': res.headers.get('retry-after') })
        : _parseRetryAfter(res.headers);
      throw _asUpstreamError(new Error('Rate limited'), 429, retryAfter);
    }

    if (!res.ok) return null;
    const text = await res.text();
    const stripped = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    _setCached(cacheKey, stripped || null, cacheTtlMs);
    return stripped || null;
  } catch (e) {
    const { status, retryAfter } = _extractStatusAndRetryAfter(e);
    if (status === 429) throw _asUpstreamError(e, 429, retryAfter);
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

module.exports = {
  fetchTranscriptText,
  fetchTranscriptTextWithOptions,
  extractVideoId,
  extractTopics,
  clearCache,
  // exported for tests
  _cleanCaptionText,
  _parseRetryAfter,
};
