const { extractTopics } = require('./topicExtractor');

// Simple title generation: combine templates with keywords, score via heuristics
const TEMPLATES = [
  "How to {topic} in {n} Minutes",
  "{n} Ways to {topic} That Actually Work",
  "I Tried {topic} — Here's What Happened",
  "The Truth About {topic}",
  "{topic}: {powerWord} Secrets Revealed",
  "Stop {negativeAction} and Start {positiveAction} — {topic} Explained",
  "{topic} — {n} Mistakes You're Making",
  "You Won't Believe {topic} (But You Should)"
];

const POWER_WORDS = ['Ultimate','Secret','Surprising','Shocking','Essential','Easy','Proven','Instant'];
const NEGATIVE_ACTIONS = ['wasting time','doing it wrong','overpaying','ignoring this'];
const POSITIVE_ACTIONS = ['doing this','saving time','getting results','making it work'];

function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

function generateTitlesFromTranscript(transcriptText, opts = {}){
  const topics = extractTopics(transcriptText);
  const main = topics.mainTopic || topics.keywords && topics.keywords[0] || 'this';
  const n = Math.floor(Math.random()*9)+3; // 3-11
  const power = pick(POWER_WORDS);
  const neg = pick(NEGATIVE_ACTIONS);
  const pos = pick(POSITIVE_ACTIONS);

  const raw = TEMPLATES.map(t => t
    .replace('{topic}', capitalize(main))
    .replace('{n}', n)
    .replace('{powerWord}', power)
    .replace('{negativeAction}', neg)
    .replace('{positiveAction}', pos)
  );

  const scored = raw.map(title => ({ title, score: scoreTitle(title, topics) }));
  // return top 8 unique
  const unique = Array.from(new Map(scored.map(s => [s.title, s])).values());
  unique.sort((a,b)=>b.score-a.score);
  return unique.slice(0,8);
}

function scoreTitle(title, topics){
  let score = 50;
  // length penalty/bonus
  if(title.length < 40) score+=5;
  if(title.length>70) score-=8;
  // power words
  for(const pw of POWER_WORDS) if(title.includes(pw)) score+=6;
  // topic match boost
  if(topics && topics.keywords){
    const kws = topics.keywords.slice(0,5);
    for(const k of kws) if(title.toLowerCase().includes(k.toLowerCase())) score+=4;
  }
  // punctuation/hook
  if(/[?!:—]/.test(title)) score+=3;
  // clamp
  return Math.max(0, Math.min(100, Math.round(score)));
}

function capitalize(s){
  if(!s) return s;
  return s.split(' ').map(w=>w[0]?w[0].toUpperCase()+w.slice(1):w).join(' ');
}

// Compatibility exports expected by tests/older modules
function extractTopicsFromTranscript(text){
  return extractTopics(text);
}

function generateTitles(text, opts){
  // preserve old behavior: accept transcript text or topics object
  if(typeof text === 'string') return generateTitlesFromTranscript(text, opts).map(t=>t.title);
  if(text && typeof text === 'object'){
    // generate titles given a topics object
    const topics = text;
    const main = topics.mainTopic || topics.keywords && topics.keywords[0] || 'this';
    const n = opts.n || 7;
    const power = pick(POWER_WORDS);
    const neg = pick(NEGATIVE_ACTIONS);
    const pos = pick(POSITIVE_ACTIONS);

    const raw = TEMPLATES.map(t => t
      .replace('{topic}', capitalize(main))
      .replace('{n}', n)
      .replace('{powerWord}', power)
      .replace('{negativeAction}', neg)
      .replace('{positiveAction}', pos)
    );
    // return titles (strings)
    return Array.from(new Set(raw)).slice(0,8);
  }
  return [];
}

function fillTemplate(template, vars){
  return String(template).replace(/\{(\w+)\}/g, (_,k)=> vars[k] !== undefined ? String(vars[k]) : `{${k}}`);
}

function scoreTitleHeuristic(title, topics){
  // Return a structured object for tests/UI consumers.
  const score = scoreTitle(title, topics);
  return { score };
}

function generateTitlesFromExtractedTopics(topics, opts = {}) {
  const main = (topics && (topics.mainTopic || (topics.keywords && topics.keywords[0]))) || 'this';
  const t = capitalize(main);
  const n = opts.n || 7;

  const patterns = [
    { pattern: 'how-to', template: 'How to {topic} (Step-by-Step)', reasoning: 'Clear promise + practical framing' },
    { pattern: 'listicle', template: '{n} Ways to {topic} That Actually Work', reasoning: 'Listicle specificity drives clicks' },
    { pattern: 'truth', template: 'The Truth About {topic}', reasoning: 'Curiosity/contrarian hook' },
    { pattern: 'mistakes', template: '{topic} — {n} Mistakes You\'re Making', reasoning: 'Avoidance + self-improvement angle' },
    { pattern: 'secrets', template: '{topic}: {powerWord} Secrets Revealed', reasoning: 'Power word + exclusivity' },
    { pattern: 'story', template: 'I Tried {topic} — Here\'s What Happened', reasoning: 'Story hook increases watch intent' },
    { pattern: 'belief', template: 'You Won\'t Believe {topic} (But You Should)', reasoning: 'Strong curiosity gap' },
    { pattern: 'explainer', template: 'Stop {negativeAction} and Start {positiveAction} — {topic} Explained', reasoning: 'Clear contrast + explanation' },
  ];

  const vars = {
    topic: t,
    n,
    powerWord: pick(POWER_WORDS),
    negativeAction: pick(NEGATIVE_ACTIONS),
    positiveAction: pick(POSITIVE_ACTIONS)
  };

  const candidates = patterns
    .map(p => {
      const title = fillTemplate(p.template, vars)
        .replace('{topic}', t)
        .replace('{n}', n)
        .replace('{powerWord}', vars.powerWord)
        .replace('{negativeAction}', vars.negativeAction)
        .replace('{positiveAction}', vars.positiveAction);

      const score = scoreTitle(title, topics);
      return { title, score, pattern: p.pattern, reasoning: p.reasoning };
    })
    .sort((a,b)=>b.score-a.score);

  // Return 5-10, keep unique
  const unique = Array.from(new Map(candidates.map(c => [c.title, c])).values());
  const out = unique.slice(0, Math.min(10, Math.max(5, opts.limit || 8)));
  return {
    titles: out,
    suggestions: out.map(x => x.title)
  };
}

// Simple retriever stub - tests can override by requiring and setting this
let _retriever = null;
function _getRetriever(){ return _retriever; }
function _setRetriever(r){ _retriever = r; }

module.exports = { 
  extractTopicsFromTranscript, 
  generateTitles, 
  generateTitlesFromTranscript,
  generateTitlesFromExtractedTopics,
  fillTemplate, 
  scoreTitleHeuristic, 
  _getRetriever,
  _setRetriever
};
