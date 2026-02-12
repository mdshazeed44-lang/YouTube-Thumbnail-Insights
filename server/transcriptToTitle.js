const fetch = require('node-fetch');
const { URL } = require('url');
const { detectLanguageSync, loadStopwords, loadIdfWeights } = require('./languageDetector');
const { canSpend, trackUsage } = require('./apiQuota');

// Minimal transcript fetcher: uses youtube_transcript_api.py helper if available (shell out),
// otherwise attempts to use YouTube captions via no-auth approach (very limited).
// New behavior: if YOUTUBE_API_KEY is available in env, try the YouTube Captions API via the Data API
// as an additional fallback (helps with unlisted videos when captions are available).

async function fetchTranscriptForYouTube(url) {
  // Preferred flow:
  // 1) try the included python helper (youtube_transcript_api.py)
  // 2) try the YouTube Data API captions (if API key provided)
  // 3) fallback to YouTube timedtext endpoint (public captions)
  // 4) return null if none available
  const { exec } = require('child_process');
  const id = extractYouTubeId(url);
  if (!id) return null;

  // Try the included python helper first (fast + reliable when available)
  const tryPythonHelper = () => new Promise((resolve) => {
    // Use the venv python and the renamed transcript_fetcher.py
    const pythonPath = process.env.PYTHON_PATH || '.venv/bin/python3';
    exec(`${pythonPath} transcript_fetcher.py '${id}'`, { timeout: 15_000 }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      try {
        const parsed = JSON.parse(stdout);
        if (!Array.isArray(parsed)) return resolve(null);
        const text = parsed.map(p => p.text).join(' ');
        return resolve(text);
      } catch (e) {
        return resolve(null);
      }
    });
  });

  const tryYouTubeApiCaptions = async () => {
    const apiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) return null;
    try {
      // Check quota before captions API calls (captions.list = 50 units)
      if (!canSpend(50)) {
        console.warn('[transcriptToTitle] Quota limit reached, skipping YouTube captions API');
        return null;
      }
      // List captions for the video
      const listUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${id}&key=${apiKey}`;
      const listResp = await fetch(listUrl);
      if (!listResp.ok) return null;
      trackUsage(50, 'transcript_captions_list');
      const listJson = await listResp.json();
      if (!listJson.items || listJson.items.length === 0) return null;
      // Prefer captions with language 'en' or those marked as 'asr' or 'standard' order
      const preferred = listJson.items.find(i => i.snippet.language === 'en') || listJson.items[0];
      if (!preferred) return null;
      const captionId = preferred.id;
      // Download caption track (requires auth for some tracks) - use the download endpoint
      // captions.download = 200 units
      if (!canSpend(200)) {
        console.warn('[transcriptToTitle] Quota limit reached, skipping caption download');
        return null;
      }
      const downloadUrl = `https://www.googleapis.com/youtube/v3/captions/${captionId}?tfmt=sbv&key=${apiKey}`;
      const dlResp = await fetch(downloadUrl);
      trackUsage(200, 'transcript_captions_download');
      if (!dlResp.ok) {
        // try plain text format without tfmt
        const dlResp2 = await fetch(`https://www.googleapis.com/youtube/v3/captions/${captionId}?key=${apiKey}`);
        if (!dlResp2.ok) return null;
        const body2 = await dlResp2.text();
        return stripCaptionText(body2);
      }
      const body = await dlResp.text();
      return stripCaptionText(body);
    } catch (e) {
      return null;
    }
  };

  const tryTimedText = async () => {
    // Try a small list of likely langs without auth. Many videos expose English captions via this endpoint.
    const langs = ['en', 'en-GB', 'en-US'];
    for (const lang of langs) {
      try {
        const resp = await fetch(`https://video.google.com/timedtext?lang=${lang}&v=${id}`);
        if (!resp.ok) continue;
        const xml = await resp.text();
        if (!xml || xml.trim().length === 0) continue;
        const parsed = stripCaptionText(xml);
        if (parsed) return parsed;
      } catch (e) {
        // ignore and try next
      }
    }
    return null;
  };

  const pythonResult = await tryPythonHelper();
  if (pythonResult) return pythonResult;

  const apiResult = await tryYouTubeApiCaptions();
  if (apiResult) return apiResult;

  const timedResult = await tryTimedText();
  if (timedResult) return timedResult;

  return null;
}

