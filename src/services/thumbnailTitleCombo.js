// src/services/thumbnailTitleCombo.js
// Lightweight heuristic analyzer for title + thumbnail keyword synergy.

const DEFAULT_STOPWORDS = new Set([
  'a','an','and','are','as','at','be','but','by','for','from','had','has','have','he','her','hers','him','his','how','i','if','in','into','is','it','its','just','me','my','of','on','or','our','out','she','so','than','that','the','their','them','then','there','these','they','this','those','to','too','up','us','was','we','were','what','when','where','which','who','why','will','with','you','your'
]);

function clamp(n, min, max) {
  if (typeof n !== 'number' || Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeSpaces(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function tokenize(text) {
  return normalizeSpaces(text)
    .toLowerCase()
    .replace(/["'`“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function contentTokens(text) {
  return tokenize(text).filter((t) => !DEFAULT_STOPWORDS.has(t));
}

const EMOTION_RE = /\b(shocking|insane|crazy|wild|unbelievable|amazing|incredible|terrifying|scary|worst|best|secret|finally|warning|danger)\b/i;
const URGENCY_RE = /\b(now|today|must|dont\s*'?t\s+miss|before\s+it\s+ends|urgent)\b/i;
const CURIOSITY_RE = /\b(why|what\s+happens|the\s+truth|nobody\s+tells\s+you|you\s+won\s*'?t\s+believe|hidden|secret|revealed|exposed)\b/i;
const PROMISE_RE = /\b(how\s+to|guide|tutorial|tips|tricks|hack|hacks|steps|strategy|strategies|mistake|mistakes|avoid|fix|build|make|get|grow|increase|improve|learn)\b/i;

const VAGUE_RE = /\b(this|that|thing|stuff|everything|something)\b/i;
const CONTRAST_CUE_RE = /\b(vs\.?|versus|but|instead|not|without|before|after)\b/i;

function scoreTitleSignals(title) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();

  const hasEmotion = EMOTION_RE.test(lower) || URGENCY_RE.test(lower) || /!/.test(t);
  const hasCuriosity = CURIOSITY_RE.test(lower) || /\?/.test(t) || /\bthis\b/i.test(t);
  const hasPromise = PROMISE_RE.test(lower) || /\d+/.test(t);

  const emotionalHooks = clamp((hasEmotion ? 1 : 0) + (URGENCY_RE.test(lower) ? 0.3 : 0) + (/!/.test(t) ? 0.2 : 0), 0, 1);
  const curiosityGaps = clamp((hasCuriosity ? 1 : 0) + (/\?/.test(t) ? 0.2 : 0) + (CURIOSITY_RE.test(lower) ? 0.4 : 0), 0, 1);
  const promisesMade = clamp((hasPromise ? 1 : 0) + (/\d+/.test(t) ? 0.2 : 0) + (PROMISE_RE.test(lower) ? 0.3 : 0), 0, 1);

  return {
    emotionalHooks: +emotionalHooks.toFixed(2),
    curiosityGaps: +curiosityGaps.toFixed(2),
    promisesMade: +promisesMade.toFixed(2)
  };
}

function scoreClarity(title) {
  const t = normalizeSpaces(title);
  const len = t.length;
  const tokens = contentTokens(t);

  // Prefer concise and specific titles.
  let score = 70;

  // Length heuristics (YouTube titles often truncate past ~60-70 chars on mobile)
  if (len < 18) score -= 15;
  else if (len > 85) score -= 20;
  else if (len > 70) score -= 10;

  if (tokens.length < 3) score -= 20;

  // Penalize vague words unless there's still specificity.
  if (VAGUE_RE.test(t) && tokens.length < 6) score -= 15;

  // Some structure improves clarity.
  if (/:/.test(t) || /\b(how\s+to|guide|tips?)\b/i.test(t)) score += 5;

  return clamp(Math.round(score), 0, 100);
}

function scoreCuriosity(title, signals) {
  const t = normalizeSpaces(title);
  const lower = t.toLowerCase();
  let score = 40;

  score += Math.round((signals.curiosityGaps || 0) * 40);
  if (/\?/.test(t)) score += 10;
  if (CURIOSITY_RE.test(lower)) score += 10;

  // Too explicit can reduce curiosity
  if (/\b(everything|complete|full)\b/i.test(t) && !/\d/.test(t)) score -= 5;

  return clamp(score, 0, 100);
}

function scoreClickWorthiness(title, signals) {
  const t = normalizeSpaces(title);
  let score = 45;

  score += Math.round((signals.emotionalHooks || 0) * 20);
  score += Math.round((signals.promisesMade || 0) * 25);
  score += Math.round((signals.curiosityGaps || 0) * 20);

  // Penalize low-information clickbait patterns
  if (/\b(you\s+won\s*'?t\s+believe|shocking)\b/i.test(t) && contentTokens(t).length < 6) score -= 12;

  // Penalize ALL CAPS (can look spammy)
  const words = t.split(/\s+/).filter(Boolean);
  const hasAllCaps = words.some((w) => {
    const cleaned = String(w).replace(/[^A-Za-z]/g, '');
    return cleaned.length >= 4 && cleaned === cleaned.toUpperCase();
  });
  if (hasAllCaps) score -= 8;

  return clamp(score, 0, 100);
}

function normalizeKeyword(k) {
  return normalizeSpaces(k)
    .toLowerCase()
    .replace(/["'`“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
}

function analyzeSynergy(title, thumbnailKeywords) {
  const titleTokens = new Set(contentTokens(title));

  const keywords = Array.isArray(thumbnailKeywords)
    ? thumbnailKeywords.map(normalizeKeyword).filter(Boolean)
    : [];

  const kwTokens = new Set(
    keywords
      .flatMap((k) => k.split(/\s+/))
      .filter(Boolean)
      .filter((t) => !DEFAULT_STOPWORDS.has(t))
  );

  const shared = [];
  for (const t of titleTokens) {
    if (kwTokens.has(t)) shared.push(t);
  }

  const denom = Math.max(1, Math.min(titleTokens.size, kwTokens.size));
  const overlapRatio = shared.length / denom;

  const hasContrastCue = CONTRAST_CUE_RE.test(String(title || '').toLowerCase())
    || keywords.some((k) => CONTRAST_CUE_RE.test(k));

  let synergy = 'mismatched';
  if (shared.length >= 2 || overlapRatio >= 0.4) synergy = 'aligned';
  else if (hasContrastCue && (shared.length >= 1 || overlapRatio >= 0.15)) synergy = 'contrasting';
  else if (hasContrastCue && overlapRatio < 0.15) synergy = 'contrasting';

  let synergyScore = 35;
  if (synergy === 'aligned') synergyScore = 85;
  if (synergy === 'contrasting') synergyScore = 70;

  // If no keywords were provided, treat synergy as unknown-ish but don't tank score.
  if (!keywords.length) {
    synergy = 'aligned';
    synergyScore = 65;
  }

  return {
    synergy,
    synergyScore,
    sharedKeywords: shared.slice(0, 10),
    overlapRatio: +overlapRatio.toFixed(2)
  };
}

function buildSuggestions({ title, signals, breakdown, synergyInfo, thumbnailKeywords }) {
  const suggestions = [];

  if ((breakdown.clarity || 0) < 60) {
    suggestions.push('Increase clarity: add the specific topic/object and the outcome (what changes for the viewer).');
  }

  if ((breakdown.curiosity || 0) < 55) {
    suggestions.push('Add a curiosity gap: imply a surprising result, a mistake, or a "why" without giving away the full answer.');
  }

  if ((breakdown.clickWorthiness || 0) < 60) {
    suggestions.push('Boost click-worthiness: add a stronger promise (benefit, number, timeframe, or clear before/after).');
  }

  if (signals && (signals.emotionalHooks || 0) < 0.6) {
    suggestions.push('Add an emotional hook: use stakes (risk/reward), urgency, or a strong opinion (best/worst) — without going vague.');
  }

  if (signals && (signals.promisesMade || 0) < 0.6 && !/\d/.test(String(title || ''))) {
    suggestions.push('Consider adding specificity with a number (e.g., steps, days, $ amount) to make the promise tangible.');
  }

  if (Array.isArray(thumbnailKeywords) && thumbnailKeywords.length && synergyInfo.synergy === 'mismatched') {
    suggestions.push('Improve title-thumbnail synergy: make sure the thumbnail shows (or names) the same key subject as the title.');
    suggestions.push('If you want contrast, reflect it in the title with cues like "vs", "before/after", or "I tried X so you don\'t have to".');
  }

  if (Array.isArray(thumbnailKeywords) && thumbnailKeywords.length && synergyInfo.synergy === 'aligned' && synergyInfo.sharedKeywords.length === 0) {
    suggestions.push('Your keywords look aligned conceptually, but consider repeating 1 key word from the thumbnail inside the title (or vice versa) for instant recognition.');
  }

  // Keep output tight
  return Array.from(new Set(suggestions)).slice(0, 8);
}

function analyzeThumbnailTitleCombo(input) {
  const title = input && typeof input.title === 'string' ? input.title.trim() : '';
  const thumbnailKeywords = input && Array.isArray(input.thumbnailKeywords) ? input.thumbnailKeywords : [];

  if (!title) {
    const err = new Error('title is required');
    err.statusCode = 400;
    throw err;
  }

  const signals = scoreTitleSignals(title);

  const clarity = scoreClarity(title);
  const curiosity = scoreCuriosity(title, signals);
  const clickWorthiness = scoreClickWorthiness(title, signals);

  const synergyInfo = analyzeSynergy(title, thumbnailKeywords);

  const breakdown = {
    clarity,
    curiosity,
    clickWorthiness,
    titleThumbnailSynergy: clamp(Math.round(synergyInfo.synergyScore), 0, 100),
    titleSignals: signals
  };

  const score = clamp(
    Math.round((breakdown.clarity + breakdown.curiosity + breakdown.clickWorthiness + breakdown.titleThumbnailSynergy) / 4),
    0,
    100
  );

  const suggestions = buildSuggestions({
    title,
    signals,
    breakdown,
    synergyInfo,
    thumbnailKeywords
  });

  return {
    score,
    breakdown,
    suggestions,
    synergy: synergyInfo.synergy
  };
}

module.exports = {
  analyzeThumbnailTitleCombo
};
