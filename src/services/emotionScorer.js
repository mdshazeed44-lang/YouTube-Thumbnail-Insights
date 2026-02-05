// src/services/emotionScorer.js
// Heuristic emotion + sentiment scorer for YouTube titles.
// Intentionally lightweight: keyword + punctuation signals (no ML).

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function normalizeTitle(title) {
  return String(title || '').replace(/\s+/g, ' ').trim();
}

function toLower(title) {
  return normalizeTitle(title).toLowerCase();
}

function countMatches(lower, patterns) {
  // patterns are either strings (phrases) or regexes.
  let count = 0;
  for (const p of patterns) {
    if (!p) continue;
    if (p instanceof RegExp) {
      const m = lower.match(p);
      if (m) count += m.length;
    } else {
      const phrase = String(p).toLowerCase();
      if (!phrase) continue;
      // count occurrences (including overlaps is not needed here)
      let idx = 0;
      while (true) {
        idx = lower.indexOf(phrase, idx);
        if (idx === -1) break;
        count += 1;
        idx += phrase.length;
      }
    }
  }
  return count;
}

// Keyword lists: keep short and high-signal.
const EMOTION_PATTERNS = {
  curiosity: [
    /\bwhy\b/g,
    /\bwhat\b/g,
    /\bhow\b/g,
    /\bwhen\b/g,
    /\bwhere\b/g,
    /\bwho\b/g,
    /\bsecret\b/g,
    /\bsecrets\b/g,
    /\btruth\b/g,
    /\brevealed\b/g,
    /\bexposed\b/g,
    /\bno one tells you\b/g,
    /\bnobody tells you\b/g,
    /\byou won't believe\b/g,
    /\bthe real reason\b/g
  ],
  excitement: [
    /\bamazing\b/g,
    /\binsane\b/g,
    /\bcrazy\b/g,
    /\bunbelievable\b/g,
    /\bincredible\b/g,
    /\bmindblowing\b/g,
    /\bmind-blowing\b/g,
    /\bepic\b/g,
    /\bgame[- ]?changer\b/g,
    /\bmust\s*see\b/g,
    /\bviral\b/g
  ],
  urgency: [
    /\bnow\b/g,
    /\btoday\b/g,
    /\bright now\b/g,
    /\bbefore it's too late\b/g,
    /\blast chance\b/g,
    /\blimited\b/g,
    /\bdeadline\b/g,
    /\b24\s*hours?\b/g,
    /\burgent\b/g
  ],
  fear: [
    /\bwarning\b/g,
    /\bdanger\b/g,
    /\bdangerous\b/g,
    /\bscary\b/g,
    /\bterrifying\b/g,
    /\bdon't\b/g,
    /\bdo not\b/g,
    /\bstop\b/g,
    /\bavoid\b/g,
    /\bmistake\b/g,
    /\bmistakes\b/g,
    /\bruining\b/g,
    /\bdestroy\b/g
  ],
  joy: [
    /\bhappy\b/g,
    /\bjoy\b/g,
    /\bfavorite\b/g,
    /\blove\b/g,
    /\bfun\b/g,
    /\bhilarious\b/g,
    /\bbest\b/g,
    /\bwinning\b/g,
    /\bawesome\b/g
  ],
  surprise: [
    /\bshocking\b/g,
    /\bshock\b/g,
    /\bplot twist\b/g,
    /\bi didn't expect\b/g,
    /\bnever saw\b/g,
    /\bout of nowhere\b/g,
    /\bwait for it\b/g
  ]
};

const SENTIMENT_PATTERNS = {
  positive: [
    /\bamazing\b/g,
    /\bgreat\b/g,
    /\bbest\b/g,
    /\bwin\b/g,
    /\bwinning\b/g,
    /\blove\b/g,
    /\bawesome\b/g,
    /\bincredible\b/g,
    /\bperfect\b/g,
    /\bsuccess\b/g
  ],
  negative: [
    /\bworst\b/g,
    /\bavoid\b/g,
    /\bmistake\b/g,
    /\bmistakes\b/g,
    /\bfail\b/g,
    /\bfailure\b/g,
    /\bscam\b/g,
    /\bterrible\b/g,
    /\bdanger\b/g,
    /\bdangerous\b/g
  ]
};

function punctuationBoost(title) {
  const t = normalizeTitle(title);
  const exclaim = (t.match(/!/g) || []).length;
  const question = (t.match(/\?/g) || []).length;
  // mild boosts; keep bounded
  return clamp(exclaim * 8 + question * 6, 0, 20);
}

function capsBoost(title) {
  // Boost for 1-3 emphasized ALLCAPS words, penalize extreme caps.
  const t = normalizeTitle(title);
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;

  const allCapsWords = words.filter((w) => /^[A-Z]{2,}$/.test(w.replace(/[^A-Z]/g, '')));
  if (allCapsWords.length === 0) return 0;
  if (allCapsWords.length <= 3) return 6;
  return -6;
}

function scoreFromHits(hits, perHit) {
  return clamp(hits * perHit, 0, 100);
}

