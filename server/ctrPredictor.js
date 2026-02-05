/**
 * CTR (Click-Through Rate) Predictor
 * 
 * Predicts expected CTR based on title characteristics using research-backed
 * pattern analysis. Returns confidence intervals rather than false precision.
 */

// Base CTR: YouTube platform average
const BASE_CTR = 3.5;

// CTR boost factors based on research
const CTR_FACTORS = {
  question: {
    label: 'Question Format',
    boost: 0.8,
    description: 'Questions create curiosity and invite engagement',
    patterns: [
      /\?$/,
      /^(why|what|how|when|where|who|which|can|do|does|is|are|should|would|could|will)\b/i
    ]
  },
  numbersLists: {
    label: 'Numbers/Lists',
    boost: 0.5,
    description: 'Numbers promise concrete, scannable content',
    patterns: [
      /\b\d+\s*(ways|tips|tricks|steps|things|reasons|mistakes|ideas|hacks|secrets|facts|rules|signs|lessons|habits|methods)/i,
      /^(top\s*)?\d+\b/i,
      /\bno\.?\s*\d+/i
    ]
  },
  curiosityGap: {
    label: 'Curiosity Gap',
    boost: 1.2,
    description: 'Creates information gap that viewers want to close',
    patterns: [
      /\b(why|what|how)\s+(i|we|they|nobody|everyone|most people)\b/i,
      /\bthe\s+truth\s+about\b/i,
      /\bwhat\s+(happened|nobody|no one|they don'?t)\b/i,
      /\bhere'?s?\s+(what|why|how)\b/i,
      /\b(secret|hidden|unknown|untold)\b/i,
      /\byou\s+won'?t\s+believe\b/i,
      /\bthis\s+is\s+(why|what|how)\b/i,
      /\bwhat\s+they'?re?\s+not\s+telling\b/i,
      /\bfinally\s+revealed\b/i,
      /\bthe\s+real\s+reason\b/i,
      /\bi\s+discovered\b/i,
      /\bthe\s+problem\s+with\b/i
    ]
  },
  emotionalTriggers: {
    label: 'Emotional Triggers',
    boost: 0.6,
    description: 'Emotional words increase engagement and sharing',
    patterns: [
      /\b(amazing|incredible|insane|shocking|terrifying|hilarious|heartbreaking|devastating|mind-?blow(ing|n))\b/i,
      /\b(unbelievable|crazy|epic|brutal|jaw-?dropping|life-?changing|game-?changing)\b/i,
      /\b(emotional|touching|inspiring|disturbing|creepy|scary|horrifying)\b/i,
      /\b(best|worst|ultimate|perfect|horrible|terrible|awful)\b/i,
      /[!]{2,}/,
      /🔥|😱|💀|😭|🤯|😍|❤️|💔/u
    ]
  },
  brackets: {
    label: 'Brackets/Tags',
    boost: 0.4,
    description: 'Brackets add extra info and pattern recognition',
    patterns: [
      /\[(revealed|shocking|must see|watch now|exclusive|breaking|update|new|official|reaction|explained|full|complete|honest|real)\]/i,
      /\([^)]*\)$/,
      /\[[^\]]+\]/
    ]
  },
  optimalLength: {
    label: 'Optimal Length',
    boost: 0.3,
    description: 'Titles 45-60 characters perform best across devices',
    check: (title) => {
      const len = title.length;
      return len >= 45 && len <= 60;
    }
  },
  personalization: {
    label: 'Personalization',
    boost: 0.5,
    description: '"You" and "Your" create personal connection',
    patterns: [
      /\byou(r|'re|'ll|'ve)?\b/i,
      /\bfor\s+you\b/i,
      /\bi\s+(tried|tested|made|built|spent|quit|found|discovered)\b/i,
      /\bmy\s+/i
    ]
  }
};

