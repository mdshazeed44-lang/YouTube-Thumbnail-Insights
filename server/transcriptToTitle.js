const express = require('express');
const fetch = require('node-fetch');
const xml2js = require('xml2js');

const router = express.Router();

const STOP_WORDS = new Set([
  'the','and','is','in','to','a','of','it','for','on','that','this','with','as','are','was','but','be','by','you','i','we','they','he','she','at','from','or','an'
]);

function parseYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  // Trim whitespace
  url = url.trim();
  // Direct ID
  if (/^[A-Za-z0-9_-]{11}$/.test(url)) return url;
  // Try common URL patterns including youtu.be, watch?v=, embed/, /v/, shorts/
  let m = url.match(/(?:v=|youtu\.be\/|\/v\/|embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  // Watch URLs may include additional params (e.g., &t=123s) — try to parse query param
  try {
    const u = new URL(url);
    const v = u.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    // Some short links include the id in the pathname (e.g., youtu.be/ID?t=)
    const pathMatch = u.pathname.match(/([A-Za-z0-9_-]{11})/);
    if (pathMatch) return pathMatch[1];
  } catch (e) {
    // not a valid URL — fall back to regex match above
  }
  return null;
}

const transcriptCache = require('./transcriptCache');

async function fetchWithRetry(url, opts = {}, attempts = 3, backoffMs = 300) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, opts);
      return res;
    } catch (err) {
      lastErr = err;
      // don't busy-loop; wait with exponential backoff
      await new Promise(r => setTimeout(r, backoffMs * Math.pow(2, i)));
    }
  }
  throw lastErr;
}