function dominantEmotionFromScores(scores) {
  let best = { k: 'neutral', v: 0 };
  for (const [k, v] of Object.entries(scores)) {
    if (v > best.v) best = { k, v };
  }
  return best;
}

function buildSuggestions({ title, scores, sentiment, overallScore }) {
  const suggestions = [];
  const t = normalizeTitle(title);

  if (!t.endsWith('?') && scores.curiosity < 40) {
    suggestions.push('Try a curiosity hook: make it a question or tease a “secret/truth/reason”.');
  }

  if (scores.urgency < 35 && overallScore < 70) {
    suggestions.push('Add urgency carefully: “today”, “before it’s too late”, or a clear timeframe (e.g. “in 24 hours”).');
  }

  if (scores.surprise < 35 && overallScore < 70) {
    suggestions.push('Add a surprise angle: “shocking”, “I didn’t expect…”, or a twist in the promise (without clickbaiting).');
  }

  if (sentiment === 'neutral' && overallScore < 60) {
    suggestions.push('Consider stronger emotional language (one high-signal adjective) to increase pull.');
  }

  // Encourage balance: fear/urgency too high can feel spammy.
  if (scores.urgency > 80) suggestions.push('Urgency is very strong — consider softening to avoid feeling spammy.');
  if (scores.fear > 80) suggestions.push('Fear is very strong — consider pairing with a clear solution or benefit.');

  return suggestions.slice(0, 5);
}

/**
 * Score emotional pull and sentiment for a YouTube title.
 * @param {string} title
 * @returns {{ overallScore:number, sentiment:'positive'|'negative'|'neutral', emotions:{curiosity:number, excitement:number, urgency:number, fear:number, joy:number}, dominantEmotion:string, suggestions:string[] }}
 */
function scoreEmotionTitle(title) {
  const t = normalizeTitle(title);
  const lower = t.toLowerCase();

  // Emotion hits
  const hits = {};
  for (const [k, patterns] of Object.entries(EMOTION_PATTERNS)) {
    hits[k] = countMatches(lower, patterns);
  }

  // Base scores per emotion
  const curiosity = scoreFromHits(hits.curiosity, 22) + (/[?]$/.test(t) ? 10 : 0);
  const excitement = scoreFromHits(hits.excitement, 25) + (t.includes('!') ? 8 : 0);
  const urgency = scoreFromHits(hits.urgency, 32) + (/\bnow\b/.test(lower) ? 18 : 0) + (/\btoday\b/.test(lower) ? 10 : 0);
  const fear = scoreFromHits(hits.fear, 24);
  const joy = scoreFromHits(hits.joy, 22);
  const surprise = scoreFromHits(hits.surprise, 28);

  const punctuation = punctuationBoost(t);
  const caps = capsBoost(t);

  const rawScores = {
    curiosity: clamp(curiosity, 0, 100),
    excitement: clamp(excitement, 0, 100),
    urgency: clamp(urgency, 0, 100),
    fear: clamp(fear, 0, 100),
    joy: clamp(joy, 0, 100),
    surprise: clamp(surprise, 0, 100)
  };

  // Sentiment
  const posHits = countMatches(lower, SENTIMENT_PATTERNS.positive);
  const negHits = countMatches(lower, SENTIMENT_PATTERNS.negative);

  let sentiment = 'neutral';
  if (posHits - negHits >= 2) sentiment = 'positive';
  else if (negHits - posHits >= 2) sentiment = 'negative';
  else if (posHits >= 1 && negHits === 0) sentiment = 'positive';
  else if (negHits >= 1 && posHits === 0) sentiment = 'negative';

  // Overall score: mean of top emotions + intensity signals.
  const emotionVals = Object.values(rawScores);
  const sorted = [...emotionVals].sort((a, b) => b - a);
  const top3Avg = (sorted[0] + sorted[1] + sorted[2]) / 3;

  // Small sentiment modifier.
  const sentimentMod = sentiment === 'positive' ? 4 : sentiment === 'negative' ? 2 : 0;

  // Titles that are too long/short lose a bit (weak clarity often weak pull).
  const len = t.length;
  const lengthPenalty = len < 20 ? 8 : len > 80 ? 8 : 0;

  const overallScore = clamp(Math.round(top3Avg + punctuation + caps + sentimentMod - lengthPenalty), 0, 100);

  const dominant = dominantEmotionFromScores(rawScores);
  const suggestions = buildSuggestions({
    title: t,
    scores: rawScores,
    sentiment,
    overallScore
  });

  return {
    overallScore,
    sentiment,
    emotions: {
      curiosity: rawScores.curiosity,
      excitement: rawScores.excitement,
      urgency: rawScores.urgency,
      fear: rawScores.fear,
      joy: rawScores.joy
    },
    dominantEmotion: dominant.k,
    suggestions
  };
}

module.exports = {
  scoreEmotionTitle,
  // exported for tests / future tuning
  _internals: {
    EMOTION_PATTERNS,
    SENTIMENT_PATTERNS,
    countMatches,
    punctuationBoost,
    capsBoost,
    normalizeTitle,
    clamp
  }
};