// Additional penalty factors
const CTR_PENALTIES = {
  tooLong: {
    label: 'Title Too Long',
    penalty: -0.5,
    description: 'Titles over 70 characters often truncate',
    check: (title) => title.length > 70
  },
  tooShort: {
    label: 'Title Too Short',
    penalty: -0.3,
    description: 'Very short titles lack context and specificity',
    check: (title) => title.length < 25
  },
  allCaps: {
    label: 'Excessive Caps',
    penalty: -0.4,
    description: 'ALL CAPS appears spammy and reduces trust',
    check: (title) => {
      const letters = title.match(/[a-zA-Z]/g) || [];
      const caps = title.match(/[A-Z]/g) || [];
      return letters.length > 5 && caps.length / letters.length > 0.6;
    }
  },
  clickbaitCTA: {
    label: 'CTA in Title',
    penalty: -0.3,
    description: 'Subscribe/like requests in titles reduce CTR',
    check: (title) => /\b(subscribe|like and subscribe|smash that|click here|watch till end)\b/i.test(title)
  }
};

// Niche-specific CTR baselines (different niches have different average CTRs)
const NICHE_BASELINES = {
  tech: { base: 3.8, name: 'Technology' },
  gaming: { base: 5.2, name: 'Gaming' },
  entertainment: { base: 4.5, name: 'Entertainment' },
  education: { base: 3.2, name: 'Education' },
  howto: { base: 4.0, name: 'How-To & DIY' },
  finance: { base: 3.0, name: 'Finance' },
  lifestyle: { base: 3.5, name: 'Lifestyle' },
  news: { base: 4.8, name: 'News & Politics' },
  music: { base: 3.0, name: 'Music' },
  sports: { base: 4.2, name: 'Sports' },
  beauty: { base: 4.0, name: 'Beauty & Fashion' },
  food: { base: 3.8, name: 'Food & Cooking' },
  travel: { base: 3.5, name: 'Travel' },
  fitness: { base: 3.6, name: 'Fitness & Health' },
  default: { base: BASE_CTR, name: 'General' }
};

/**
 * Check if a factor's patterns match the title
 */
function checkFactorMatch(title, factor) {
  // Handle custom check functions
  if (factor.check && typeof factor.check === 'function') {
    return factor.check(title);
  }
  
  // Handle pattern arrays
  if (factor.patterns && Array.isArray(factor.patterns)) {
    return factor.patterns.some(pattern => pattern.test(title));
  }
  
  return false;
}

/**
 * Predict CTR for a given title
 * 
 * @param {string} title - The YouTube title to analyze
 * @param {Object} options - Optional configuration
 * @param {string} options.niche - Content niche for baseline adjustment
 * @returns {Object} CTR prediction with factors and suggestions
 */
