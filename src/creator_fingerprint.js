// Simple creator fingerprint extractor
// Given an array of video title strings, returns basic style metrics

const CACHE_TTL_MS = 10 * 60 * 1000; // default 10 minutes
const cache = new Map(); // key -> { ts, value }

function tokenize(title) {
  return title.split(/\s+/).filter(Boolean);
}

function containsEmoji(text) {
  // simple regex for emoji ranges (not exhaustive)
  return /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]/u.test(text);
}

function computeFingerprint(titles = []) {
  if (!Array.isArray(titles)) throw new TypeError('titles must be an array');
  const n = titles.length || 0;
  const stats = {
    sample_size: n,
    avg_length_chars: 0,
    avg_word_count: 0,
    pct_with_emoji: 0,
    pct_with_numbers: 0,
    pct_all_caps: 0,
  };
  if (n === 0) return stats;

  let sumChars = 0;
  let sumWords = 0;
  let withEmoji = 0;
  let withNumbers = 0;
  let allCaps = 0;

  for (const t of titles) {
    const s = String(t || '');
    sumChars += s.length;
    const words = tokenize(s);
    sumWords += words.length;
    if (containsEmoji(s)) withEmoji++;
    if (/\d/.test(s)) withNumbers++;
    // consider title "capsy" if it contains at least one ALL-CAPS word (>=3 letters)
    // This better matches how YouTube titles use emphasis words like "TOP", "NEW", "BEST".
    const hasAllCapsWord = words.some(w => {
      const cleaned = String(w).replace(/[^A-Za-z]/g, '');
      return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
    });
    if (hasAllCapsWord) allCaps++;
  }

  stats.avg_length_chars = +(sumChars / n).toFixed(2);
  stats.avg_word_count = +(sumWords / n).toFixed(2);
  stats.pct_with_emoji = +((withEmoji / n) * 100).toFixed(1);
  stats.pct_with_numbers = +((withNumbers / n) * 100).toFixed(1);
  stats.pct_all_caps = +((allCaps / n) * 100).toFixed(1);
  return stats;
}

function makeKey(titles) {
  // titles is an array of strings; join with \u0001 as unlikely separator
  return (titles || []).join('\u0001');
}

function extractFingerprint(titles = []) {
  return computeFingerprint(titles);
}

function extractFingerprintWithCache(titles = [], opts = {}) {
  const ttl = typeof opts.ttlMs === 'number' ? opts.ttlMs : CACHE_TTL_MS;
  const key = makeKey(titles);
  const now = Date.now();
  const existing = cache.get(key);
  if (existing && (now - existing.ts) < ttl) {
    return { fingerprint: existing.value, fromCache: true };
  }
  const fp = computeFingerprint(titles);
  cache.set(key, { ts: now, value: fp });
  return { fingerprint: fp, fromCache: false };
}

function _clearCache() {
  cache.clear();
}

module.exports = { extractFingerprint, extractFingerprintWithCache, _clearCache };
