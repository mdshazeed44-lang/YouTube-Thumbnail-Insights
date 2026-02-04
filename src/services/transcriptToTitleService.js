// Minimal transcript -> title analyzer service
// Exports: extractTopics(transcript), generateCandidates(transcript, topics, opts), scoreCandidates(candidates, opts)

const stopwords = new Set(["the","a","an","and","or","but","if","then","so","to","of","in","on","for","with","is","are","was","were","be","by","that","this","it","as","at","from","into","about"]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

const tfidfExtractor = require('./tfidfTopicExtractor');
const InMemoryRetriever = require('./retriever');

function extractTopics(transcript, topN = 6) {
  // Prefer TF-IDF extractor when available; fall back to simple frequency if it fails
  try {
    const topics = tfidfExtractor.extractTopics(transcript, { topK: topN });
    if (Array.isArray(topics) && topics.length) return topics.slice(0, topN);
  } catch (e) {
    // ignore and fallback
    console.warn('TF-IDF extractor failed, falling back to frequency extractor:', e && e.message);
  }

  const tokens = tokenize(transcript);
  const freq = {};
  for (const t of tokens) {
    if (stopwords.has(t) || t.length < 3) continue;
    freq[t] = (freq[t] || 0) + 1;
  }
  const topics = Object.entries(freq)
    .sort((a,b)=>b[1]-a[1])
    .slice(0, topN)
    .map(([word])=>word);
  return topics;
}

function generateCandidates(transcript, topics, opts = {}) {
  const candidates = [];
  const firstTopic = topics[0] || 'this';
  const shortTranscript = transcript.split('\n').slice(0,5).join(' ');
  // simple templates
  const templates = [
    `How ${firstTopic} changed my life`,
    `I tried ${firstTopic} for 7 days — here's what happened`,
    `The truth about ${firstTopic}`,
    `5 things about ${firstTopic} you need to know`,
    `Why ${firstTopic} is actually working`,
    `${firstTopic}: what they don't tell you`,
  ];
  for (const t of templates) candidates.push({title: t, reason: 'template'});

  // topic combos
  for (let i=0;i<Math.min(3, topics.length);i++){
    const t = topics[i];
    candidates.push({title: `The ${t} secret every creator misses`, reason: 'combo'});
  }

  // extract promising short phrases from transcript (noun-ish heuristics)
  const phrases = extractPhrases(shortTranscript).slice(0,3);
  for (const p of phrases) candidates.push({title: `${p} — explained`, reason:'phrase'});

  // dedupe
  const seen = new Set();
  const uniq = [];
  for (const c of candidates) {
    if (seen.has(c.title)) continue;
    seen.add(c.title);
    uniq.push(c);
  }
  return uniq;
}

function extractPhrases(text){
  // naive: return most frequent bigrams that aren't stopwords-heavy
  const tokens = tokenize(text);
  const bigrams = {};
  for (let i=0;i<tokens.length-1;i++){
    const a = tokens[i], b = tokens[i+1];
    if (stopwords.has(a) || stopwords.has(b)) continue;
    const key = `${a} ${b}`;
    bigrams[key] = (bigrams[key]||0)+1;
  }
  return Object.entries(bigrams).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
}

function isRetrieverEnabled() {
  const v = String(process.env.ENABLE_RETRIEVER || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

function scoreCandidates(candidates, opts = {}){
  // simple scoring: length penalty + power word bonus + template boost
  const power = new Set(['secret','truth','why','how','best','amazing','revealed','surprising']);

  // optional retriever scoring: if enabled, compute retriever score per title and mix into final score
  let retriever = null;
  if (isRetrieverEnabled() && process.env.CREATOR_ID) {
    try {
      // Prefer an injected retriever (opts.retriever) for testability and single shared instance.
      if (opts && opts.retriever) {
        retriever = opts.retriever;
      } else {
        // Fallback to a shared singleton if available, then to a fresh instance.
        try {
          const singleton = require('./retrieverSingleton');
          retriever = singleton.get();
        } catch (e) {
          retriever = new InMemoryRetriever();
        }
      }
    }catch(e){ retriever = null; }
  }

  return candidates.map(c=>{
    let score = 50;
    const words = c.title.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length < 5) score += 5;
    if (words.length > 12) score -= 5;
    for (const w of words) if (power.has(w)) score += 4;
    if (c.reason === 'template') score += 3;

    let retrieverScore = 0;
    if (retriever) {
      try{
        const r = retriever.scoreAgainstCreator(process.env.CREATOR_ID, c.title || '');
        retrieverScore = (r && r.score) ? r.score : 0;
        // retrieverScore is cosine [0..1], map to 0..20 pts
        score += retrieverScore * 20;
      }catch(e){ retrieverScore = 0; }
    }

    score = Math.max(0, Math.min(100, score));
    return {...c, score, retrieverScore};
  }).sort((a,b)=>b.score-a.score);
}

module.exports = { extractTopics, generateCandidates, scoreCandidates };