function predictCTR(title, options = {}) {
  if (!title || typeof title !== 'string') {
    throw new Error('Title must be a non-empty string');
  }
  
  const { niche = 'default' } = options;
  
  // Get niche-specific baseline
  const nicheData = NICHE_BASELINES[niche.toLowerCase()] || NICHE_BASELINES.default;
  const baseCTR = nicheData.base;
  
  // Track contributing factors
  const factors = [];
  let totalBoost = 0;
  let totalPenalty = 0;
  
  // Check each CTR factor
  for (const [key, factor] of Object.entries(CTR_FACTORS)) {
    const matched = checkFactorMatch(title, factor);
    
    factors.push({
      id: key,
      label: factor.label,
      matched,
      boost: matched ? factor.boost : 0,
      description: factor.description,
      impact: matched ? 'positive' : 'neutral'
    });
    
    if (matched) {
      totalBoost += factor.boost;
    }
  }
  
  // Check penalties
  const penalties = [];
  for (const [key, penalty] of Object.entries(CTR_PENALTIES)) {
    const triggered = penalty.check(title);
    
    if (triggered) {
      penalties.push({
        id: key,
        label: penalty.label,
        penalty: penalty.penalty,
        description: penalty.description
      });
      totalPenalty += Math.abs(penalty.penalty);
    }
  }
  
  // Calculate predicted CTR
  const rawCTR = baseCTR + totalBoost - totalPenalty;
  const predictedCTR = Math.max(1.0, Math.min(15.0, rawCTR));
  
  // Calculate confidence interval (wider with fewer factors)
  const factorsMatched = factors.filter(f => f.matched).length;
  const confidenceWidth = Math.max(0.8, 1.5 - (factorsMatched * 0.1));
  
  const ctrLow = Math.max(1.0, predictedCTR - confidenceWidth);
  const ctrHigh = Math.min(15.0, predictedCTR + confidenceWidth);
  
  // Determine confidence level
  let confidence = 'low';
  if (factorsMatched >= 4) confidence = 'high';
  else if (factorsMatched >= 2) confidence = 'medium';
  
  // Generate improvement suggestions
  const suggestions = generateSuggestions(title, factors, penalties);
  
  // Calculate potential CTR with improvements
  const potentialBoost = suggestions.reduce((sum, s) => sum + (s.potentialBoost || 0), 0);
  const potentialCTR = Math.min(15.0, predictedCTR + potentialBoost);
  
  // Determine rating
  const rating = getRating(predictedCTR);
  
  return {
    title,
    predictedCTR: {
      low: round(ctrLow, 1),
      mid: round(predictedCTR, 1),
      high: round(ctrHigh, 1)
    },
    confidence,
    rating,
    niche: {
      detected: nicheData.name,
      baseline: nicheData.base
    },
    factors: factors.map(f => ({
      ...f,
      boost: round(f.boost, 2)
    })),
    penalties,
    suggestions,
    potential: {
      ctr: round(potentialCTR, 1),
      improvement: round(potentialCTR - predictedCTR, 1)
    },
    meta: {
      titleLength: title.length,
      wordCount: title.split(/\s+/).filter(w => w).length,
      factorsMatched,
      totalBoost: round(totalBoost, 2),
      totalPenalty: round(totalPenalty, 2)
    },
    benchmarks: {
      youtube_average: '3-5%',
      good: '5-7%',
      excellent: '7-10%',
      viral: '10%+'
    }
  };
}

/**
 * Generate actionable suggestions based on missing factors
 */
