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

module.exports = { generateTitlesFromTranscript, scoreTitle };
