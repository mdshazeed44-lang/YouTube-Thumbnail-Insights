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
  const stop = new Set([
    'the','and','to','of','a','in','is','it','that','for','on','with','as','are','this','be','you','i','we','they','he','she'
  ]);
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
      return scored.map(s=>s.topic).slice(0, maxTopics);
    } catch (e) {
      // ignore retriever failures
    }
  }

  return merged.slice(0, maxTopics);
}

function titleCase(s) {
  const str = String(s || '').trim();
  if (!str) return '';
  return str.split(/\s+/).map(w => w ? (w.charAt(0).toUpperCase() + w.slice(1)) : w).join(' ');
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function uniq(arr) {
  const out = [];
  const seen = new Set();
  for (const v of arr || []) {
    const s = String(v || '').trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function scoreTitleHeuristic(title, topicsObj = {}) {
  const t = String(title || '').trim();
  const lower = t.toLowerCase();

  const mainTopic = String(topicsObj.mainTopic || '').toLowerCase();
  const entities = Array.isArray(topicsObj.entities) ? topicsObj.entities : [];

  let score = 0;

  // Length: reward ~40-65 chars
  const len = t.length;
  if (len >= 40 && len <= 65) score += 35;
  else if (len >= 30 && len <= 75) score += 25;
  else if (len >= 20 && len <= 90) score += 15;
  else score += 5;

  // Main topic presence
  if (mainTopic && lower.includes(mainTopic)) score += 18;

  // Entity presence
  const entityHit = entities.some(e => e && lower.includes(String(e).toLowerCase()));
  if (entityHit) score += 10;

  // Curiosity / structure bonuses
  if (/\?$/.test(t)) score += 7;
  if (/\b\d{1,2}\b/.test(t)) score += 8;
  if (/—|\-|:/.test(t)) score += 5;

  // Power words
  const power = ['secret','truth','mistake','mistakes','surprising','shocking','hidden','ultimate','simple','fast'];
  const powerHit = power.some(p => lower.includes(p));
  if (powerHit) score += 7;

  // Penalties
  if (len > 90) score -= 10;
  if ((t.match(/!/g) || []).length > 1) score -= 5;
  if (/\.{3,}/.test(t)) score -= 4;

  score = clamp(score, 0, 100);

  const reasoning = [
    `len=${len}`,
    mainTopic && lower.includes(mainTopic) ? 'includes-main-topic' : 'missing-main-topic',
    entityHit ? 'includes-entity' : null,
    /\?$/.test(t) ? 'question' : null,
    /\b\d{1,2}\b/.test(t) ? 'has-number' : null,
    /—|\-|:/.test(t) ? 'has-separator' : null,
    powerHit ? 'has-power-word' : null,
  ].filter(Boolean).join(', ');

  return { score, reasoning };
}

function generateTitlesFromExtractedTopics(topics, opts = {}) {
  const t = topics || {};
  const mainTopic = String(t.mainTopic || '').trim();
  const subtopics = uniq(t.subtopics || []);
  const entities = uniq(t.entities || []);
  const keywords = uniq(t.keywords || []);

  if (!mainTopic) return { titles: [] };

  const main = titleCase(mainTopic);
  const sub1 = subtopics[0] ? titleCase(subtopics[0]) : '';
  const sub2 = subtopics[1] ? titleCase(subtopics[1]) : '';
  const ent1 = entities[0] ? String(entities[0]).trim() : '';
  const kw1 = keywords[0] ? titleCase(keywords[0]) : '';
  const kw2 = keywords[1] ? titleCase(keywords[1]) : '';

  const benefits = ['Save You Hours','Make You Better Instantly','Fix Your Biggest Mistake','Level Up Fast','Work Every Time'];
  const hooks = ['Try This Before You Quit','No One Tells You This','Can You Do It?','Beginner vs Pro','The Rules Are Simple'];

  const desiredCount = clamp(8, 5, 10);
  const listNum = clamp(7, 3, 15);

  const candidates = [];

  // How-To
  candidates.push({ title: `How to ${main}${sub1 ? ` (${sub1})` : ''}`, pattern: 'how-to' });
  candidates.push({ title: `How to ${main} (Step-by-Step)`, pattern: 'how-to' });

  // Listicle
  candidates.push({ title: `${listNum} ${kw1 || main} Tips That Will ${benefits[0]}`, pattern: 'listicle' });
  candidates.push({ title: `5 ${main} Mistakes (And How to Fix Them)`, pattern: 'listicle' });

  // Question
  if (ent1) candidates.push({ title: `Why ${ent1} Uses ${main} (And What You Can Copy)`, pattern: 'question' });
  candidates.push({ title: `What Happens When You Start ${main} for 7 Days?`, pattern: 'question' });

  // Story
  candidates.push({ title: `I Tried ${main} for 30 Days — Here's What Happened`, pattern: 'story' });
  candidates.push({ title: `I Stopped Doing ${main} for a Week — The Results Surprised Me`, pattern: 'story' });

  // Challenge
  candidates.push({ title: `${main} Challenge: ${hooks[0]}`, pattern: 'challenge' });

  // Combo
  if (sub2) candidates.push({ title: `${main} + ${sub2}: The Simple System That Works`, pattern: 'combo' });
  else if (kw2 && kw2.toLowerCase() !== main.toLowerCase()) candidates.push({ title: `${main} vs ${kw2} — Which One Actually Works?`, pattern: 'combo' });

  const deduped = uniq(candidates.map(c => c.title)).slice(0, desiredCount);
  const titles = deduped.map(title => {
    const meta = candidates.find(c => c.title === title) || { pattern: 'general' };
    const scoring = scoreTitleHeuristic(title, t);
    return { title, score: scoring.score, pattern: meta.pattern, reasoning: scoring.reasoning };
  }).sort((a,b)=>b.score - a.score);

  return { titles };
}

// Legacy behavior: accept array of topic strings, return array of strings.
function generateTitlesLegacy(topics) {
  if (!topics || topics.length===0) return [];
  const t0 = String(topics[0] || '').trim();
  if (!t0) return [];

  const base = t0.charAt(0).toUpperCase()+t0.slice(1);
  const titles = [];
  titles.push(`${base} — What You Need to Know`);
  titles.push(`How ${t0} Changed My Life (And How It Can Help You)`);
  titles.push(`${base}: 5 Surprising Things You Didn't Know`);
  titles.push(`${base} Explained in Under 5 Minutes`);
  titles.push(`The Truth About ${base}`);
  if (topics[1]) titles.push(`${base} vs ${String(topics[1])} — Which One Wins?`);
  return titles;
}

/**
 * generateTitles(topics)
 *
 * New behavior:
 * - topics is an object { mainTopic, subtopics, entities, keywords } -> { titles: [...] }
 *
 * Back-compat:
 * - topics is an array -> string[]
 */
function simpleScore(title, topicsObj = {}) {
  return scoreTitleHeuristic(title, topicsObj).score;
}

function fillTemplate(template, topicsObj = {}) {
  const tpl = String(template || '');
  const mainTopic = String(topicsObj.mainTopic || '').trim() || 'this';

  const number = String(
    Number.isFinite(topicsObj.number)
      ? topicsObj.number
      : (topicsObj.keywords && topicsObj.keywords.length >= 3 ? 7 : 5)
  );

  const hook = String(topicsObj.hook || 'The Truth About');
  const result = String(topicsObj.result || "Here's What Happened");

  return tpl
    .replaceAll('{mainTopic}', mainTopic)
    .replaceAll('{number}', number)
    .replaceAll('{hook}', hook)
    .replaceAll('{result}', result);
}

function generateTitles(topics, opts = {}) {
  // Back-compat 1: array input returns string[]
  if (Array.isArray(topics)) return generateTitlesLegacy(topics, opts);

  // Back-compat 2: generateTitles(topicsObj, n) returns array of { title, score }
  if (typeof opts === 'number') {
    const n = clamp(opts, 1, 20);
    const { titles } = generateTitlesFromExtractedTopics(topics);
    return titles.slice(0, n);
  }

  // Priority A: object input returns { titles: [...] }
  return generateTitlesFromExtractedTopics(topics, opts);
}

module.exports = {
  extractTopicsFromTranscript,
  generateTitles,
  generateTitlesFromExtractedTopics,
  scoreTitleHeuristic,
  simpleScore,
  fillTemplate,
  _getRetriever: getRetriever,
};
