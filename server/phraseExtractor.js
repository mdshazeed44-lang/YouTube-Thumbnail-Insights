const defaultStopwords = new Set(require('./stopwords').words || []);

function normalizeToText(transcriptSegments) {
  if (Array.isArray(transcriptSegments)) {
    return transcriptSegments.map(s => s.text || '').join(' ');
  }
  if (typeof transcriptSegments === 'string') return transcriptSegments;
  return '';
}

function tokenize(text) {
  const clean = (text || '').toLowerCase().replace(/[\n\r]+/g, ' ');
  return clean.match(/[a-z0-9]+/g) || [];
}

/**
 * Extracts unigram + bigram phrase topics.
 *
 * Returns: [{ term, count, score, kind }]
 * - count: raw frequency (unigram count for unigrams, bigram count for bigrams)
 * - score: PMI-like association * frequency (bigrams) or frequency (unigrams)
 */
function extractPhraseTopics(transcriptSegments, opts = {}) {
  const {
    topN = 5,
    stopwords = defaultStopwords,
    minTokenLength = 3,
    minBigramCount = 2,
    // keep common bigrams from being dominated by noisy frequent words
    pmiWeight = 1.0,
    freqWeight = 1.0,
    includeUnigrams = true,
    includeBigrams = true,
  } = opts;

  const stop = stopwords instanceof Set ? stopwords : new Set(stopwords || []);

  const text = normalizeToText(transcriptSegments);
  const rawTokens = tokenize(text);

  const tokens = rawTokens.filter(t => {
    if (!t) return false;
    if (t.length < minTokenLength) return false;
    if (stop.has(t)) return false;
    return true;
  });

  const unigramCounts = Object.create(null);
  for (const t of tokens) unigramCounts[t] = (unigramCounts[t] || 0) + 1;

  const bigramCounts = Object.create(null);
  for (let i = 0; i < tokens.length - 1; i++) {
    const b = `${tokens[i]} ${tokens[i + 1]}`;
    bigramCounts[b] = (bigramCounts[b] || 0) + 1;
  }

  const totalTokens = tokens.length || 1;

  const topics = [];

  if (includeUnigrams) {
    for (const [term, count] of Object.entries(unigramCounts)) {
      topics.push({ term, count, kind: 'unigram', score: count });
    }
  }

  if (includeBigrams) {
    for (const [term, count] of Object.entries(bigramCounts)) {
      if (count < minBigramCount) continue;
      const [w1, w2] = term.split(' ');
      const c1 = unigramCounts[w1] || 1;
      const c2 = unigramCounts[w2] || 1;

      // PMI-like association. Use natural log; stable across rankings.
      const pmiLike = Math.log((count * totalTokens) / (c1 * c2));
      const score = Math.max(0, pmiLike) ** pmiWeight * (count ** freqWeight);

      topics.push({ term, count, kind: 'bigram', score });
    }
  }

  // Prefer bigrams when scores tie, then longer terms, then higher count.
  topics.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.kind !== a.kind) return a.kind === 'unigram' ? 1 : -1;
    if (b.term.length !== a.term.length) return b.term.length - a.term.length;
    return b.count - a.count;
  });

  // De-duplicate near-overlaps (e.g., keep "machine learning" over "machine").
  const chosen = [];
  for (const t of topics) {
    if (chosen.length >= topN) break;
    const overlaps = chosen.some(c => c.term === t.term || c.term.includes(t.term) || t.term.includes(c.term));
    if (overlaps) continue;
    chosen.push(t);
  }

  return chosen;
}

module.exports = {
  extractPhraseTopics,
  tokenize,
  normalizeToText,
};
