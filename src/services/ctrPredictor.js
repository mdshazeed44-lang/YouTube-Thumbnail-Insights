// src/services/ctrPredictor.js
// Simple CTR predictor used by the /api/ctr-predict endpoint.
// Intentionally heuristic (no false precision) — returns a range + confidence.

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const round1 = (n) => Math.round(n * 10) / 10;

const NICHE_BASELINES = {
  general: { id: 'general', name: 'General', baseline: 4.0 },
  gaming: { id: 'gaming', name: 'Gaming', baseline: 5.2 },
  tech: { id: 'tech', name: 'Technology', baseline: 3.8 },
  finance: { id: 'finance', name: 'Finance', baseline: 3.0 },
  education: { id: 'education', name: 'Education', baseline: 3.2 },
  entertainment: { id: 'entertainment', name: 'Entertainment', baseline: 4.5 },
  fitness: { id: 'fitness', name: 'Fitness & Health', baseline: 3.6 },
  beauty: { id: 'beauty', name: 'Beauty & Fashion', baseline: 4.0 },
  food: { id: 'food', name: 'Food & Cooking', baseline: 3.8 }
};

const POWER_WORDS = [
  'secret', 'secrets', 'revealed', 'truth', 'real', 'nobody', 'no one', "don't",
  'avoid', 'stop', 'mistake', 'mistakes', 'best', 'worst', 'ultimate', 'easy',
  'simple', 'fast', 'quick', 'new', 'free', 'proven', 'guaranteed',
  'surprising', 'shocking', 'insane', 'crazy', 'unbelievable', 'incredible',
  'mindblowing', 'mind-blowing'
];

const EMOTION_WORDS = [
  'amazing', 'incredible', 'shocking', 'insane', 'crazy', 'unbelievable',
  'terrifying', 'hilarious', 'heartbreaking', 'wild', 'mindblowing', 'mind-blowing'
];

function normalizeThumbnailScore(thumbnailScore) {
  if (thumbnailScore === undefined || thumbnailScore === null) return null;
  if (typeof thumbnailScore !== 'number' || Number.isNaN(thumbnailScore)) return null;

  // Accept 0-10 or 0-100. If > 10, treat as percent.
  const score10 = thumbnailScore > 10 ? thumbnailScore / 10 : thumbnailScore;
  return clamp(score10, 0, 10);
}

function getNicheBaseline(niche) {
  if (!niche || typeof niche !== 'string') return NICHE_BASELINES.general;
  const key = niche.trim().toLowerCase();
  return NICHE_BASELINES[key] || NICHE_BASELINES.general;
}

function includesAny(haystackLower, phrases) {
  return phrases.some((p) => haystackLower.includes(p));
}

function analyzeTitleSignals(title) {
  const t = String(title);
  const lower = t.toLowerCase();
  const charCount = t.length;

  const wordCount = t.trim().split(/\s+/).filter(Boolean).length;

  const hasQuestion = /\?$/.test(t.trim()) || /^(why|what|how|when|where|who|can|do|does|is|are|should|would|could|will)\b/i.test(t.trim());
  const hasNumber = /\b\d+\b/.test(t) || /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(t);
  const hasPowerWords = includesAny(lower, POWER_WORDS);
  const hasEmotion = includesAny(lower, EMOTION_WORDS) || /[!]{2,}/.test(t);

  const optimalLength = charCount >= 45 && charCount <= 65;
  const tooShort = charCount < 25;
  const tooLong = charCount > 75;

  const letters = t.match(/[a-zA-Z]/g) || [];
  const caps = t.match(/[A-Z]/g) || [];
  const excessiveCaps = letters.length >= 8 && (caps.length / Math.max(letters.length, 1)) > 0.6;

  const positives = [];
  const negatives = [];

  if (hasQuestion) positives.push('Uses a question/curiosity hook');
  if (hasNumber) positives.push('Includes a number (lists & specificity)');
  if (hasPowerWords) positives.push('Contains power words (curiosity/authority)');
  if (hasEmotion) positives.push('Has emotional intensity');
  if (optimalLength) positives.push('Good title length for mobile + desktop');

  if (tooShort) negatives.push('Very short title (low context / specificity)');
  if (tooLong) negatives.push('Very long title (may truncate)');
  if (excessiveCaps) negatives.push('Excessive caps (can reduce trust)');

  const signals = {
    charCount,
    wordCount,
    hasQuestion,
    hasNumber,
    hasPowerWords,
    hasEmotion,
    optimalLength,
    tooShort,
    tooLong,
    excessiveCaps
  };

  return { signals, positives, negatives };
}

