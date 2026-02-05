const { strongestHooks } = require('./strongestHooks');

function clamp01(n) {
  if (Number.isNaN(n) || typeof n !== 'number') return 0;
  return Math.max(0, Math.min(1, n));
}

function normalizeSpaces(s) {
  return String(s || '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingPunct(s) {
  return String(s || '').replace(/^[\s\-–—:|]+/g, '').trim();
}

function tokenizeWords(title) {
  const cleaned = normalizeSpaces(title)
    // keep apostrophes & hyphens inside words, drop other punctuation
    .replace(/[^\w\s'\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned.split(' ').filter(Boolean);
}

function getFirstWords(title, n = 3) {
  const words = tokenizeWords(title);
  return words.slice(0, n).join(' ');
}

function mobilePreview(title, maxChars = 48) {
  const t = normalizeSpaces(title);
  if (t.length <= maxChars) return t;
  const slice = t.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const clipped = lastSpace > 18 ? slice.slice(0, lastSpace) : slice;
  return clipped.replace(/[\s\-–—:|]+$/g, '').trim() + '...';
}

function detectPowerStart(title) {
  const t = stripLeadingPunct(normalizeSpaces(title));
  const lower = t.toLowerCase();

  const multiWordStarters = [
    'the truth',
    'what no one',
    'what nobody',
    'this is why',
    'here\'s why',
    'here is why',
    'i tried',
    'i spent',
    'i tested',
    'i built',
    'i bought',
    'stop doing',
    'don\'t',
    'do not',
    'you\'re',
    'you are'
  ];

  if (multiWordStarters.some((p) => lower.startsWith(p))) return true;

  const firstWord = tokenizeWords(t)[0] || '';
  const firstLower = firstWord.toLowerCase();
  const powerFirstWords = new Set([
    'i',
    'how',
    'why',
    'what',
    'this',
    'my',
    'stop',
    'never',
    'don\'t',
    'you',
    'here\'s',
    'here',
    'the'
  ]);

  // Treat numeric list starts as power-start (e.g. "7 Ways")
  const isListStart = /^\d+$/.test(firstLower) || /^\d+[\.:]?$/.test(firstWord);
  return isListStart || powerFirstWords.has(firstLower);
}

function classifyHookType(title) {
  const t = stripLeadingPunct(normalizeSpaces(title));
  const lower = t.toLowerCase();

  // Listicle
  if (/^(top\s+)?\d+\s+/.test(lower)) {
    return { key: 'listicle', label: 'listicle' };
  }

  // How-to
  if (/^how\s+to\b/.test(lower) || /^the\s+(complete|ultimate|full)\s+guide\b/.test(lower)) {
    return { key: 'how_to', label: 'how-to' };
  }

  // Question
  if (t.includes('?') || /^(why|what|how|when|where|who|which|can|does|do|is|are|will|should)\b/.test(lower)) {
    return { key: 'question', label: 'question' };
  }

  // Personal experiment / story
  if (/^(i\s+(tried|spent|tested|built|bought|quit|started|lived|learned|made)\b|my\b)/.test(lower)) {
    return { key: 'personal_experiment', label: 'personal' };
  }

  // Contrarian
  if (/^(stop\b|don\'t\b|do\s+not\b)/.test(lower) || /^why\s+.+\s+(is|are)\s+(wrong|a\s+lie)\b/.test(lower) || /\bis\s+a\s+lie\b/.test(lower)) {
    return { key: 'contrarian', label: 'contrarian' };
  }

  // Curiosity gap
  if (/^(this\b|the\s+truth\b|what\s+no\s+one\b|what\s+nobody\b|nobody\s+tells\s+you\b|what\s+they\s+don\'t\s+tell\s+you\b)/.test(lower)) {
    return { key: 'curiosity_gap', label: 'curiosity gap' };
  }

  return { key: 'other', label: 'other' };
}

function extractSpecifics(title, windowChars = 70) {
  const t = normalizeSpaces(title);
  const head = t.slice(0, windowChars);

  const found = new Set();

  // Numbers, money, and percentages
  const numMatches = head.match(/\b\$\s?\d[\d,]*\b|\b\d+(?:\.\d+)?%\b|\b\d[\d,]*(?:\.\d+)?\b/g);
  if (numMatches) numMatches.forEach((m) => found.add(m.replace(/\s+/g, ' ').trim()));

  // Timeframes: "30 days", "2 weeks", "in 10 minutes"
  const timeMatches = head.match(/\b\d+\s*(seconds?|secs?|minutes?|mins?|hours?|days?|weeks?|months?|years?)\b/gi);
  if (timeMatches) timeMatches.forEach((m) => found.add(m.replace(/\s+/g, ' ').trim())) ;

  // Avoid naive "Proper noun" extraction: most titles are Title Case and it creates noise.
  // Instead, only capture ALL-CAPS tokens (e.g. "AI", "USA", "MRBEAST").
  const capsMatches = head.match(/\b[A-Z]{2,}\b/g);
  if (capsMatches) capsMatches.forEach((m) => found.add(m.trim()));

  // Specific roles/status words that feel specific even if lowercase
  const specificTokens = ['billionaire', 'millionaire', 'ceo', 'doctor', 'harvard', 'tesla', 'iphone', 'chatgpt'];
  const lowerHead = head.toLowerCase();
  for (const tok of specificTokens) {
    if (lowerHead.includes(tok)) {
      const idx = lowerHead.indexOf(tok);
      const original = head.slice(idx, idx + tok.length);
      found.add(original);
    }
  }

  return Array.from(found).filter(Boolean);
}

function specificityScoreFromSpecifics(specifics) {
  if (!Array.isArray(specifics) || specifics.length === 0) return 0.15;
  let score = 0.25;
  const hasNumber = specifics.some((s) => /\d/.test(s));
  const hasTime = specifics.some((s) => /\b(seconds?|secs?|minutes?|mins?|hours?|days?|weeks?|months?|years?)\b/i.test(s));
  const hasMoney = specifics.some((s) => /\$/.test(s));
  const hasCapsToken = specifics.some((s) => /^[A-Z]{2,}$/.test(s));

  if (hasNumber) score += 0.25;
  if (hasTime) score += 0.2;
  if (hasMoney) score += 0.2;
  if (hasCapsToken) score += 0.15;

  // small bonus for 2+ distinct specifics
  if (specifics.length >= 2) score += 0.1;
  return clamp01(score);
}

function detectEmotionalTrigger(title) {
  const head = normalizeSpaces(title).slice(0, 60).toLowerCase();
  const buckets = {
    fear: ['mistake', 'warning', 'danger', 'ruin', 'destroy', 'scam', 'avoid', 'killing', 'dead', 'failed', 'fail'],
    curiosity: ['truth', 'secret', 'nobody', 'no one', 'what happened', 'exposed', 'revealed', 'hidden', 'surprising', 'shocking', 'changed everything'],
    greed: ['money', 'profit', 'rich', 'billionaire', 'million', '$', 'income', 'salary', 'paid'],
    belonging: ['everyone', 'people like you', 'community', 'beginner', 'for you', 'introvert', 'adhd', 'parents'],
    urgency: ['now', 'today', 'before', 'stop', 'never', 'don\'t', 'last chance', 'fast', 'in 10', 'quick']
  };

  const scores = Object.fromEntries(Object.keys(buckets).map((k) => [k, 0]));

  for (const [k, words] of Object.entries(buckets)) {
    for (const w of words) {
      if (head.includes(w)) scores[k] += 1;
    }
  }

  // choose max
  let best = 'curiosity';
  let bestScore = -1;
  for (const [k, v] of Object.entries(scores)) {
    if (v > bestScore) {
      best = k;
      bestScore = v;
    }
  }

  return best;
}

function hookTypeWeight(hookKey) {
  switch (hookKey) {
    case 'personal_experiment':
      return 0.9;
    case 'question':
      return 0.82;
    case 'curiosity_gap':
      return 0.85;
    case 'listicle':
      return 0.78;
    case 'how_to':
      return 0.75;
    case 'contrarian':
      return 0.8;
    case 'other':
    default:
      return 0.55;
  }
}

function mobileScore(title) {
  const t = normalizeSpaces(title);
  const head = t.slice(0, 50);
  const len = head.length;

  // prefer 34-50 characters in first line (approx mobile). Too short lacks context; too long truncates.
  let lenScore = 0.7;
  if (len >= 34 && len <= 50) lenScore = 0.95;
  else if (len >= 28 && len < 34) lenScore = 0.85;
  else if (len < 28) lenScore = 0.7;
  else if (len > 50) lenScore = 0.65;

  // punctuation clutter penalty
  const punctCount = (head.match(/[:|\-–—]/g) || []).length;
  const punctPenalty = punctCount >= 2 ? 0.08 : 0;

  // opening clarity: first 3 words should be meaningful
  const fw = getFirstWords(t, 3).toLowerCase();
  const vagueStarts = ['the', 'a', 'an'];
  const clarityPenalty = vagueStarts.includes((tokenizeWords(fw)[0] || '')) ? 0.08 : 0;

  return clamp01(lenScore - punctPenalty - clarityPenalty);
}

function buildFeedback({ title, hookType, powerWordStart, specifics, specificityScore, emotionalTrigger, mobileScoreValue }) {
  const strengths = [];
  const weaknesses = [];
  const suggestions = [];

  // Strengths
  if (powerWordStart) strengths.push('Strong opening words (power start)');
  if (hookType.key === 'personal_experiment') strengths.push('Strong personal hook (story/experiment)');
  if (hookType.key === 'question') strengths.push('Strong question hook');
  if (hookType.key === 'curiosity_gap') strengths.push('Curiosity-inducing opening');
  if (hookType.key === 'contrarian') strengths.push('Contrarian opening creates tension');
  if (Array.isArray(specifics) && specifics.length > 0) {
    if (specifics.some((s) => /\b\d+\s*(days?|hours?|weeks?|months?)\b/i.test(s))) strengths.push('Specific timeframe');
    if (specifics.some((s) => /\d/.test(s))) strengths.push('Specific numbers add credibility');
    if (specifics.some((s) => /\$/.test(s) || /money|income|salary/i.test(s))) strengths.push('Clear value/money specificity');
  }

  if (mobileScoreValue >= 0.85) strengths.push('Reads well in mobile preview');

  // Weaknesses
  if (!powerWordStart) weaknesses.push('Opening word isn\'t a power starter');
  if (specificityScore < 0.45) weaknesses.push('Hook lacks specificity (numbers/timeframe/name)');
  if (hookType.key === 'other') weaknesses.push('Hook type is unclear — opening doesn\'t signal a proven pattern');
  if (mobileScoreValue < 0.75) weaknesses.push('Mobile preview may truncate or start too vaguely');

  // Suggestions (opening-focused)
  if (!powerWordStart) {
    suggestions.push('Try starting with: "I", "How", "Why", "What", "Stop", or "The Truth About"');
  }

  if (specificityScore < 0.6) {
    suggestions.push('Add a concrete detail in the first 40–50 chars (number, timeframe, or named thing)');
  }

  // Outcome hint / curiosity kicker
  if (!/here\'s what happened|what happened|result|results|until|so i/i.test(title.toLowerCase())) {
    suggestions.push('Consider adding an outcome hint after a dash: "— Here\'s What Happened"');
  }

  // Emotional trigger tuning
  if (emotionalTrigger === 'fear') suggestions.push('Lean into the warning: "Before You…" / "Avoid This…"');
  if (emotionalTrigger === 'greed') suggestions.push('Make the payoff concrete: "$X", "in Y days", or a clear result');
  if (emotionalTrigger === 'belonging') suggestions.push('Call out the viewer: "If you\'re a beginner…" / "For creators…"');
  if (emotionalTrigger === 'urgency') suggestions.push('Use urgency sparingly — keep it credible and specific');

  // Reference patterns (bonus)
  const pattern = strongestHooks.find((p) => p.key === hookType.key);
  if (pattern) {
    suggestions.push(`Proven pattern: ${pattern.pattern}`);
  }

  return {
    strengths: strengths.slice(0, 5),
    weaknesses: weaknesses.slice(0, 4),
    suggestions: suggestions.slice(0, 5)
  };
}

function analyzeHook(title) {
  const cleanTitle = normalizeSpaces(title);
  const words = tokenizeWords(cleanTitle);
  const firstWord = words[0] || '';
  const firstWords = getFirstWords(cleanTitle, 3) || '';

  const powerWordStart = detectPowerStart(cleanTitle);
  const hookType = classifyHookType(cleanTitle);
  const specifics = extractSpecifics(cleanTitle);
  const specificityScore = specificityScoreFromSpecifics(specifics);
  const emotionalTrigger = detectEmotionalTrigger(cleanTitle);
  const mobilePreviewText = mobilePreview(cleanTitle);
  const mobileScoreValue = mobileScore(cleanTitle);

  const hookScore = clamp01(
    0.3 * (powerWordStart ? 1 : 0.55) +
      0.25 * hookTypeWeight(hookType.key) +
      0.2 * specificityScore +
      0.15 * (emotionalTrigger ? 0.85 : 0.7) +
      0.1 * mobileScoreValue
  );

  const { strengths, weaknesses, suggestions } = buildFeedback({
    title: cleanTitle,
    hookType,
    powerWordStart,
    specifics,
    specificityScore,
    emotionalTrigger,
    mobileScoreValue
  });

  // Attempt one concrete suggestion variant
  const improved = (() => {
    const base = cleanTitle;
    if (/^i\s+(tried|spent|tested|built|bought|quit|started)\b/i.test(base) && !/what happened/i.test(base)) {
      return `${base} — Here\'s What Happened`;
    }
    if (hookType.key === 'curiosity_gap' && !/\btruth\b/i.test(base)) {
      return `The Truth About ${base.replace(/^(this\s+|the\s+)/i, '')}`.replace(/\s+/g, ' ').trim();
    }
    if (hookType.key === 'how_to' && !/\bfast\b|\bin\s+\d+\b/i.test(base)) {
      return `${base} (Fast)`;
    }
    return null;
  })();

  return {
    title: cleanTitle,
    hook: {
      firstWords,
      hookType: hookType.key,
      powerWordStart,
      firstWord,
      specificityScore,
      specifics,
      emotionalTrigger,
      mobilePreview: mobilePreviewText,
      mobileScore: mobileScoreValue
    },
    score: hookScore,
    strengths,
    weaknesses,
    suggestions: improved ? [...suggestions, `Consider: "${improved}"`] : suggestions
  };
}

module.exports = {
  analyzeHook
};
