// Simple title candidate generator + scorer
// Exports: generateCandidates(transcript, topics, opts) -> [{title, score, reasons}]

function generateCandidates(transcript, topics = [], opts = {}) {
  const candidates = [];
  // heuristic 1: topic combo — short
  if (topics.length) {
    candidates.push({ title: `${capitalize(topics.slice(0,3).join(' • '))} — Explained`, reasons: ['topic_combo'], score: 0 });
    candidates.push({ title: `How to ${topics[0]} and ${topics[1] || 'more'}`, reasons: ['howto', 'pairing'], score: 0 });
    candidates.push({ title: `${capitalize(topics[0])}: ${topics.slice(1,4).join(', ')}`, reasons: ['lead_with_topic'], score: 0 });
  }

  // heuristic 2: pull a short verb phrase from transcript as a hook
  const hook = extractHook(transcript);
  if (hook) candidates.push({ title: `${hook} — What Happened`, reasons: ['hook'], score: 0 });

  // heuristic 3: summary-style title (first 7 words of transcript)
  const summary = transcript ? transcript.split(/\s+/).slice(0,7).join(' ') : null;
  if (summary) candidates.push({ title: `${capitalize(summary)} — Summary`, reasons: ['summary'], score: 0 });

  // score candidates
  for (const c of candidates) c.score = scoreTitle(c.title, topics, transcript);

  // sort desc
  candidates.sort((a,b)=>b.score-a.score);
  return candidates;
}

function scoreTitle(title, topics, transcript){
  let score = 0;
  const lower = title.toLowerCase();
  // boost if contains primary topic
  if (topics[0] && lower.includes(topics[0].toLowerCase())) score += 30;
  // penalize if too long (>70 chars)
  if (title.length > 70) score -= 10;
  // reward presence of power words
  const power = ['how to','best','why','now','easy','secret','tips','explained','learn'];
  for (const p of power) if (lower.includes(p)) score += 5;
  // reward uniqueness vs transcript (not verbatim)
  if (transcript && transcript.toLowerCase().includes(title.toLowerCase())) score -= 20;
  // length sweet spot (~40 chars)
  const len = title.length;
  score += Math.max(0, 20 - Math.abs(len - 40) * 0.5);
  return Math.round(score);
}

function extractHook(transcript){
  if (!transcript) return null;
  // naive: find sentence with a short verb phrase (regex for "verb + noun")
  const sentences = transcript.split(/[\.\n\?\!]/).map(s=>s.trim()).filter(Boolean);
  for (const s of sentences){
    if (s.split(' ').length <= 8 && /\b(is|are|was|were|make|made|learn|learned|discover|fix|build)\b/i.test(s)){
      return s.split(' ').slice(0,6).join(' ');
    }
  }
  return null;
}

function capitalize(s){ return s.charAt(0).toUpperCase()+s.slice(1); }

module.exports = { generateCandidates, scoreTitle };