function generateSuggestions(title, factors, penalties) {
  const suggestions = [];
  
  // High-impact missing factors first
  const missedFactors = factors.filter(f => !f.matched);
  
  // Curiosity gap is highest impact
  const curiosityFactor = missedFactors.find(f => f.id === 'curiosityGap');
  if (curiosityFactor) {
    suggestions.push({
      priority: 'high',
      category: 'curiosityGap',
      text: 'Add a curiosity gap: "Why X", "The Truth About", "What I Discovered"',
      potentialBoost: 1.2,
      examples: [
        'The Truth About [topic]',
        'Why Nobody Talks About [topic]',
        'What They Don\'t Tell You About [topic]'
      ]
    });
  }
  
  // Questions
  const questionFactor = missedFactors.find(f => f.id === 'question');
  if (questionFactor && !title.includes('?')) {
    suggestions.push({
      priority: 'high',
      category: 'question',
      text: 'Consider framing as a question to drive curiosity',
      potentialBoost: 0.8,
      examples: [
        'Is [topic] Worth It?',
        'Why Does [topic] Work?',
        'What Happens When [action]?'
      ]
    });
  }
  
  // Emotional triggers
  const emotionFactor = missedFactors.find(f => f.id === 'emotionalTriggers');
  if (emotionFactor) {
    suggestions.push({
      priority: 'medium',
      category: 'emotionalTriggers',
      text: 'Add emotional intensity: amazing, shocking, incredible, worst',
      potentialBoost: 0.6,
      examples: [
        'The SHOCKING Truth...',
        'This Is INCREDIBLE...',
        'The WORST Mistake...'
      ]
    });
  }
  
  // Numbers/lists
  const numbersFactor = missedFactors.find(f => f.id === 'numbersLists');
  if (numbersFactor) {
    suggestions.push({
      priority: 'medium',
      category: 'numbersLists',
      text: 'Add specific numbers: "7 Tips", "5 Mistakes", "$1000"',
      potentialBoost: 0.5,
      examples: [
        '7 [topic] Tips That Actually Work',
        '5 [topic] Mistakes Beginners Make',
        'I Spent $X on [topic]'
      ]
    });
  }
  
  // Personalization
  const personalFactor = missedFactors.find(f => f.id === 'personalization');
  if (personalFactor) {
    suggestions.push({
      priority: 'medium',
      category: 'personalization',
      text: 'Add personalization with "You/Your" or "I/My"',
      potentialBoost: 0.5,
      examples: [
        'How You Can [benefit]',
        'What I Learned From [topic]',
        'Your [topic] Is Wrong'
      ]
    });
  }
  
  // Brackets
  const bracketsFactor = missedFactors.find(f => f.id === 'brackets');
  if (bracketsFactor && suggestions.length < 4) {
    suggestions.push({
      priority: 'low',
      category: 'brackets',
      text: 'Add clarifying brackets: [REVEALED], [2024], (Results)',
      potentialBoost: 0.4,
      examples: [
        '[MUST SEE]',
        '[REVEALED]',
        '(Not What You Think)'
      ]
    });
  }
  
  // Length optimization
  const lengthFactor = missedFactors.find(f => f.id === 'optimalLength');
  if (lengthFactor) {
    const len = title.length;
    if (len < 45) {
      suggestions.push({
        priority: 'low',
        category: 'length',
        text: `Title is ${len} chars. Expand to 45-60 for optimal CTR`,
        potentialBoost: 0.3
      });
    } else if (len > 60) {
      suggestions.push({
        priority: 'medium',
        category: 'length',
        text: `Title is ${len} chars. Trim to 45-60 to prevent truncation`,
        potentialBoost: 0.3
      });
    }
  }
  
  // Address penalties
  for (const penalty of penalties) {
    if (penalty.id === 'allCaps') {
      suggestions.push({
        priority: 'high',
        category: 'formatting',
        text: 'Reduce caps usage - use 1-2 CAPS words for emphasis only',
        potentialBoost: 0.4
      });
    }
    if (penalty.id === 'clickbaitCTA') {
      suggestions.push({
        priority: 'high',
        category: 'formatting',
        text: 'Remove CTA from title - save "subscribe" for the video itself',
        potentialBoost: 0.3
      });
    }
  }
  
  // Sort by potential boost and limit
  suggestions.sort((a, b) => (b.potentialBoost || 0) - (a.potentialBoost || 0));
  return suggestions.slice(0, 5);
}

/**
 * Get rating label based on predicted CTR
 */
function getRating(ctr) {
  if (ctr >= 10) return { label: 'Viral Potential', tier: 'viral', emoji: '🔥' };
  if (ctr >= 7) return { label: 'Excellent', tier: 'excellent', emoji: '✨' };
  if (ctr >= 5) return { label: 'Good', tier: 'good', emoji: '👍' };
  if (ctr >= 3.5) return { label: 'Average', tier: 'average', emoji: '📊' };
  return { label: 'Below Average', tier: 'below', emoji: '⚠️' };
}

/**
 * Round a number to specified decimal places
 */
function round(num, decimals) {
  return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

/**
 * Get list of supported niches
 */
function getSupportedNiches() {
  return Object.entries(NICHE_BASELINES)
    .filter(([key]) => key !== 'default')
    .map(([key, data]) => ({
      id: key,
      name: data.name,
      baseline: data.base
    }));
}

module.exports = {
  predictCTR,
  getSupportedNiches,
  CTR_FACTORS,
  CTR_PENALTIES,
  NICHE_BASELINES,
  BASE_CTR
};
