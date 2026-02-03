const stopwords = new Set(require('./stopwords').words || []);
const { extractPhraseTopics } = require('./phraseExtractor');

function extractTopics(transcriptSegments, topN = 5, opts = {}) {
  // transcriptSegments: [{start, dur, text}, ...] or plain text string
  // Returns: [{term, count, score, kind}, ...]

  const topics = extractPhraseTopics(transcriptSegments, {
    topN,
    stopwords: opts.stopwords || stopwords,
    minBigramCount: opts.minBigramCount ?? 2,
  });

  // Fallback to unigram-only frequency if phrase extraction yields nothing.
  if (topics.length) return topics;

  let text = '';
  if (Array.isArray(transcriptSegments)) {
    text = transcriptSegments.map(s => s.text).join(' ');
  } else if (typeof transcriptSegments === 'string') {
    text = transcriptSegments;
  } else {
    throw new Error('Invalid transcriptSegments');
  }

  text = text.replace(/[\n\r]+/g, ' ').toLowerCase();
  const tokens = text.match(/[a-z0-9]+/g) || [];

  const freq = Object.create(null);
  for (const t of tokens) {
    if (stopwords.has(t)) continue;
    if (t.length < 3) continue;
    freq[t] = (freq[t] || 0) + 1;
  }

  const entries = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  return entries.slice(0, topN).map(([term, count]) => ({ term, count, kind: 'unigram', score: count }));
}

function generateTitlesFromTopics(topics, opts = {}) {
  // topics: [{term, count}, ...]
  const templates = [
    "How to {T} in {N} Minutes",
    "I Tried {T} So You Don't Have To",
    "The Truth About {T}",
    "{T}: {N} Things You Need to Know",
    "Stop Doing This With {T}"
  ];
  const N = Math.max(3, Math.min(15, Math.round((topics[0]?.count || 3))));
  const term = topics[0]?.term || 'this';
  const titles = templates.map(t=> t.replace('{T}', capitalize(term)).replace('{N}', N));
  return titles;
}

function capitalize(s){
  return s.charAt(0).toUpperCase()+s.slice(1);
}

module.exports = { extractTopics, generateTitlesFromTopics };