function decodeHtmlEntities(s) {
  if (!s) return s;
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#10;/g, '\n')
    .replace(/&#13;/g, '\r');
}

function parseCaptionsBody(body) {
  return stripCaptionText(body);
}

function stripCaptionText(body) {
  if (!body) return null;
  const raw = String(body);

  // 1) XML timedtext (<transcript><text ...>...)
  if (/<transcript[\s>]/i.test(raw) || /<text[\s>]/i.test(raw)) {
    const texts = Array.from(raw.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/gi))
      .map(m => m[1])
      .map(t => t.replace(/<br\s*\/?\s*>/gi, ' '))
      .map(decodeHtmlEntities)
      .map(t => t.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (texts.length) return texts.join(' ').replace(/\s+/g, ' ').trim();
    // If it looks like XML but we couldn't parse <text>, fall through to generic cleanup.
  }

  // 2) Generic line-based cleanup for SBV / SRT / VTT
  const lines = raw
    .replace(/^WEBVTT[\s\S]*?\n\n/i, '')
    .split(/\r?\n/)
    .map(l => l.trim());

  const filtered = lines.filter((l) => {
    if (!l) return false;

    // SRT cue index
    if (/^\d+$/.test(l)) return false;

    // SRT/VTT timestamps: 00:00:00,000 --> 00:00:02,000
    if (/^\d{2}:\d{2}:\d{2}[\.,]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[\.,]\d{3}/.test(l)) return false;

    // SBV timestamps: 0:00:01.000,0:00:03.000
    if (/^\d{1,2}:\d{2}:\d{2}\.\d{3},\d{1,2}:\d{2}:\d{2}\.\d{3}$/.test(l)) return false;

    // XML-ish pure tag lines
    if (/^<[^>]+>$/.test(l)) return false;

    return true;
  });

  const joined = decodeHtmlEntities(filtered.join(' '))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return joined || null;
}

function extractYouTubeId(input) {
  try {
    const u = new URL(input);
    if (u.hostname.includes('youtube.com')) {
      return u.searchParams.get('v');
    }
    if (u.hostname === 'youtu.be') {
      return u.pathname.slice(1);
    }
    return null;
  } catch (e) {
    // maybe raw id
    if (/^[A-Za-z0-9_-]{10,}$/.test(input)) return input;
    return null;
  }
}

function extractTopicsFromText(text, topN = 5, options = {}) {
  if (!text) return [];
  const fs = require('fs');
  const path = require('path');
  const dataDir = path.join(__dirname,'..','data');

  // Detect language using the language detector module
  const lang = options.lang || detectLanguageSync(text);
  
  // Store detected language for testing/debugging
  extractTopicsFromText._lastDetectedLang = lang;

  // Load stopwords using the language detector module (handles fallback automatically)
  const stop = loadStopwords(lang, dataDir);

  // Break into sentences (treat each sentence as a mini-document for TF-IDF within transcript)
  const sentences = text.replace(/\r/g,'').split(/[\n\.\!\?]+/).map(s=>s.trim()).filter(Boolean);
  const docs = sentences.map(s => s.toLowerCase().replace(/[^\p{L}0-9\s]/gu,' ').split(/\s+/).filter(Boolean));

  // Build document frequency (DF)
  const df = {};
  for (const doc of docs) {
    const seen = new Set();
    for (let w of doc) {
      w = w.trim();
      if (!w || stop.has(w) || w.length < 3) continue;
      seen.add(w);
    }
    for (const w of seen) df[w] = (df[w]||0)+1;
  }

  // Term frequency (TF) across full text
  const tf = {};
  const tokens = text.toLowerCase().replace(/[^\p{L}0-9\s]/gu,' ').split(/\s+/).filter(Boolean);
  for (const w0 of tokens) {
    const w = w0.trim();
    if (stop.has(w) || w.length < 3) continue;
    tf[w] = (tf[w]||0)+1;
  }

  // Also compute bigram frequencies to capture multi-word topics (e.g., "machine learning")
  const bigrams = {};
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i].trim();
    const b = tokens[i+1].trim();
    if (!a || !b) continue;
    if (stop.has(a) || stop.has(b) || a.length < 3 || b.length < 3) continue;
    const key = `${a} ${b}`;
    bigrams[key] = (bigrams[key]||0)+1;
  }

  const N = Math.max(1, docs.length);

  // Load IDF weights using the language detector module (handles language-specific files + fallback)
  const globalIdf = loadIdfWeights(lang, dataDir);

  // compute TF-IDF-like score with smoothing and boost for rare words/bigrams
  const scores = [];
  for (const w of Object.keys(tf)) {
    const dfw = df[w]||0;
    let idf = Math.log((N + 1) / (1 + dfw)) + 0.01; // corpus-local smoothing
    // If we have a global IDF, combine them to prefer globally rare terms.
    if (globalIdf && globalIdf[w]) {
      // globalIdf is expected to be log(N/df) style; blend them
      idf = 0.6 * idf + 0.4 * globalIdf[w];
    }
    const base = tf[w] * idf;
    const boost = Math.min(2.0, 1 + (w.length - 4) * 0.04);
    // extra boost for globally rare terms
    const globalBoost = Math.min(2.5, 1 + ((globalIdf[w]||0) * 0.15));
    scores.push({ w, score: base * boost * globalBoost, kind: 'unigram' });
  }

  for (const bg of Object.keys(bigrams)) {
    // approximate document frequency for bigram as number of docs that contain both tokens
    const parts = bg.split(' ');
    let dfCount = 0;
    for (const doc of docs) {
      const s = doc.join(' ');
      if (s.includes(bg)) dfCount++;
    }
    let idf = Math.log((N + 1) / (1 + dfCount)) + 0.01;
    if (globalIdf && globalIdf[bg]) idf = 0.6 * idf + 0.4 * globalIdf[bg];
    const base = bigrams[bg] * idf;
    // bigrams get a heavier boost to surface phrases
    const boost = Math.min(3.0, 1 + (bg.length - 6) * 0.03);
    const globalBoost = Math.min(2.5, 1 + ((globalIdf[bg]||0) * 0.15));
    scores.push({ w: bg, score: base * boost * 1.2 * globalBoost, kind: 'bigram' });
  }

  scores.sort((a,b)=>b.score - a.score);

  const seen = new Set();
  const top = [];
  for (const s of scores) {
    if (top.length >= topN) break;
    const token = s.w;
    // avoid returning overlapping unigrams when bigram already present
    const parts = token.split(' ');
    if (parts.length === 2) {
      if (seen.has(parts[0]) || seen.has(parts[1])) continue;
    }
    top.push(token);
    for (const p of parts) seen.add(p);
  }

  return top;
}