async function fetchTranscript(videoId) {
  // check cache first
  const cached = transcriptCache.get(videoId);
  if (cached) return cached;

  // First, request the list of available caption tracks and try to pick English if present.
  const listUrl = `https://video.google.com/timedtext?type=list&v=${videoId}`;
  let res = await fetchWithRetry(listUrl, { timeout: 10000 }, 2, 200);
  if (!res.ok) {
    const err = new Error('Transcript list fetch failed');
    err.status = res.status;
    throw err;
  }
  const listText = await res.text();
  if (!listText || listText.trim() === '') {
    // No tracks listed — fall back to direct english timedtext endpoint
    const t = await fetchTranscriptDirect(videoId, 'en');
    transcriptCache.put(videoId, t);
    return t;
  }

  let parsedList;
  try {
    parsedList = await xml2js.parseStringPromise(listText);
  } catch (e) {
    // If parsing fails, try direct english fetch
    try {
      const t = await fetchTranscriptDirect(videoId, 'en');
      transcriptCache.put(videoId, t);
      return t;
    } catch (ee) {
      // rethrow original parse error if fallback also fails
      throw e;
    }
  }

  // If the response is already a full transcript (some endpoints return transcript directly), handle it.
  if (parsedList && parsedList.transcript && parsedList.transcript.text) {
    const segments = parsedList.transcript.text.map(t => (t._ || '').replace(/\s+/g, ' ').trim());
    const joined = segments.join(' ');
    if (joined.trim()) {
      transcriptCache.put(videoId, joined);
      return joined;
    }
  }

  const tracks = (parsedList && (parsedList.transcript_list || parsedList.transcript) && (parsedList.transcript_list ? parsedList.transcript_list.track : parsedList.transcript.track)) || [];
  // Try to find an English track (lang_code en) or any track with 'en' in lang
  let chosen = null;
  for (const t of tracks) {
    const attrs = t.$ || {};
    const lang = (attrs.lang_code || attrs.lang || '').toLowerCase();
    if (lang.startsWith('en')) { chosen = attrs; break; }
  }
  if (!chosen && tracks.length > 0) {
    // pick the first available track
    chosen = (tracks[0].$ || {});
  }

  if (chosen && (chosen.lang_code || chosen.lang)) {
    const langCode = chosen.lang_code || chosen.lang || 'en';
    const t = await fetchTranscriptDirect(videoId, langCode, chosen.name);
    transcriptCache.put(videoId, t);
    return t;
  }

  // If no tracks found via timedtext list, attempt YouTube Captions API as a fallback.
  // This can sometimes return caption metadata for unlisted videos or alternate tracks.
  const ytApiKey = process.env.YOUTUBE_API_KEY || process.env.YT_API_KEY || null;
  if (ytApiKey) {
    try {
      const captionsListUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${encodeURIComponent(videoId)}&key=${encodeURIComponent(ytApiKey)}`;
      const capRes = await fetchWithRetry(captionsListUrl, { timeout: 8000 }, 2, 200);
      if (capRes.ok) {
        const capJson = await capRes.json();
        if (capJson.items && capJson.items.length > 0) {
          // Prefer English caption snippet if available
          let cap = capJson.items.find(i => (i.snippet && (i.snippet.language || '').toLowerCase().startsWith('en')));
          if (!cap) cap = capJson.items[0];
          if (cap && cap.snippet && cap.snippet.language) {
            // Try to download via timedtext endpoint using the language code
            try {
              const t = await fetchTranscriptDirect(videoId, cap.snippet.language);
              transcriptCache.put(videoId, t);
              return t;
            } catch (e) {
              // If download failed due to auth (captions.download requires OAuth), log and continue to other fallback
              if ((e && e.status === 401) || (e && e.status === 403)) {
                const msg = 'Captions API returned items but download blocked by auth/permissions.';
                console.warn(msg, 'Caption id:', cap.id, 'snippet:', cap.snippet);
                // Store developer-readable debug info in cache so devs can inspect why captions were skipped
                transcriptCache.put(`${videoId}__debug`, {
                  reason: 'captions_auth_blocked',
                  captionId: cap.id,
                  snippet: cap.snippet,
                  timestamp: Date.now()
                });
                // Don't cache a null transcript (so other fallbacks still run in the same process), but surface a specific error to caller
                const err = new Error('captions_auth_blocked');
                err.status = e.status || 403;
                throw err;
              }
              // otherwise continue to next fallback
            }
          }
        }
      } else {
        // If API returned 403/401, surface a helpful error for developers and store debug info
        if (capRes.status === 401 || capRes.status === 403) {
          const msg = 'YouTube Captions API access blocked (401/403). Ensure OAuth credentials are available for private/unlisted captions.';
          console.warn(msg, 'status:', capRes.status);
          transcriptCache.put(`${videoId}__debug`, { reason: 'captions_api_blocked', status: capRes.status, timestamp: Date.now() });
        }
      }
    } catch (e) {
      // If we hit rate limits, bubble up so caller can handle 429
      if (e && e.status === 429) throw e;
      console.error('Captions API fallback error:', e && e.message ? e.message : e);
      transcriptCache.put(`${videoId}__debug`, { reason: 'captions_api_error', message: e && e.message ? e.message : String(e), timestamp: Date.now() });
      // fall through to description fallback
    }
  }

  // final fallback to english (timedtext direct) or video description when captions unavailable
  const t = await fetchTranscriptDirect(videoId, 'en');
  transcriptCache.put(videoId, t);
  return t;
}

async function fetchVideoDescription(videoId) {
  // Fallback: use YouTube Data API video's description when captions are unavailable.
  const key = process.env.YOUTUBE_API_KEY || process.env.YT_API_KEY || null;
  if (!key) return null;
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(key)}`;
  try {
    const res = await fetchWithRetry(url, { timeout: 8000 }, 2, 200);
    if (!res.ok) return null;
    const j = await res.json();
    if (j && j.items && j.items[0] && j.items[0].snippet && j.items[0].snippet.description) {
      return j.items[0].snippet.description.replace(/\n+/g, ' ').trim();
    }
  } catch (e) {
    return null;
  }
  return null;
}

async function fetchTranscriptDirect(videoId, lang, name) {
  // Fetch specific caption track. If name is provided, include it.
  const nameParam = name ? `&name=${encodeURIComponent(name)}` : '';
  const url = `https://video.google.com/timedtext?lang=${encodeURIComponent(lang)}&v=${videoId}${nameParam}`;
  const res = await fetchWithRetry(url, { timeout: 10000 }, 3, 300);
  if (!res.ok) {
    const err = new Error('Transcript fetch failed');
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  if (!text || text.trim() === '') {
    // Try fallback to video description via YouTube Data API (helps when captions are missing)
    const desc = await fetchVideoDescription(videoId);
    if (desc) return desc;
    throw new Error('no-transcript');
  }

  const parsed = await xml2js.parseStringPromise(text);
  if (!parsed || !parsed.transcript || !parsed.transcript.text) {
    // If parsing fails, try description fallback
    const desc = await fetchVideoDescription(videoId);
    if (desc) return desc;
    throw new Error('no-transcript');
  }
  const segments = parsed.transcript.text.map(t => (t._ || '').replace(/\s+/g, ' ').trim());
  return segments.join(' ');
}

const { extractPhraseTopics } = require('./phraseExtractor');

function extractTopics(text, topN = 5) {
  // Return array of topic terms (strings) for backward-compatible API response.
  const topics = extractPhraseTopics(text, {
    topN,
    stopwords: STOP_WORDS,
    minBigramCount: 2,
  });
  return topics.map(t => t.term);
}

function generateTitlesFromTopics(topics) {
  const t0 = topics[0] || 'this';
  const joined = topics.slice(0,3).join(' ');
  const titles = [];
  // Numbered list
  titles.push({ text: `5 Things About ${t0.charAt(0).toUpperCase()+t0.slice(1)}`, reason: 'Numbered list', score: 0 });
  // Question
  titles.push({ text: `Why ${joined} Matters`, reason: 'Question/Curiosity', score: 0 });
  // Curiosity hook
  titles.push({ text: `You Won't Believe ${t0}`, reason: 'Curiosity hook', score: 0 });
  // Direct promise
  titles.push({ text: `How to Master ${joined} in Minutes`, reason: 'Direct promise', score: 0 });
  // Short punchy
  titles.push({ text: `${t0.charAt(0).toUpperCase()+t0.slice(1)} Explained`, reason: 'Short punchy', score: 0 });
  // simple scoring: favor presence of topics and shortness
  for (const t of titles) {
    let score = 50;
    const lc = t.text.toLowerCase();
    for (const top of topics) if (lc.includes(top)) score += 8;
    if (t.text.length < 60) score += 5;
    t.score = Math.min(100, score);
  }
  return titles;
}

router.post('/api/transcript-to-title', async (req, res) => {
  // Accept either a full YouTube URL in `url` or a raw `videoId` in the body.
  const body = req.body || {};
  const url = body.url;
  const videoIdInput = body.videoId || body.id || null;

  let videoId = null;
  if (videoIdInput && typeof videoIdInput === 'string' && /^[A-Za-z0-9_-]{11}$/.test(videoIdInput)) {
    videoId = videoIdInput;
  } else if (url) {
    videoId = parseYouTubeId(url);
  }

  if (!videoId) return res.status(400).json({ status: 'error', message: 'missing_or_invalid_video_id_or_url' });

  try {
    const transcript = await fetchTranscript(videoId);
    const topics = extractTopics(transcript, 5);
    let titles = generateTitlesFromTopics(topics);

    // Optional: if caller provided channelId, attempt to read cached tracked channel fingerprint
    // and nudge title scores toward creator style (heuristics: numbers, emoji, ALL-CAPS)
    const channelId = body.channelId || body.channel || null;
    let returnedFingerprint = null;
    if (channelId) {
      try {
        const path = require('path');
        const fs = require('fs');
        const creatorFingerprint = require('../src/creator_fingerprint');
        // Allow tests to override tracked channels path via env var
        const trackedPath = process.env.TRACKED_CHANNELS_PATH || path.join(__dirname, '..', 'data', 'tracked-channels.json');
        let tracked = [];
        try {
          tracked = JSON.parse(fs.readFileSync(trackedPath, 'utf8'));
        } catch (e) {
          // ignore — no tracked data
        }
        const entry = tracked.find(c => c.id === channelId);
        if (entry && Array.isArray(entry.videos) && entry.videos.length > 0) {
          const titlesForChannel = entry.videos.map(v => v.title).filter(Boolean);
          // Use centralized per-channel cache that invalidates when tracked-channels.json changes
          const fingerprintCache = require('../src/fingerprint_cache');
          const trackedPath = process.env.TRACKED_CHANNELS_PATH || path.join(__dirname, '..', 'data', 'tracked-channels.json');
          const { fingerprint, fromCache } = fingerprintCache.getCachedFingerprint(channelId, trackedPath, titlesForChannel, 10 * 60 * 1000);
          // record returned fingerprint and whether it came from cache so the API can signal the UI
          returnedFingerprint = Object.assign({}, fingerprint || {});
          const returnedFingerprintFromCache = !!fromCache;
          if (returnedFingerprint) returnedFingerprint.fromCache = returnedFingerprintFromCache;

          // numeric preference: if creator uses numbers >30% of time, boost titles containing digits
          const boostNumbers = (fingerprint.pct_with_numbers || 0) > 30;
          // emoji preference: if creator uses emoji >15% of time, boost titles containing emoji
          const boostEmoji = (fingerprint.pct_with_emoji || 0) > 15;
          // ALL-CAPS preference: if creator uses ALL-CAPS words >25% of time, boost titles with ALL-CAPS words
          const boostAllCaps = (fingerprint.pct_all_caps || 0) > 25;

          for (const t of titles) {
            if (boostNumbers && /\d/.test(t.text)) {
              t.score = Math.min(100, t.score + 7);
              t.note = (t.note || '') + ' +creator-prefers-numbers';
            }
            if (boostEmoji && /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]/u.test(t.text)) {
              t.score = Math.min(100, t.score + 5);
              t.note = (t.note || '') + ' +creator-prefers-emoji';
            }
            // detect ALL-CAPS word in generated title
            const words = String(t.text).split(/\s+/).filter(Boolean);
            const hasAllCapsWord = words.some(w => {
              const cleaned = String(w).replace(/[^A-Za-z]/g, '');
              return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
            });
            if (boostAllCaps && hasAllCapsWord) {
              t.score = Math.min(100, t.score + 6);
              t.note = (t.note || '') + ' +creator-prefers-allcaps';
            }
          }
          // If preferences exist but none of the generated titles matched the signal, create small variants
          if (returnedFingerprint) {
            if (boostEmoji) {
              const hasEmoji = titles.some(tt => /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]/u.test(tt.text));
              if (!hasEmoji && titles.length > 0) {
                titles[0].text = titles[0].text + ' 🔥';
                titles[0].note = (titles[0].note || '') + ' +creator-prefers-emoji';
                titles[0].score = Math.min(100, titles[0].score + 5);
              }
            }
            if (boostAllCaps) {
              const hasCaps = titles.some(tt => {
                return String(tt.text).split(/\s+/).some(w => {
                  const cleaned = String(w).replace(/[^A-Za-z]/g, '');
                  return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
                });
              });
              if (!hasCaps && titles.length > 1) {
                // uppercase first significant word of second title
                const parts = titles[1].text.split(/(\s+)/);
                for (let i = 0; i < parts.length; i++) {
                  if (parts[i].trim() && /[A-Za-z]/.test(parts[i])) {
                    parts[i] = parts[i].toUpperCase();
                    break;
                  }
                }
                titles[1].text = parts.join('');
                titles[1].note = (titles[1].note || '') + ' +creator-prefers-allcaps';
                titles[1].score = Math.min(100, titles[1].score + 6);
              }
            }
          }
        }
      } catch (e) {
        // non-fatal
        console.warn('creator fingerprint adjustment failed', e && e.message);
      }
    }

    // Cache-control: short TTL to avoid re-fetching transcripts repeatedly
    res.set('Cache-Control', 'public, max-age=300');
    // include fingerprint in response when available; signal if it came from cache
    if (returnedFingerprint && typeof returnedFingerprint === 'object' && returnedFingerprint.fromCache === undefined) {
      // attach flag if we previously detected cache hit
      try { if (typeof returnedFingerprintFromCache !== 'undefined' && returnedFingerprintFromCache) returnedFingerprint.fromCache = true; } catch (e) {}
    }
    return res.json({ status: 'ok', titles, topics, fingerprint: returnedFingerprint });
  } catch (err) {
    if (err.message === 'no-transcript') {
      return res.status(404).json({ status: 'error', message: 'transcript unavailable' });
    }
    if (err.status === 429) {
      return res.status(429).json({ status: 'error', message: 'rate_limited' });
    }
    console.error('transcript-to-title error', err && err.stack || err);
    return res.status(500).json({ status: 'error', message: 'internal_error' });
  }
});

module.exports = router;
module.exports.parseYouTubeId = parseYouTubeId;
module.exports.fetchTranscript = fetchTranscript;
module.exports.fetchTranscriptDirect = fetchTranscriptDirect;
module.exports.extractTopics = extractTopics;
module.exports.generateTitlesFromTopics = generateTitlesFromTopics;