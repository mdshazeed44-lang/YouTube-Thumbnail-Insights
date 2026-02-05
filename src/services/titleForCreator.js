// src/services/titleForCreator.js
// Given a topic + style fingerprint, generate title suggestions that match the creator.

function normalizeSpaces(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function titleCaseLoosely(s) {
  const str = normalizeSpaces(s);
  if (!str) return '';
  const hasUpper = /[A-Z]/.test(str);
  if (hasUpper) return str;
  return str
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function hasEmoji(text) {
  return /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(String(text || ''));
}

function hasAllCapsWord(title) {
  const words = String(title || '').split(/\s+/).filter(Boolean);
  return words.some((w) => {
    const cleaned = String(w).replace(/[^A-Za-z]/g, '');
    return cleaned.length >= 3 && cleaned === cleaned.toUpperCase();
  });
}

function clamp01(x) {
  if (typeof x !== 'number' || Number.isNaN(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

function detectPatterns(title) {
  const t = String(title || '');
  const lower = t.toLowerCase();
  return {
    questions: /\?/.test(t),
    numbers: /\d/.test(t),
    emojis: hasEmoji(t),
    howTo: /^how\s+to\b/i.test(t),
    brackets: /[\[\(\{].+[\]\)\}]/.test(t),
    caps: hasAllCapsWord(t),
    urgency: /\b(now|today|tonight|urgent|breaking|must|don\s*'?t\s+miss|last\s+chance|before\s+it\s+ends|limited)\b/i.test(lower),
    secrets: /\b(secret|secrets|hidden|nobody\s+knows|exposed|revealed|truth\s+about|what\s+they\s+don\s*'?t\s+want)\b/i.test(lower)
  };
}

function styleMatchPercent(title, fingerprint) {
  if (!fingerprint || typeof fingerprint !== 'object') return 50;

  const pf = fingerprint.patternFrequencies || {};
  const patterns = detectPatterns(title);

  // Length closeness weight.
  const avg = typeof fingerprint.avgLength === 'number' ? fingerprint.avgLength : null;
  const len = String(title || '').length;
  let lenScore = 0.6;
  if (avg !== null && avg > 0) {
    const d = Math.abs(len - avg);
    if (d <= 6) lenScore = 1;
    else if (d <= 12) lenScore = 0.9;
    else if (d <= 20) lenScore = 0.78;
    else if (d <= 30) lenScore = 0.68;
    else lenScore = 0.55;
  }

  const habit = (present, pct) => {
    const p = typeof pct === 'number' ? pct : 0;
    if (p >= 55) return present ? 1 : 0.65;
    if (p <= 15) return present ? 0.6 : 1;
    return 0.82;
  };

  const patternKeys = ['questions', 'numbers', 'emojis', 'howTo', 'brackets', 'caps', 'urgency', 'secrets'];
  const patternScores = patternKeys.map((k) => habit(!!patterns[k], pf[k]));
  const avgPattern = patternScores.reduce((s, x) => s + x, 0) / patternScores.length;

  // Tone alignment (light weight)
  const tone = fingerprint.toneIndicators || {};
  const energy = typeof tone.energyLevel === 'number' ? tone.energyLevel : 0.5;
  const titleEnergy = (patterns.urgency ? 0.25 : 0) + (patterns.caps ? 0.25 : 0) + (/!/.test(title) ? 0.25 : 0) + (patterns.emojis ? 0.15 : 0);
  const energyScore = 1 - Math.min(1, Math.abs(titleEnergy - energy));

  const score01 = clamp01(0.42 * lenScore + 0.48 * avgPattern + 0.1 * energyScore);
  return Math.round(score01 * 100);
}

function explainWhy(title, fingerprint) {
  const pf = (fingerprint && fingerprint.patternFrequencies) || {};
  const patterns = detectPatterns(title);
  const why = [];

  const pushIf = (cond, msg) => {
    if (cond) why.push(msg);
  };

  pushIf(patterns.howTo && (pf.howTo || 0) >= 40, 'Uses a How-to opener like this creator often does');
  pushIf(patterns.questions && (pf.questions || 0) >= 40, 'Uses a question hook (common on this channel)');
  pushIf(patterns.numbers && (pf.numbers || 0) >= 40, 'Includes a number (matches creator habit)');
  pushIf(patterns.brackets && (pf.brackets || 0) >= 35, 'Uses brackets/parentheses like this creator');
  pushIf(patterns.caps && (pf.caps || 0) >= 35, 'Includes an emphasis CAPS word');
  pushIf(patterns.urgency && (pf.urgency || 0) >= 25, 'Has urgency language consistent with creator');
  pushIf(patterns.secrets && (pf.secrets || 0) >= 25, 'Leans into “secret/revealed/truth” framing seen in creator titles');
  pushIf(patterns.emojis && (pf.emojis || 0) >= 20, 'Includes emoji usage consistent with creator');

  // Length
  const avg = typeof fingerprint.avgLength === 'number' ? fingerprint.avgLength : null;
  if (avg) {
    const d = Math.abs(String(title || '').length - avg);
    if (d <= 12) why.push('Length is close to this creator’s typical title length');
  }

  return why.slice(0, 5);
}

function applyStyleToTemplate(template, { topic, fingerprint }) {
  const pf = (fingerprint && fingerprint.patternFrequencies) || {};
  let t = template.replace(/\[TOPIC\]/g, titleCaseLoosely(topic));

  // Brackets preference: if creator often uses brackets, add a parenthetical kicker when missing.
  if ((pf.brackets || 0) >= 35 && !/[\[\(\{].+[\]\)\}]/.test(t)) {
    t = `${t} (That Actually Works)`;
  }

  // CAPS emphasis: add one caps word if creator uses it a lot.
  if ((pf.caps || 0) >= 40 && !/\b[A-Z]{3,}\b/.test(t)) {
    t = t.replace(/\b(How to|The|This)\b/i, (m) => `${m} BEST`);
  }

  // Emoji preference: add one light emoji at end.
  if ((pf.emojis || 0) >= 25 && !hasEmoji(t)) {
    t = `${t} ✅`;
  }

  // Urgency: add NOW
  if ((pf.urgency || 0) >= 25 && !/\bnow\b/i.test(t)) {
    t = t.replace(/\s*$/, ' (Start Now)');
  }

  return normalizeSpaces(t);
}

function generateTitlesForCreator(topic, fingerprint, opts = {}) {
  const count = Number.isFinite(opts.count) ? opts.count : 10;
  const prettyTopic = titleCaseLoosely(topic);
  if (!prettyTopic) return [];

  const pf = (fingerprint && fingerprint.patternFrequencies) || {};

  const templates = [];

  // Prefer dominant formats
  const dominant = Object.entries(pf)
    .filter(([, v]) => typeof v === 'number')
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);

  // Base set (always)
  templates.push(
    '[TOPIC]: The Complete Guide',
    'The Truth About [TOPIC]',
    'I Tried [TOPIC] for 30 Days — Here’s What Happened',
    'Stop Doing This With [TOPIC]',
    'Why [TOPIC] Isn’t Working (And How to Fix It)'
  );

  // Conditional add-ons based on fingerprint
  if ((pf.howTo || 0) >= 25) {
    templates.push(
      'How to Start [TOPIC] (Without Getting Overwhelmed)',
      'How to Get Better at [TOPIC] Fast',
      'How to Fix [TOPIC] in 10 Minutes'
    );
  }

  if ((pf.questions || 0) >= 25) {
    templates.push(
      'Is [TOPIC] Worth It?',
      'Why Does [TOPIC] Feel So Hard?',
      'What Nobody Tells You About [TOPIC]?' 
    );
  }

  if ((pf.numbers || 0) >= 25) {
    templates.push(
      '7 [TOPIC] Mistakes That Ruin Your Results',
      '5 Ways to Improve [TOPIC] Today',
      'The 10-Minute [TOPIC] Checklist'
    );
  }

  if ((pf.secrets || 0) >= 18) {
    templates.push(
      'The Hidden Secret Behind [TOPIC]',
      '[TOPIC] Secrets You Wish You Knew Sooner',
      '[TOPIC] EXPOSED: What Actually Works'
    );
  }

  if ((pf.urgency || 0) >= 18) {
    templates.push(
      'Do This Before You Start [TOPIC]',
      'You’re Running Out of Time for [TOPIC]'
    );
  }

  // Keep uniqueness
  const seen = new Set();
  const candidates = [];
  for (const tpl of templates) {
    const title = applyStyleToTemplate(tpl, { topic: prettyTopic, fingerprint });
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    seen.add(key);
    candidates.push(title);
  }

  const scored = candidates
    .map((t) => ({
      title: t,
      styleMatch: styleMatchPercent(t, fingerprint),
      why: explainWhy(t, fingerprint)
    }))
    .sort((a, b) => b.styleMatch - a.styleMatch);

  return scored.slice(0, count);
}

module.exports = {
  generateTitlesForCreator,
  styleMatchPercent
};
