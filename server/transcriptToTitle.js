const fetch = require('node-fetch');
const { URL } = require('url');

// Minimal transcript fetcher: uses youtube_transcript_api.py helper if available (shell out),
// otherwise attempts to use YouTube captions via no-auth approach (very limited).

async function fetchTranscriptForYouTube(url) {
  // Preferred flow:
  // 1) try the included python helper (youtube_transcript_api.py)
  // 2) fallback to YouTube timedtext endpoint (public captions) for common langs (en, en-GB)
  // 3) return null if none available
  const { exec } = require('child_process');
  const id = extractYouTubeId(url);
  if (!id) return null;

  // Try the included python helper first (fast + reliable when available)
  const tryPythonHelper = () => new Promise((resolve) => {
    exec(`python3 youtube_transcript_api.py '${id}'`, { timeout: 10_000 }, (err, stdout) => {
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

  const tryTimedText = async () => {
    // Try a small list of likely langs without auth. Many videos expose English captions via this endpoint.
    const langs = ['en', 'en-GB', 'en-US'];
    for (const lang of langs) {
      try {
        const resp = await fetch(`https://video.google.com/timedtext?lang=${lang}&v=${id}`);
        if (!resp.ok) continue;
        const xml = await resp.text();
        if (!xml || xml.trim().length === 0) continue;
        // simple XML strip: extract <text> nodes
        const texts = Array.from(xml.matchAll(/<text[^>]*>(.*?)<\/text>/gs)).map(m=>m[1].replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>'));
        if (texts.length) return texts.join(' ');
      } catch (e) {
        // ignore and try next
      }
    }
    return null;
  };

  const pythonResult = await tryPythonHelper();
  if (pythonResult) return pythonResult;

  const timedResult = await tryTimedText();
  if (timedResult) return timedResult;

  return null;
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

function extractTopicsFromText(text, topN = 5) {
  if (!text) return [];
  const fs = require('fs');
  const path = require('path');
  const dataDir = path.join(__dirname,'..','data');

  // Naive language detection: look for a few high-frequency tokens for Spanish/Portuguese
  const lc = text.toLowerCase();
  let lang = 'en';
  if (/\b(que|para|del|las|los|esta|está|por)\b/.test(lc)) lang = 'es';
  if (/\b(o que|para que|não|é|esta)\b/.test(lc)) lang = 'pt';

  // Load stopwords with fallback to English
  let stopwords = [];
  try {
    const candidate = path.join(dataDir, `stopwords_${lang}.txt`);
    if (fs.existsSync(candidate)) {
      stopwords = fs.readFileSync(candidate,'utf8').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    } else {
      stopwords = fs.readFileSync(path.join(dataDir,'stopwords.txt'),'utf8').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    }
  } catch (e) {
    stopwords = [];
  }
  const stop = new Set(stopwords);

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
  for (const w of text.toLowerCase().replace(/[^\p{L}0-9\s]/gu,' ').split(/\s+/).filter(Boolean)) {
    if (stop.has(w) || w.length < 3) continue;
    tf[w] = (tf[w]||0)+1;
  }

  const N = Math.max(1, docs.length);
  // compute TF-IDF = tf * log(N / (1+df))
  const scores = Object.keys(tf).map(w => {
    const score = tf[w] * Math.log(N / (1 + (df[w]||0)) + 1);
    // boost longer tokens a bit
    const boost = Math.min(1.5, 1 + (w.length - 4) * 0.03);
    return { w, score: score * boost };
  }).sort((a,b)=>b.score - a.score);

  const top = scores.slice(0, topN).map(s=>s.w);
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

function scoreTitles(titles, topics) {
  // Simple scoring: presence of primary topic + length penalty
  const primary = topics[0] || '';
  return titles.map(t => {
    let score = 50;
    if (primary && t.text.toLowerCase().includes(primary)) score += 25;
    const len = t.text.length;
    if (len < 40) score += 10;
    if (len > 80) score -= 10;
    return { ...t, score };
  }).sort((a,b)=>b.score-a.score);
}

// Express route handler
async function transcriptToTitleHandler(req, res) {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ status: 'error', message: 'missing url' });

  const transcript = await fetchTranscriptForYouTube(url);
  if (!transcript) return res.status(422).json({ status: 'error', message: 'transcript_unavailable' });

  const topics = extractTopicsFromText(transcript, 5);
  const candidates = generateTitlesFromTopics(topics);
  const scored = scoreTitles(candidates, topics);

  return res.json({ status: 'ok', titles: scored, topics });
}

module.exports = {
  transcriptToTitleHandler,
  extractYouTubeId,
  fetchTranscriptForYouTube,
  extractTopicsFromText,
  generateTitlesFromTopics,
  scoreTitles,
};
