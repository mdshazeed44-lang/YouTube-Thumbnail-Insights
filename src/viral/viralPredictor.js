const { VIRAL_PATTERNS } = require('./viralPatterns');

function clamp(n, min = 0, max = 100) {
  if (typeof n !== 'number' || Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeSpaces(s) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMatches(lower, patterns) {
  let n = 0;
  for (const p of patterns) {
    if (!p) continue;
    if (typeof p === 'string') {
      if (lower.includes(p.toLowerCase())) n += 1;
    } else if (p instanceof RegExp) {
      if (p.test(lower)) n += 1;
    }
  }
  return n;
}

function extractNumbers(title) {
  const t = String(title || '');
  const nums = [];
  const money = [];

  // raw numbers (including 1.5, 2k, 300K)
  const numberMatches = t.match(/\b\d+(?:[\.,]\d+)?\s*(?:k|m|b)?\b/gi) || [];
  numberMatches.forEach((m) => nums.push(m.trim()));

  const moneyMatches = t.match(/(?:\$|£|€)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|m|b)?/gi) || [];
  moneyMatches.forEach((m) => money.push(m.replace(/\s+/g, ' ').trim()));

  return { nums: Array.from(new Set(nums)), money: Array.from(new Set(money)) };
}

function detectTimeframe(title) {
  const t = String(title || '');
  const m = t.match(/\b(\d+)\s*(minutes?|hours?|days?|weeks?|months?|years?)\b/i);
  if (!m) return null;
  return { amount: m[1], unit: m[2].toLowerCase() };
}

function pickBestPattern(title) {
  const t = String(title || '');
  for (const p of VIRAL_PATTERNS) {
    if (p.matchers.some((r) => r.test(t))) {
      return p;
    }
  }
  return null;
}

function scorePatternMatch(title) {
  const p = pickBestPattern(title);
  if (!p) {
    return {
      score: 38,
      patternId: null,
      pattern: null,
      note: 'No strong match to a proven breakout structure'
    };
  }

  // Slightly higher if the title matches multiple matchers (tighter fit)
  const hits = p.matchers.filter((r) => r.test(title)).length;
  const score = clamp(78 + (hits - 1) * 8, 0, 95);

  return {
    score,
    patternId: p.id,
    pattern: p.name,
    note: p.description
  };
}

function scoreCuriosityMultiplier(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const phrases = [
    'the truth', 'truth about', 'secret', 'secrets', 'hidden', 'revealed', 'exposed',
    'nobody tells you', 'no one tells you', 'what happened', "here's what happened",
    'i was wrong', 'you won\'t believe', 'shocking', 'surprising', 'until', 'then'
  ];

  const hasQuestion = t.includes('?');
  const hasColon = t.includes(':');
  const ellipsis = /\.\.\.|…/.test(t);

  let score = 45;
  if (hasQuestion) score += 20;
  if (hasColon) score += 6; // often sets up an open loop
  if (ellipsis) score += 8;

  const hits = countMatches(lower, phrases);
  score += Math.min(32, hits * 10);

  // If it looks like an ultra-literal how-to, curiosity is usually lower (but not zero)
  if (/^how\s+to\b/i.test(t) && !hasQuestion && hits === 0) score -= 12;

  score = clamp(score, 0, 100);

  const note = score >= 80
    ? 'Strong open loop — makes the viewer want the outcome'
    : score >= 65
      ? 'Some curiosity, but the mystery could be sharper'
      : score >= 50
        ? 'Weak curiosity hook — reads fairly complete'
        : 'Low curiosity — little mystery or tension';

  return { score, note };
}

function scoreShareability(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  // Heuristics: useful, funny/outrageous, debate-bait.
  const useful = [
    'how to', 'guide', 'tutorial', 'tips', 'tricks', 'mistakes', 'rules', 'checklist', 'framework'
  ];
  const outrageous = [
    'insane', 'crazy', 'wild', 'unbelievable', 'for 30 days', 'for 7 days', 'overnight', 'i tried', 'i spent'
  ];
  const debate = [
    'wrong', 'overrated', 'underrated', 'truth', 'actually', 'stop', 'never', 'unpopular'
  ];

  const usefulHits = countMatches(lower, useful);
  const outrageousHits = countMatches(lower, outrageous);
  const debateHits = countMatches(lower, debate);

  let score = 50;
  score += Math.min(20, usefulHits * 8);
  score += Math.min(18, outrageousHits * 6);
  score += Math.min(16, debateHits * 6);

  // Very niche proper-noun heavy titles can be less shareable to broad audiences
  const properAcronyms = (t.match(/\b[A-Z]{2,}\b/g) || []).length;
  if (properAcronyms >= 3) score -= 10;

  score = clamp(score, 0, 100);

  const note = score >= 80
    ? 'Feels highly shareable (useful, outrageous, or debate-worthy)'
    : score >= 65
      ? 'Moderately shareable — could be more conversational'
      : 'Low shareability — fewer “send this to a friend” cues';

  return { score, note };
}

function scoreEmotionalIntensity(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const emotions = {
    shock: ['shocking', 'insane', 'unbelievable', 'crazy', 'wild', 'jaw-dropping'],
    fear: ['warning', 'mistake', 'scam', 'avoid', 'danger', 'ruin', 'destroy'],
    anger: ['wrong', 'lie', 'lies', 'fraud', 'exposed', 'stop'],
    joy: ['amazing', 'incredible', 'best', 'perfect', 'love'],
    inspiration: ['quit', 'built', 'from nothing', 'changed my life', 'transformation']
  };

  const found = [];
  for (const [emo, words] of Object.entries(emotions)) {
    if (countMatches(lower, words) > 0) found.push(emo);
  }

  let score = 48;
  score += Math.min(42, found.length * 14);

  // Money / high numbers tend to add emotional punch (awe/greed)
  if (/(\$|£|€)\s*\d/.test(t) || /\b\d+\s*(?:k|m|b)\b/i.test(t)) score += 8;

  score = clamp(score, 0, 100);

  const note = score >= 80
    ? 'Strong emotional charge (high-arousal words present)'
    : score >= 65
      ? 'Some emotional pull'
      : 'Emotionally neutral — may not spark urgency';

  return { score, emotions: found, note };
}

function scoreSpecificity(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();
  const { nums, money } = extractNumbers(t);
  const timeframe = detectTimeframe(t);

  const hasVs = /\bvs\.?\b/i.test(t);
  const hasNamedThing = /\b([A-Z][a-z]+){1,}\b/.test(t); // rough proper-noun signal
  const hasConstraint = /\bwithout\b|\bon\s+a\s+budget\b|\bunder\s+\$?\d+\b/i.test(lower);

  let score = 42;
  if (nums.length) score += 22;
  if (money.length) score += 16;
  if (timeframe) score += 14;
  if (hasVs) score += 8;
  if (hasConstraint) score += 6;
  if (hasNamedThing) score += 6;

  score = clamp(score, 0, 100);

  const note = score >= 85
    ? 'Highly specific (numbers/timeframes/constraints increase credibility)'
    : score >= 70
      ? 'Good specificity, but could be tighter'
      : score >= 55
        ? 'Some specificity — add a concrete detail for trust'
        : 'Low specificity — feels generic';

  return { score, note, details: { numbers: nums, money, timeframe } };
}

function scoreContrarianFactor(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const contrarianPhrases = [
    'is wrong', 'everyone is wrong', 'stop doing', 'the truth', 'actually', 'unpopular', 'overrated',
    'you\'re doing it wrong', 'what they don\'t tell you'
  ];

  let score = 40;
  const hits = countMatches(lower, contrarianPhrases);
  score += Math.min(55, hits * 18);

  // Question-based contrarian prompts
  if (/^why\b/.test(lower) && /\bwrong\b/.test(lower)) score += 12;

  score = clamp(score, 0, 100);

  const note = score >= 80
    ? 'Strong contrarian hook (invites debate)'
    : score >= 60
      ? 'Some contrarian energy'
      : 'Not very contrarian — plays it safe';

  return { score, note };
}

function scoreStakes(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const stakesWords = [
    'quit', 'lost', 'ruined', 'broke', 'bankrupt', 'risk', 'bet', 'deadline', 'fails', 'failed',
    'deleted', 'destroyed', 'almost died', 'emergency', 'never again'
  ];

  const hasConsequenceStructure = /\b(if|or)\b[\s\S]{0,30}\b(then|i\s+will|we\s+will)\b/i.test(lower);
  const hasMoney = /(\$|£|€)\s*\d/.test(t);

  let score = 44;
  const hits = countMatches(lower, stakesWords);
  score += Math.min(40, hits * 10);
  if (hasConsequenceStructure) score += 22;
  if (hasMoney) score += 10;

  score = clamp(score, 0, 100);

  const note = score >= 80
    ? 'Clear stakes/consequences (risk makes it compelling)'
    : score >= 60
      ? 'Some stakes, but could be clearer'
      : 'Low stakes — doesn\'t feel consequential';

  return { score, note };
}

function probabilityBucket(score) {
  if (score >= 80) return 'high';
  if (score >= 60) return 'medium';
  return 'low';
}

function buildElementsAndMissing(title, factors) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();
  const viralElements = [];
  const missingElements = [];

  const { details } = factors.specificity || {};
  const hasNumber = Boolean(details?.numbers?.length || details?.money?.length || /\b\d+\b/.test(t));
  const hasTimeframe = Boolean(details?.timeframe);

  if (hasNumber) viralElements.push('specific_number');
  if (hasTimeframe) viralElements.push('timeframe');
  if (/(\$|£|€)\s*\d/.test(t)) viralElements.push('money_signal');
  if (/\bquit\b|\bleft\b|\bwalked away\b/i.test(t)) viralElements.push('life_decision');
  if (/\btruth\b|\bsecret\b|\brevealed\b|\bexposed\b|\bwhat happened\b/i.test(lower) || t.includes('?')) viralElements.push('curiosity_gap');
  if (/\bwrong\b|\boverrated\b|\bunpopular\b|\bstop\b/i.test(lower)) viralElements.push('contrarian');
  if (/\bvs\b/i.test(lower)) viralElements.push('comparison');

  if (!hasNumber) missingElements.push('Add one concrete number ($, %, or count) to boost credibility');
  if (!hasTimeframe && /^(i|we)\s+(tried|did|spent|used|learned|tested)\b/i.test(lower)) missingElements.push('Could add a timeframe (e.g., "for 7 days") to create urgency');
  if (factors.curiosityMultiplier?.score < 60) missingElements.push('Increase the open loop (hint at an outcome without fully explaining)');
  if (factors.stakes?.score < 60) missingElements.push('Raise perceived stakes (risk, consequence, or what you had to give up)');
  if (factors.patternMatch?.score < 60) missingElements.push('Consider reframing into a proven breakout structure (experiment, list, truth, or contrarian)');

  return {
    viralElements: Array.from(new Set(viralElements)),
    missingElements: Array.from(new Set(missingElements)).slice(0, 4)
  };
}

