// Lightweight TF-IDF topic extractor
// - tokenize, remove stopwords
// - compute TF for the transcript
// - accept optional corpus array for IDF (fall back to simple IDF)

const defaultStopwords = new Set(require('./stopwords').stopwords || []);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function computeTF(tokens) {
  const counts = {};
  tokens.forEach(t => counts[t] = (counts[t] || 0) + 1);
  const n = tokens.length;
  const tf = {};
  Object.keys(counts).forEach(k => tf[k] = counts[k] / n);
  return tf;
}

function computeIDF(corpusTokensArray) {
  // corpusTokensArray: array of token arrays (documents)
  const N = corpusTokensArray.length || 1;
  const df = {};
  corpusTokensArray.forEach(tokens => {
    const seen = new Set(tokens);
    seen.forEach(t => df[t] = (df[t] || 0) + 1);
  });
  const idf = {};
  Object.keys(df).forEach(k => idf[k] = Math.log((N + 1) / (df[k] + 1)) + 1);
  return idf;
}

function topNFromScores(scores, n) {
  return Object.entries(scores)
    .sort((a,b) => b[1] - a[1])
    .slice(0,n)
    .map(([term,score]) => ({term,score}));
}

function extractTopics(transcript, opts = {}) {
  // opts: {stopwords, corpusDocuments (array of strings), topK}
  const stopwords = new Set(opts.stopwords || Array.from(defaultStopwords));
  const topK = opts.topK || 8;
  const tokens = tokenize(transcript).filter(t => !stopwords.has(t) && t.length > 1);
  if (tokens.length === 0) return [];
  const tf = computeTF(tokens);
  const corpus = (opts.corpusDocuments || []).map(d => tokenize(d).filter(t => !stopwords.has(t)));
  const idf = computeIDF(corpus);
  const scores = {};
  Object.keys(tf).forEach(term => {
    const idfVal = idf[term] || Math.log(( (corpus.length || 1) + 1) / 1) + 1; // fallback
    // small boost if term appears in provided corpus documents (indicates topic relevance)
    const inCorpus = corpus.some(docTokens => docTokens.includes(term)) ? 0.1 : 0;
    const pluralBoost = term.endsWith('s') ? 0.2 : 0;
    // boost gerunds ("-ing") as they often indicate topical actions or fields (e.g. "computing")
    const gerundBoost = term.endsWith('ing') ? 0.3 : 0;
    scores[term] = tf[term] * idfVal + inCorpus + pluralBoost + gerundBoost;
  });
  return topNFromScores(scores, topK).map(t => t.term);
}

module.exports = { extractTopics };
