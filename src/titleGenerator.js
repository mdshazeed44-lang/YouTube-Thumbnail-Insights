const templates = [
  "{hook}: {mainTopic}",
  "How to {mainTopic} in {number} Minutes",
  "The {number} Best {mainTopic} Hacks",
  "I Tried {mainTopic} and {result}",
  "{mainTopic}: {powerWord} Explained",
  "You Won't Believe {mainTopic} {result}",
  "{number} Things About {mainTopic} You Didn't Know",
  "Why {mainTopic} Is {powerWord} Right Now",
  "{mainTopic} — {subtopic} in 60 Seconds",
  "Stop Doing {mainTopic}! {reason}"
];

const powerWords = ["essential","ultimate","surprising","shocking","secret","proven","instant","easy","cheap","best"];

function pickNumber(keywords) {
  // prefer small memorable numbers if keywords mention lists
  if (/list|top|best|things/i.test(keywords.join(' '))) return 7;
  return 3;
}

function simpleScore(title, topics) {
  // naive scoring: length penalty + presence of main topic + power words + numbers
  let score = 50;
  const len = title.length;
  if (len < 30) score -= 5;
  if (len > 80) score -= 10;
  const topic = topics.mainTopic || '';
  if (topic && new RegExp(topic, 'i').test(title)) score += 20;
  for (const pw of powerWords) if (new RegExp('\\b'+pw+'\\b','i').test(title)) score += 5;
  if (/[0-9]+/.test(title)) score += 5;
  // penalize vague words
  if (/thing|stuff|something/i.test(title)) score -= 8;
  return Math.max(0, Math.min(100, score));
}

function fillTemplate(tpl, topics) {
  const mainTopic = topics.mainTopic || topics.keywords && topics.keywords[0] || 'this topic';
  const subtopic = (topics.subtopics && topics.subtopics[0]) || '';
  const number = pickNumber([mainTopic, subtopic]);
  const hookCandidates = ["The truth about","Why you should care about","Little-known","Stop wasting time on"];
  const hook = hookCandidates[Math.floor(Math.random()*hookCandidates.length)];
  const powerWord = powerWords[Math.floor(Math.random()*powerWords.length)];
  const result = "it works";
  const reason = "here's why";

  return tpl.replace(/\{mainTopic\}/g, mainTopic)
    .replace(/\{subtopic\}/g, subtopic)
    .replace(/\{number\}/g, number)
    .replace(/\{hook\}/g, hook)
    .replace(/\{powerWord\}/g, powerWord)
    .replace(/\{result\}/g, result)
    .replace(/\{reason\}/g, reason);
}

function generateTitles(topics, count=10) {
  const candidates = new Set();
  // mix templates and small mutations
  let attempts = 0;
  while (candidates.size < count && attempts < count*6) {
    attempts++;
    const tpl = templates[Math.floor(Math.random()*templates.length)];
    const title = fillTemplate(tpl, topics);
    candidates.add(title);
  }
  const arr = Array.from(candidates).map(t => ({ title: t, score: simpleScore(t, topics) }));
  arr.sort((a,b)=>b.score-a.score);
  return arr.slice(0, count);
}

module.exports = { generateTitles, simpleScore, fillTemplate };