function predictViralPotential(title) {
  const cleanTitle = normalizeSpaces(title);
  if (!cleanTitle) {
    return {
      title: cleanTitle,
      viralScore: 0,
      viralProbability: 'low',
      factors: {
        patternMatch: { score: 0, pattern: null, note: 'Empty title' },
        curiosityMultiplier: { score: 0, note: 'Empty title' },
        shareability: { score: 0, note: 'Empty title' },
        emotionalIntensity: { score: 0, emotions: [], note: 'Empty title' },
        specificity: { score: 0, note: 'Empty title' },
        contrarianFactor: { score: 0, note: 'Empty title' },
        stakes: { score: 0, note: 'Empty title' }
      },
      viralElements: [],
      missingElements: ['Provide a non-empty title'],
      verdict: 'No prediction possible — title is empty.'
    };
  }

  const patternMatch = scorePatternMatch(cleanTitle);
  let curiosityMultiplier = scoreCuriosityMultiplier(cleanTitle);
  let shareability = scoreShareability(cleanTitle);
  let emotionalIntensity = scoreEmotionalIntensity(cleanTitle);
  const specificity = scoreSpecificity(cleanTitle);
  let contrarianFactor = scoreContrarianFactor(cleanTitle);
  let stakes = scoreStakes(cleanTitle);

  // Pattern synergies: some structures imply curiosity/shareability/stakes even without explicit words.
  // (Example: status-contrast life decisions are naturally discussion-worthy.)
  if (patternMatch.patternId === 'status_contrast_life_decision') {
    curiosityMultiplier = {
      ...curiosityMultiplier,
      score: clamp(Math.max(curiosityMultiplier.score + 18, 82)),
      note: 'Strong “why would they do that?” hook created by status contrast'
    };
    shareability = {
      ...shareability,
      score: clamp(Math.max(shareability.score + 22, 78)),
      note: 'Relatable life/career decision — strong conversation starter'
    };
    emotionalIntensity = { ...emotionalIntensity, score: clamp(Math.max(emotionalIntensity.score + 6, 72)) };
    stakes = {
      ...stakes,
      score: clamp(Math.max(stakes.score + 10, 88)),
      note: 'Major life/financial risk implied (high stakes)'
    };
    contrarianFactor = {
      ...contrarianFactor,
      score: clamp(Math.max(contrarianFactor.score + 28, 80)),
      note: 'Goes against conventional wisdom (status contrast reads as contrarian)'
    };
  }

  // Weighted aggregate (heuristic)
  const weights = {
    patternMatch: 0.22,
    curiosityMultiplier: 0.16,
    shareability: 0.14,
    emotionalIntensity: 0.14,
    specificity: 0.14,
    contrarianFactor: 0.10,
    stakes: 0.10
  };

  const raw =
    patternMatch.score * weights.patternMatch +
    curiosityMultiplier.score * weights.curiosityMultiplier +
    shareability.score * weights.shareability +
    emotionalIntensity.score * weights.emotionalIntensity +
    specificity.score * weights.specificity +
    contrarianFactor.score * weights.contrarianFactor +
    stakes.score * weights.stakes;

  const viralScore = clamp(Math.round(raw), 0, 100);
  const viralProbability = probabilityBucket(viralScore);

  const factors = {
    patternMatch: { score: patternMatch.score, pattern: patternMatch.pattern, note: patternMatch.note },
    curiosityMultiplier: { score: curiosityMultiplier.score, note: curiosityMultiplier.note },
    shareability: { score: shareability.score, note: shareability.note },
    emotionalIntensity: { score: emotionalIntensity.score, emotions: emotionalIntensity.emotions, note: emotionalIntensity.note },
    specificity: { score: specificity.score, note: specificity.note, details: specificity.details },
    contrarianFactor: { score: contrarianFactor.score, note: contrarianFactor.note },
    stakes: { score: stakes.score, note: stakes.note }
  };

  const { viralElements, missingElements } = buildElementsAndMissing(cleanTitle, factors);

  const verdict = (() => {
    if (viralScore >= 85) {
      return 'Strong viral potential — multiple high-performing signals are present (still not guaranteed).';
    }
    if (viralScore >= 70) {
      return 'Good viral potential — strong fundamentals, but one or two signals could be sharper.';
    }
    if (viralScore >= 55) {
      return 'Moderate viral potential — would benefit from a clearer hook, stakes, or specificity.';
    }
    return 'Low viral potential — likely needs a stronger structure, clearer stakes, or a sharper open loop.';
  })();

  return {
    title: cleanTitle,
    viralScore,
    viralProbability,
    factors,
    viralElements,
    missingElements,
    verdict
  };
}

module.exports = {
  predictViralPotential
};
