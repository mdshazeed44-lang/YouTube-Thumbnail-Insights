// src/ideas/titleIdeas.js
// Quick, template-based YouTube title idea generator (instant, no API calls)

function toTitleCase(str) {
  return String(str)
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function normalizeTopic(topic) {
  return String(topic || '').trim().replace(/\s+/g, ' ');
}

// Very small heuristic helpers to make comparison/contrarian titles feel less placeholder-y.
function guessAlternative(topic) {
  const t = normalizeTopic(topic).toLowerCase();

  // Simple adjective flips
  const flips = [
    ['cold', 'hot'],
    ['hot', 'cold'],
    ['cheap', 'expensive'],
    ['budget', 'premium'],
    ['beginner', 'advanced'],
    ['basic', 'advanced'],
    ['free', 'paid'],
    ['android', 'iphone'],
    ['iphone', 'android'],
    ['windows', 'mac'],
    ['mac', 'windows'],
    ['gym', 'home workout'],
    ['home workout', 'gym'],
  ];

  for (const [a, b] of flips) {
    if (t.includes(a)) {
      // Replace only the first occurrence to keep the phrase readable
      const idx = t.indexOf(a);
      const alt = (t.slice(0, idx) + b + t.slice(idx + a.length)).trim();
      return toTitleCase(alt);
    }
  }

  // If topic is already a "vs" phrase, pick the second side as alternative-ish
  const vsMatch = t.match(/\bvs\b\s*(.+)$/i);
  if (vsMatch && vsMatch[1]) return toTitleCase(vsMatch[1]);

  // Generic fallback
  return 'The Traditional Approach';
}

function guessCommonAdvice(topic) {
  const tt = toTitleCase(normalizeTopic(topic));

  // Keep it short and broadly applicable.
  // We intentionally avoid being factual; this is brainstorming.
  if (!tt) return 'Generic Advice';
  if (tt.split(' ').length === 1) return `${tt} Fixes Everything`;
  return `Doing ${tt} Every Day`;
}

function verbifyForHowTo(topicTitle) {
  const t = String(topicTitle || '').trim();
  const lower = t.toLowerCase();

  // If the user already included "how to", don't repeat.
  if (lower.startsWith('how to ')) return t.slice(7);

  const first = lower.split(' ')[0];
  const commonVerbs = new Set([
    'take', 'make', 'build', 'learn', 'start', 'use', 'cook', 'edit', 'grow',
    'fix', 'install', 'create', 'write', 'draw', 'paint', 'play', 'train',
    'save', 'invest', 'quit', 'stop', 'run', 'set', 'setup', 'improve'
  ]);

  if (commonVerbs.has(first) || first.endsWith('ing')) return t;

  // Single-word topics are often nouns ("meditation", "investing")
  // "Start X" reads more naturally than "Do X" for many niches.
  if (t.split(' ').length === 1) return `Start ${t}`;

  return `Do ${t}`;
}

function chooseDoDoes(topicTitle) {
  const t = String(topicTitle || '').trim();
  const words = t.split(/\s+/).filter(Boolean);
  const last = (words[words.length - 1] || '').toLowerCase();

  // Very rough plural heuristic.
  if (last.endsWith('s') && !last.endsWith('ss')) return 'Do';
  return 'Does';
}

/**
 * generateIdeas(topic, opts)
 * Returns:
 * { topic, ideas: [{ title, format }...], tip }
 */
function generateIdeas(topic, opts = {}) {
  const raw = normalizeTopic(topic);
  if (!raw) {
    return {
      topic: '',
      ideas: [],
      tip: 'Provide a topic to get instant title ideas'
    };
  }

  const countRaw = opts && typeof opts.count !== 'undefined' ? Number(opts.count) : 10;
  const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(10, Math.floor(countRaw))) : 10;

  const topicTitle = toTitleCase(raw);
  const alternative = guessAlternative(raw);
  const commonAdvice = guessCommonAdvice(raw);
  const howToPhrase = verbifyForHowTo(topicTitle);
  const doDoes = chooseDoDoes(topicTitle);

  const allIdeas = [
    {
      title: `7 ${topicTitle} Tips That Actually Work`,
      format: 'listicle'
    },
    {
      title: `How to ${howToPhrase} (Step by Step)`,
      format: 'how_to'
    },
    {
      title: `Why ${doDoes} ${topicTitle}?`,
      format: 'question'
    },
    {
      title: `I Tried ${topicTitle} for 30 Days - Here's What Happened`,
      format: 'personal'
    },
    {
      title: `Stop ${commonAdvice}`,
      format: 'contrarian'
    },
    {
      title: `${topicTitle} vs ${alternative} - Which is Better?`,
      format: 'comparison'
    },
    {
      title: `The Complete Guide to ${topicTitle}`,
      format: 'guide'
    },
    {
      title: `5 ${topicTitle} Mistakes Everyone Makes`,
      format: 'mistake'
    },
    {
      title: `The ${topicTitle} Secret Nobody Tells You`,
      format: 'secret'
    },
    {
      title: `I Did ${topicTitle} and Here's What Happened`,
      format: 'result'
    }
  ];

  return {
    topic: raw,
    ideas: allIdeas.slice(0, count),
    tip: 'Pick your favorite and customize it for your specific angle'
  };
}

module.exports = { generateIdeas };
