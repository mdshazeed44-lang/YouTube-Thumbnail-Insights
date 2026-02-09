/**
 * Title Scoring Engine
 * Shared scoring logic for YouTube Title Analyzer
 */

const DEFAULT_WEIGHTS = {
  length: 1.0,
  clarity: 1.0,
  emotion: 1.0,
  curiosity: 1.0,
  specificity: 1.0
};

/**
 * Count syllables in a word (approximation)
 */
function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 2) return 1;
  
  // Special cases
  const specialWords = {
    'the': 1, 'every': 2, 'different': 3, 'interesting': 4,
    'beautiful': 3, 'everything': 3, 'something': 2, 'anyone': 3,
    'really': 2, 'actually': 4, 'basically': 4, 'literally': 4
  };
  if (specialWords[word]) return specialWords[word];
  
  // Count vowel groups
  word = word.replace(/(?:[^laeiouy]|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

/**
 * Calculate Flesch Reading Ease score (adapted for short titles)
 */
function calculateReadability(title) {
  const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[^\w\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  const words = cleanTitle.split(' ').filter(w => w.length > 0);
  const wordCount = words.length;
  
  if (wordCount === 0) {
    return {
      fleschScore: 100,
      gradeLevel: 0,
      avgWordLength: 0,
      avgSyllables: 0,
      totalSyllables: 0,
      complexity: 'simple',
      scanability: 'excellent',
      advice: 'Add some words to your title'
    };
  }
  
  // Calculate metrics
  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const avgSyllables = totalSyllables / wordCount;
  const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / wordCount;
  
  // Count complex words (3+ syllables)
  const complexWords = words.filter(w => countSyllables(w) >= 3);
  const complexPct = (complexWords.length / wordCount) * 100;
  
  // Simplified Flesch for short text (titles don't have sentences)
  const fleschScore = Math.round(206.835 - 1.015 * wordCount - 84.6 * avgSyllables);
  const normalizedFlesch = Math.max(0, Math.min(100, fleschScore));
  
  // Approximate grade level
  const gradeLevel = Math.round(0.39 * wordCount + 11.8 * avgSyllables - 15.59);
  const normalizedGrade = Math.max(1, Math.min(16, gradeLevel));
  
  // Determine complexity category
  let complexity, scanability, advice;
  
  if (normalizedFlesch >= 80) {
    complexity = 'very-easy';
    scanability = 'excellent';
    advice = 'Very easy to scan — great for broad audiences';
  } else if (normalizedFlesch >= 60) {
    complexity = 'easy';
    scanability = 'good';
    advice = 'Easy to understand at a glance';
  } else if (normalizedFlesch >= 40) {
    complexity = 'moderate';
    scanability = 'fair';
    advice = 'Consider simplifying for faster comprehension';
  } else if (normalizedFlesch >= 20) {
    complexity = 'difficult';
    scanability = 'poor';
    advice = 'May lose viewers — use simpler words';
  } else {
    complexity = 'very-difficult';
    scanability = 'very-poor';
    advice = 'Too complex — simplify significantly';
  }
  
  // Check for specific issues
  const longWords = words.filter(w => w.length >= 10);
  const veryLongWords = words.filter(w => w.length >= 12);
  
  if (veryLongWords.length > 0) {
    advice = `"${veryLongWords[0]}" is very long — consider a shorter synonym`;
  } else if (avgWordLength > 7) {
    advice = 'Words are long on average — shorter words scan faster';
  } else if (complexPct > 40) {
    advice = 'Many complex words — simplify for faster scanning';
  }
  
  return {
    fleschScore: normalizedFlesch,
    gradeLevel: normalizedGrade,
    avgWordLength: Math.round(avgWordLength * 10) / 10,
    avgSyllables: Math.round(avgSyllables * 10) / 10,
    totalSyllables,
    complexWordCount: complexWords.length,
    complexity,
    scanability,
    advice,
    longWords: longWords.map(w => w.toLowerCase())
  };
}

/**
 * Calculate content freshness/longevity score
 */
function calculateFreshness(title) {
  const currentYear = new Date().getFullYear();
  const lowerTitle = title.toLowerCase();
  const cleanTitle = title.trim();
  
  // Time-sensitive indicators
  const timeSensitiveWords = {
    immediate: ['breaking', 'just now', 'live now', 'happening now', 'right now', 'leaked', 'first look', 'just announced', 'just dropped', 'just released'],
    veryShort: ['today', 'tonight', 'this morning', 'last night', 'yesterday', 'tomorrow', 'this week', 'next week', 'this weekend'],
    short: ['this month', 'this year', 'latest', 'new', 'finally', 'update', 'news', 'announcement', 'reaction', 'response'],
    medium: ['recent', 'current', 'modern']
  };
  
  // Evergreen indicators
  const evergreenWords = {
    strong: ['timeless', 'forever', 'always', 'never', 'fundamental', 'basics', 'beginner', 'complete guide', 'full guide', 'ultimate guide', 'everything you need'],
    moderate: ['how to', 'tutorial', 'guide', 'explained', 'for beginners', 'step by step', 'tips', 'tricks', 'hacks', 'mistakes', 'principles', 'rules']
  };
  
  // Event/seasonal references
  const eventWords = ['election', 'super bowl', 'superbowl', 'oscars', 'grammy', 'world cup', 'olympics', 'christmas', 'halloween', 'thanksgiving', 'black friday', 'cyber monday', 'new year', 'valentine', 'easter', 'summer', 'winter', 'spring', 'fall'];
  
  let freshnessPenalty = 0;
  let evergreenBonus = 0;
  const detectedElements = {
    timeSensitive: [],
    evergreen: [],
    events: [],
    yearRefs: []
  };
  
  // Check time-sensitive words
  for (const [urgency, words] of Object.entries(timeSensitiveWords)) {
    for (const word of words) {
      const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRegex = new RegExp(`\\b${escapedWord}\\b`, 'i');
      if (wordRegex.test(lowerTitle)) {
        const penalty = urgency === 'immediate' ? 40 : urgency === 'veryShort' ? 30 : urgency === 'short' ? 15 : 10;
        freshnessPenalty += penalty;
        detectedElements.timeSensitive.push({ word, urgency, penalty });
      }
    }
  }
  
  // Check for year references
  const yearMatch = cleanTitle.match(/\b(20\d{2})\b/g);
  if (yearMatch) {
    yearMatch.forEach(year => {
      const yearNum = parseInt(year);
      if (yearNum === currentYear) {
        freshnessPenalty += 15;
        detectedElements.yearRefs.push({ year, type: 'current', penalty: 15 });
      } else if (yearNum === currentYear - 1) {
        freshnessPenalty += 25;
        detectedElements.yearRefs.push({ year, type: 'lastYear', penalty: 25 });
      } else if (yearNum < currentYear - 1) {
        freshnessPenalty += 40;
        detectedElements.yearRefs.push({ year, type: 'outdated', penalty: 40 });
      } else if (yearNum === currentYear + 1) {
        freshnessPenalty += 10;
        detectedElements.yearRefs.push({ year, type: 'nextYear', penalty: 10 });
      }
    });
  }
  
  // Check event words
  for (const event of eventWords) {
    if (lowerTitle.includes(event)) {
      freshnessPenalty += 20;
      detectedElements.events.push(event);
    }
  }
  
  // Check evergreen words
  for (const [strength, words] of Object.entries(evergreenWords)) {
    for (const word of words) {
      if (lowerTitle.includes(word)) {
        const bonus = strength === 'strong' ? 15 : 8;
        evergreenBonus += bonus;
        detectedElements.evergreen.push({ word, bonus });
      }
    }
  }
  
  // Cap penalties and bonuses
  freshnessPenalty = Math.min(freshnessPenalty, 80);
  evergreenBonus = Math.min(evergreenBonus, 30);
  
  // Calculate longevity score
  const longevityScore = Math.max(0, Math.min(100, 70 - freshnessPenalty + evergreenBonus));
  
  // Determine category and shelf life
  let category, shelfLife, icon, advice, postingUrgency;
  
  if (longevityScore >= 80) {
    category = 'evergreen';
    shelfLife = '2+ years';
    icon = '🌲';
    advice = 'Timeless content — will perform well for years';
    postingUrgency = 'Post anytime';
  } else if (longevityScore >= 60) {
    category = 'long-lasting';
    shelfLife = '6-12 months';
    icon = '🌿';
    advice = 'Good longevity — may need a refresh in a year';
    postingUrgency = 'Post anytime';
  } else if (longevityScore >= 40) {
    category = 'seasonal';
    shelfLife = '1-6 months';
    icon = '🍂';
    advice = 'Time-sensitive elements may date this content';
    postingUrgency = 'Consider timing carefully';
  } else if (longevityScore >= 20) {
    category = 'time-sensitive';
    shelfLife = '1-4 weeks';
    icon = '⏰';
    advice = 'Will lose relevance quickly — post soon';
    postingUrgency = 'Post within days';
  } else {
    category = 'breaking';
    shelfLife = '1-7 days';
    icon = '🔥';
    advice = 'Highly time-sensitive — publish immediately';
    postingUrgency = 'Post NOW';
  }
  
  // Generate evergreen alternatives
  const alternatives = [];
  
  if (detectedElements.yearRefs.length > 0) {
    const yearlessTitle = cleanTitle.replace(/\s*[\[\(]?\s*20\d{2}\s*[\]\)]?\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (yearlessTitle !== cleanTitle) {
      alternatives.push({
        type: 'Remove year',
        title: yearlessTitle,
        benefit: 'Won\'t need yearly updates'
      });
    }
    alternatives.push({
      type: 'Use "Updated" instead',
      title: cleanTitle.replace(/20\d{2}/g, '[Updated]'),
      benefit: 'Implies freshness without dating'
    });
  }
  
  if (detectedElements.timeSensitive.some(t => ['today', 'yesterday', 'this week', 'now'].some(w => t.word.includes(w)))) {
    alternatives.push({
      type: 'Make timeless',
      title: cleanTitle
        .replace(/\b(today|yesterday|tomorrow|tonight)\b/gi, '')
        .replace(/\b(this week|next week|last week)\b/gi, '')
        .replace(/\b(right now|just now|happening now)\b/gi, '')
        .replace(/\s+/g, ' ').trim(),
      benefit: 'Removes time-specific language'
    });
  }
  
  if (detectedElements.timeSensitive.some(t => t.urgency === 'immediate')) {
    let analysisTitle = cleanTitle
      .replace(/\b(breaking|leaked|just announced|first look|just dropped|just released|happening now|live now|just now|right now)\b/gi, '')
      .replace(/\bjust\b/gi, '')
      .replace(/20\d{2}/g, '')
      .replace(/[:\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    if (analysisTitle.length >= 5) {
      analysisTitle = analysisTitle.charAt(0).toUpperCase() + analysisTitle.slice(1);
      alternatives.push({
        type: 'Analysis angle',
        title: `Why ${analysisTitle} Matters`,
        benefit: 'Analysis content stays relevant longer'
      });
    }
  }
  
  return {
    score: longevityScore,
    category,
    shelfLife,
    icon,
    advice,
    postingUrgency,
    detectedElements,
    freshnessPenalty,
    evergreenBonus,
    alternatives: alternatives.slice(0, 3),
    hasTimeElements: freshnessPenalty > 0,
    isEvergreen: longevityScore >= 60
  };
}

/**
 * Niche-specific title recommendations
 */
function getNicheRecommendations(niche, title) {
  if (!niche) return [];
  
  const recommendations = [];
  const lowerTitle = title.toLowerCase();
  
  const nichePatterns = {
    gaming: {
      good: ['gameplay', 'lets play', 'walkthrough', 'reaction', 'tips', 'guide', 'review'],
      formats: ['Try: "[Game] - [Hook] | [Context]"', 'Gaming titles work well with challenge formats'],
      warnings: []
    },
    tech: {
      good: ['review', 'vs', 'comparison', 'guide', 'setup', 'unboxing', 'best'],
      formats: ['Try: "[Product] Review - [Opinion] After [Time]"', 'Tech loves "X vs Y" comparisons'],
      warnings: ['Avoid overly technical jargon in titles']
    },
    education: {
      good: ['how to', 'explained', 'learn', 'tutorial', 'guide', 'why', 'what'],
      formats: ['Try: "[Topic] Explained in [Time]"', 'Education thrives on "Why [X]?" hooks'],
      warnings: []
    },
    entertainment: {
      good: ['reaction', 'challenge', 'prank', 'funny', 'crazy', 'insane'],
      formats: ['Try: "I [Did X] For [Time] - Here\'s What Happened"', 'Entertainment needs strong emotional hooks'],
      warnings: []
    },
    howto: {
      good: ['how to', 'diy', 'tutorial', 'tips', 'hacks', 'mistakes', 'beginner'],
      formats: ['Try: "How To [X] (Complete Guide [Year])"', 'How-to titles should promise clear outcomes'],
      warnings: ['Be specific about what viewers will learn']
    },
    fitness: {
      good: ['workout', 'diet', 'transformation', 'results', 'challenge', 'day', 'week'],
      formats: ['Try: "[X] Day [Challenge] - My Results"', 'Fitness loves transformation stories'],
      warnings: []
    },
    finance: {
      good: ['money', 'invest', 'passive income', 'rich', 'millionaire', 'budget', 'save'],
      formats: ['Try: "How I [Made/Saved] $[Amount] [Timeframe]"', 'Finance needs specific numbers'],
      warnings: ['Avoid unrealistic claims']
    }
  };

  const nicheData = nichePatterns[niche];
  if (!nicheData) return [];

  const usesNicheWords = nicheData.good.some(word => lowerTitle.includes(word));
  
  if (!usesNicheWords && nicheData.good.length > 0) {
    recommendations.push(`For ${niche}: consider using words like "${nicheData.good.slice(0, 3).join('", "')}"`);
  }

  if (nicheData.formats.length > 0) {
    recommendations.push(nicheData.formats[Math.floor(Math.random() * nicheData.formats.length)]);
  }

  recommendations.push(...nicheData.warnings);

  return recommendations;
}

/**
 * Main title scoring function
 */
function scoreTitle(title, niche = null, weights = DEFAULT_WEIGHTS) {
  const scores = {
    length: 0,
    clarity: 0,
    emotion: 0,
    curiosity: 0,
    specificity: 0
  };
  
  const suggestions = [];
  const breakdown = [];
  const warnings = [];
  
  const cleanTitle = title.trim();
  const words = cleanTitle.split(/\s+/);
  const wordCount = words.length;
  
  // Check for common mistakes
  if (cleanTitle.toLowerCase() === cleanTitle) {
    warnings.push('Title is all lowercase - consider proper capitalization');
  }
  if (cleanTitle.toUpperCase() === cleanTitle && cleanTitle.length > 10) {
    warnings.push('All caps titles can seem spammy');
  }
  if (/\.{3,}/.test(cleanTitle)) {
    warnings.push('Multiple periods (...) can seem unprofessional');
  }
  
  // 1. Length Score
  const len = cleanTitle.length;
  if (len >= 40 && len <= 60) {
    scores.length = 20;
    breakdown.push({ factor: 'Length', score: 20, note: `Perfect length (${len} chars)` });
  } else if (len >= 30 && len <= 70) {
    scores.length = 15;
    breakdown.push({ factor: 'Length', score: 15, note: `Good length (${len} chars)` });
  } else if (len < 30) {
    scores.length = 8;
    breakdown.push({ factor: 'Length', score: 8, note: `Too short (${len} chars)` });
    suggestions.push('Consider making your title longer (40-60 chars is optimal)');
  } else {
    scores.length = 10;
    breakdown.push({ factor: 'Length', score: 10, note: `Slightly long (${len} chars)` });
    suggestions.push('Title may get truncated in search results');
  }
  
  // 2. Clarity Score
  let clarityScore = 15;
  
  const capsWords = (cleanTitle.match(/\b[A-Z]{3,}\b/g) || []).length;
  if (capsWords > 2) {
    clarityScore -= 5;
    suggestions.push('Reduce ALL CAPS usage - it can look spammy');
  }
  
  const specialChars = (cleanTitle.match(/[!?]{2,}/g) || []).length;
  if (specialChars > 0) {
    clarityScore -= 3;
    suggestions.push('Avoid multiple punctuation marks (!! or ??)');
  }
  
  if (/^[A-Z]/.test(cleanTitle)) {
    clarityScore += 2;
  }
  
  scores.clarity = Math.max(0, Math.min(20, clarityScore));
  breakdown.push({ factor: 'Clarity', score: scores.clarity, note: 'Readability and professionalism' });
  
  // 3. Emotion Score
  let emotionScore = 0;
  const powerWords = [
    'amazing', 'incredible', 'unbelievable', 'shocking', 'insane', 'epic',
    'ultimate', 'best', 'worst', 'perfect', 'crazy', 'mind-blowing',
    'secret', 'hidden', 'revealed', 'exposed', 'truth', 'real',
    'finally', 'breaking', 'exclusive', 'first', 'last', 'only'
  ];
  
  const lowerTitle = cleanTitle.toLowerCase();
  const foundPowerWords = powerWords.filter(w => lowerTitle.includes(w));
  
  emotionScore += Math.min(10, foundPowerWords.length * 5);
  
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = cleanTitle.match(emojiRegex) || [];
  if (emojis.length === 1 || emojis.length === 2) {
    emotionScore += 5;
    breakdown.push({ factor: 'Emojis', score: 5, note: 'Good emoji usage' });
  } else if (emojis.length > 2) {
    emotionScore += 2;
    suggestions.push('Consider using fewer emojis (1-2 is optimal)');
  }
  
  scores.emotion = Math.min(20, emotionScore);
  if (foundPowerWords.length > 0) {
    breakdown.push({ factor: 'Power Words', score: Math.min(10, foundPowerWords.length * 5), note: `Found: ${foundPowerWords.join(', ')}` });
  } else {
    suggestions.push('Add a power word (amazing, secret, ultimate, etc.)');
  }
  
  // 4. Curiosity Score
  let curiosityScore = 0;
  
  if (cleanTitle.includes('?')) {
    curiosityScore += 8;
    breakdown.push({ factor: 'Question', score: 8, note: 'Creates curiosity' });
  }
  
  if (/^(how|why|what|when|where|who)\b/i.test(cleanTitle)) {
    curiosityScore += 7;
    breakdown.push({ factor: 'Curiosity Hook', score: 7, note: 'Strong opening' });
  }
  
  if (/\b\d+\b/.test(cleanTitle)) {
    curiosityScore += 5;
    breakdown.push({ factor: 'Number', score: 5, note: 'Numbers attract attention' });
  } else {
    suggestions.push('Consider adding a number (e.g., "5 Ways to..." or "in 2024")');
  }
  
  if (/[\[\(]/.test(cleanTitle)) {
    curiosityScore += 3;
    breakdown.push({ factor: 'Brackets', score: 3, note: 'Adds context' });
  }
  
  scores.curiosity = Math.min(20, curiosityScore);
  
  // 5. Specificity Score
  let specificityScore = 0;
  
  if (/20\d{2}/.test(cleanTitle)) {
    specificityScore += 5;
    breakdown.push({ factor: 'Year', score: 5, note: 'Shows freshness' });
  }
  
  const specificNumbers = cleanTitle.match(/\b\d+\b/g) || [];
  if (specificNumbers.length > 0) {
    specificityScore += 3;
  }
  
  if (/\b(minutes?|hours?|days?|weeks?|seconds?)\b/i.test(cleanTitle)) {
    specificityScore += 4;
    breakdown.push({ factor: 'Time Reference', score: 4, note: 'Sets expectations' });
  }
  
  if (cleanTitle.includes(':')) {
    specificityScore += 3;
    breakdown.push({ factor: 'Colon', score: 3, note: 'Topic + detail structure' });
  }
  
  if (wordCount >= 5 && wordCount <= 10) {
    specificityScore += 5;
  }
  
  scores.specificity = Math.min(20, specificityScore);
  
  // Pattern matching bonus
  let patternBonus = 0;
  const matchedPatterns = [];
  
  const viralPatterns = [
    { name: 'I tried X for Y days', regex: /\bi\s+tried\s+.+\s+for\s+\d+\s+days?\b/i, bonus: 3 },
    { name: 'What happens when', regex: /\bwhat\s+happens\s+(when|if)\b/i, bonus: 2 },
    { name: 'The truth about', regex: /\bthe\s+(real\s+)?truth\s+about\b/i, bonus: 2 },
    { name: 'X vs Y', regex: /\b\w+\s+vs\.?\s+\w+\b/i, bonus: 2 },
    { name: 'Number + list', regex: /\b\d+\s+(things?|ways?|tips?|tricks?|reasons?)\b/i, bonus: 2 },
    { name: 'How I made/got', regex: /\bhow\s+i\s+(made|got|earned|built|grew)\b/i, bonus: 2 },
    { name: 'Nobody talks about', regex: /\b(nobody|no\s+one)\s+(talks|knows)\s+about\b/i, bonus: 3 },
    { name: 'Challenge format', regex: /\b(challenge|experiment|test)\b/i, bonus: 1 }
  ];

  viralPatterns.forEach(p => {
    if (p.regex.test(title)) {
      patternBonus += p.bonus;
      matchedPatterns.push(p.name);
    }
  });

  if (matchedPatterns.length > 0) {
    breakdown.push({ 
      factor: 'Viral Pattern', 
      score: Math.min(5, patternBonus), 
      note: `Matches: ${matchedPatterns.join(', ')}` 
    });
  }

  const emergingPatterns = ['Question hook', 'What happens when', 'I tried X for Y days'];
  const usesEmerging = matchedPatterns.some(p => emergingPatterns.includes(p));
  
  if (usesEmerging) {
    patternBonus += 2;
    breakdown.push({ factor: 'Trending Format', score: 2, note: 'Uses currently hot pattern' });
  }

  // Calculate weighted total
  const weightedScores = {
    length: scores.length * (weights.length || 1),
    clarity: scores.clarity * (weights.clarity || 1),
    emotion: scores.emotion * (weights.emotion || 1),
    curiosity: scores.curiosity * (weights.curiosity || 1),
    specificity: scores.specificity * (weights.specificity || 1)
  };
  
  const rawTotal = Object.values(weightedScores).reduce((a, b) => a + b, 0) + Math.min(5, patternBonus);
  
  const weightSum = Object.values(weights).reduce((a, b) => a + (b || 1), 0);
  const maxPossible = (weightSum * 20) + 5;
  const total = Math.round((rawTotal / maxPossible) * 100);
  
  // Grade
  let grade;
  if (total >= 85) grade = 'A+';
  else if (total >= 75) grade = 'A';
  else if (total >= 65) grade = 'B+';
  else if (total >= 55) grade = 'B';
  else if (total >= 45) grade = 'C+';
  else if (total >= 35) grade = 'C';
  else grade = 'D';

  const nicheRecs = getNicheRecommendations(niche, cleanTitle);

  return {
    title: cleanTitle,
    score: Math.min(total, 100),
    maxScore: 100,
    grade,
    scores,
    weightedScores,
    weights,
    breakdown,
    suggestions: [...suggestions.slice(0, 3), ...nicheRecs.slice(0, 2)],
    warnings: warnings.slice(0, 3),
    matchedPatterns,
    nicheRecommendations: nicheRecs,
    meta: {
      charCount: cleanTitle.length,
      wordCount,
      hasEmoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle),
      hasNumber: /\d/.test(cleanTitle),
      hasQuestion: cleanTitle.includes('?'),
      hasBrackets: /[\[\(]/.test(cleanTitle)
    },
    readability: calculateReadability(cleanTitle),
    freshness: calculateFreshness(cleanTitle)
  };
}

module.exports = {
  scoreTitle,
  calculateReadability,
  calculateFreshness,
  getNicheRecommendations,
  countSyllables,
  DEFAULT_WEIGHTS
};
