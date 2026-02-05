// src/services/styleFingerprint.js
// Creator Style Fingerprint (Track B)
// Extracts stylistic patterns from a creator's recent titles.

const { stopwords } = require('./stopwords');

const STOPWORDS = new Set(stopwords || []);

function normalizeSpaces(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function tokenizeWords(s) {
  return normalizeSpaces(s)
    .toLowerCase()
    .replace(/["'`“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function hasEmoji(text) {
  // heuristic, not exhaustive
  return /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(String(text || ''));
}

function hasAllCapsWord(title) {
  const words = String(title || '').split(/\s+/).filter(Boolean);
  return words.some((w) => {
    const cleaned = String(w).replace(/[^A-Za-z]/g, '');
    return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
  });
}

function pct(n, total) {
  if (!total) return 0;
  return +((n / total) * 100).toFixed(1);
}

function topNFromCounts(counts, n) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => ({ value: k, count: v }));
}

function extractNgrams(tokens, n) {
  const out = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    out.push(tokens.slice(i, i + n).join(' '));
  }
  return out;
}

function clamp01(x) {
  if (typeof x !== 'number' || Number.isNaN(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

// Very lightweight lexicons for tone estimation.
const POSITIVE = new Set([
  'amazing', 'awesome', 'best', 'better', 'great', 'incredible', 'insane', 'perfect', 'love', 'win', 'winning', 'epic', 'ultimate', 'proven'
]);
const NEGATIVE = new Set([
  'worst', 'bad', 'terrible', 'mistake', 'mistakes', 'wrong', 'fail', 'failed', 'failure', 'scam', 'avoid', 'stop', 'dont', "don't", 'never', 'warning'
]);

const URGENCY_RE = /\b(now|today|tonight|urgent|breaking|must|don\s*'?t\s+miss|last\s+chance|before\s+it\s+ends|limited)\b/i;
const SECRETS_RE = /\b(secret|secrets|hidden|nobody\s+knows|exposed|revealed|truth\s+about|what\s+they\s+don\s*'?t\s+want)\b/i;

function computeToneIndicators(titles) {
  let casualHits = 0;
  let formalHits = 0;
  let energyHits = 0;
  let posHits = 0;
  let negHits = 0;

  for (const raw of titles) {
    const t = normalizeSpaces(raw);
    const lower = t.toLowerCase();
    const tokens = tokenizeWords(t);

    // casual: emojis, exclamation, contractions, slang-ish tokens
    const hasContraction = /\b\w+('\w+|n\s*'t)\b/.test(lower);
    const hasExclaim = /!/.test(t);
    if (hasEmoji(t)) casualHits += 1;
    if (hasContraction) casualHits += 1;
    if (hasExclaim) casualHits += 0.5;

    // formal: colons, longer words on average, fewer exclamations/emojis
    if (/:/.test(t)) formalHits += 1;
    const avgWordLen = tokens.length ? (tokens.reduce((s, w) => s + w.length, 0) / tokens.length) : 0;
    if (avgWordLen >= 5.6) formalHits += 0.7;
    if (!hasEmoji(t) && !hasExclaim) formalHits += 0.3;

    // energy: exclamations, CAPS word, urgency, numbers
    if (hasExclaim) energyHits += 1;
    if (hasAllCapsWord(t)) energyHits += 1;
    if (URGENCY_RE.test(lower)) energyHits += 1;
    if (/\d/.test(t)) energyHits += 0.3;

    // valence: crude word-based
    for (const w of tokens) {
      if (POSITIVE.has(w)) posHits += 1;
      if (NEGATIVE.has(w)) negHits += 1;
    }
  }

  const n = titles.length || 1;

  // Map to 0..1
  const casualScore = clamp01(casualHits / (n * 1.6));
  const formalScore = clamp01(formalHits / (n * 1.6));
  const energyLevel = clamp01(energyHits / (n * 2.2));

  // valence in -1..1
  const totalSent = posHits + negHits;
  const emotionalValence = totalSent ? +(((posHits - negHits) / totalSent)).toFixed(2) : 0;

  return {
    formalScore: +formalScore.toFixed(2),
    casualScore: +casualScore.toFixed(2),
    energyLevel: +energyLevel.toFixed(2),
    emotionalValence
  };
}

function signatureElementsFromBaseline(patternFrequencies) {
  // Baseline is a hand-tuned, generic YouTube-ish distribution.
  // Signature = big deviations from baseline.
  const baseline = {
    questions: 18,
    numbers: 32,
    emojis: 12,
    howTo: 15,
    brackets: 18,
    caps: 22,
    urgency: 14,
    secrets: 10
  };

  const sig = [];
  for (const k of Object.keys(baseline)) {
    const v = patternFrequencies && typeof patternFrequencies[k] === 'number' ? patternFrequencies[k] : 0;
    const b = baseline[k];
    const delta = +(v - b).toFixed(1);
    if (Math.abs(delta) >= 15) {
      sig.push({ element: k, deltaPct: delta, baselinePct: b, creatorPct: v });
    }
  }

  sig.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct));
  return sig.slice(0, 8);
}

function extractFingerprint(titles = []) {
  if (!Array.isArray(titles)) throw new TypeError('titles must be an array');

  const cleaned = titles
    .map((t) => normalizeSpaces(t))
    .filter(Boolean);

  const n = cleaned.length;

  const fingerprint = {
    sampleSize: n,
    avgLength: 0,
    lengthRange: { min: 0, max: 0 },
    patternFrequencies: {
      questions: 0,
      numbers: 0,
      emojis: 0,
      howTo: 0,
      brackets: 0,
      caps: 0,
      urgency: 0,
      secrets: 0
    },
    commonOpeningWords: [],
    commonPhrases: {
      bigrams: [],
      trigrams: []
    },
    toneIndicators: {
      formalScore: 0,
      casualScore: 0,
      energyLevel: 0,
      emotionalValence: 0
    },
    signatureElements: []
  };

  if (n === 0) return fingerprint;

  let sumLen = 0;
  let minLen = Infinity;
  let maxLen = 0;

  let q = 0,
    nums = 0,
    emo = 0,
    howto = 0,
    br = 0,
    caps = 0,
    urg = 0,
    sec = 0;

  const openers = {};
  const bi = {};
  const tri = {};

  for (const t of cleaned) {
    sumLen += t.length;
    minLen = Math.min(minLen, t.length);
    maxLen = Math.max(maxLen, t.length);

    const lower = t.toLowerCase();
    if (/\?/.test(t)) q += 1;
    if (/\d/.test(t)) nums += 1;
    if (hasEmoji(t)) emo += 1;
    if (/^how\s+to\b/i.test(t)) howto += 1;
    if (/[\[\(\{].+[\]\)\}]/.test(t)) br += 1;
    if (hasAllCapsWord(t)) caps += 1;
    if (URGENCY_RE.test(lower)) urg += 1;
    if (SECRETS_RE.test(lower)) sec += 1;

    // opening words
    const words = tokenizeWords(t);
    if (words[0]) {
      const w0 = words[0];
      if (!STOPWORDS.has(w0)) openers[w0] = (openers[w0] || 0) + 1;
    }

    // phrases: allow stopwords; they matter for recognizable phrases.
    const phraseTokens = words; // already normalized
    for (const ng of extractNgrams(phraseTokens, 2)) {
      bi[ng] = (bi[ng] || 0) + 1;
    }
    for (const ng of extractNgrams(phraseTokens, 3)) {
      tri[ng] = (tri[ng] || 0) + 1;
    }
  }

  fingerprint.avgLength = +((sumLen / n)).toFixed(1);
  fingerprint.lengthRange = { min: minLen === Infinity ? 0 : minLen, max: maxLen };

  fingerprint.patternFrequencies = {
    questions: pct(q, n),
    numbers: pct(nums, n),
    emojis: pct(emo, n),
    howTo: pct(howto, n),
    brackets: pct(br, n),
    caps: pct(caps, n),
    urgency: pct(urg, n),
    secrets: pct(sec, n)
  };

  fingerprint.commonOpeningWords = topNFromCounts(openers, 5).map((x) => x.value);

  const biCommon = Object.entries(bi)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([phrase, count]) => ({ phrase, count }));

  const triCommon = Object.entries(tri)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([phrase, count]) => ({ phrase, count }));

  fingerprint.commonPhrases = { bigrams: biCommon, trigrams: triCommon };

  fingerprint.toneIndicators = computeToneIndicators(cleaned);

  fingerprint.signatureElements = signatureElementsFromBaseline(fingerprint.patternFrequencies);

  return fingerprint;
}

module.exports = {
  extractFingerprint
};
