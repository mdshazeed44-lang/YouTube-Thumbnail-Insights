const fetch = require('node-fetch');
const xml2js = require('xml2js');

async function fetchTimedText(videoId, lang = 'en') {
  const url = `https://video.google.com/timedtext?lang=${lang}&v=${videoId}`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = new Error(`TimedText fetch failed: ${res.status} ${res.statusText}`);
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  if (!text || text.trim() === '') return null;
  const parser = new xml2js.Parser();
  const parsed = await parser.parseStringPromise(text);
  const entries = (parsed.transcript && parsed.transcript.text) || [];
  // join and decode simple HTML entities
  const joined = entries.map(e => (e._ || '')).join(' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return joined.trim();
}

module.exports = { fetchTimedText };
