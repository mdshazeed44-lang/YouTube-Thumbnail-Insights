const fetch = require('node-fetch');

// Lightweight helper: fetch transcript text for a YouTube video ID using the public captions endpoint
// NOTE: This is a best-effort fetch for regular captions. For private/unlisted or OAuth-backed captions,
// the real implementation should use the YouTube Data API and OAuth tokens. This function returns null
// when captions are not available.

async function fetchTranscriptText(videoId) {
  // Use a simple third-party captions proxy (placeholder) — in prod replace with Google API
  const url = `https://youtubetranscript.com/?server_vid=${videoId}`;
  try {
    const res = await fetch(url, { timeout: 10000 });
    if (!res.ok) return null;
    const text = await res.text();
    // crude extraction: strip HTML tags
    const stripped = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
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

module.exports = { fetchTranscriptText, extractVideoId, extractTopics };