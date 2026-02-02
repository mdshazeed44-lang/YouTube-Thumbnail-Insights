const stopwords = new Set(require('./stopwords').words || []);

function extractTopics(transcriptSegments, topN = 5) {
  // transcriptSegments: [{start, dur, text}, ...] or plain text string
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
    freq[t] = (freq[t] || 0) + 1;
  }

  const entries = Object.entries(freq).sort((a,b)=>b[1]-a[1]);
  const topics = entries.slice(0, topN).map(e=>({term: e[0], count: e[1]}));
  return topics;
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