function generateTitlesFromTopics(topics) {
  const titles = [];
  const head = topics.slice(0,3).join(' ');
  const primary = topics[0] || 'this topic';
  titles.push({ text: `Top ${Math.max(3, topics.length)} ${primary} Tips`, reason: 'numbered-list', score: 0 });
  titles.push({ text: `Why ${primary} is the Only Thing That Matters`, reason: 'curiosity-hook', score: 0 });
  titles.push({ text: `How to ${head}`, reason: 'howto', score: 0 });
  titles.push({ text: `We Tried ${primary} — Here's What Happened`, reason: 'story', score: 0 });
  titles.push({ text: `${primary}: Quick Guide`, reason: 'short-punchy', score: 0 });
  return titles;
}

function isRetrieverEnabled() {
  const v = String(process.env.ENABLE_RETRIEVER || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

async function scoreTitles(titles, topics, opts = {}) {
  // Simple scoring: presence of primary topic + length penalty
  const primary = topics[0] || '';

  // Retriever + creator-style boosts are guarded behind ENABLE_RETRIEVER and require a
  // channel fingerprint to be present.
  const enableRetriever = isRetrieverEnabled();
  const creatorId = opts.creatorId ? String(opts.creatorId) : '';
  const fingerprint = opts.fingerprint || null;

  let retriever = null;
  let canUseRetriever = false;

  if (enableRetriever && creatorId && fingerprint) {
    try {
      retriever = opts.retriever || require('../src/services/retrieverSingleton').get();
      canUseRetriever = !!(retriever && typeof retriever.scoreAgainstCreator === 'function');
    } catch (e) {
      retriever = null;
      canUseRetriever = false;
    }
  }

  const scored = [];
  for (const t of titles) {
    let score = 50;
    if (primary && t.text.toLowerCase().includes(primary)) score += 25;
    const len = t.text.length;
    if (len < 40) score += 10;
    if (len > 80) score -= 10;

    // Style boosts: apply whenever a fingerprint is available (even if retriever is disabled).
    if (fingerprint) {
      if (fingerprint.pct_with_numbers >= 30 && /\d/.test(t.text)) score += 3;
      if (fingerprint.pct_all_caps >= 30 && /\b[A-Z]{3,}\b/.test(t.text)) score += 3;
      if (fingerprint.pct_with_emoji >= 20 && /[\u{1F300}-\u{1FAFF}]/u.test(t.text)) score += 3;
    }

    // Similarity boost: only when ENABLE_RETRIEVER=true and we have a channel fingerprint.
    let retrieverScore = undefined;
    let similar = undefined;
    let source = 'model';

    if (canUseRetriever) {
      source = 'retriever';
      try {
        const r = await retriever.scoreAgainstCreator(creatorId, t.text);
        retrieverScore = (r && typeof r.score === 'number') ? r.score : 0;
        similar = (r && Array.isArray(r.matches)) ? r.matches : undefined;
        score += (retrieverScore || 0) * 20;
      } catch (e) {
        retrieverScore = 0;
      }
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    const out = { ...t, score, source };
    if (canUseRetriever) {
      out.retrieverScore = retrieverScore;
      if (similar) out.similar = similar;
    }
    scored.push(out);
  }

  return scored.sort((a, b) => b.score - a.score);
}

// Express route handler
async function transcriptToTitleHandler(req, res) {
  const { url, channelId, channelFingerprint } = req.body || {};
  if (!url) return res.status(400).json({ status: 'error', message: 'missing url' });

  // Allow tests to override the transcript fetcher by assigning to the exported router.
  const exported = module.exports;
  const fetchFn = (exported && typeof exported.fetchTranscript === 'function')
    ? exported.fetchTranscript
    : fetchTranscriptForYouTube;

  const transcript = await fetchFn(url);
  if (!transcript) return res.status(422).json({ status: 'error', message: 'transcript_unavailable' });

  // Resolve creator-style fingerprint (optional)
  let fingerprint = null;
  let fingerprintFromCache = false;
  let fingerprintChannelId = channelId ? String(channelId) : '';

  if (channelFingerprint && typeof channelFingerprint === 'object') {
    // Client-provided fingerprint payload (e.g., fetched from /api/channel/:id/fingerprint)
    const fp = channelFingerprint.fingerprint || channelFingerprint;
    fingerprint = (fp && typeof fp === 'object') ? fp : null;
    fingerprintFromCache = !!channelFingerprint.fromCache;
    if (channelFingerprint.channelId) fingerprintChannelId = String(channelFingerprint.channelId);
  } else if (fingerprintChannelId) {
    // Server-resolved fingerprint from tracked channel titles, via cache
    try {
      const path = require('path');
      const fs = require('fs');
      const trackedPath = process.env.TRACKED_CHANNELS_PATH || path.join(__dirname, '..', 'data', 'tracked-channels.json');
      let tracked = [];
      try {
        tracked = JSON.parse(fs.readFileSync(trackedPath, 'utf8'));
      } catch (e) {
        tracked = [];
      }

      const entry = tracked.find(c => c && String(c.id) === fingerprintChannelId);
      const titlesForChannel = entry && Array.isArray(entry.videos)
        ? entry.videos.map(v => v && v.title).filter(Boolean)
        : [];

      if (titlesForChannel.length) {
        const fingerprintCache = require('../src/fingerprint_cache');
        const out = fingerprintCache.getCachedFingerprint(fingerprintChannelId, trackedPath, titlesForChannel);
        fingerprint = out && out.fingerprint ? out.fingerprint : null;
        fingerprintFromCache = !!(out && out.fromCache);
      }
    } catch (e) {
      fingerprint = null;
      fingerprintFromCache = false;
    }
  }

  const topics = extractTopicsFromText(transcript, 5);
  const candidates = generateTitlesFromTopics(topics);
  const scored = await scoreTitles(candidates, topics, {
    creatorId: fingerprintChannelId,
    fingerprint
  });

  const fingerprintPayload = fingerprint
    ? { ...fingerprint, fromCache: fingerprintFromCache, channelId: fingerprintChannelId }
    : null;

  return res.json({ status: 'ok', titles: scored, topics, fingerprint: fingerprintPayload });
}

const express = require('express');

// Export an Express router, but also attach helpers as properties so tests can import them.
const router = express.Router();
router.post('/api/transcript-to-title', express.json(), transcriptToTitleHandler);

router.transcriptToTitleHandler = transcriptToTitleHandler;
router.extractYouTubeId = extractYouTubeId;
router.fetchTranscriptForYouTube = fetchTranscriptForYouTube;
router.parseCaptionsBody = parseCaptionsBody;
router.stripCaptionText = stripCaptionText;
router.extractTopicsFromText = extractTopicsFromText;
router.generateTitlesFromTopics = generateTitlesFromTopics;
router.scoreTitles = scoreTitles;

// Back-compat exports used by src/routes/analyze.js (older naming)
router.parseYouTubeId = extractYouTubeId;
router.fetchTranscript = fetchTranscriptForYouTube;
router.extractTopics = extractTopicsFromText;

module.exports = router;