function buildSuggestions({ signals, thumbnailScore10 }) {
  const suggestions = [];

  if (!signals.hasNumber) suggestions.push('Add a specific number (e.g. “7 tips”, “3 mistakes”) to increase clarity.');
  if (!signals.hasQuestion) suggestions.push('Try framing as a question (“Why…?”, “How…?”, “Is… worth it?”) to create curiosity.');
  if (!signals.hasPowerWords) suggestions.push('Consider adding a power phrase (e.g. “the truth about…”, “what nobody tells you…”, “revealed”).');
  if (!signals.optimalLength && signals.tooShort) suggestions.push('Add a few more specific words (45–65 chars tends to perform well).');
  if (!signals.optimalLength && signals.tooLong) suggestions.push('Trim to avoid truncation; keep the core promise in the first ~55 characters.');
  if (signals.excessiveCaps) suggestions.push('Reduce ALL CAPS; use 1–2 emphasized words at most.');

  if (thumbnailScore10 !== null && thumbnailScore10 < 5) {
    suggestions.push('Thumbnail score is low — consider higher contrast, a single focal subject, and fewer words.');
  }

  return suggestions.slice(0, 5);
}

/**
 * Predict CTR for a title.
 * @param {Object} input
 * @param {string} input.title
 * @param {string=} input.niche
 * @param {number=} input.thumbnailScore
 * @returns {{ predictedCtr: {low:number,mid:number,high:number}, confidence:number, factors:{positive:string[],negative:string[]}, suggestions:string[] }}
 */
function predictCtr(input) {
  const title = input && typeof input.title === 'string' ? input.title.trim() : '';
  if (!title) throw new Error('title is required');

  const nicheData = getNicheBaseline(input.niche);
  const thumbnailScore10 = normalizeThumbnailScore(input.thumbnailScore);

  const { signals, positives, negatives } = analyzeTitleSignals(title);

  // Base is niche baseline. Then apply simple boosts/penalties.
  let mid = nicheData.baseline;

  if (signals.hasQuestion) mid += 0.7;
  if (signals.hasNumber) mid += 0.5;
  if (signals.hasPowerWords) mid += 0.6;
  if (signals.hasEmotion) mid += 0.4;
  if (signals.optimalLength) mid += 0.3;

  if (signals.tooShort) mid -= 0.4;
  if (signals.tooLong) mid -= 0.5;
  if (signals.excessiveCaps) mid -= 0.4;

  if (thumbnailScore10 !== null) {
    // Centered at 5/10. Range roughly +/-1.25.
    const thumbAdj = (thumbnailScore10 - 5) * 0.25;
    mid += thumbAdj;

    if (thumbAdj > 0.1) positives.push(`Strong thumbnail (score ${round1(thumbnailScore10)}/10)`);
    if (thumbAdj < -0.1) negatives.push(`Weak thumbnail (score ${round1(thumbnailScore10)}/10)`);
  }

  mid = clamp(mid, 1.0, 15.0);

  const matchedSignals = [
    signals.hasQuestion,
    signals.hasNumber,
    signals.hasPowerWords,
    signals.hasEmotion,
    signals.optimalLength
  ].filter(Boolean).length;

  // Range width shrinks as we see more strong signals.
  const width = clamp(1.8 - matchedSignals * 0.2, 0.8, 1.8);
  const low = clamp(mid - width, 1.0, 15.0);
  const high = clamp(mid + width, 1.0, 15.0);

  // Confidence: more signals + thumbnail info => higher.
  let confidence = 40 + matchedSignals * 10 - negatives.length * 5;
  if (thumbnailScore10 !== null) confidence += 10;
  confidence = clamp(Math.round(confidence), 0, 100);

  const suggestions = buildSuggestions({ signals, thumbnailScore10 });

  return {
    predictedCtr: {
      low: round1(low),
      mid: round1(mid),
      high: round1(high)
    },
    confidence,
    factors: {
      positive: positives,
      negative: negatives
    },
    suggestions
  };
}

function getSupportedNiches() {
  return Object.values(NICHE_BASELINES).map(({ id, name, baseline }) => ({ id, name, baseline }));
}

module.exports = { predictCtr, getSupportedNiches, NICHE_BASELINES };
