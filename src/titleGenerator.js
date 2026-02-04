const { extractTopics: extractTfidfTopics } = require('./services/tfidfTopicExtractor');
const { extractEntities } = require('./services/nerExtractor');
const InMemoryRetriever = require('./services/retriever');

function isTfidfEnabled() {
  const v = String(process.env.ENABLE_TFIDF || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}
function isNerEnabled() {
  const v = String(process.env.ENABLE_NER || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}
function isRetrieverEnabled() {
  const v = String(process.env.ENABLE_RETRIEVER || '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

// Create a singleton retriever for in-process use. Tests may override process.env to control behavior.
let retrieverInstance = null;
function getRetriever() {
  if (!retrieverInstance) retrieverInstance = new InMemoryRetriever();
  return retrieverInstance;
}

function extractTopicsFromTranscript(transcript, maxTopics = 6) {
  if (!transcript) return [];

  // Baseline: simple word frequency for nouns-ish words
  const stop = new Set(['the','and','to','of','a','in','is','it','that','for','on','with','as','are','this','be','you','i','we','they','he','she']);
  const words = transcript.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const w of words) {
    if (w.length < 3) continue;
    if (stop.has(w)) continue;
    freq[w] = (freq[w] || 0) + 1;
  }
  const freqTopics = Object.keys(freq).sort((a,b)=>freq[b]-freq[a]);

  // Optional: TF-IDF topics (when enabled) merged into the topic list used for title generation.
  let tfidfTopics = [];
  if (isTfidfEnabled()) {
    try {
      tfidfTopics = extractTfidfTopics(transcript, { topK: Math.max(maxTopics, 8) }) || [];
    } catch (e) {
      // Keep generation resilient; fall back to frequency-only.
      tfidfTopics = [];
    }
  }

  // Optional: NER entities (when enabled) — prioritized after TF-IDF but before raw frequency
  let nerEntities = [];
  if (isNerEnabled()) {
    try {
      nerEntities = extractEntities(transcript, { topK: Math.max(maxTopics, 6) }) || [];
    } catch (e) {
      nerEntities = [];
    }
  }

  // Merge unique topics, preferring TF-IDF ordering first, then NER, then frequency.
  const merged = [];
  const seen = new Set();
  for (const t of tfidfTopics) {
    const term = String(t).toLowerCase();
    if (!term || seen.has(term)) continue;
    seen.add(term);
    merged.push(term);
  }
  for (const t of nerEntities) {
    const term = String(t).toLowerCase();
    if (!term || seen.has(term)) continue;
    seen.add(term);
    merged.push(term);
  }
  for (const t of freqTopics) {
    const term = String(t).toLowerCase();
    if (!term || seen.has(term)) continue;
    seen.add(term);
    merged.push(term);
  }

  // If retriever is enabled and a creator is present in env (for pipeline tests), bias topics toward creator's history
  if (isRetrieverEnabled() && process.env.CREATOR_ID) {
    try {
      const retriever = getRetriever();
      // Score each merged topic as a short phrase against creator past titles and re-order by score
      const scored = merged.map(t => {
        const result = retriever.scoreAgainstCreator(process.env.CREATOR_ID, t + '');
        return { topic: t, score: result.score || 0 };
      });
      scored.sort((a,b)=>b.score - a.score);
      const reordered = scored.map(s=>s.topic);
      // keep original ordering for ties; return top maxTopics
      return reordered.slice(0, maxTopics);
    } catch (e) {
      // ignore retriever failures
    }
  }

  return merged.slice(0, maxTopics);
}

function generateTitles(topics, style = 'general') {
  if (!topics || topics.length===0) return [];
  const t0 = topics[0];
  const titles = [];
  titles.push(`${t0.charAt(0).toUpperCase()+t0.slice(1)} — What You Need to Know`);
  titles.push(`How ${t0} Changed My Life (And How It Can Help You)`);
  titles.push(`${t0}: 5 Surprising Things You Didn't Know`);
  titles.push(`${t0} Explained in Under 5 Minutes`);
  titles.push(`The Truth About ${t0}`);
  // add combination with second topic if present
  if (topics[1]) titles.push(`${t0} vs ${topics[1]} — Which One Wins?`);
  return titles;
}

module.exports = { extractTopicsFromTranscript, generateTitles, _getRetriever: getRetriever };
