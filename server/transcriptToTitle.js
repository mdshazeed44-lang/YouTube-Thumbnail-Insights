const express = require('express');
const fetch = require('node-fetch');
const xml2js = require('xml2js');

const router = express.Router();

const STOP_WORDS = new Set([
  'the','and','is','in','to','a','of','it','for','on','that','this','with','as','are','was','but','be','by','you','i','we','they','he','she','at','from','or','an'
]);

function parseYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  // common patterns including unlisted and short links
  const m = url.match(/(?:v=|youtu\.be\/|\/v\/|embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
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

  // final fallback to english
  const t = await fetchTranscriptDirect(videoId, 'en');
  transcriptCache.put(videoId, t);
  return t;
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
  if (!text || text.trim() === '') throw new Error('no-transcript');

  const parsed = await xml2js.parseStringPromise(text);
  if (!parsed || !parsed.transcript || !parsed.transcript.text) throw new Error('no-transcript');
  const segments = parsed.transcript.text.map(t => (t._ || '').replace(/\s+/g, ' ').trim());
  return segments.join(' ');
}

function extractTopics(text, topN = 5) {
  const words = (text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const freqs = {};
  for (const w of words) {
    if (w.length < 3) continue;
    if (STOP_WORDS.has(w)) continue;
    freqs[w] = (freqs[w] || 0) + 1;
  }
  const items = Object.entries(freqs).sort((a,b)=>b[1]-a[1]);
  return items.slice(0, topN).map(i=>i[0]);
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
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ status: 'error', message: 'missing url' });
  const videoId = parseYouTubeId(url);
  if (!videoId) return res.status(400).json({ status: 'error', message: 'invalid youtube url' });

  try {
    const transcript = await fetchTranscript(videoId);
    const topics = extractTopics(transcript, 5);
    const titles = generateTitlesFromTopics(topics);
    return res.json({ status: 'ok', titles, topics });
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
