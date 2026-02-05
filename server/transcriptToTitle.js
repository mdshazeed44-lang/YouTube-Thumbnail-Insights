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
  const stop = new Set(require('fs').readFileSync(require('path').join(__dirname,'..','data','stopwords.txt'),'utf8').split(/\n/).map(s=>s.trim()).filter(Boolean));
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean).filter(w=>!stop.has(w) && w.length>2);
  const freq = {};
  for (const w of words) freq[w] = (freq[w]||0)+1;
  const sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0, topN).map(e=>e[0]);
  return sorted;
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
