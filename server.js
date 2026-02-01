require('dotenv').config({ path: '.env.local' });

const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3847;

// YouTube API config
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Cache for API responses (reduce API calls)
const cache = {
  trending: {},
  categories: null,
  lastCategoryFetch: 0
};
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

// ============================================
// API QUOTA TRACKING
// ============================================
const QUOTA_FILE = path.join(__dirname, 'data', 'api-quota.json');
const DAILY_QUOTA_LIMIT = 10000;

// YouTube Data API v3 quota costs
const QUOTA_COSTS = {
  'videos.list': 1,
  'search.list': 100,
  'channels.list': 1,
  'playlistItems.list': 1,
  'videoCategories.list': 1
};

let quotaData = {
  date: new Date().toISOString().split('T')[0],
  used: 0,
  calls: {},
  history: []
};

function loadQuotaData() {
  try {
    if (fs.existsSync(QUOTA_FILE)) {
      const data = JSON.parse(fs.readFileSync(QUOTA_FILE, 'utf8'));
      const today = new Date().toISOString().split('T')[0];
      
      // Reset if new day
      if (data.date !== today) {
        // Save yesterday's usage to history
        if (data.date && data.used > 0) {
          data.history = data.history || [];
          data.history.unshift({ date: data.date, used: data.used });
          data.history = data.history.slice(0, 30); // Keep 30 days
        }
        data.date = today;
        data.used = 0;
        data.calls = {};
      }
      quotaData = data;
    }
  } catch (e) {
    console.error('Failed to load quota data:', e);
  }
}

function saveQuotaData() {
  try {
    const dir = path.dirname(QUOTA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(QUOTA_FILE, JSON.stringify(quotaData, null, 2));
  } catch (e) {
    console.error('Failed to save quota data:', e);
  }
}

function trackQuota(operation) {
  const today = new Date().toISOString().split('T')[0];
  
  // Reset if new day
  if (quotaData.date !== today) {
    if (quotaData.date && quotaData.used > 0) {
      quotaData.history = quotaData.history || [];
      quotaData.history.unshift({ date: quotaData.date, used: quotaData.used });
      quotaData.history = quotaData.history.slice(0, 30);
    }
    quotaData.date = today;
    quotaData.used = 0;
    quotaData.calls = {};
  }
  
  const cost = QUOTA_COSTS[operation] || 1;
  quotaData.used += cost;
  quotaData.calls[operation] = (quotaData.calls[operation] || 0) + 1;
  quotaData.lastCall = new Date().toISOString();
  
  saveQuotaData();
  
  return {
    operation,
    cost,
    totalUsed: quotaData.used,
    remaining: DAILY_QUOTA_LIMIT - quotaData.used
  };
}

function getQuotaStatus() {
  const today = new Date().toISOString().split('T')[0];
  if (quotaData.date !== today) {
    // New day, reset
    if (quotaData.date && quotaData.used > 0) {
      quotaData.history = quotaData.history || [];
      quotaData.history.unshift({ date: quotaData.date, used: quotaData.used });
      quotaData.history = quotaData.history.slice(0, 30);
    }
    quotaData.date = today;
    quotaData.used = 0;
    quotaData.calls = {};
    saveQuotaData();
  }
  
  return {
    date: quotaData.date,
    used: quotaData.used,
    limit: DAILY_QUOTA_LIMIT,
    remaining: DAILY_QUOTA_LIMIT - quotaData.used,
    percentUsed: Math.round((quotaData.used / DAILY_QUOTA_LIMIT) * 100),
    calls: quotaData.calls,
    lastCall: quotaData.lastCall,
    history: (quotaData.history || []).slice(0, 7)
  };
}

// Initialize quota tracking
loadQuotaData();

// ============================================
// DAILY TITLE CHALLENGE
// ============================================

// Challenge topics with niches, difficulty, and constraints
const challengeTopics = [
  // Tech
  { topic: 'smartphone review', niche: 'tech', difficulty: 'easy', hint: 'Focus on what makes this phone stand out' },
  { topic: 'laptop comparison', niche: 'tech', difficulty: 'medium', hint: 'Viewers want a clear winner' },
  { topic: 'AI tools for productivity', niche: 'tech', difficulty: 'medium', hint: 'Specificity sells - mention numbers or names' },
  { topic: 'budget tech gadgets', niche: 'tech', difficulty: 'easy', hint: 'Price points grab attention' },
  { topic: 'smart home setup', niche: 'tech', difficulty: 'medium', hint: 'Transformation hooks work well' },
  // Gaming
  { topic: 'game review', niche: 'gaming', difficulty: 'easy', hint: 'Hot takes get clicks' },
  { topic: 'speedrun attempt', niche: 'gaming', difficulty: 'hard', hint: 'Build tension with time or failure stakes' },
  { topic: 'gaming setup tour', niche: 'gaming', difficulty: 'easy', hint: 'Price totals and rare items intrigue viewers' },
  { topic: 'multiplayer challenge', niche: 'gaming', difficulty: 'medium', hint: 'Stakes and consequences hook viewers' },
  { topic: 'hidden game secrets', niche: 'gaming', difficulty: 'medium', hint: 'Mystery and exclusivity work well' },
  // Education
  { topic: 'study tips for students', niche: 'education', difficulty: 'easy', hint: 'Promise specific results or time savings' },
  { topic: 'learn a new skill', niche: 'education', difficulty: 'medium', hint: 'Time-based promises are compelling' },
  { topic: 'history explained', niche: 'education', difficulty: 'medium', hint: 'Connect past to present' },
  { topic: 'science experiment', niche: 'education', difficulty: 'hard', hint: 'Unexpected results drive curiosity' },
  { topic: 'language learning tips', niche: 'education', difficulty: 'medium', hint: 'Fluency timelines attract clicks' },
  // Finance
  { topic: 'saving money hacks', niche: 'finance', difficulty: 'easy', hint: 'Specific dollar amounts grab attention' },
  { topic: 'investing for beginners', niche: 'finance', difficulty: 'medium', hint: 'Address fears and simplify complexity' },
  { topic: 'side hustle ideas', niche: 'finance', difficulty: 'easy', hint: 'Income numbers and low barriers work' },
  { topic: 'financial mistakes', niche: 'finance', difficulty: 'medium', hint: 'Warning hooks are powerful' },
  { topic: 'passive income streams', niche: 'finance', difficulty: 'hard', hint: 'Be specific about amounts and effort' },
  // Lifestyle
  { topic: 'morning routine', niche: 'lifestyle', difficulty: 'easy', hint: 'Productivity and time hooks work' },
  { topic: 'minimalist living', niche: 'lifestyle', difficulty: 'medium', hint: 'Transformation before/after appeals' },
  { topic: 'travel vlog', niche: 'lifestyle', difficulty: 'medium', hint: 'Unique experiences beat generic locations' },
  { topic: 'cooking recipe', niche: 'lifestyle', difficulty: 'easy', hint: 'Time, ingredients, or results hook viewers' },
  { topic: 'fitness transformation', niche: 'lifestyle', difficulty: 'hard', hint: 'Time periods and measurable results win' },
  // Entertainment
  { topic: 'movie review', niche: 'entertainment', difficulty: 'easy', hint: 'Hot takes and controversy get clicks' },
  { topic: 'celebrity news', niche: 'entertainment', difficulty: 'medium', hint: 'Timeliness and exclusivity matter' },
  { topic: 'reaction video', niche: 'entertainment', difficulty: 'easy', hint: 'Promise genuine emotion' },
  { topic: 'ranking things', niche: 'entertainment', difficulty: 'medium', hint: 'Controversial rankings drive engagement' },
  { topic: 'conspiracy theories', niche: 'entertainment', difficulty: 'hard', hint: 'Balance intrigue with credibility signals' },
  // DIY/Crafts
  { topic: 'home improvement', niche: 'diy', difficulty: 'medium', hint: 'Budget and time constraints hook viewers' },
  { topic: 'upcycling project', niche: 'diy', difficulty: 'medium', hint: 'Transformation reveals are satisfying' },
  { topic: 'organizing tips', niche: 'diy', difficulty: 'easy', hint: 'Before/after and quick wins appeal' },
  { topic: 'car modification', niche: 'diy', difficulty: 'hard', hint: 'Cost and uniqueness drive interest' },
  { topic: 'furniture restoration', niche: 'diy', difficulty: 'medium', hint: 'Value increase numbers hook viewers' },
  // Health
  { topic: 'workout routine', niche: 'health', difficulty: 'easy', hint: 'Duration and results promises work' },
  { topic: 'diet review', niche: 'health', difficulty: 'medium', hint: 'Personal experience beats generic advice' },
  { topic: 'mental health tips', niche: 'health', difficulty: 'medium', hint: 'Authentic vulnerability resonates' },
  { topic: 'sleep improvement', niche: 'health', difficulty: 'easy', hint: 'Quick fixes and science hooks work' },
  { topic: 'supplement review', niche: 'health', difficulty: 'hard', hint: 'Honesty and measured claims build trust' },
  // Creative
  { topic: 'art tutorial', niche: 'creative', difficulty: 'medium', hint: 'Skill level and end result matter' },
  { topic: 'music production', niche: 'creative', difficulty: 'hard', hint: 'Genre-specific hooks target your audience' },
  { topic: 'photography tips', niche: 'creative', difficulty: 'medium', hint: 'Equipment or technique focus both work' },
  { topic: 'writing advice', niche: 'creative', difficulty: 'medium', hint: 'Specific problems resonate more' },
  { topic: 'content creation tips', niche: 'creative', difficulty: 'easy', hint: 'Meta content about YouTube does well' },
];

// Challenge constraints that add variety
const challengeConstraints = [
  { type: 'length', constraint: 'under 40 characters', description: 'Keep it punchy - under 40 chars' },
  { type: 'length', constraint: 'exactly 50-60 characters', description: 'Hit the sweet spot: 50-60 chars' },
  { type: 'element', constraint: 'must include a number', description: 'Include a specific number' },
  { type: 'element', constraint: 'must be a question', description: 'Make it a question' },
  { type: 'element', constraint: 'must include an emoji', description: 'Use at least one emoji' },
  { type: 'element', constraint: 'no emojis allowed', description: 'No emojis - words only' },
  { type: 'style', constraint: 'how-to format', description: 'Use "How to..." format' },
  { type: 'style', constraint: 'listicle format', description: 'Use a list format (X Things/Ways/Tips)' },
  { type: 'style', constraint: 'controversy style', description: 'Make it controversial or bold' },
  { type: 'style', constraint: 'story hook', description: 'Start with a story hook (I tried/I spent/etc.)' },
  { type: 'audience', constraint: 'beginner focus', description: 'Target complete beginners' },
  { type: 'audience', constraint: 'expert focus', description: 'Target experts/advanced viewers' },
];

// Generate deterministic daily challenge based on date
function getDailyChallenge(dateStr = null) {
  const today = dateStr || new Date().toISOString().split('T')[0];
  
  // Create seed from date string
  let seed = 0;
  for (let i = 0; i < today.length; i++) {
    seed = ((seed << 5) - seed) + today.charCodeAt(i);
    seed = seed & seed; // Convert to 32-bit integer
  }
  seed = Math.abs(seed);
  
  // Pseudo-random number generator with seed
  const random = (max) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed % max;
  };
  
  // Select topic
  const topicIndex = random(challengeTopics.length);
  const topic = challengeTopics[topicIndex];
  
  // Select constraint (50% chance of having one)
  let constraint = null;
  if (random(100) < 50) {
    const constraintIndex = random(challengeConstraints.length);
    constraint = challengeConstraints[constraintIndex];
  }
  
  // Calculate target score based on difficulty
  const targetScores = {
    easy: 70 + random(10),      // 70-79
    medium: 75 + random(10),    // 75-84
    hard: 80 + random(10),      // 80-89
  };
  const targetScore = targetScores[topic.difficulty] || 75;
  
  // Generate bonus objectives
  const bonusObjectives = [];
  if (!constraint || constraint.type !== 'element' || !constraint.constraint.includes('number')) {
    bonusObjectives.push({ id: 'number', text: 'Include a number', bonus: 3 });
  }
  if (!constraint || constraint.type !== 'element' || !constraint.constraint.includes('question')) {
    bonusObjectives.push({ id: 'question', text: 'Make it a question', bonus: 2 });
  }
  bonusObjectives.push({ id: 'power_word', text: 'Use a power word', bonus: 2 });
  bonusObjectives.push({ id: 'beat_target', text: `Score ${targetScore + 10}+ points`, bonus: 5 });
  
  return {
    date: today,
    topic: topic.topic,
    niche: topic.niche,
    difficulty: topic.difficulty,
    hint: topic.hint,
    constraint: constraint,
    targetScore,
    bonusObjectives: bonusObjectives.slice(0, 3), // Max 3 bonus objectives
    expiresAt: today + 'T23:59:59Z'
  };
}

// Check if title meets challenge constraint
function checkConstraint(title, constraint) {
  if (!constraint) return { met: true, reason: 'No constraint' };
  
  const len = title.length;
  const hasNumber = /\d/.test(title);
  const hasQuestion = /\?/.test(title);
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title);
  const lowerTitle = title.toLowerCase();
  
  switch (constraint.constraint) {
    case 'under 40 characters':
      return { met: len < 40, reason: len < 40 ? 'Length OK' : `${len} chars (need <40)` };
    case 'exactly 50-60 characters':
      return { met: len >= 50 && len <= 60, reason: len >= 50 && len <= 60 ? 'Length perfect' : `${len} chars (need 50-60)` };
    case 'must include a number':
      return { met: hasNumber, reason: hasNumber ? 'Number found' : 'Missing number' };
    case 'must be a question':
      return { met: hasQuestion, reason: hasQuestion ? 'Question format' : 'Not a question' };
    case 'must include an emoji':
      return { met: hasEmoji, reason: hasEmoji ? 'Emoji found' : 'Missing emoji' };
    case 'no emojis allowed':
      return { met: !hasEmoji, reason: !hasEmoji ? 'No emojis' : 'Remove emojis' };
    case 'how-to format':
      return { met: /^how\s+to/i.test(lowerTitle), reason: /^how\s+to/i.test(lowerTitle) ? 'How-to format' : 'Start with "How to"' };
    case 'listicle format':
      return { met: /^\d+\s|^top\s+\d+|things|ways|tips|reasons|secrets|mistakes/i.test(lowerTitle), reason: /^\d+\s|^top\s+\d+|things|ways|tips/i.test(lowerTitle) ? 'Listicle format' : 'Use list format' };
    case 'controversy style':
      return { met: /wrong|lie|truth|actually|never|stop|worst|overrated|unpopular/i.test(lowerTitle), reason: /wrong|lie|truth|actually|never|stop|worst|overrated/i.test(lowerTitle) ? 'Controversial hook' : 'Make it bolder' };
    case 'story hook':
      return { met: /^(i\s+(tried|spent|tested|bought|made|built|quit|started)|my\s)/i.test(lowerTitle), reason: /^(i\s+(tried|spent|tested|bought)|my\s)/i.test(lowerTitle) ? 'Story hook' : 'Start with I tried/spent/etc.' };
    case 'beginner focus':
      return { met: /beginner|first|start|basic|simple|easy|newbie|intro/i.test(lowerTitle), reason: /beginner|first|start|basic|simple|easy/i.test(lowerTitle) ? 'Beginner-focused' : 'Add beginner signals' };
    case 'expert focus':
      return { met: /advanced|pro|expert|master|elite|level\s*up/i.test(lowerTitle), reason: /advanced|pro|expert|master/i.test(lowerTitle) ? 'Expert-focused' : 'Add expert signals' };
    default:
      return { met: true, reason: 'Unknown constraint' };
  }
}

// Check bonus objectives
function checkBonusObjectives(title, score, bonusObjectives, targetScore) {
  const results = [];
  const lowerTitle = title.toLowerCase();
  
  const powerWords = ['secret', 'proven', 'ultimate', 'epic', 'insane', 'shocking', 'incredible', 'amazing', 'best', 'worst', 'never', 'always', 'free', 'instant', 'guaranteed', 'exclusive', 'limited', 'warning', 'urgent', 'breaking'];
  
  bonusObjectives.forEach(obj => {
    let achieved = false;
    
    switch (obj.id) {
      case 'number':
        achieved = /\d/.test(title);
        break;
      case 'question':
        achieved = /\?/.test(title);
        break;
      case 'power_word':
        achieved = powerWords.some(pw => lowerTitle.includes(pw));
        break;
      case 'beat_target':
        achieved = score >= targetScore + 10;
        break;
    }
    
    results.push({
      ...obj,
      achieved
    });
  });
  
  return results;
}

// API endpoint: Get today's challenge
app.get('/api/daily-challenge', (req, res) => {
  try {
    const dateParam = req.query.date; // Optional: get challenge for specific date
    const challenge = getDailyChallenge(dateParam);
    res.json(challenge);
  } catch (error) {
    console.error('Daily challenge error:', error);
    res.status(500).json({ error: 'Failed to get daily challenge' });
  }
});

// API endpoint: Submit challenge attempt
app.post('/api/daily-challenge/submit', express.json(), (req, res) => {
  try {
    const { title, score, date } = req.body;
    
    if (!title || typeof score !== 'number') {
      return res.status(400).json({ error: 'Title and score are required' });
    }
    
    const challenge = getDailyChallenge(date);
    
    // Check constraint
    const constraintResult = checkConstraint(title, challenge.constraint);
    
    // Check bonus objectives
    const bonusResults = checkBonusObjectives(title, score, challenge.bonusObjectives, challenge.targetScore);
    
    // Calculate total bonus points
    const bonusPoints = bonusResults
      .filter(b => b.achieved)
      .reduce((sum, b) => sum + b.bonus, 0);
    
    // Determine if challenge passed
    const passed = score >= challenge.targetScore && constraintResult.met;
    
    // Calculate stars (1-3)
    let stars = 0;
    if (passed) {
      stars = 1;
      if (score >= challenge.targetScore + 5) stars = 2;
      if (score >= challenge.targetScore + 10) stars = 3;
    }
    
    res.json({
      passed,
      stars,
      score,
      targetScore: challenge.targetScore,
      scoreDelta: score - challenge.targetScore,
      constraint: {
        ...challenge.constraint,
        result: constraintResult
      },
      bonusObjectives: bonusResults,
      bonusPoints,
      totalScore: score + bonusPoints,
      feedback: generateChallengeFeedback(passed, score, challenge.targetScore, constraintResult, bonusResults)
    });
    
  } catch (error) {
    console.error('Challenge submit error:', error);
    res.status(500).json({ error: 'Failed to submit challenge' });
  }
});

function generateChallengeFeedback(passed, score, target, constraintResult, bonusResults) {
  const feedback = [];
  
  if (passed) {
    if (score >= target + 15) {
      feedback.push('🏆 EXCEPTIONAL! You crushed this challenge!');
    } else if (score >= target + 10) {
      feedback.push('⭐ Excellent work! Well above target!');
    } else if (score >= target + 5) {
      feedback.push('✅ Great job! Solid title!');
    } else {
      feedback.push('✅ Challenge complete! You hit the target.');
    }
  } else {
    if (!constraintResult.met) {
      feedback.push(`❌ Constraint not met: ${constraintResult.reason}`);
    }
    if (score < target) {
      feedback.push(`📊 Score: ${score}/${target} - ${target - score} points short`);
    }
  }
  
  // Bonus feedback
  const achievedBonuses = bonusResults.filter(b => b.achieved);
  if (achievedBonuses.length > 0) {
    feedback.push(`🎁 Bonus: +${achievedBonuses.reduce((s, b) => s + b.bonus, 0)} pts (${achievedBonuses.map(b => b.text).join(', ')})`);
  }
  
  return feedback;
}

// ============================================
// READABILITY ANALYSIS
// ============================================

// Count syllables in a word (approximation)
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

// Calculate Flesch Reading Ease score (adapted for short titles)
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
  // Standard: 206.835 - 1.015*(words/sentences) - 84.6*(syllables/words)
  // For titles, we treat the whole title as one "sentence"
  const fleschScore = Math.round(206.835 - 1.015 * wordCount - 84.6 * avgSyllables);
  const normalizedFlesch = Math.max(0, Math.min(100, fleschScore));
  
  // Approximate grade level (Flesch-Kincaid Grade Level formula adapted)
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

// ============================================
// THUMBNAIL SYNERGY ADVISOR
// ============================================
function analyzeThumbnailSynergy(title) {
  const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
  const lowerTitle = cleanTitle.toLowerCase();
  const words = cleanTitle.split(/\s+/);
  
  const recommendations = [];
  const textElements = [];
  const visualElements = [];
  const faceExpression = [];
  const colorSuggestions = [];
  
  // 1. Detect numbers - suggest showing them prominently
  const numbers = cleanTitle.match(/\b\d+\b/g);
  if (numbers && numbers.length > 0) {
    const mainNumber = numbers[0];
    textElements.push({
      element: mainNumber,
      suggestion: `Display "${mainNumber}" prominently in large, bold text`,
      reason: 'Numbers catch the eye and set expectations',
      priority: 'high'
    });
    if (parseInt(mainNumber) <= 10) {
      visualElements.push({
        element: `${mainNumber} items`,
        suggestion: `Show ${mainNumber} distinct items/icons visually arranged`,
        reason: 'Visual reinforcement of the number increases click-through'
      });
    }
  }
  
  // 2. Detect question marks - suggest curiosity-inducing visuals
  if (cleanTitle.includes('?')) {
    visualElements.push({
      element: 'Question visual',
      suggestion: 'Use an intriguing image that partially answers but creates more curiosity',
      reason: 'Questions in titles pair well with "answer tease" thumbnails'
    });
    faceExpression.push({
      expression: 'Curious/puzzled',
      suggestion: 'Raised eyebrow, slight head tilt, thoughtful expression',
      reason: 'Mirrors the viewer\'s reaction to the question'
    });
  }
  
  // 3. Detect emotional/reaction words
  const shockWords = ['shocking', 'insane', 'crazy', 'unbelievable', 'mind-blowing', 'incredible', 'jaw-dropping'];
  const happyWords = ['amazing', 'awesome', 'best', 'perfect', 'beautiful', 'love', 'great'];
  const negativeWords = ['worst', 'terrible', 'failed', 'disaster', 'mistake', 'wrong', 'never', 'ruined'];
  const angryWords = ['angry', 'furious', 'rage', 'rant', 'annoyed', 'frustrated', 'hate'];
  
  const foundShock = shockWords.filter(w => lowerTitle.includes(w));
  const foundHappy = happyWords.filter(w => lowerTitle.includes(w));
  const foundNegative = negativeWords.filter(w => lowerTitle.includes(w));
  const foundAngry = angryWords.filter(w => lowerTitle.includes(w));
  
  if (foundShock.length > 0) {
    faceExpression.push({
      expression: 'Shocked/surprised',
      suggestion: 'Wide eyes, open mouth, hands on face',
      reason: `Title uses "${foundShock[0]}" - match with shocked expression`
    });
    colorSuggestions.push({ color: 'Red/Orange accents', reason: 'High-energy colors match shocking content' });
  }
  
  if (foundHappy.length > 0) {
    faceExpression.push({
      expression: 'Excited/happy',
      suggestion: 'Big smile, bright eyes, enthusiastic pose',
      reason: `Title uses "${foundHappy[0]}" - match with positive expression`
    });
    colorSuggestions.push({ color: 'Yellow/Green tones', reason: 'Positive, uplifting colors' });
  }
  
  if (foundNegative.length > 0 || foundAngry.length > 0) {
    faceExpression.push({
      expression: 'Concerned/frustrated',
      suggestion: 'Furrowed brow, slight frown, crossed arms',
      reason: 'Matches the negative tone of the title'
    });
    colorSuggestions.push({ color: 'Red warning tones', reason: 'Signals caution/warning content' });
  }
  
  // 4. Detect comparison patterns
  if (/ vs\.? /i.test(cleanTitle) || lowerTitle.includes('versus') || lowerTitle.includes('compared')) {
    visualElements.push({
      element: 'Split comparison',
      suggestion: 'Use split-screen or side-by-side layout showing both subjects',
      reason: 'Visual comparison reinforces the title\'s promise'
    });
    textElements.push({
      element: 'VS',
      suggestion: 'Add bold "VS" or "⚡" between the two subjects',
      reason: 'Creates visual tension and clear comparison expectation',
      priority: 'high'
    });
  }
  
  // 5. Detect tutorial/how-to patterns
  if (/^how to|tutorial|guide|learn|beginner|step.by.step/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Process preview',
      suggestion: 'Show the end result or a key step from the process',
      reason: 'People want to see what they\'ll achieve before clicking'
    });
    textElements.push({
      element: 'Outcome text',
      suggestion: 'Add text like "EASY" or "BEGINNER" to reduce intimidation',
      reason: 'Reassures viewers the content is accessible',
      priority: 'medium'
    });
  }
  
  // 6. Detect transformation/results patterns
  if (/before.?and.?after|transformation|results|changed|became/i.test(lowerTitle) || 
      /lost \d+|gained \d+|made \$|earned \$/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Before/After split',
      suggestion: 'Use dramatic before/after comparison in the thumbnail',
      reason: 'Visual proof of transformation drives high CTR'
    });
    if (/\$[\d,]+|\d+k|\d+ (dollars|pounds)/i.test(cleanTitle)) {
      textElements.push({
        element: 'Money amount',
        suggestion: 'Display the dollar/money amount in bold green text',
        reason: 'Money visuals instantly communicate value',
        priority: 'high'
      });
      colorSuggestions.push({ color: 'Green (money)', reason: 'Universal association with money/success' });
    }
  }
  
  // 7. Detect time-based content
  if (/\d+\s*(hours?|days?|weeks?|months?|years?|minutes?)/i.test(cleanTitle)) {
    const timeMatch = cleanTitle.match(/(\d+)\s*(hours?|days?|weeks?|months?|years?|minutes?)/i);
    if (timeMatch) {
      textElements.push({
        element: `${timeMatch[1]} ${timeMatch[2]}`,
        suggestion: `Show "${timeMatch[1]} ${timeMatch[2].toUpperCase()}" with a clock/calendar icon`,
        reason: 'Time commitment is key info for viewers',
        priority: 'medium'
      });
    }
  }
  
  // 8. Detect secret/exclusive content
  if (/secret|hidden|nobody knows|they don.?t want you|exposed|revealed|truth about/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Mystery/intrigue',
      suggestion: 'Use partial blur, censored areas, or "classified" styling',
      reason: 'Visual secrets amplify curiosity from the title'
    });
    faceExpression.push({
      expression: 'Secretive/knowing',
      suggestion: 'Finger over lips "shh" gesture, or knowing smirk',
      reason: 'Suggests insider knowledge being shared'
    });
  }
  
  // 9. Detect product/review content
  if (/review|unboxing|tested|worth it|honest opinion|bought/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Product showcase',
      suggestion: 'Show the product clearly, ideally being held or in use',
      reason: 'Viewers want to see what\'s being reviewed'
    });
    textElements.push({
      element: 'Verdict hint',
      suggestion: 'Add "WORTH IT?" or star rating to create engagement',
      reason: 'Teases the opinion without spoiling it',
      priority: 'medium'
    });
  }
  
  // 10. Detect list/ranking content
  if (/top \d+|best \d+|worst \d+|\d+ (best|worst|things|ways|tips|tricks)/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Grid/collage',
      suggestion: 'Show a collage of 3-4 items from the list',
      reason: 'Previews the content and creates curiosity about what else is included'
    });
  }
  
  // 11. Detect challenge/experiment content
  if (/challenge|experiment|tried|tested|for \d+ (days?|hours?|weeks?)/i.test(lowerTitle)) {
    visualElements.push({
      element: 'Action shot',
      suggestion: 'Show yourself mid-challenge or a dramatic moment',
      reason: 'Action thumbnails outperform static poses'
    });
    faceExpression.push({
      expression: 'Determined/struggling',
      suggestion: 'Show effort, determination, or exaggerated difficulty',
      reason: 'Creates empathy and investment in your journey'
    });
  }
  
  // 12. ALL CAPS words - suggest text overlay
  const capsWords = cleanTitle.match(/\b[A-Z]{2,}\b/g);
  if (capsWords && capsWords.length > 0) {
    textElements.push({
      element: capsWords[0],
      suggestion: `Include "${capsWords[0]}" as bold text overlay (avoid duplicating all title text)`,
      reason: 'Reinforces the emphasis you\'ve placed in the title',
      priority: 'medium'
    });
  }
  
  // General recommendations based on title length
  if (cleanTitle.length > 60) {
    recommendations.push({
      type: 'text',
      advice: 'Long title - keep thumbnail text minimal (1-3 words max)',
      reason: 'Avoid visual overload; let the title do heavy lifting'
    });
  } else if (cleanTitle.length < 30) {
    recommendations.push({
      type: 'text',
      advice: 'Short title - thumbnail can include supporting text',
      reason: 'Room for thumbnail to add context'
    });
  }
  
  // Face recommendation if no specific expression suggested
  if (faceExpression.length === 0) {
    faceExpression.push({
      expression: 'Engaging eye contact',
      suggestion: 'Direct eye contact with camera, slight emotion matching content',
      reason: 'Human faces increase CTR by 30-40% on average'
    });
  }
  
  // Color suggestions if none specific
  if (colorSuggestions.length === 0) {
    colorSuggestions.push({ color: 'High contrast', reason: 'Stand out in YouTube\'s white interface' });
    colorSuggestions.push({ color: 'Brand colors', reason: 'Build recognition with consistent palette' });
  }
  
  // Build overall synergy score and tips
  const synergyTips = [];
  
  // Key principle: Don't repeat title in thumbnail
  synergyTips.push({
    tip: 'Don\'t repeat the full title in thumbnail',
    detail: 'Use 1-3 complementary words that ADD info, not duplicate',
    importance: 'critical'
  });
  
  // Title-thumbnail relationship
  synergyTips.push({
    tip: 'Title = WHAT, Thumbnail = WHY click',
    detail: 'Title explains the content; thumbnail creates emotional pull',
    importance: 'high'
  });
  
  // Curiosity gap
  if (cleanTitle.includes('?') || /secret|truth|real reason|nobody/i.test(lowerTitle)) {
    synergyTips.push({
      tip: 'Maximize the curiosity gap',
      detail: 'Show just enough to intrigue but not enough to answer the question',
      importance: 'high'
    });
  }
  
  return {
    title: cleanTitle,
    textElements: textElements.slice(0, 4),
    visualElements: visualElements.slice(0, 4),
    faceExpression: faceExpression.slice(0, 2),
    colorSuggestions: colorSuggestions.slice(0, 3),
    generalRecommendations: recommendations,
    synergyTips,
    summary: {
      shouldIncludeFace: faceExpression.length > 0,
      suggestedTextOverlay: textElements.length > 0 ? textElements.find(t => t.priority === 'high')?.element || textElements[0]?.element : null,
      primaryVisual: visualElements.length > 0 ? visualElements[0].element : 'Product/subject of video',
      mood: foundShock.length > 0 ? 'high-energy' : foundNegative.length > 0 ? 'cautionary' : foundHappy.length > 0 ? 'positive' : 'neutral'
    }
  };
}

// ============================================
// FRESHNESS & LONGEVITY ANALYSIS
// ============================================
function calculateFreshness(title) {
  const currentYear = new Date().getFullYear();
  const lowerTitle = title.toLowerCase();
  const cleanTitle = title.trim();
  
  // Time-sensitive indicators (high decay rate)
  // NOTE: Years are handled separately in yearRefs to avoid double-counting
  const timeSensitiveWords = {
    immediate: ['breaking', 'just now', 'live now', 'happening now', 'right now', 'leaked', 'first look', 'just announced', 'just dropped', 'just released'],
    veryShort: ['today', 'tonight', 'this morning', 'last night', 'yesterday', 'tomorrow', 'this week', 'next week', 'this weekend'],
    short: ['this month', 'this year', 'latest', 'new', 'finally', 'update', 'news', 'announcement', 'reaction', 'response'],
    medium: ['recent', 'current', 'modern']
  };
  
  // Evergreen indicators (long shelf life)
  const evergreenWords = {
    strong: ['timeless', 'forever', 'always', 'never', 'fundamental', 'basics', 'beginner', 'complete guide', 'full guide', 'ultimate guide', 'everything you need'],
    moderate: ['how to', 'tutorial', 'guide', 'explained', 'for beginners', 'step by step', 'tips', 'tricks', 'hacks', 'mistakes', 'principles', 'rules']
  };
  
  // Event/seasonal references (will become stale)
  const eventWords = ['election', 'super bowl', 'superbowl', 'oscars', 'grammy', 'world cup', 'olympics', 'christmas', 'halloween', 'thanksgiving', 'black friday', 'cyber monday', 'new year', 'valentine', 'easter', 'summer', 'winter', 'spring', 'fall'];
  
  // Analyze
  let freshnessPenalty = 0;
  let evergreenBonus = 0;
  const detectedElements = {
    timeSensitive: [],
    evergreen: [],
    events: [],
    yearRefs: []
  };
  
  // Check time-sensitive words (use word boundaries to avoid false positives)
  for (const [urgency, words] of Object.entries(timeSensitiveWords)) {
    for (const word of words) {
      // Create regex with word boundaries for multi-word phrases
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
  
  // Calculate longevity score (0-100, higher = more evergreen)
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
  
  // If has year, suggest removing or keeping generic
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
  
  // If has time-sensitive words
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
  
  // If breaking/news style
  if (detectedElements.timeSensitive.some(t => t.urgency === 'immediate')) {
    // Extract the core topic from the breaking news title
    let analysisTitle = cleanTitle
      .replace(/\b(breaking|leaked|just announced|first look|just dropped|just released|happening now|live now|just now|right now)\b/gi, '')
      .replace(/\bjust\b/gi, '')  // Remove standalone "just"
      .replace(/20\d{2}/g, '')    // Remove years
      .replace(/[:\-–—]/g, ' ')   // Replace separators with spaces
      .replace(/\s+/g, ' ')       // Normalize spaces
      .trim();
    
    // Only add if we have something meaningful left (at least 5 chars)
    if (analysisTitle.length >= 5) {
      // Capitalize first letter if needed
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

// ============================================
// SEO & SEARCHABILITY ANALYSIS
// ============================================
function analyzeSEO(title) {
  const cleanTitle = title.trim();
  const lowerTitle = cleanTitle.toLowerCase();
  const words = cleanTitle.replace(/[^\w\s'-]/g, ' ').split(/\s+/).filter(w => w.length > 0);
  
  // Common YouTube stop words (not valuable for SEO)
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'up', 'about', 'into', 'over', 'after',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'this', 'that',
    'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what',
    'which', 'who', 'whom', 'when', 'where', 'why', 'how', 'all', 'each',
    'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
    'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just',
    'here', 'there', 'now', 'then', 'heres', 'theres', "here's", "there's",
    'my', 'your', 'his', 'her', 'its', 'our', 'their', 'me', 'him', 'us', 'them'
  ]);
  
  // High-value search keywords by niche
  const highValueKeywords = {
    general: ['tutorial', 'guide', 'review', 'how', 'best', 'top', 'vs', 'versus', 'tips', 'tricks', 'explained', 'what', 'why', 'ultimate', 'complete', 'full', 'free', 'easy', 'beginner', 'advanced', 'pro'],
    gaming: ['gameplay', 'walkthrough', 'playthrough', 'speedrun', 'guide', 'tips', 'tricks', 'build', 'strategy', 'reaction', 'update', 'patch', 'dlc', 'mod', 'multiplayer', 'coop', 'pvp'],
    tech: ['review', 'unboxing', 'comparison', 'setup', 'settings', 'features', 'specs', 'benchmark', 'test', 'vs', 'best', 'upgrade', 'fix', 'issue', 'problem', 'solution'],
    howto: ['how', 'tutorial', 'guide', 'diy', 'step', 'easy', 'simple', 'quick', 'fast', 'beginner', 'learn', 'teach', 'make', 'create', 'build'],
    entertainment: ['reaction', 'challenge', 'prank', 'vlog', 'storytime', 'drama', 'exposed', 'truth', 'rant', 'opinion', 'thoughts']
  };
  
  // Extract potential keywords (non-stop words with 3+ chars)
  const potentialKeywords = words.filter(w => 
    w.length >= 3 && !stopWords.has(w.toLowerCase())
  );
  
  // Analyze keyword positioning
  const keywordPositions = [];
  let frontLoadScore = 0;
  
  potentialKeywords.forEach((keyword, idx) => {
    const originalIdx = words.indexOf(keyword);
    const positionPct = (originalIdx / words.length) * 100;
    let position = 'middle';
    let positionBonus = 0;
    
    if (originalIdx < 3) {
      position = 'front';
      positionBonus = 3 - originalIdx; // 3, 2, 1 bonus for first 3 positions
      frontLoadScore += positionBonus;
    } else if (originalIdx >= words.length - 2) {
      position = 'end';
    }
    
    // Check if it's a high-value keyword
    const isHighValue = Object.values(highValueKeywords).flat().includes(keyword.toLowerCase());
    
    keywordPositions.push({
      keyword,
      position: originalIdx + 1,
      placement: position,
      isHighValue,
      positionBonus
    });
  });
  
  // Calculate searchability metrics
  let searchScore = 50; // Base score
  const factors = [];
  const suggestions = [];
  
  // 1. Keyword density (ideal: 2-4 keywords per title)
  const keywordCount = potentialKeywords.length;
  if (keywordCount >= 2 && keywordCount <= 5) {
    searchScore += 10;
    factors.push({ factor: 'Keyword Count', value: keywordCount, impact: '+10', good: true });
  } else if (keywordCount < 2) {
    searchScore -= 10;
    factors.push({ factor: 'Keyword Count', value: keywordCount, impact: '-10', good: false });
    suggestions.push('Add more descriptive keywords to improve discoverability');
  } else if (keywordCount > 5) {
    searchScore += 5; // Still okay, just less ideal
    factors.push({ factor: 'Keyword Count', value: keywordCount, impact: '+5', good: true });
  }
  
  // 2. Front-loading (important keywords first)
  if (frontLoadScore >= 3) {
    searchScore += 15;
    factors.push({ factor: 'Front-loading', value: 'Excellent', impact: '+15', good: true });
  } else if (frontLoadScore >= 1) {
    searchScore += 8;
    factors.push({ factor: 'Front-loading', value: 'Good', impact: '+8', good: true });
  } else {
    factors.push({ factor: 'Front-loading', value: 'Weak', impact: '0', good: false });
    suggestions.push('Move your main keyword closer to the start of the title');
  }
  
  // 3. High-value keyword presence
  const highValueFound = keywordPositions.filter(k => k.isHighValue);
  if (highValueFound.length >= 2) {
    searchScore += 15;
    factors.push({ factor: 'Search Terms', value: `${highValueFound.length} found`, impact: '+15', good: true });
  } else if (highValueFound.length === 1) {
    searchScore += 8;
    factors.push({ factor: 'Search Terms', value: '1 found', impact: '+8', good: true });
  } else {
    factors.push({ factor: 'Search Terms', value: 'None', impact: '0', good: false });
    suggestions.push('Include searchable terms like "tutorial", "review", "guide", or "how to"');
  }
  
  // 4. Title length for search (45-60 chars optimal for full display)
  const charCount = cleanTitle.length;
  if (charCount >= 40 && charCount <= 60) {
    searchScore += 10;
    factors.push({ factor: 'Length', value: `${charCount} chars`, impact: '+10', good: true });
  } else if (charCount >= 30 && charCount <= 70) {
    searchScore += 5;
    factors.push({ factor: 'Length', value: `${charCount} chars`, impact: '+5', good: true });
  } else if (charCount < 30) {
    searchScore -= 5;
    factors.push({ factor: 'Length', value: `${charCount} chars`, impact: '-5', good: false });
    suggestions.push('Title is short - add more context to help search matching');
  } else {
    factors.push({ factor: 'Length', value: `${charCount} chars`, impact: '0', good: false });
    suggestions.push('Title may be truncated in search results (60+ chars)');
  }
  
  // 5. Natural language vs keyword stuffing
  const stopWordRatio = words.filter(w => stopWords.has(w.toLowerCase())).length / words.length;
  if (stopWordRatio >= 0.2 && stopWordRatio <= 0.5) {
    searchScore += 10;
    factors.push({ factor: 'Natural Language', value: 'Balanced', impact: '+10', good: true });
  } else if (stopWordRatio < 0.2) {
    searchScore -= 5;
    factors.push({ factor: 'Natural Language', value: 'Keyword-heavy', impact: '-5', good: false });
    suggestions.push('Title reads unnaturally - add connecting words for readability');
  } else {
    searchScore += 3;
    factors.push({ factor: 'Natural Language', value: 'Readable', impact: '+3', good: true });
  }
  
  // 6. Question format (good for voice search & featured snippets)
  if (cleanTitle.includes('?') || /^(how|what|why|when|where|who|which|can|does|is|are|do|will)\s/i.test(lowerTitle)) {
    searchScore += 5;
    factors.push({ factor: 'Question Format', value: 'Yes', impact: '+5', good: true });
  }
  
  // 7. Year/freshness indicator
  const currentYear = new Date().getFullYear();
  if (cleanTitle.includes(String(currentYear))) {
    searchScore += 5;
    factors.push({ factor: 'Year Tag', value: currentYear, impact: '+5', good: true });
  }
  
  // 8. Brackets/parentheses (good for additional keywords)
  if (/[\[\(]/.test(cleanTitle)) {
    searchScore += 3;
    factors.push({ factor: 'Bracket Tags', value: 'Used', impact: '+3', good: true });
  }
  
  // Normalize score
  searchScore = Math.max(0, Math.min(100, searchScore));
  
  // Grade
  let grade, verdict;
  if (searchScore >= 85) { grade = 'A+'; verdict = 'Excellent searchability'; }
  else if (searchScore >= 75) { grade = 'A'; verdict = 'Very searchable'; }
  else if (searchScore >= 65) { grade = 'B+'; verdict = 'Good discoverability'; }
  else if (searchScore >= 55) { grade = 'B'; verdict = 'Decent searchability'; }
  else if (searchScore >= 45) { grade = 'C+'; verdict = 'Average discoverability'; }
  else if (searchScore >= 35) { grade = 'C'; verdict = 'Below average'; }
  else { grade = 'D'; verdict = 'Poor searchability'; }
  
  // Search preview (how it might appear in YouTube search)
  const truncationPoints = {
    desktop: 70,
    mobile: 50,
    suggested: 45
  };
  
  const searchPreviews = {
    desktop: cleanTitle.length > truncationPoints.desktop 
      ? cleanTitle.substring(0, truncationPoints.desktop - 3) + '...'
      : cleanTitle,
    mobile: cleanTitle.length > truncationPoints.mobile
      ? cleanTitle.substring(0, truncationPoints.mobile - 3) + '...'
      : cleanTitle,
    suggested: cleanTitle.length > truncationPoints.suggested
      ? cleanTitle.substring(0, truncationPoints.suggested - 3) + '...'
      : cleanTitle
  };
  
  // Keyword highlighting (which words would match searches)
  const searchableWords = words.map(word => ({
    word,
    isKeyword: !stopWords.has(word.toLowerCase()) && word.length >= 3,
    isHighValue: Object.values(highValueKeywords).flat().includes(word.toLowerCase())
  }));
  
  return {
    score: searchScore,
    grade,
    verdict,
    factors,
    suggestions: suggestions.slice(0, 4),
    keywords: {
      total: words.length,
      searchable: keywordCount,
      highValue: highValueFound.length,
      positions: keywordPositions.slice(0, 6)
    },
    searchPreviews,
    searchableWords,
    frontLoadScore,
    charCount,
    truncated: {
      desktop: charCount > truncationPoints.desktop,
      mobile: charCount > truncationPoints.mobile,
      suggested: charCount > truncationPoints.suggested
    }
  };
}

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Demo data for when no API key (with varied publish dates for freshness filter demo)
function getDemoPublishDate(hoursAgo) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

const demoVideos = [
  { id: 'demo1', title: 'I Tried Living on $1 for 24 Hours - Here\'s What Happened', channelTitle: 'MrBeast', viewCount: 45000000, likeCount: 2100000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(6), categoryId: '24', tags: [], description: '' },
  { id: 'demo2', title: '7 iPhone Settings You Need To Turn Off NOW (2024)', channelTitle: 'Tech Tips', viewCount: 12000000, likeCount: 450000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(18), categoryId: '28', tags: [], description: '' },
  { id: 'demo3', title: 'Why This Changes EVERYTHING About Gaming 🎮', channelTitle: 'GameSpot', viewCount: 8500000, likeCount: 320000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(36), categoryId: '20', tags: [], description: '' },
  { id: 'demo4', title: 'The REAL Reason Nobody Talks About This Anymore', channelTitle: 'Veritasium', viewCount: 15000000, likeCount: 680000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(72), categoryId: '27', tags: [], description: '' },
  { id: 'demo5', title: 'How I Make $10,000/Month With This Simple Side Hustle', channelTitle: 'Ali Abdaal', viewCount: 3200000, likeCount: 145000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(120), categoryId: '22', tags: [], description: '' },
  { id: 'demo6', title: 'I Built a SECRET Underground Bunker! (Must See)', channelTitle: 'Colin Furze', viewCount: 22000000, likeCount: 890000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(168), categoryId: '24', tags: [], description: '' },
  { id: 'demo7', title: 'What Happens When You Mix ALL The Sodas Together?', channelTitle: 'Mark Rober', viewCount: 18000000, likeCount: 720000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(240), categoryId: '28', tags: [], description: '' },
  { id: 'demo8', title: '5 Cooking Mistakes You\'re Making (And How To Fix Them)', channelTitle: 'Joshua Weissman', viewCount: 4500000, likeCount: 210000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(312), categoryId: '26', tags: [], description: '' },
  { id: 'demo9', title: 'The Ultimate Guide To Building Your First PC [2024]', channelTitle: 'Linus Tech Tips', viewCount: 9800000, likeCount: 420000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(400), categoryId: '28', tags: [], description: '' },
  { id: 'demo10', title: 'Why Top Athletes Are Doing THIS Every Morning ☀️', channelTitle: 'Thomas DeLauer', viewCount: 2800000, likeCount: 130000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: getDemoPublishDate(500), categoryId: '17', tags: [], description: '' }
];

// Check API key and quota status
app.get('/api/status', (req, res) => {
  res.json({
    apiKeyConfigured: !!YOUTUBE_API_KEY,
    demoMode: !YOUTUBE_API_KEY,
    cacheStats: {
      trendingRegions: Object.keys(cache.trending).length,
      categoriesCached: !!cache.categories
    },
    quota: getQuotaStatus()
  });
});

// Get detailed quota information
app.get('/api/quota', (req, res) => {
  res.json(getQuotaStatus());
});

// Get video categories
app.get('/api/categories', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const regionCode = req.query.region || 'US';
    const now = Date.now();

    // Check cache
    if (cache.categories && (now - cache.lastCategoryFetch) < CACHE_DURATION) {
      return res.json(cache.categories);
    }

    const url = `${YOUTUBE_API_BASE}/videoCategories?part=snippet&regionCode=${regionCode}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videoCategories.list');
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error.message });
    }

    // Filter to assignable categories only
    const categories = data.items
      .filter(item => item.snippet.assignable)
      .map(item => ({
        id: item.id,
        title: item.snippet.title
      }));

    cache.categories = categories;
    cache.lastCategoryFetch = now;

    res.json(categories);
  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Get trending videos
app.get('/api/trending', async (req, res) => {
  try {
    // Demo mode when no API key
    if (!YOUTUBE_API_KEY) {
      return res.json({
        videos: demoVideos,
        region: 'DEMO',
        category: '',
        fetchedAt: new Date().toISOString(),
        demoMode: true
      });
    }

    const regionCode = req.query.region || 'US';
    const categoryId = req.query.category || '';
    const maxResults = Math.min(parseInt(req.query.limit) || 50, 50);

    const cacheKey = `${regionCode}-${categoryId}`;
    const now = Date.now();

    // Check cache
    if (cache.trending[cacheKey] && (now - cache.trending[cacheKey].timestamp) < CACHE_DURATION) {
      return res.json(cache.trending[cacheKey].data);
    }

    let url = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&chart=mostPopular&regionCode=${regionCode}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`;
    
    if (categoryId) {
      url += `&videoCategoryId=${categoryId}`;
    }

    trackQuota('videos.list');
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error.message });
    }

    const videos = data.items.map(item => ({
      id: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      publishedAt: item.snippet.publishedAt,
      thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
      viewCount: parseInt(item.statistics.viewCount) || 0,
      likeCount: parseInt(item.statistics.likeCount) || 0,
      commentCount: parseInt(item.statistics.commentCount) || 0,
      categoryId: item.snippet.categoryId,
      tags: item.snippet.tags || [],
      description: item.snippet.description?.substring(0, 200) || ''
    }));

    // Cache the results
    cache.trending[cacheKey] = {
      timestamp: now,
      data: {
        videos,
        region: regionCode,
        category: categoryId,
        fetchedAt: new Date().toISOString()
      }
    };

    res.json(cache.trending[cacheKey].data);
  } catch (error) {
    console.error('Trending error:', error);
    res.status(500).json({ error: 'Failed to fetch trending videos' });
  }
});

// Rising Creator Spotlight - find small channels that made it to trending
app.post('/api/trending/rising-creators', express.json(), async (req, res) => {
  try {
    const { videos, maxSubscribers = 100000 } = req.body;
    
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'Videos array is required' });
    }
    
    if (!YOUTUBE_API_KEY) {
      // Demo mode - return simulated data
      const demoCreators = videos.slice(0, 3).map((v, i) => ({
        ...v,
        subscriberCount: [45000, 78000, 23000][i] || 50000,
        channelAge: '8 months',
        isBreakout: true,
        viewsPerSub: Math.round(v.viewCount / ([45000, 78000, 23000][i] || 50000)),
        patterns: detectPatterns(v.title),
        insight: generateInsight(v, [45000, 78000, 23000][i] || 50000)
      }));
      return res.json({ 
        risingCreators: demoCreators,
        stats: { total: videos.length, smallChannels: 3, avgSubs: 48667 },
        demoMode: true
      });
    }
    
    // Get unique channel IDs
    const channelIds = [...new Set(videos.map(v => v.channelId).filter(Boolean))];
    
    if (channelIds.length === 0) {
      return res.json({ risingCreators: [], stats: { total: 0, smallChannels: 0 } });
    }
    
    // Batch fetch channel stats (up to 50 per request)
    const channelStats = {};
    const batches = [];
    for (let i = 0; i < channelIds.length; i += 50) {
      batches.push(channelIds.slice(i, i + 50));
    }
    
    for (const batch of batches) {
      const url = `${YOUTUBE_API_BASE}/channels?part=statistics,snippet&id=${batch.join(',')}&key=${YOUTUBE_API_KEY}`;
      trackQuota('channels.list');
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.items) {
        data.items.forEach(ch => {
          const subs = parseInt(ch.statistics.subscriberCount) || 0;
          const publishedAt = ch.snippet.publishedAt;
          const channelAge = getChannelAge(publishedAt);
          channelStats[ch.id] = { 
            subscriberCount: subs,
            channelAge,
            publishedAt,
            thumbnail: ch.snippet.thumbnails?.default?.url
          };
        });
      }
    }
    
    // Filter to small channels (under maxSubscribers)
    const risingCreators = videos
      .filter(v => {
        const stats = channelStats[v.channelId];
        return stats && stats.subscriberCount > 0 && stats.subscriberCount < maxSubscribers;
      })
      .map(v => {
        const stats = channelStats[v.channelId];
        const viewsPerSub = Math.round(v.viewCount / stats.subscriberCount);
        return {
          ...v,
          subscriberCount: stats.subscriberCount,
          channelAge: stats.channelAge,
          channelThumbnail: stats.thumbnail,
          isBreakout: viewsPerSub >= 10, // 10x subscriber count = breakout
          viewsPerSub,
          patterns: detectPatterns(v.title),
          insight: generateInsight(v, stats.subscriberCount)
        };
      })
      .sort((a, b) => b.viewsPerSub - a.viewsPerSub); // Sort by views per subscriber ratio
    
    // Calculate stats
    const smallChannelCount = risingCreators.length;
    const avgSubs = smallChannelCount > 0 
      ? Math.round(risingCreators.reduce((sum, c) => sum + c.subscriberCount, 0) / smallChannelCount)
      : 0;
    const breakoutCount = risingCreators.filter(c => c.isBreakout).length;
    
    res.json({
      risingCreators,
      stats: {
        total: videos.length,
        smallChannels: smallChannelCount,
        avgSubs,
        breakoutCount
      }
    });
  } catch (error) {
    console.error('Rising creators error:', error);
    res.status(500).json({ error: 'Failed to analyze rising creators' });
  }
});

// Helper: Calculate channel age
function getChannelAge(publishedAt) {
  if (!publishedAt) return 'Unknown';
  const created = new Date(publishedAt);
  const now = new Date();
  const months = Math.floor((now - created) / (1000 * 60 * 60 * 24 * 30));
  if (months < 1) return 'Less than a month';
  if (months < 12) return `${months} month${months === 1 ? '' : 's'}`;
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (remainingMonths === 0) return `${years} year${years === 1 ? '' : 's'}`;
  return `${years}y ${remainingMonths}mo`;
}

// Helper: Detect title patterns
function detectPatterns(title) {
  const patterns = [];
  if (/\b(how to|how i|tutorial)\b/i.test(title)) patterns.push('How-To');
  if (/^\d+\s|\b\d+\s+(ways|tips|things|reasons|steps|tricks|secrets|facts|ideas|hacks|mistakes)\b/i.test(title)) patterns.push('Listicle');
  if (title.includes('?')) patterns.push('Question');
  if (/\b(challenge|vs|versus|battle)\b/i.test(title)) patterns.push('Challenge');
  if (/\b(story|i tried|i spent|i did|i went|i made|day in|my first)\b/i.test(title)) patterns.push('Story');
  if (/\b(reveal|secret|truth|exposed|finally)\b/i.test(title)) patterns.push('Reveal');
  if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]/u.test(title)) patterns.push('Emoji');
  if (/\d/.test(title)) patterns.push('Numbers');
  if (/[\[\(]/.test(title)) patterns.push('Brackets');
  if (/\b[A-Z]{2,}\b/.test(title)) patterns.push('CAPS');
  return patterns;
}

// Helper: Generate insight for rising creator
function generateInsight(video, subscriberCount) {
  const views = video.viewCount;
  const ratio = Math.round(views / subscriberCount);
  const patterns = detectPatterns(video.title);
  
  if (ratio >= 50) {
    return `🚀 Mega breakout! ${ratio}x their subscriber count. The title's ${patterns[0] || 'unique approach'} clearly resonated beyond their audience.`;
  } else if (ratio >= 20) {
    return `💎 Exceptional performance at ${ratio}x subscribers. ${patterns.length > 0 ? `Using ${patterns.slice(0, 2).join(' + ')} pattern` : 'Strong title craft'} drove discovery.`;
  } else if (ratio >= 10) {
    return `⚡ Strong breakout with ${ratio}x reach. ${patterns.includes('Question') ? 'The question hook created curiosity.' : patterns.includes('Numbers') ? 'Specific numbers built credibility.' : 'Title stood out in the feed.'}`;
  } else {
    return `🌟 Made trending with only ${formatNumber(subscriberCount)} subs. ${patterns.length > 0 ? `${patterns[0]} format` : 'Title quality'} helped punch above their weight.`;
  }
}

// Search videos (for finding more titles)
app.get('/api/search', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }

    const maxResults = Math.min(parseInt(req.query.limit) || 25, 50);
    const order = req.query.order || 'viewCount'; // viewCount, date, rating, relevance

    const url = `${YOUTUBE_API_BASE}/search?part=snippet&type=video&q=${encodeURIComponent(query)}&maxResults=${maxResults}&order=${order}&key=${YOUTUBE_API_KEY}`;

    trackQuota('search.list');
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error.message });
    }

    const videos = data.items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      publishedAt: item.snippet.publishedAt,
      thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
      description: item.snippet.description?.substring(0, 200) || ''
    }));

    res.json({ videos, query });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search videos' });
  }
});

// ============================================
// TOPIC TITLE RESEARCH
// ============================================

// Research what titles work best for a specific topic
app.get('/api/topic-research', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const query = req.query.q;
    if (!query || query.trim().length === 0) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }

    const maxResults = Math.min(parseInt(req.query.limit) || 30, 50);
    const order = req.query.order || 'viewCount'; // viewCount, date, relevance

    // Search for videos on this topic
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=video&q=${encodeURIComponent(query)}&maxResults=${maxResults}&order=${order}&key=${YOUTUBE_API_KEY}`;
    
    trackQuota('search.list');
    const searchResponse = await fetch(searchUrl);
    const searchData = await searchResponse.json();

    if (searchData.error) {
      return res.status(400).json({ error: searchData.error.message });
    }

    if (!searchData.items || searchData.items.length === 0) {
      return res.json({ 
        query, 
        videos: [], 
        analysis: null,
        message: 'No videos found for this topic' 
      });
    }

    // Get video IDs for detailed stats
    const videoIds = searchData.items.map(item => item.id.videoId).join(',');
    const videosUrl = `${YOUTUBE_API_BASE}/videos?part=statistics,snippet&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    
    trackQuota('videos.list');
    const videosResponse = await fetch(videosUrl);
    const videosData = await videosResponse.json();

    // Process videos with full stats
    const videos = videosData.items.map(item => ({
      id: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      publishedAt: item.snippet.publishedAt,
      thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
      views: parseInt(item.statistics?.viewCount || 0),
      likes: parseInt(item.statistics?.likeCount || 0),
      comments: parseInt(item.statistics?.commentCount || 0)
    }));

    // Analyze titles
    const titles = videos.map(v => v.title);
    const analysis = analyzeTopicTitles(titles, query);

    // Score each video's title
    const videosWithScores = videos.map(v => ({
      ...v,
      score: scoreTitle(v.title).score
    })).sort((a, b) => b.views - a.views);

    res.json({
      query,
      videos: videosWithScores,
      analysis,
      totalVideos: videos.length
    });

  } catch (error) {
    console.error('Topic research error:', error);
    res.status(500).json({ error: 'Failed to research topic' });
  }
});

// Analyze titles for a specific topic
function analyzeTopicTitles(titles, topic) {
  if (!titles || titles.length === 0) {
    return null;
  }

  const topicLower = topic.toLowerCase();
  const topicWords = topicLower.split(/\s+/).filter(w => w.length > 2);
  
  // Basic stats
  const lengths = titles.map(t => t.length);
  const avgLength = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
  const wordCounts = titles.map(t => t.split(/\s+/).length);
  const avgWords = Math.round(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length);
  
  // Pattern detection
  let hasEmoji = 0, hasNumber = 0, hasQuestion = 0, hasBrackets = 0;
  let hasHowTo = 0, hasListicle = 0, hasPowerWord = 0;
  
  const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
    'best', 'worst', 'top', 'first', 'last', 'only', 'new', 'free', 'easy', 'simple', 
    'fast', 'quick', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'epic'];
  
  // Word frequency (excluding common stopwords and topic words)
  const stopwords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'and', 
    'but', 'or', 'nor', 'so', 'yet', 'both', 'either', 'neither', 'not', 'only', 'own', 'same', 
    'than', 'too', 'very', 'just', 'can', 'it', 'its', 'this', 'that', 'these', 'those', 'i', 
    'me', 'my', 'you', 'your', 'he', 'she', 'we', 'they', 'his', 'her', 'our', 'their', 'what',
    'which', 'who', 'how', 'when', 'where', 'why', 'all', 'each', 'every', 'no', 'any', 'some']);
  
  const wordFreq = {};
  const openingWords = {};
  const patterns = [];
  
  titles.forEach(title => {
    const lower = title.toLowerCase();
    const words = lower.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
    
    // Pattern checks
    if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(title)) hasEmoji++;
    if (/\d+/.test(title)) hasNumber++;
    if (title.includes('?')) hasQuestion++;
    if (/[\[\(].+[\]\)]/.test(title)) hasBrackets++;
    if (/^how\s+to\b/i.test(title)) hasHowTo++;
    if (/^\d+\s+(ways?|tips?|tricks?|things?|reasons?|steps?|secrets?|hacks?)/i.test(title)) hasListicle++;
    if (powerWords.some(w => lower.includes(w))) hasPowerWord++;
    
    // Track opening word
    if (words.length > 0) {
      const opener = words[0];
      openingWords[opener] = (openingWords[opener] || 0) + 1;
    }
    
    // Word frequency (excluding stopwords and topic words)
    words.forEach(word => {
      if (!stopwords.has(word) && !topicWords.includes(word) && word.length > 2) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
  });
  
  // Calculate percentages
  const total = titles.length;
  const emojiPct = Math.round((hasEmoji / total) * 100);
  const numberPct = Math.round((hasNumber / total) * 100);
  const questionPct = Math.round((hasQuestion / total) * 100);
  const bracketsPct = Math.round((hasBrackets / total) * 100);
  const howToPct = Math.round((hasHowTo / total) * 100);
  const listiclePct = Math.round((hasListicle / total) * 100);
  const powerWordPct = Math.round((hasPowerWord / total) * 100);
  
  // Find winning patterns
  const winningPatterns = [];
  if (howToPct >= 15) winningPatterns.push({ pattern: 'How-To Format', pct: howToPct, icon: '📖', tip: `"How to ${topic}" works well - ${howToPct}% of top videos use this` });
  if (listiclePct >= 15) winningPatterns.push({ pattern: 'Listicle Format', pct: listiclePct, icon: '📝', tip: `"X Tips/Ways" format is popular - ${listiclePct}% use numbered lists` });
  if (questionPct >= 20) winningPatterns.push({ pattern: 'Question Format', pct: questionPct, icon: '❓', tip: `Questions drive curiosity - ${questionPct}% ask a question` });
  if (numberPct >= 30) winningPatterns.push({ pattern: 'Numbers in Title', pct: numberPct, icon: '🔢', tip: `Specific numbers add credibility - ${numberPct}% include numbers` });
  if (emojiPct >= 20) winningPatterns.push({ pattern: 'Emoji Usage', pct: emojiPct, icon: '😊', tip: `Emojis grab attention - ${emojiPct}% use them for this topic` });
  if (bracketsPct >= 15) winningPatterns.push({ pattern: 'Brackets/Tags', pct: bracketsPct, icon: '🏷️', tip: `[Brackets] add context - ${bracketsPct}% use them` });
  if (powerWordPct >= 40) winningPatterns.push({ pattern: 'Power Words', pct: powerWordPct, icon: '💪', tip: `Strong adjectives work - ${powerWordPct}% use power words` });
  
  // Sort patterns by effectiveness
  winningPatterns.sort((a, b) => b.pct - a.pct);
  
  // Get top common words (not stopwords, not topic words)
  const commonWords = Object.entries(wordFreq)
    .filter(([word, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word, count]) => ({ word, count, pct: Math.round((count / total) * 100) }));
  
  // Top opening words
  const topOpeners = Object.entries(openingWords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count, pct: Math.round((count / total) * 100) }));
  
  // Generate recommendations
  const recommendations = [];
  
  if (howToPct >= 20) {
    recommendations.push({ icon: '✅', text: `Use "How to" format - it's proven for ${topic}`, type: 'positive' });
  } else if (howToPct < 10 && !winningPatterns.find(p => p.pattern.includes('Listicle'))) {
    recommendations.push({ icon: '💡', text: `Consider "How to" format - tutorial content performs well`, type: 'suggestion' });
  }
  
  if (avgLength >= 40 && avgLength <= 60) {
    recommendations.push({ icon: '📏', text: `Aim for ${avgLength-5} to ${avgLength+5} characters - that's the sweet spot for ${topic}`, type: 'positive' });
  } else if (avgLength < 40) {
    recommendations.push({ icon: '📏', text: `Keep titles concise (around ${avgLength} chars work best for this topic)`, type: 'suggestion' });
  }
  
  if (numberPct >= 40) {
    recommendations.push({ icon: '🔢', text: `Include specific numbers - ${numberPct}% of top titles use them`, type: 'positive' });
  }
  
  if (powerWordPct >= 40) {
    const samplePowerWords = powerWords.filter(w => 
      titles.some(t => t.toLowerCase().includes(w))
    ).slice(0, 3);
    if (samplePowerWords.length > 0) {
      recommendations.push({ icon: '💪', text: `Use power words like: ${samplePowerWords.join(', ')}`, type: 'suggestion' });
    }
  }
  
  if (commonWords.length > 0) {
    const topWords = commonWords.slice(0, 3).map(w => w.word);
    recommendations.push({ icon: '🔤', text: `Consider including: ${topWords.join(', ')} - commonly used in top titles`, type: 'suggestion' });
  }
  
  if (questionPct >= 25) {
    recommendations.push({ icon: '❓', text: `Questions work well for ${topic} - consider framing as a question`, type: 'suggestion' });
  }
  
  // If no strong patterns found, give general advice
  if (winningPatterns.length === 0) {
    recommendations.push({ icon: '💡', text: `No dominant pattern - experiment with different formats`, type: 'neutral' });
  }
  
  return {
    stats: {
      avgLength,
      avgWords,
      emojiPct,
      numberPct,
      questionPct,
      bracketsPct,
      howToPct,
      listiclePct,
      powerWordPct
    },
    winningPatterns,
    commonWords,
    topOpeners,
    recommendations
  };
}

// ============================================
// CROSS-NICHE TITLE MINING
// ============================================

// Scan multiple categories/niches at once
app.get('/api/cross-niche', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const regionCode = req.query.region || 'US';
    const categories = (req.query.categories || '').split(',').filter(Boolean);
    
    if (categories.length === 0) {
      // Default to diverse niches
      categories.push('10', '20', '22', '24', '25', '26', '27', '28'); // Music, Gaming, People, Entertainment, News, Howto, Education, Science
    }

    const results = [];
    
    // Fetch trending from each category
    for (const catId of categories.slice(0, 8)) { // Max 8 to stay within quota
      try {
        const url = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&chart=mostPopular&regionCode=${regionCode}&videoCategoryId=${catId}&maxResults=15&key=${YOUTUBE_API_KEY}`;
        trackQuota('videos.list');
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.items) {
          data.items.forEach(item => {
            results.push({
              id: item.id,
              title: item.snippet.title,
              channelTitle: item.snippet.channelTitle,
              categoryId: catId,
              publishedAt: item.snippet.publishedAt,
              viewCount: parseInt(item.statistics.viewCount) || 0,
              likeCount: parseInt(item.statistics.likeCount) || 0
            });
          });
        }
      } catch (e) {
        console.error(`Failed to fetch category ${catId}:`, e.message);
      }
    }

    // Extract transferable patterns
    const patterns = extractTransferablePatterns(results);

    res.json({
      videos: results,
      patterns,
      categoriesScanned: categories,
      region: regionCode,
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Cross-niche error:', error);
    res.status(500).json({ error: 'Failed to scan niches' });
  }
});

// Extract patterns that appear across multiple niches
function extractTransferablePatterns(videos) {
  const patternsByCategory = {};
  const allPatterns = {};
  
  // Common viral title formats (regex patterns)
  const formatPatterns = [
    // Reaction/response patterns
    { name: 'X left Y speechless', regex: /\b\w+\s+left\s+\w+\s+speechless\b/i },
    { name: 'X reacts to Y', regex: /\b\w+\s+reacts?\s+to\b/i },
    { name: 'X responds to Y', regex: /\b\w+\s+responds?\s+to\b/i },
    { name: 'X breaks down Y', regex: /\b\w+\s+breaks?\s+down\b/i },
    
    // Personal experiment patterns
    { name: 'I tried X for Y days', regex: /\bi\s+tried\s+.+\s+for\s+\d+\s+days?\b/i },
    { name: 'I spent X hours/days', regex: /\bi\s+spent\s+\d+\s+(hours?|days?|weeks?|months?)\b/i },
    { name: 'I ate/used only X', regex: /\bi\s+(ate|used|lived|survived)\s+only\b/i },
    
    // Revelation patterns
    { name: 'What happens when', regex: /\bwhat\s+happens\s+(when|if)\b/i },
    { name: 'The truth about X', regex: /\bthe\s+(real\s+)?truth\s+about\b/i },
    { name: 'Nobody talks about', regex: /\b(nobody|no\s+one)\s+(talks|knows)\s+about\b/i },
    { name: 'What they dont tell you', regex: /\bwhat\s+(they|nobody)\s+(don.?t|won.?t)\s+tell\b/i },
    { name: 'The secret to', regex: /\bthe\s+secret\s+to\b/i },
    { name: 'Finally revealed', regex: /\b(finally|just)\s+(revealed|exposed|discovered)\b/i },
    
    // Comparison patterns
    { name: 'X vs Y', regex: /\b\w+\s+vs\.?\s+\w+\b/i },
    { name: 'X or Y', regex: /\b\w+\s+or\s+\w+\?/i },
    { name: 'Better than X', regex: /\bbetter\s+than\s+\w+\b/i },
    
    // Achievement patterns  
    { name: 'How I made/got X', regex: /\bhow\s+i\s+(made|got|earned|built|grew)\b/i },
    { name: 'From X to Y', regex: /\bfrom\s+\w+\s+to\s+\w+\b/i },
    { name: 'In just X time', regex: /\bin\s+(just\s+)?\d+\s+(minutes?|hours?|days?)\b/i },
    
    // List patterns
    { name: 'Number + superlative', regex: /\b\d+\s+(best|worst|most|top|biggest|craziest|insane|amazing)\b/i },
    { name: 'X things/ways/tips', regex: /\b\d+\s+(things?|ways?|tips?|tricks?|hacks?|reasons?|mistakes?)\b/i },
    
    // Transformation patterns
    { name: 'This X changed Y', regex: /\bthis\s+\w+\s+(changed|broke|ruined|saved|fixed)\b/i },
    { name: 'Before and after', regex: /\b(before|after)\s+(and|&)\s+(after|before)\b/i },
    
    // Discovery patterns
    { name: 'I found/discovered', regex: /\bi\s+(found|discovered|finally|just)\b/i },
    { name: 'You wont believe', regex: /\byou\s+(won.?t|will\s+never)\s+believe\b/i },
    
    // Structure patterns
    { name: 'CAPS emphasis', regex: /\b[A-Z]{4,}\b/ },
    { name: 'Question hook', regex: /\?$/ },
    { name: 'Parenthetical hook', regex: /\([^)]+\)\s*$/ },
    { name: 'Bracket context', regex: /\[[^\]]+\]/ },
    { name: 'Year tag', regex: /\b20\d{2}\b/ },
    { name: 'Emotional opener', regex: /^(i|we|my|our)\s/i },
    
    // Action patterns
    { name: 'Challenge format', regex: /\b(challenge|experiment|test)\b/i },
    { name: 'Watch/see what happens', regex: /\b(watch|see)\s+what\s+happens\b/i },
    { name: 'Wait until/for', regex: /\bwait\s+(until|for|till)\b/i },
    { name: 'Dont do this', regex: /\bdon.?t\s+(do|try|make|buy)\s+this\b/i },
    { name: 'Stop doing X', regex: /\bstop\s+(doing|using|buying|watching)\b/i },
    
    // Superlative patterns
    { name: 'Best/worst ever', regex: /\b(best|worst|biggest|craziest|most\s+\w+)\s+(ever|of\s+all\s+time)\b/i },
    { name: 'First/last time', regex: /\b(first|last)\s+time\b/i },
    { name: 'Only way to', regex: /\b(only|best)\s+way\s+to\b/i }
  ];

  // Analyze each video
  videos.forEach(v => {
    const cat = v.categoryId;
    if (!patternsByCategory[cat]) patternsByCategory[cat] = {};

    formatPatterns.forEach(p => {
      if (p.regex.test(v.title)) {
        // Track by category
        if (!patternsByCategory[cat][p.name]) {
          patternsByCategory[cat][p.name] = { count: 0, examples: [], totalViews: 0 };
        }
        patternsByCategory[cat][p.name].count++;
        patternsByCategory[cat][p.name].totalViews += v.viewCount;
        if (patternsByCategory[cat][p.name].examples.length < 2) {
          patternsByCategory[cat][p.name].examples.push(v.title);
        }

        // Track globally
        if (!allPatterns[p.name]) {
          allPatterns[p.name] = { count: 0, categories: new Set(), examples: [], totalViews: 0 };
        }
        allPatterns[p.name].count++;
        allPatterns[p.name].categories.add(cat);
        allPatterns[p.name].totalViews += v.viewCount;
        if (allPatterns[p.name].examples.length < 3) {
          allPatterns[p.name].examples.push({ title: v.title, category: cat, views: v.viewCount });
        }
      }
    });
  });

  // Find transferable patterns (appear in 2+ categories)
  const transferable = Object.entries(allPatterns)
    .filter(([_, data]) => data.categories.size >= 2)
    .map(([name, data]) => ({
      pattern: name,
      count: data.count,
      categoriesCount: data.categories.size,
      categories: Array.from(data.categories),
      avgViews: Math.round(data.totalViews / data.count),
      examples: data.examples
    }))
    .sort((a, b) => b.categoriesCount - a.categoriesCount || b.count - a.count);

  return transferable;
}

// ============================================
// OUTLIER DETECTION
// ============================================

// Get channel videos with outlier detection
app.get('/api/channels/:channelId/outliers', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const { channelId } = req.params;
    const threshold = parseFloat(req.query.threshold) || 3; // 3x above average = outlier

    // Get channel's uploads playlist
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    trackQuota('channels.list');
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();

    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;
    const channelStats = channelData.items[0].statistics;

    // Get recent videos
    trackQuota('playlistItems.list');
    const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();

    if (!videosData.items) {
      return res.json({ outliers: [], videos: [] });
    }

    // Get video statistics
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videos.list');
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();

    const statsMap = {};
    (statsData.items || []).forEach(v => {
      statsMap[v.id] = v.statistics;
    });

    // Build video list with stats
    const videos = videosData.items.map(item => {
      const videoId = item.snippet.resourceId.videoId;
      const stats = statsMap[videoId] || {};
      return {
        id: videoId,
        title: item.snippet.title,
        publishedAt: item.snippet.publishedAt,
        viewCount: parseInt(stats.viewCount) || 0,
        likeCount: parseInt(stats.likeCount) || 0
      };
    });

    // Calculate average views (excluding outliers for fair average)
    const views = videos.map(v => v.viewCount).sort((a, b) => a - b);
    const trimmedViews = views.slice(Math.floor(views.length * 0.1), Math.floor(views.length * 0.9)); // Remove top/bottom 10%
    const avgViews = trimmedViews.length > 0 
      ? trimmedViews.reduce((a, b) => a + b, 0) / trimmedViews.length 
      : views.reduce((a, b) => a + b, 0) / views.length;

    // Detect outliers
    const outliers = videos
      .filter(v => v.viewCount >= avgViews * threshold)
      .map(v => ({
        ...v,
        multiplier: Math.round((v.viewCount / avgViews) * 10) / 10,
        isOutlier: true
      }))
      .sort((a, b) => b.multiplier - a.multiplier);

    res.json({
      channelId,
      avgViews: Math.round(avgViews),
      threshold,
      outliers,
      videos: videos.map(v => ({
        ...v,
        multiplier: Math.round((v.viewCount / avgViews) * 10) / 10,
        isOutlier: v.viewCount >= avgViews * threshold
      })),
      totalVideos: videos.length
    });
  } catch (error) {
    console.error('Outlier detection error:', error);
    res.status(500).json({ error: 'Failed to detect outliers' });
  }
});

// ============================================
// TRENDING CHANNEL OUTLIER SCANNER
// ============================================
// Scan trending videos to find which are outperforming their channel's average
// This reveals truly viral titles vs just big channel videos

// Cache for channel stats (reduces API calls on repeat scans)
const channelStatsCache = {};
const CHANNEL_CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

app.post('/api/trending/scan-outliers', express.json(), async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const { videos } = req.body;
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'Videos array required' });
    }

    // Group videos by channel
    const channelVideos = {};
    videos.forEach(v => {
      if (!channelVideos[v.channelId]) {
        channelVideos[v.channelId] = [];
      }
      channelVideos[v.channelId].push(v);
    });

    const channelIds = Object.keys(channelVideos);
    const now = Date.now();

    // Limit to 25 unique channels to manage API quota
    const channelsToScan = channelIds.slice(0, 25);
    const results = {};

    // Process channels in batches of 5 for efficiency
    for (let i = 0; i < channelsToScan.length; i += 5) {
      const batch = channelsToScan.slice(i, i + 5);
      
      await Promise.all(batch.map(async (channelId) => {
        try {
          // Check cache first
          if (channelStatsCache[channelId] && 
              (now - channelStatsCache[channelId].timestamp) < CHANNEL_CACHE_DURATION) {
            results[channelId] = channelStatsCache[channelId].data;
            return;
          }

          // Fetch channel's uploads playlist
          const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
          trackQuota('channels.list');
          const channelRes = await fetch(channelUrl);
          const channelData = await channelRes.json();

          if (!channelData.items || channelData.items.length === 0) {
            results[channelId] = { error: 'Channel not found', avgViews: 0 };
            return;
          }

          const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;
          const channelName = channelData.items[0].snippet.title;

          // Get recent 20 videos from channel
          const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=20&key=${YOUTUBE_API_KEY}`;
          trackQuota('playlistItems.list');
          const videosRes = await fetch(videosUrl);
          const videosData = await videosRes.json();

          if (!videosData.items || videosData.items.length === 0) {
            results[channelId] = { error: 'No videos found', avgViews: 0, channelName };
            return;
          }

          // Get statistics for these videos
          const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
          const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
          trackQuota('videos.list');
          const statsRes = await fetch(statsUrl);
          const statsData = await statsRes.json();

          const viewCounts = (statsData.items || [])
            .map(v => parseInt(v.statistics.viewCount) || 0)
            .filter(v => v > 0);

          if (viewCounts.length === 0) {
            results[channelId] = { error: 'No view data', avgViews: 0, channelName };
            return;
          }

          // Calculate trimmed mean (remove top and bottom 10% for fair average)
          const sorted = [...viewCounts].sort((a, b) => a - b);
          const trimStart = Math.floor(sorted.length * 0.1);
          const trimEnd = Math.floor(sorted.length * 0.9) || sorted.length;
          const trimmed = sorted.slice(trimStart, trimEnd);
          const avgViews = trimmed.length > 0
            ? Math.round(trimmed.reduce((a, b) => a + b, 0) / trimmed.length)
            : Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length);

          const channelStats = {
            channelName,
            avgViews,
            videoCount: viewCounts.length,
            maxViews: Math.max(...viewCounts),
            minViews: Math.min(...viewCounts)
          };

          // Cache the stats
          channelStatsCache[channelId] = {
            timestamp: now,
            data: channelStats
          };

          results[channelId] = channelStats;
        } catch (err) {
          console.error(`Error scanning channel ${channelId}:`, err.message);
          results[channelId] = { error: err.message, avgViews: 0 };
        }
      }));
    }

    // Calculate outlier data for each video
    const outlierData = videos.map(video => {
      const channelStats = results[video.channelId];
      if (!channelStats || channelStats.error || !channelStats.avgViews) {
        return {
          videoId: video.id,
          channelId: video.channelId,
          multiplier: null,
          isOutlier: false,
          error: channelStats?.error || 'Not scanned'
        };
      }

      const multiplier = Math.round((video.viewCount / channelStats.avgViews) * 10) / 10;
      
      return {
        videoId: video.id,
        channelId: video.channelId,
        channelName: channelStats.channelName,
        channelAvgViews: channelStats.avgViews,
        videoViews: video.viewCount,
        multiplier,
        isOutlier: multiplier >= 2,
        tier: multiplier >= 10 ? 'mega' : 
              multiplier >= 5 ? 'super' : 
              multiplier >= 3 ? 'strong' : 
              multiplier >= 2 ? 'outlier' : 'normal'
      };
    });

    // Count outliers by tier
    const stats = {
      scanned: outlierData.filter(d => d.multiplier !== null).length,
      outliers: outlierData.filter(d => d.isOutlier).length,
      mega: outlierData.filter(d => d.tier === 'mega').length,
      super: outlierData.filter(d => d.tier === 'super').length,
      strong: outlierData.filter(d => d.tier === 'strong').length,
      normal: outlierData.filter(d => d.tier === 'outlier').length
    };

    res.json({
      outlierData,
      channelStats: results,
      stats,
      scannedChannels: channelsToScan.length,
      totalChannels: channelIds.length,
      cached: Object.keys(channelStatsCache).length
    });
  } catch (error) {
    console.error('Trending outlier scan error:', error);
    res.status(500).json({ error: 'Failed to scan for outliers' });
  }
});

// Available regions
app.get('/api/regions', (req, res) => {
  res.json([
    { code: 'US', name: 'United States' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'CA', name: 'Canada' },
    { code: 'AU', name: 'Australia' },
    { code: 'DE', name: 'Germany' },
    { code: 'FR', name: 'France' },
    { code: 'JP', name: 'Japan' },
    { code: 'KR', name: 'South Korea' },
    { code: 'IN', name: 'India' },
    { code: 'BR', name: 'Brazil' },
    { code: 'MX', name: 'Mexico' },
    { code: 'ES', name: 'Spain' },
    { code: 'IT', name: 'Italy' },
    { code: 'NL', name: 'Netherlands' },
    { code: 'SE', name: 'Sweden' }
  ]);
});

// ============================================
// YOUTUBE SEARCH AUTOCOMPLETE
// ============================================

// Fetch YouTube search autocomplete suggestions (no API key needed)
app.get('/api/autocomplete', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.json({ suggestions: [] });
    }

    // YouTube's unofficial autocomplete endpoint
    const url = `https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&hl=en&gl=us&gs_ri=youtube&ds=yt&q=${encodeURIComponent(q)}`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const text = await response.text();
    
    // Response is JSONP-like: window.google.ac.h([...])
    // Extract the JSON array from it
    const match = text.match(/\[.*\]/s);
    if (!match) {
      return res.json({ suggestions: [] });
    }
    
    const data = JSON.parse(match[0]);
    
    // data[1] contains suggestion arrays like [["suggestion", 0, [512,433]]]
    const suggestions = (data[1] || []).map(item => {
      const suggestion = item[0];
      // Clean up any HTML formatting YouTube might add
      return suggestion.replace(/<\/?b>/g, '').trim();
    }).filter(s => s && s.length > 0);

    res.json({
      query: q,
      suggestions: suggestions.slice(0, 15) // Limit to 15 suggestions
    });
  } catch (error) {
    console.error('Autocomplete error:', error);
    res.json({ suggestions: [] }); // Return empty on error, don't break the flow
  }
});

// ============================================
// TITLE MARKET SCOUT
// ============================================

// Analyze competitive landscape for a title
app.get('/api/market-scout', async (req, res) => {
  try {
    const { title } = req.query;
    
    if (!title || title.trim().length < 5) {
      return res.status(400).json({ error: 'Title must be at least 5 characters' });
    }

    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    // Extract key search terms from the title
    const searchTerms = extractSearchTerms(title);
    
    // Search YouTube for videos with similar titles (costs 100 quota)
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=video&q=${encodeURIComponent(searchTerms)}&maxResults=25&order=viewCount&key=${YOUTUBE_API_KEY}`;
    
    trackQuota('search.list');
    const searchResponse = await fetch(searchUrl);
    const searchData = await searchResponse.json();

    if (searchData.error) {
      return res.status(400).json({ error: searchData.error.message });
    }

    if (!searchData.items || searchData.items.length === 0) {
      return res.json({
        title,
        searchTerms,
        competitors: [],
        saturation: 'low',
        opportunity: 'high',
        analysis: {
          message: 'No significant competition found — this could be an untapped opportunity!',
          recommendations: ['This topic appears underserved — consider being first to cover it well']
        }
      });
    }

    // Get video stats for the competitors (costs 1 quota)
    const videoIds = searchData.items.map(item => item.id.videoId).join(',');
    const videosUrl = `${YOUTUBE_API_BASE}/videos?part=statistics,snippet&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    
    trackQuota('videos.list');
    const videosResponse = await fetch(videosUrl);
    const videosData = await videosResponse.json();

    // Process competitors with stats and similarity
    const competitors = videosData.items.map(item => {
      const similarity = calculateTitleSimilarity(title, item.snippet.title);
      return {
        id: item.id,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        channelId: item.snippet.channelId,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
        views: parseInt(item.statistics?.viewCount || 0),
        likes: parseInt(item.statistics?.likeCount || 0),
        comments: parseInt(item.statistics?.commentCount || 0),
        similarity: similarity
      };
    }).sort((a, b) => b.similarity - a.similarity);

    // Analyze the competitive landscape
    const analysis = analyzeCompetitiveLandscape(title, competitors);

    res.json({
      title,
      searchTerms,
      competitors: competitors.slice(0, 15), // Top 15 most relevant
      ...analysis
    });
  } catch (error) {
    console.error('Market scout error:', error);
    res.status(500).json({ error: 'Failed to analyze market: ' + error.message });
  }
});

// Extract key search terms from a title
function extractSearchTerms(title) {
  // Remove common filler words but keep important terms
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'for',
    'on', 'with', 'at', 'by', 'from', 'as', 'and', 'or', 'but', 'this',
    'that', 'it', 'i', 'you', 'my', 'your', 'we', 'they', 'be', 'have',
    'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
    'just', 'only', 'even', 'also', 'very', 'really', 'so', 'too', 'now'
  ]);
  
  // Clean title and extract words
  const cleaned = title
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Remove emojis
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));
  
  // Keep up to 5 most important terms (prefer longer/specific words)
  const sorted = cleaned.sort((a, b) => b.length - a.length);
  const terms = sorted.slice(0, 5);
  
  return terms.join(' ');
}

// Calculate similarity between two titles (0-100)
function calculateTitleSimilarity(title1, title2) {
  const words1 = new Set(title1.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 2));
  const words2 = new Set(title2.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 2));
  
  if (words1.size === 0 || words2.size === 0) return 0;
  
  // Jaccard similarity
  const intersection = new Set([...words1].filter(w => words2.has(w)));
  const union = new Set([...words1, ...words2]);
  
  const jaccard = intersection.size / union.size;
  
  // Also check for substring matches (gives partial credit for similar phrases)
  const t1Lower = title1.toLowerCase();
  const t2Lower = title2.toLowerCase();
  let substringBonus = 0;
  
  // Check for 3-word sequences
  const t1Words = t1Lower.split(/\s+/);
  for (let i = 0; i < t1Words.length - 2; i++) {
    const phrase = t1Words.slice(i, i + 3).join(' ');
    if (t2Lower.includes(phrase)) substringBonus += 0.15;
  }
  
  return Math.min(100, Math.round((jaccard + Math.min(substringBonus, 0.3)) * 100));
}

// Analyze competitive landscape
function analyzeCompetitiveLandscape(title, competitors) {
  if (!competitors || competitors.length === 0) {
    return {
      saturation: 'low',
      opportunity: 'high',
      saturationScore: 10,
      analysis: {
        message: 'Very low competition — potential blue ocean opportunity!',
        recommendations: ['Be the first to create definitive content on this topic']
      }
    };
  }

  // Calculate metrics
  const totalViews = competitors.reduce((sum, c) => sum + c.views, 0);
  const avgViews = Math.round(totalViews / competitors.length);
  const maxViews = Math.max(...competitors.map(c => c.views));
  const highSimilarityCount = competitors.filter(c => c.similarity >= 60).length;
  const viralCount = competitors.filter(c => c.views >= 1000000).length;
  
  // Calculate saturation score (0-100, higher = more saturated)
  let saturationScore = 0;
  saturationScore += Math.min(30, highSimilarityCount * 6); // Similar titles
  saturationScore += Math.min(25, viralCount * 8); // Viral competitors
  saturationScore += Math.min(25, Math.log10(avgViews + 1) * 3); // View volume
  saturationScore += Math.min(20, competitors.length * 0.8); // Number of competitors
  saturationScore = Math.round(Math.min(100, saturationScore));

  // Determine saturation level
  let saturation, opportunity;
  if (saturationScore <= 30) {
    saturation = 'low';
    opportunity = 'high';
  } else if (saturationScore <= 55) {
    saturation = 'medium';
    opportunity = 'medium';
  } else if (saturationScore <= 75) {
    saturation = 'high';
    opportunity = 'low';
  } else {
    saturation = 'very-high';
    opportunity = 'very-low';
  }

  // Generate insights
  const insights = [];
  const recommendations = [];
  const differentiators = [];

  // View analysis
  if (maxViews >= 10000000) {
    insights.push(`🏆 Top competitor has ${formatViews(maxViews)} views — this is a proven topic`);
  } else if (maxViews >= 1000000) {
    insights.push(`📈 Top competitor has ${formatViews(maxViews)} views — significant interest exists`);
  } else if (maxViews >= 100000) {
    insights.push(`📊 Moderate interest — top video has ${formatViews(maxViews)} views`);
  } else {
    insights.push(`🔍 Low view counts suggest niche or emerging topic`);
  }

  // Similarity analysis
  if (highSimilarityCount >= 5) {
    insights.push(`⚠️ ${highSimilarityCount} videos have very similar titles — differentiation is crucial`);
    recommendations.push('Consider a unique angle or format to stand out');
  } else if (highSimilarityCount >= 2) {
    insights.push(`📋 ${highSimilarityCount} competing videos with similar titles`);
  } else {
    insights.push('✨ Your title concept appears relatively unique');
  }

  // Recency check
  const recentCompetitors = competitors.filter(c => {
    const age = Date.now() - new Date(c.publishedAt).getTime();
    return age < 30 * 24 * 60 * 60 * 1000; // 30 days
  });
  if (recentCompetitors.length >= 3) {
    insights.push(`🔥 ${recentCompetitors.length} videos published in last 30 days — trending topic!`);
  }

  // Generate differentiation suggestions based on what competitors are missing
  const competitorTitles = competitors.map(c => c.title.toLowerCase()).join(' ');
  
  if (!competitorTitles.includes('2024') && !competitorTitles.includes('2025') && !competitorTitles.includes('2026')) {
    differentiators.push({ type: 'year', text: 'Add current year for freshness', example: `${title} (2026)` });
  }
  if (!/\d+/.test(competitorTitles.slice(0, 500))) {
    differentiators.push({ type: 'number', text: 'Add specific numbers for credibility', example: title.replace(/\b(tips|things|ways|reasons)\b/i, '7 $1') });
  }
  if (!/\?$/.test(competitorTitles.slice(0, 500))) {
    differentiators.push({ type: 'question', text: 'Try question format for engagement', example: `${title}?` });
  }
  if (!/\bhow\s+(to|i)\b/i.test(competitorTitles.slice(0, 500))) {
    differentiators.push({ type: 'how-to', text: 'Tutorial/how-to angle is underused', example: `How To ${title.replace(/^(how to|how i)/i, '')}` });
  }
  if (!/[\[\(]/.test(competitorTitles.slice(0, 500))) {
    differentiators.push({ type: 'brackets', text: 'Add context in brackets', example: `${title} [Complete Guide]` });
  }
  
  // Add recommendations based on saturation
  if (saturation === 'very-high' || saturation === 'high') {
    recommendations.push('Focus on a specific niche within this topic');
    recommendations.push('Consider a unique format (challenge, experiment, reaction)');
    recommendations.push('Target long-tail keywords for less competition');
  } else if (saturation === 'medium') {
    recommendations.push('Quality and depth can help you compete effectively');
    recommendations.push('Optimize thumbnail and hook to maximize CTR');
  } else {
    recommendations.push('Great opportunity — prioritize being comprehensive');
    recommendations.push('Establish authority early in this space');
  }

  return {
    saturation,
    opportunity,
    saturationScore,
    metrics: {
      competitorCount: competitors.length,
      avgViews,
      maxViews,
      highSimilarityCount,
      viralCount,
      recentCount: recentCompetitors.length
    },
    analysis: {
      insights,
      recommendations,
      differentiators
    }
  };
}

// Format view count for display
function formatViews(views) {
  if (views >= 1000000000) return (views / 1000000000).toFixed(1) + 'B';
  if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M';
  if (views >= 1000) return (views / 1000).toFixed(1) + 'K';
  return views.toString();
}

// Analyze titles for patterns (with optional recency weighting)
app.post('/api/analyze', express.json(), (req, res) => {
  try {
    const { titles, videosWithDates } = req.body;
    
    // Support both simple titles array and full video objects with dates
    if (videosWithDates && Array.isArray(videosWithDates)) {
      const analysis = analyzePatternsWithRecency(videosWithDates);
      res.json(analysis);
    } else if (titles && Array.isArray(titles) && titles.length > 0) {
      const analysis = analyzePatterns(titles);
      res.json(analysis);
    } else {
      return res.status(400).json({ error: 'titles array or videosWithDates required' });
    }
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// ============================================
// RECENCY WEIGHTING
// ============================================

// Calculate recency weight (1.0 for today, decays over time)
function getRecencyWeight(publishedAt) {
  if (!publishedAt) return 0.5;
  
  const now = Date.now();
  const published = new Date(publishedAt).getTime();
  const ageMs = now - published;
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  
  // Weights: last 7 days = 1.0-0.8, 7-30 days = 0.8-0.5, 30+ days = 0.5-0.2
  if (ageDays <= 7) return 1.0 - (ageDays / 7) * 0.2;
  if (ageDays <= 30) return 0.8 - ((ageDays - 7) / 23) * 0.3;
  if (ageDays <= 90) return 0.5 - ((ageDays - 30) / 60) * 0.3;
  return 0.2;
}

// Analyze patterns with recency weighting
function analyzePatternsWithRecency(videos) {
  // Filter to valid videos with titles
  const validVideos = videos.filter(v => v.title);
  
  // Apply recency weights
  const weightedVideos = validVideos.map(v => ({
    ...v,
    recencyWeight: getRecencyWeight(v.publishedAt)
  }));

  // Separate into time buckets for trend analysis
  const now = Date.now();
  const buckets = {
    last7Days: weightedVideos.filter(v => {
      const age = (now - new Date(v.publishedAt).getTime()) / (1000 * 60 * 60 * 24);
      return age <= 7;
    }),
    last30Days: weightedVideos.filter(v => {
      const age = (now - new Date(v.publishedAt).getTime()) / (1000 * 60 * 60 * 24);
      return age <= 30;
    }),
    older: weightedVideos.filter(v => {
      const age = (now - new Date(v.publishedAt).getTime()) / (1000 * 60 * 60 * 24);
      return age > 30;
    })
  };

  // Run standard analysis
  const titles = validVideos.map(v => v.title);
  const baseAnalysis = analyzePatterns(titles);

  // Analyze recent trends (last 7 days vs older)
  const recentPatterns = analyzePatternFrequency(buckets.last7Days.map(v => v.title));
  const olderPatterns = analyzePatternFrequency(buckets.older.map(v => v.title));

  // Identify emerging vs fading patterns
  const trendingPatterns = [];
  const fadingPatterns = [];

  Object.keys(recentPatterns).forEach(pattern => {
    const recentPct = buckets.last7Days.length > 0 
      ? (recentPatterns[pattern] / buckets.last7Days.length) * 100 
      : 0;
    const olderPct = buckets.older.length > 0 
      ? ((olderPatterns[pattern] || 0) / buckets.older.length) * 100 
      : 0;

    if (recentPct > olderPct + 10) {
      trendingPatterns.push({ pattern, recentPct: Math.round(recentPct), olderPct: Math.round(olderPct), change: '+' });
    } else if (olderPct > recentPct + 10) {
      fadingPatterns.push({ pattern, recentPct: Math.round(recentPct), olderPct: Math.round(olderPct), change: '-' });
    }
  });

  // Extract trending topics from videos with view data
  const trendingTopics = extractTrendingTopics(validVideos);

  return {
    ...baseAnalysis,
    recencyAnalysis: {
      last7Days: buckets.last7Days.length,
      last30Days: buckets.last30Days.length,
      older: buckets.older.length,
      trendingPatterns: trendingPatterns.slice(0, 5),
      fadingPatterns: fadingPatterns.slice(0, 5)
    },
    trendingTopics
  };
}

// Helper: analyze pattern frequency in a set of titles
function analyzePatternFrequency(titles) {
  const patterns = {
    'emoji': 0,
    'numbers': 0,
    'questions': 0,
    'caps': 0,
    'brackets': 0,
    'year': 0
  };

  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;

  titles.forEach(title => {
    if (emojiRegex.test(title)) patterns.emoji++;
    if (/\d/.test(title)) patterns.numbers++;
    if (title.includes('?')) patterns.questions++;
    if (/\b[A-Z]{2,}\b/.test(title)) patterns.caps++;
    if (/[\[\(]/.test(title)) patterns.brackets++;
    if (/20\d{2}/.test(title)) patterns.year++;
  });

  return patterns;
}

// Pattern analysis functions
function analyzePatterns(titles) {
  // Stop words to filter out
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'it', 'as', 'be', 'this', 'that',
    'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do',
    'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'i', 'you',
    'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my',
    'your', 'his', 'its', 'our', 'their', 'what', 'which', 'who', 'whom',
    'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few',
    'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
    'own', 'same', 'so', 'than', 'too', 'very', 'just', 'also', 'now',
    'here', 'there', 'then', 'once', 'if', 'about', 'into', 'through',
    'during', 'before', 'after', 'above', 'below', 'between', 'under',
    'again', 'further', 'while', 'get', 'got', 'new', 'one', 'out', 'up'
  ]);

  // Word frequency analysis
  const wordFreq = {};
  const bigramFreq = {};
  const trigramFreq = {};
  
  // Pattern counters
  let emojiCount = 0;
  let numberCount = 0;
  let questionCount = 0;
  let capsWordCount = 0;
  let colonCount = 0;
  let pipeCount = 0;
  let bracketCount = 0;
  let hashtagCount = 0;
  
  // Length stats
  const lengths = [];
  const wordCounts = [];
  
  // Power words
  const powerWords = new Set([
    'amazing', 'best', 'biggest', 'breaking', 'crazy', 'epic', 'exclusive',
    'finally', 'first', 'free', 'huge', 'important', 'incredible', 'insane',
    'last', 'latest', 'leaked', 'massive', 'mind-blowing', 'must', 'never',
    'new', 'official', 'only', 'perfect', 'real', 'secret', 'shocking',
    'simple', 'top', 'ultimate', 'unbelievable', 'watch', 'worst', 'wrong'
  ]);
  const powerWordUsage = {};
  
  // Opening patterns
  const openingPatterns = {};
  
  // Emojis found
  const emojiUsage = {};

  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;

  titles.forEach(title => {
    // Length stats
    lengths.push(title.length);
    
    // Clean title for word analysis
    const cleanTitle = title
      .toLowerCase()
      .replace(emojiRegex, ' ')
      .replace(/[^\w\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    const words = cleanTitle.split(' ').filter(w => w.length > 1);
    wordCounts.push(words.length);
    
    // Word frequency (excluding stop words)
    words.forEach(word => {
      if (!stopWords.has(word) && word.length > 2) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
      
      // Power word tracking
      if (powerWords.has(word)) {
        powerWordUsage[word] = (powerWordUsage[word] || 0) + 1;
      }
    });
    
    // Bigrams
    for (let i = 0; i < words.length - 1; i++) {
      if (!stopWords.has(words[i]) || !stopWords.has(words[i + 1])) {
        const bigram = `${words[i]} ${words[i + 1]}`;
        bigramFreq[bigram] = (bigramFreq[bigram] || 0) + 1;
      }
    }
    
    // Trigrams
    for (let i = 0; i < words.length - 2; i++) {
      const trigram = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
      trigramFreq[trigram] = (trigramFreq[trigram] || 0) + 1;
    }
    
    // Opening pattern (first 2-3 words)
    if (words.length >= 2) {
      const opening = words.slice(0, 2).join(' ');
      openingPatterns[opening] = (openingPatterns[opening] || 0) + 1;
    }
    
    // Pattern detection
    if (emojiRegex.test(title)) {
      emojiCount++;
      const emojis = title.match(emojiRegex) || [];
      emojis.forEach(e => {
        emojiUsage[e] = (emojiUsage[e] || 0) + 1;
      });
    }
    if (/\d/.test(title)) numberCount++;
    if (title.includes('?')) questionCount++;
    if (/\b[A-Z]{2,}\b/.test(title)) capsWordCount++;
    if (title.includes(':')) colonCount++;
    if (title.includes('|')) pipeCount++;
    if (/[\[\(]/.test(title)) bracketCount++;
    if (title.includes('#')) hashtagCount++;
  });

  const total = titles.length;
  
  // Sort and get top items
  const sortByValue = obj => Object.entries(obj)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([word, count]) => ({ word, count, percentage: Math.round((count / total) * 100) }));

  // Length distribution buckets
  const lengthBuckets = { '0-30': 0, '31-40': 0, '41-50': 0, '51-60': 0, '61-70': 0, '71+': 0 };
  lengths.forEach(len => {
    if (len <= 30) lengthBuckets['0-30']++;
    else if (len <= 40) lengthBuckets['31-40']++;
    else if (len <= 50) lengthBuckets['41-50']++;
    else if (len <= 60) lengthBuckets['51-60']++;
    else if (len <= 70) lengthBuckets['61-70']++;
    else lengthBuckets['71+']++;
  });

  // Word position analysis (where do common words appear?)
  const positionWords = { start: {}, middle: {}, end: {} };
  titles.forEach(title => {
    const clean = title.toLowerCase().replace(/[^\w\s]/g, ' ').trim();
    const words = clean.split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));
    if (words.length >= 3) {
      words.slice(0, 2).forEach(w => positionWords.start[w] = (positionWords.start[w] || 0) + 1);
      words.slice(2, -2).forEach(w => positionWords.middle[w] = (positionWords.middle[w] || 0) + 1);
      words.slice(-2).forEach(w => positionWords.end[w] = (positionWords.end[w] || 0) + 1);
    }
  });

  return {
    totalTitles: total,

    // Length distribution
    lengthDistribution: lengthBuckets,
    
    // Length analysis
    lengthStats: {
      min: Math.min(...lengths),
      max: Math.max(...lengths),
      avg: Math.round(lengths.reduce((a, b) => a + b, 0) / total),
      median: lengths.sort((a, b) => a - b)[Math.floor(total / 2)]
    },
    
    // Word count analysis
    wordCountStats: {
      min: Math.min(...wordCounts),
      max: Math.max(...wordCounts),
      avg: Math.round(wordCounts.reduce((a, b) => a + b, 0) / total * 10) / 10
    },
    
    // Pattern percentages
    patterns: {
      emoji: { count: emojiCount, percentage: Math.round((emojiCount / total) * 100) },
      numbers: { count: numberCount, percentage: Math.round((numberCount / total) * 100) },
      questions: { count: questionCount, percentage: Math.round((questionCount / total) * 100) },
      capsWords: { count: capsWordCount, percentage: Math.round((capsWordCount / total) * 100) },
      colons: { count: colonCount, percentage: Math.round((colonCount / total) * 100) },
      pipes: { count: pipeCount, percentage: Math.round((pipeCount / total) * 100) },
      brackets: { count: bracketCount, percentage: Math.round((bracketCount / total) * 100) },
      hashtags: { count: hashtagCount, percentage: Math.round((hashtagCount / total) * 100) }
    },
    
    // Word analysis
    topWords: sortByValue(wordFreq),
    topBigrams: sortByValue(bigramFreq).filter(b => b.count > 1),
    topTrigrams: sortByValue(trigramFreq).filter(t => t.count > 1),
    
    // Power words
    powerWords: sortByValue(powerWordUsage),
    
    // Emojis
    topEmojis: sortByValue(emojiUsage),
    
    // Opening patterns
    openingPatterns: sortByValue(openingPatterns).filter(p => p.count > 1),

    // Word positions
    wordPositions: {
      start: sortByValue(positionWords.start).slice(0, 10),
      middle: sortByValue(positionWords.middle).slice(0, 10),
      end: sortByValue(positionWords.end).slice(0, 10)
    }
  };
}

// ============================================
// TRENDING TOPICS EXTRACTION
// ============================================

// Extract meaningful topics from titles with view data
function extractTrendingTopics(videos) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'it', 'as', 'be', 'this', 'that',
    'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do',
    'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'must', 'shall', 'can', 'need', 'i', 'you', 'he', 'she', 'we', 'they',
    'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'its', 'our',
    'their', 'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how',
    'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
    'just', 'also', 'now', 'here', 'there', 'then', 'once', 'if', 'about',
    'into', 'through', 'during', 'before', 'after', 'above', 'below',
    'between', 'under', 'again', 'further', 'while', 'get', 'got', 'new',
    'one', 'out', 'up', 'first', 'last', 'best', 'worst', 'top', 'ever',
    'why', 'how', 'what', 'who', 'when', 'where', 'watch', 'video', 'vs'
  ]);

  // Generic YouTube words to filter
  const genericWords = new Set([
    'official', 'trailer', 'teaser', 'clip', 'scene', 'episode', 'part',
    'season', 'full', 'hd', '4k', 'reaction', 'review', 'explained',
    'tutorial', 'guide', 'tips', 'tricks', 'highlights', 'compilation',
    'challenge', 'try', 'test', 'unboxing', 'haul', 'vlog', 'day', 'life',
    'morning', 'night', 'routine', 'hour', 'minute', 'second', 'time',
    'year', 'month', 'week', 'real', 'fake', 'true', 'live', 'stream'
  ]);

  const topicData = {};  // topic -> { count, totalViews, videos: [] }
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;

  videos.forEach(video => {
    if (!video.title) return;
    
    const views = parseInt(video.viewCount) || 0;
    const title = video.title;
    
    // Extract potential topics (capitalized words, proper nouns, key terms)
    const cleanTitle = title
      .replace(emojiRegex, ' ')
      .replace(/[^\w\s'-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Get words preserving case for proper noun detection
    const rawWords = cleanTitle.split(' ').filter(w => w.length > 2);
    
    // Identify topics: proper nouns (capitalized) or important lowercase words
    const extractedTopics = new Set();
    
    // Check for multi-word proper nouns (e.g., "Taylor Swift", "Grand Theft Auto")
    for (let i = 0; i < rawWords.length; i++) {
      const word = rawWords[i];
      const lowerWord = word.toLowerCase();
      
      // Skip stop words and generic words
      if (stopWords.has(lowerWord) || genericWords.has(lowerWord)) continue;
      if (word.length < 3) continue;
      
      // Check for capitalized word (proper noun candidate)
      const isCapitalized = word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase();
      
      // Multi-word proper nouns (consecutive capitalized words)
      if (isCapitalized && i < rawWords.length - 1) {
        const nextWord = rawWords[i + 1];
        const nextLower = nextWord.toLowerCase();
        const nextIsCapitalized = nextWord[0] === nextWord[0].toUpperCase() && nextWord[0] !== nextWord[0].toLowerCase();
        
        if (nextIsCapitalized && !stopWords.has(nextLower) && nextWord.length > 2) {
          // Found a multi-word proper noun
          const compound = `${word} ${nextWord}`;
          extractedTopics.add(compound);
          i++; // Skip next word
          continue;
        }
      }
      
      // Single capitalized words (likely proper nouns/brands/names)
      if (isCapitalized && word.length >= 3) {
        extractedTopics.add(word);
      }
      
      // Also include important lowercase words that aren't too generic
      if (!isCapitalized && lowerWord.length >= 4 && !stopWords.has(lowerWord) && !genericWords.has(lowerWord)) {
        // Check if it's a meaningful content word
        const contentIndicators = ['game', 'phone', 'car', 'movie', 'show', 'song', 'album', 'series', 'brand', 'app'];
        const isContent = contentIndicators.some(ind => lowerWord.includes(ind)) || lowerWord.length >= 5;
        if (isContent) {
          extractedTopics.add(word.toLowerCase());
        }
      }
    }
    
    // Add to topic data
    extractedTopics.forEach(topic => {
      // Normalize: use title case for proper nouns, lowercase for others
      const normalizedTopic = topic.includes(' ') || topic[0] === topic[0].toUpperCase()
        ? topic
        : topic.toLowerCase();
      
      if (!topicData[normalizedTopic]) {
        topicData[normalizedTopic] = { count: 0, totalViews: 0, videos: [] };
      }
      topicData[normalizedTopic].count++;
      topicData[normalizedTopic].totalViews += views;
      if (topicData[normalizedTopic].videos.length < 3) {
        topicData[normalizedTopic].videos.push({
          title: title.slice(0, 60) + (title.length > 60 ? '...' : ''),
          views
        });
      }
    });
  });

  // Convert to array and calculate stats
  const topics = Object.entries(topicData)
    .filter(([_, data]) => data.count >= 2)  // At least 2 appearances
    .map(([topic, data]) => ({
      topic,
      count: data.count,
      totalViews: data.totalViews,
      avgViews: Math.round(data.totalViews / data.count),
      examples: data.videos.sort((a, b) => b.views - a.views).slice(0, 2)
    }));

  // Sort by total views (default)
  topics.sort((a, b) => b.totalViews - a.totalViews);

  // Mark "hot" topics (top 20% by views + count combo)
  const maxViews = topics[0]?.totalViews || 1;
  const maxCount = Math.max(...topics.map(t => t.count), 1);
  
  topics.forEach(t => {
    const viewScore = t.totalViews / maxViews;
    const countScore = t.count / maxCount;
    t.hotScore = (viewScore * 0.7 + countScore * 0.3);
    t.isHot = t.hotScore > 0.6;
  });

  return topics.slice(0, 30);  // Return top 30 topics
}

// Score a single title (with optional niche context)
// Default scoring weights (each out of 20)
const DEFAULT_WEIGHTS = {
  length: 1.0,
  clarity: 1.0,
  emotion: 1.0,
  curiosity: 1.0,
  specificity: 1.0
};

app.post('/api/score', express.json(), (req, res) => {
  try {
    const { title, niche, weights } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }

    // Merge custom weights with defaults
    const customWeights = weights ? { ...DEFAULT_WEIGHTS, ...weights } : DEFAULT_WEIGHTS;
    
    const result = scoreTitle(title, niche, customWeights);
    res.json(result);
  } catch (error) {
    console.error('Scoring error:', error);
    res.status(500).json({ error: 'Scoring failed' });
  }
});

// "What If" Score Simulator - show potential improvements
app.post('/api/whatif', express.json(), (req, res) => {
  try {
    const { title, niche, weights } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }

    const customWeights = weights ? { ...DEFAULT_WEIGHTS, ...weights } : DEFAULT_WEIGHTS;
    const currentScore = scoreTitle(title, niche, customWeights);
    const improvements = [];
    
    const cleanTitle = title.trim();
    const lowerTitle = cleanTitle.toLowerCase();
    
    // Helper to test improvement
    const testImprovement = (newTitle, label, icon) => {
      const newScore = scoreTitle(newTitle, niche, customWeights);
      const gain = newScore.score - currentScore.score;
      if (gain > 0) {
        return { label, icon, gain, newTitle, newScore: newScore.score };
      }
      return null;
    };
    
    // Check for emoji
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle);
    if (!hasEmoji) {
      const testEmojis = ['🔥', '💡', '✨', '🚀', '⚡'];
      for (const emoji of testEmojis) {
        const result = testImprovement(`${cleanTitle} ${emoji}`, `Add ${emoji} emoji`, '😀');
        if (result) {
          improvements.push(result);
          break;
        }
      }
    }
    
    // Check for number
    const hasNumber = /\d/.test(cleanTitle);
    if (!hasNumber) {
      const result = testImprovement(`5 ${cleanTitle}`, 'Add a number (e.g., "5 Ways...")', '🔢');
      if (result) improvements.push(result);
    }
    
    // Check for question
    const hasQuestion = cleanTitle.includes('?');
    if (!hasQuestion) {
      const result = testImprovement(`${cleanTitle}?`, 'Make it a question', '❓');
      if (result) improvements.push(result);
    }
    
    // Check for year
    const hasYear = /20\d{2}/.test(cleanTitle);
    if (!hasYear) {
      const result = testImprovement(`${cleanTitle} (2026)`, 'Add current year', '📅');
      if (result) improvements.push(result);
    }
    
    // Check for brackets
    const hasBrackets = /[\[\(]/.test(cleanTitle);
    if (!hasBrackets) {
      const result = testImprovement(`${cleanTitle} [Must See]`, 'Add brackets (e.g., [Guide])', '📎');
      if (result) improvements.push(result);
    }
    
    // Check length optimization
    const len = cleanTitle.length;
    if (len < 35) {
      const result = testImprovement(`${cleanTitle} - Here's What Happened`, 'Make it longer (40-60 chars optimal)', '📏');
      if (result) improvements.push(result);
    } else if (len > 70) {
      const shortened = cleanTitle.substring(0, 55) + '...';
      const words = cleanTitle.split(' ').slice(0, -2).join(' ');
      if (words.length >= 40 && words.length <= 60) {
        const result = testImprovement(words, `Shorten to ~${words.length} chars`, '✂️');
        if (result) improvements.push(result);
      }
    }
    
    // Check for power words
    const powerWords = ['amazing', 'incredible', 'secret', 'ultimate', 'revealed', 'truth', 'shocking'];
    const hasPowerWord = powerWords.some(w => lowerTitle.includes(w));
    if (!hasPowerWord) {
      const testWords = [
        { word: 'SECRET', prefix: 'The ' },
        { word: 'ULTIMATE', prefix: 'The ' },
        { word: 'Amazing', suffix: ' Results' }
      ];
      for (const test of testWords) {
        const newTitle = test.prefix 
          ? `${test.prefix}${test.word} ${cleanTitle}` 
          : `${cleanTitle}: ${test.word}${test.suffix || ''}`;
        const result = testImprovement(newTitle, `Add power word "${test.word}"`, '⚡');
        if (result) {
          improvements.push(result);
          break;
        }
      }
    }
    
    // Check for "How to" pattern
    const hasHowTo = /^(how|why|what)/i.test(cleanTitle);
    if (!hasHowTo && !hasQuestion) {
      const result = testImprovement(`How To ${cleanTitle}`, 'Start with "How To"', '🎯');
      if (result) improvements.push(result);
    }
    
    // Check for colon (topic: detail structure)
    const hasColon = cleanTitle.includes(':');
    if (!hasColon && cleanTitle.length > 30) {
      const midPoint = Math.floor(cleanTitle.length / 2);
      const spaceIndex = cleanTitle.indexOf(' ', midPoint);
      if (spaceIndex > 0) {
        const withColon = cleanTitle.substring(0, spaceIndex) + ':' + cleanTitle.substring(spaceIndex);
        const result = testImprovement(withColon, 'Add colon structure', '📝');
        if (result) improvements.push(result);
      }
    }
    
    // Check for capitalization improvement
    if (cleanTitle === cleanTitle.toLowerCase()) {
      const properCase = cleanTitle.split(' ')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
      const result = testImprovement(properCase, 'Use proper capitalization', '🔤');
      if (result) improvements.push(result);
    }
    
    // Sort by gain (highest first) and limit to top 5
    improvements.sort((a, b) => b.gain - a.gain);
    const topImprovements = improvements.slice(0, 6);
    
    // Calculate max potential score
    let maxPotentialTitle = cleanTitle;
    let maxPotentialScore = currentScore.score;
    for (const imp of topImprovements.slice(0, 3)) {
      const test = scoreTitle(imp.newTitle, niche, customWeights);
      if (test.score > maxPotentialScore) {
        maxPotentialScore = test.score;
        maxPotentialTitle = imp.newTitle;
      }
    }
    
    res.json({
      currentTitle: cleanTitle,
      currentScore: currentScore.score,
      currentGrade: currentScore.grade,
      improvements: topImprovements,
      maxPotentialScore,
      maxPotentialTitle,
      potentialGain: maxPotentialScore - currentScore.score
    });
  } catch (error) {
    console.error('What-if error:', error);
    res.status(500).json({ error: 'What-if analysis failed' });
  }
});

// Get weight presets for different niches
app.get('/api/score/presets', (req, res) => {
  res.json({
    default: { ...DEFAULT_WEIGHTS },
    presets: {
      tutorial: { length: 1.0, clarity: 1.5, emotion: 0.5, curiosity: 1.0, specificity: 1.5 },
      entertainment: { length: 0.8, clarity: 0.8, emotion: 1.5, curiosity: 1.5, specificity: 0.5 },
      news: { length: 1.0, clarity: 1.2, emotion: 1.0, curiosity: 1.0, specificity: 1.5 },
      gaming: { length: 0.8, clarity: 1.0, emotion: 1.5, curiosity: 1.0, specificity: 0.8 },
      tech: { length: 1.0, clarity: 1.2, emotion: 0.8, curiosity: 1.0, specificity: 1.5 },
      vlog: { length: 0.8, clarity: 1.0, emotion: 1.5, curiosity: 1.2, specificity: 0.5 }
    }
  });
});

// ============================================
// SCORE IMPROVEMENT ROADMAP
// ============================================

app.post('/api/score-roadmap', express.json(), (req, res) => {
  try {
    const { title, targetScore = 85 } = req.body;
    
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({ error: 'Valid title is required (min 3 characters)' });
    }
    
    const cleanTitle = title.trim();
    const currentResult = scoreTitle(cleanTitle);
    const currentScore = currentResult.score;
    
    // If already at or above target, provide different feedback
    if (currentScore >= targetScore) {
      return res.json({
        currentTitle: cleanTitle,
        currentScore,
        currentGrade: currentResult.grade,
        atTarget: true,
        message: `Great job! Your title already scores ${currentScore}/100, which meets or exceeds your target of ${targetScore}.`,
        roadmap: [],
        celebrationTips: [
          'Consider A/B testing this against a variation',
          'Save this title to your Swipe File for future reference',
          'Use this title structure as a template for similar content'
        ]
      });
    }
    
    const lowerTitle = cleanTitle.toLowerCase();
    const roadmap = [];
    let runningTitle = cleanTitle;
    let runningScore = currentScore;
    
    // Analyze what's missing and build improvement steps
    const improvements = [];
    
    // Check length
    const len = cleanTitle.length;
    if (len < 40) {
      improvements.push({
        priority: 1,
        category: 'length',
        icon: '📏',
        issue: 'Title is too short',
        action: 'Expand to 40-60 characters for optimal YouTube display',
        estimatedGain: 10,
        examples: [
          `${cleanTitle} - Complete Guide`,
          `${cleanTitle} (Step by Step)`,
          `${cleanTitle}: What You Need to Know`
        ]
      });
    } else if (len > 70) {
      improvements.push({
        priority: 1,
        category: 'length',
        icon: '✂️',
        issue: 'Title may get truncated',
        action: 'Shorten to under 60 characters',
        estimatedGain: 5,
        examples: [cleanTitle.substring(0, 55) + '...']
      });
    }
    
    // Check for numbers
    const hasNumber = /\d/.test(cleanTitle);
    if (!hasNumber) {
      improvements.push({
        priority: 2,
        category: 'specificity',
        icon: '🔢',
        issue: 'No specific numbers',
        action: 'Add a number for specificity and credibility',
        estimatedGain: 10,
        examples: [
          `5 ${cleanTitle}`,
          `${cleanTitle} in 7 Steps`,
          `${cleanTitle} (10X Results)`
        ]
      });
    }
    
    // Check for power words
    const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
      'best', 'worst', 'top', 'first', 'last', 'only', 'new', 'free', 'easy', 'simple', 
      'fast', 'quick', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'epic'];
    const hasPowerWord = powerWords.some(w => lowerTitle.includes(w));
    if (!hasPowerWord) {
      improvements.push({
        priority: 2,
        category: 'hooks',
        icon: '⚡',
        issue: 'Missing power words',
        action: 'Add a high-impact word that triggers emotion',
        estimatedGain: 10,
        examples: [
          `The ULTIMATE ${cleanTitle}`,
          `${cleanTitle} (REVEALED)`,
          `INSANE ${cleanTitle}`
        ]
      });
    }
    
    // Check for curiosity hooks
    const curiosityPatterns = [/why\s/i, /how\s/i, /what\s/i, /secret/i, /truth/i, /reveal/i, /hidden/i];
    const hasCuriosity = curiosityPatterns.some(p => p.test(cleanTitle));
    if (!hasCuriosity) {
      improvements.push({
        priority: 3,
        category: 'hooks',
        icon: '🎣',
        issue: 'No curiosity hook',
        action: 'Add a pattern that creates intrigue',
        estimatedGain: 10,
        examples: [
          `Why ${cleanTitle} Works`,
          `How To ${cleanTitle}`,
          `What ${cleanTitle} Really Means`,
          `The Truth About ${cleanTitle}`
        ]
      });
    }
    
    // Check for question format
    const hasQuestion = cleanTitle.includes('?');
    if (!hasQuestion && !hasCuriosity) {
      improvements.push({
        priority: 4,
        category: 'hooks',
        icon: '❓',
        issue: 'Not a question',
        action: 'Questions increase click-through by creating open loops',
        estimatedGain: 8,
        examples: [
          `${cleanTitle}?`,
          `Is ${cleanTitle} Worth It?`,
          `Does ${cleanTitle} Actually Work?`
        ]
      });
    }
    
    // Check for emoji
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle);
    if (!hasEmoji) {
      improvements.push({
        priority: 5,
        category: 'visual',
        icon: '😀',
        issue: 'No emoji',
        action: 'Add 1-2 relevant emojis for visual pop',
        estimatedGain: 5,
        examples: [
          `${cleanTitle} 🔥`,
          `🚀 ${cleanTitle}`,
          `${cleanTitle} ✨`
        ]
      });
    }
    
    // Check for brackets
    const hasBrackets = /[\[\(].*[\]\)]/.test(cleanTitle);
    if (!hasBrackets && len < 55) {
      improvements.push({
        priority: 5,
        category: 'structure',
        icon: '📎',
        issue: 'No bracketed context',
        action: 'Add brackets for extra context or credibility',
        estimatedGain: 5,
        examples: [
          `${cleanTitle} [Full Guide]`,
          `${cleanTitle} (2026)`,
          `${cleanTitle} [Watch This]`
        ]
      });
    }
    
    // Check for year reference
    const hasYear = /20\d{2}/.test(cleanTitle);
    if (!hasYear && !hasBrackets) {
      improvements.push({
        priority: 6,
        category: 'timing',
        icon: '📅',
        issue: 'No year reference',
        action: 'Adding current year signals fresh content',
        estimatedGain: 3,
        examples: [
          `${cleanTitle} (2026)`,
          `${cleanTitle} | 2026 Edition`,
          `${cleanTitle} - Updated 2026`
        ]
      });
    }
    
    // Check for colon/structure
    const hasColon = cleanTitle.includes(':') || cleanTitle.includes('|');
    if (!hasColon && len > 25 && len < 50) {
      improvements.push({
        priority: 6,
        category: 'structure',
        icon: '📝',
        issue: 'No clear structure',
        action: 'Add colon or pipe for topic:detail format',
        estimatedGain: 3,
        examples: [
          cleanTitle.replace(/(\s+)(\w+)$/, ': $2'),
          `${cleanTitle}: Complete Breakdown`
        ]
      });
    }
    
    // Sort by priority and estimated gain
    improvements.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.estimatedGain - a.estimatedGain;
    });
    
    // Build the roadmap with running totals
    let accumulatedGain = 0;
    let stepNumber = 1;
    
    for (const imp of improvements) {
      // Test an actual improvement
      const testTitle = imp.examples[0];
      const testResult = scoreTitle(testTitle);
      const actualGain = testResult.score - runningScore;
      
      if (actualGain > 0) {
        accumulatedGain += actualGain;
        const projectedScore = Math.min(100, currentScore + accumulatedGain);
        
        roadmap.push({
          step: stepNumber++,
          category: imp.category,
          icon: imp.icon,
          issue: imp.issue,
          action: imp.action,
          actualGain,
          runningTotal: projectedScore,
          examples: imp.examples,
          applied: testTitle
        });
        
        runningTitle = testTitle;
        runningScore = testResult.score;
        
        // Stop if we've reached the target
        if (projectedScore >= targetScore) {
          break;
        }
      }
    }
    
    // Calculate final potential
    const finalPotentialScore = Math.min(100, currentScore + accumulatedGain);
    const gapToTarget = targetScore - currentScore;
    const gapClosed = accumulatedGain;
    const progressPercent = Math.min(100, Math.round((gapClosed / gapToTarget) * 100));
    
    // Generate summary message
    let summaryMessage = '';
    if (finalPotentialScore >= targetScore) {
      summaryMessage = `Following this ${roadmap.length}-step roadmap can boost your score from ${currentScore} to ${finalPotentialScore}, exceeding your target of ${targetScore}!`;
    } else {
      summaryMessage = `This roadmap can improve your score from ${currentScore} to ${finalPotentialScore}. You may need more significant rewrites to reach ${targetScore}.`;
    }
    
    // Quick wins (top 3 with highest gain)
    const quickWins = [...roadmap].sort((a, b) => b.actualGain - a.actualGain).slice(0, 3);
    
    res.json({
      currentTitle: cleanTitle,
      currentScore,
      currentGrade: currentResult.grade,
      targetScore,
      atTarget: false,
      roadmap,
      quickWins,
      summary: {
        message: summaryMessage,
        stepsRequired: roadmap.length,
        totalPotentialGain: accumulatedGain,
        finalPotentialScore,
        progressToTarget: progressPercent,
        gapRemaining: Math.max(0, targetScore - finalPotentialScore)
      },
      visualization: {
        startScore: currentScore,
        endScore: finalPotentialScore,
        targetScore,
        steps: roadmap.map(r => ({ step: r.step, score: r.runningTotal }))
      }
    });
    
  } catch (error) {
    console.error('Score roadmap error:', error);
    res.status(500).json({ error: 'Failed to generate improvement roadmap' });
  }
});

// ============================================
// ONE-CLICK AUTO-IMPROVER ⚡
// ============================================
// Automatically apply top improvements to a title in one click

app.post('/api/auto-improve', express.json(), (req, res) => {
  try {
    const { title, maxImprovements = 3 } = req.body;
    
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({ error: 'Valid title is required (min 3 characters)' });
    }
    
    const originalTitle = title.trim();
    const originalResult = scoreTitle(originalTitle);
    const originalScore = originalResult.score;
    
    // If already scoring 90+, minimal improvements needed
    if (originalScore >= 90) {
      return res.json({
        success: true,
        originalTitle,
        improvedTitle: originalTitle,
        originalScore,
        improvedScore: originalScore,
        scoreGain: 0,
        changesApplied: [],
        message: 'Your title is already excellent! No automatic improvements needed.',
        alreadyOptimized: true
      });
    }
    
    const lowerTitle = originalTitle.toLowerCase();
    let workingTitle = originalTitle;
    let workingScore = originalScore;
    const changesApplied = [];
    
    // Define improvement strategies in priority order
    // Each strategy returns { applied: boolean, newTitle: string, description: string }
    const strategies = [
      // 1. Add number if missing (high impact)
      {
        name: 'add_number',
        description: 'Added specific number',
        priority: 1,
        canApply: () => !/\d/.test(workingTitle),
        apply: (t) => {
          // Smart number addition based on title structure
          if (/^how\s+to\b/i.test(t)) {
            return `${t} in 5 Easy Steps`;
          } else if (/tutorial|guide/i.test(t)) {
            return `7 ${t}`;
          } else if (t.length < 40) {
            return `5 ${t}`;
          } else {
            return `${t.replace(/\s*$/, '')} (10X Results)`;
          }
        }
      },
      // 2. Add power word if missing
      {
        name: 'add_power_word',
        description: 'Added power word',
        priority: 2,
        canApply: () => {
          const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'proven', 'best', 'easy', 'simple', 'fast', 'complete', 'essential', 'powerful', 'insane'];
          return !powerWords.some(w => lowerTitle.includes(w));
        },
        apply: (t) => {
          // Context-aware power word insertion
          if (/^how\s+to\b/i.test(t)) {
            return t.replace(/^(how\s+to)\s+/i, '$1 EASILY ');
          } else if (/tutorial|guide/i.test(t)) {
            return `The ULTIMATE ${t}`;
          } else if (/review/i.test(t)) {
            return `${t} (HONEST Review)`;
          } else if (t.length < 45) {
            return `${t} | PROVEN Method`;
          } else {
            return `INSANE ${t}`;
          }
        }
      },
      // 3. Add emoji if missing (visual pop)
      {
        name: 'add_emoji',
        description: 'Added visual emoji',
        priority: 3,
        canApply: () => !/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(workingTitle),
        apply: (t) => {
          // Context-aware emoji selection
          const l = t.toLowerCase();
          if (/money|earn|income|profit|rich/i.test(l)) return `${t} 💰`;
          if (/grow|growth|success|win/i.test(l)) return `${t} 🚀`;
          if (/warn|danger|mistake|avoid/i.test(l)) return `⚠️ ${t}`;
          if (/secret|reveal|hidden/i.test(l)) return `${t} 🤫`;
          if (/best|top|ultimate/i.test(l)) return `${t} ⭐`;
          if (/quick|fast|easy/i.test(l)) return `⚡ ${t}`;
          if (/tutorial|how to|learn/i.test(l)) return `${t} 📚`;
          if (/review|test/i.test(l)) return `${t} 🔍`;
          return `${t} 🔥`; // Default fire emoji
        }
      },
      // 4. Add brackets/context if missing and space allows
      {
        name: 'add_brackets',
        description: 'Added bracketed context',
        priority: 4,
        canApply: () => !/[\[\(].*[\]\)]/.test(workingTitle) && workingTitle.length < 50,
        apply: (t) => {
          // Context-aware bracket addition
          if (/tutorial|guide|how to/i.test(t)) return `${t} [Step by Step]`;
          if (/review/i.test(t)) return `${t} [Honest Opinion]`;
          if (/20\d{2}/.test(t)) return `${t} [Must Watch]`;
          return `${t} (2026)`;
        }
      },
      // 5. Add curiosity hook if missing
      {
        name: 'add_curiosity',
        description: 'Added curiosity hook',
        priority: 5,
        canApply: () => {
          const curiosityPatterns = [/\bwhy\b/i, /\bhow\b/i, /\bwhat\b/i, /\bsecret\b/i, /\btruth\b/i, /\bhidden\b/i, /\?/];
          return !curiosityPatterns.some(p => p.test(workingTitle)) && workingTitle.length < 55;
        },
        apply: (t) => {
          // Wrap in curiosity format if it makes sense
          if (t.length < 30) {
            return `Why ${t} Changes Everything`;
          } else {
            return `${t}?`;
          }
        }
      },
      // 6. Fix title length (too short)
      {
        name: 'expand_length',
        description: 'Expanded for optimal length',
        priority: 6,
        canApply: () => workingTitle.length < 35,
        apply: (t) => {
          // Add context to expand short titles
          if (/how\s+to/i.test(t)) return `${t} - Complete Guide`;
          return `${t}: Everything You Need to Know`;
        }
      }
    ];
    
    // Apply improvements in priority order, up to maxImprovements
    let improvementsApplied = 0;
    
    for (const strategy of strategies) {
      if (improvementsApplied >= maxImprovements) break;
      
      // Re-evaluate canApply with current working title
      const lowerWorking = workingTitle.toLowerCase();
      
      // Update the check to use current working title
      let canApply = false;
      try {
        // Re-check with updated title
        if (strategy.name === 'add_number') {
          canApply = !/\d/.test(workingTitle);
        } else if (strategy.name === 'add_power_word') {
          const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'proven', 'best', 'easy', 'simple', 'fast', 'complete', 'essential', 'powerful', 'insane', 'easily', 'honest'];
          canApply = !powerWords.some(w => lowerWorking.includes(w));
        } else if (strategy.name === 'add_emoji') {
          canApply = !/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(workingTitle);
        } else if (strategy.name === 'add_brackets') {
          canApply = !/[\[\(].*[\]\)]/.test(workingTitle) && workingTitle.length < 50;
        } else if (strategy.name === 'add_curiosity') {
          const curiosityPatterns = [/\bwhy\b/i, /\bhow\b/i, /\bwhat\b/i, /\bsecret\b/i, /\btruth\b/i, /\bhidden\b/i, /\?/];
          canApply = !curiosityPatterns.some(p => p.test(workingTitle)) && workingTitle.length < 55;
        } else if (strategy.name === 'expand_length') {
          canApply = workingTitle.length < 35;
        }
      } catch (e) {
        canApply = false;
      }
      
      if (!canApply) continue;
      
      // Try applying the improvement
      const newTitle = strategy.apply(workingTitle);
      
      // Only apply if it's different and improves score
      if (newTitle && newTitle !== workingTitle) {
        const newResult = scoreTitle(newTitle);
        
        // Only keep the improvement if it actually helps (or doesn't hurt much)
        if (newResult.score >= workingScore - 2) {
          const gain = newResult.score - workingScore;
          
          changesApplied.push({
            strategy: strategy.name,
            description: strategy.description,
            before: workingTitle,
            after: newTitle,
            scoreGain: gain
          });
          
          workingTitle = newTitle;
          workingScore = newResult.score;
          improvementsApplied++;
        }
      }
    }
    
    // Calculate overall improvement
    const totalGain = workingScore - originalScore;
    const finalResult = scoreTitle(workingTitle);
    
    // Generate summary message
    let message = '';
    if (totalGain > 15) {
      message = `🎉 Excellent! Improved your title by +${totalGain} points with ${changesApplied.length} changes.`;
    } else if (totalGain > 5) {
      message = `✨ Nice improvement! Your title gained +${totalGain} points.`;
    } else if (totalGain > 0) {
      message = `👍 Slight improvement of +${totalGain} points. Consider manual tweaks for more impact.`;
    } else if (changesApplied.length === 0) {
      message = '🤔 No automatic improvements found. Your title may already be well-optimized or need manual rewrites.';
    } else {
      message = 'Changes applied but score unchanged. The improvements add variety without changing the score.';
    }
    
    res.json({
      success: true,
      originalTitle,
      improvedTitle: workingTitle,
      originalScore,
      improvedScore: workingScore,
      originalGrade: originalResult.grade,
      improvedGrade: finalResult.grade,
      scoreGain: totalGain,
      changesApplied,
      message,
      alreadyOptimized: changesApplied.length === 0,
      breakdown: {
        lengthBefore: originalTitle.length,
        lengthAfter: workingTitle.length,
        improvementsAttempted: strategies.length,
        improvementsApplied: changesApplied.length
      }
    });
    
  } catch (error) {
    console.error('Auto-improve error:', error);
    res.status(500).json({ error: 'Failed to auto-improve title' });
  }
});

// ============================================
// TITLE ORIGINALITY ANALYZER
// ============================================

// Common YouTube title patterns/clichés
const COMMON_PATTERNS = [
  { regex: /\bi tried\b.+\bfor\b.+\bdays?\b/i, name: 'I tried X for Y days', weight: 3 },
  { regex: /\bhere'?s?\s+what\s+happened\b/i, name: "Here's what happened", weight: 2 },
  { regex: /\byou\s+won'?t\s+believe\b/i, name: "You won't believe", weight: 4 },
  { regex: /\bthe\s+truth\s+about\b/i, name: 'The truth about', weight: 3 },
  { regex: /\bno\s*one\s+talks?\s+about\b/i, name: 'No one talks about', weight: 3 },
  { regex: /\bchanges?\s+everything\b/i, name: 'Changes everything', weight: 3 },
  { regex: /\bnot\s+clickbait\b/i, name: 'Not clickbait', weight: 4 },
  { regex: /\bmust\s+see\b|\bmust\s+watch\b/i, name: 'Must see/watch', weight: 3 },
  { regex: /\b\d+\s+(things?|ways?|tips?|tricks?|reasons?|mistakes?)\b/i, name: 'Number list', weight: 2 },
  { regex: /\bgone\s+(wrong|sexual|too\s+far)\b/i, name: 'Gone wrong/too far', weight: 4 },
  { regex: /\(you\s+(need|have)\s+to\b/i, name: 'You need to see this', weight: 3 },
  { regex: /\bultimate\s+guide\b/i, name: 'Ultimate guide', weight: 2 },
  { regex: /\bvs\.?\s+\w+\b/i, name: 'X vs Y', weight: 1 },
  { regex: /\bhow\s+i\s+(made|got|earned)\b/i, name: 'How I made/got', weight: 2 },
  { regex: /\bin\s+\d+\s+(minutes?|hours?|seconds?)\b/i, name: 'In X minutes', weight: 2 },
  { regex: /^\w+\s+reacts?\s+to\b/i, name: 'X reacts to', weight: 2 },
  { regex: /\bfinally\s+revealed\b|\brevealing\b/i, name: 'Finally revealed', weight: 3 },
  { regex: /\bi\s+was\s+wrong\b/i, name: 'I was wrong', weight: 2 },
  { regex: /\bstop\s+(doing|making)\b/i, name: 'Stop doing this', weight: 2 },
  { regex: /\bwhy\s+you\s+(should|shouldn'?t)\b/i, name: 'Why you should/shouldn\'t', weight: 2 }
];

// Overused words that reduce originality
const OVERUSED_WORDS = [
  'insane', 'crazy', 'epic', 'legendary', 'ultimate', 'amazing', 'incredible',
  'shocking', 'unbelievable', 'mind-blowing', 'game-changer', 'life-changing',
  'emotional', 'impossible', 'brutal', 'savage'
];

// Analyze title originality
function analyzeOriginality(title, trendingTitles = []) {
  const cleanTitle = title.trim();
  const lowerTitle = cleanTitle.toLowerCase();
  const titleWords = lowerTitle.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
  
  let originalityScore = 100;
  const deductions = [];
  const matches = [];
  const suggestions = [];
  
  // 1. Check for common patterns/clichés (0-30 points deduction)
  let patternDeduction = 0;
  COMMON_PATTERNS.forEach(pattern => {
    if (pattern.regex.test(lowerTitle)) {
      patternDeduction += pattern.weight * 5;
      matches.push({ type: 'pattern', name: pattern.name, impact: -pattern.weight * 5 });
    }
  });
  patternDeduction = Math.min(30, patternDeduction);
  if (patternDeduction > 0) {
    deductions.push({ reason: 'Uses common patterns', amount: patternDeduction });
    originalityScore -= patternDeduction;
  }
  
  // 2. Check for overused words (0-20 points deduction)
  let overusedCount = 0;
  const foundOverused = [];
  OVERUSED_WORDS.forEach(word => {
    if (lowerTitle.includes(word)) {
      overusedCount++;
      foundOverused.push(word);
    }
  });
  const overusedDeduction = Math.min(20, overusedCount * 6);
  if (overusedDeduction > 0) {
    deductions.push({ reason: `Overused words: ${foundOverused.join(', ')}`, amount: overusedDeduction });
    originalityScore -= overusedDeduction;
    suggestions.push(`Replace overused words like "${foundOverused[0]}" with more specific adjectives`);
  }
  
  // 3. Compare against trending titles if provided (0-25 points deduction)
  let similarityDeduction = 0;
  const similarTitles = [];
  
  if (trendingTitles.length > 0) {
    // Extract words from trending titles
    const trendingWords = {};
    const trendingPhrases = {};
    
    trendingTitles.forEach(t => {
      const tWords = t.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
      tWords.forEach(w => {
        trendingWords[w] = (trendingWords[w] || 0) + 1;
      });
      
      // Extract 2-word phrases
      for (let i = 0; i < tWords.length - 1; i++) {
        const phrase = `${tWords[i]} ${tWords[i+1]}`;
        trendingPhrases[phrase] = (trendingPhrases[phrase] || 0) + 1;
      }
    });
    
    // Calculate word overlap
    let overlapCount = 0;
    let totalWeight = 0;
    titleWords.forEach(word => {
      if (trendingWords[word]) {
        const freq = trendingWords[word];
        // More common words = higher penalty
        if (freq >= 5) { overlapCount += 3; totalWeight += 3; }
        else if (freq >= 3) { overlapCount += 2; totalWeight += 2; }
        else { overlapCount += 1; totalWeight += 1; }
      }
    });
    
    // Check phrase overlap (stronger signal)
    for (let i = 0; i < titleWords.length - 1; i++) {
      const phrase = `${titleWords[i]} ${titleWords[i+1]}`;
      if (trendingPhrases[phrase] && trendingPhrases[phrase] >= 2) {
        overlapCount += 4;
        matches.push({ type: 'phrase', name: phrase, impact: -4 });
      }
    }
    
    // Find similar titles (Jaccard similarity)
    trendingTitles.forEach(t => {
      const tWords = new Set(t.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2));
      const titleWordSet = new Set(titleWords);
      
      const intersection = [...titleWordSet].filter(w => tWords.has(w)).length;
      const union = new Set([...titleWordSet, ...tWords]).size;
      const similarity = intersection / union;
      
      if (similarity > 0.4) {
        similarTitles.push({ title: t, similarity: Math.round(similarity * 100) });
      }
    });
    
    similarTitles.sort((a, b) => b.similarity - a.similarity);
    
    // Calculate deduction based on overlap ratio
    const overlapRatio = titleWords.length > 0 ? overlapCount / (titleWords.length * 2) : 0;
    similarityDeduction = Math.min(25, Math.round(overlapRatio * 30));
    
    if (similarityDeduction > 0) {
      deductions.push({ reason: 'High similarity to trending titles', amount: similarityDeduction });
      originalityScore -= similarityDeduction;
    }
  }
  
  // 4. Structural uniqueness check (0-15 points deduction)
  let structureDeduction = 0;
  
  // ALL CAPS words (very common)
  const capsWords = (cleanTitle.match(/\b[A-Z]{2,}\b/g) || []).length;
  if (capsWords >= 2) {
    structureDeduction += 5;
    matches.push({ type: 'structure', name: 'Multiple ALL CAPS words', impact: -5 });
  }
  
  // Parentheses/brackets (common)
  if (/\([^)]+\)/.test(cleanTitle) || /\[[^\]]+\]/.test(cleanTitle)) {
    structureDeduction += 3;
  }
  
  // Emoji at start or end (very common)
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = cleanTitle.match(emojiRegex) || [];
  if (emojis.length >= 2) {
    structureDeduction += 4;
  }
  
  // Pipe or dash separator (common)
  if (/ [|\-–—] /.test(cleanTitle)) {
    structureDeduction += 3;
  }
  
  structureDeduction = Math.min(15, structureDeduction);
  if (structureDeduction > 0) {
    deductions.push({ reason: 'Common structural elements', amount: structureDeduction });
    originalityScore -= structureDeduction;
  }
  
  // 5. Bonus for unique elements (+up to 15 points)
  let bonusPoints = 0;
  const bonuses = [];
  
  // Specific/unique words (not in common word lists)
  const commonWords = new Set(['the', 'a', 'an', 'this', 'that', 'how', 'why', 'what', 'when', 'where', 
    'for', 'with', 'about', 'your', 'you', 'my', 'i', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 
    'and', 'or', 'but', 'in', 'on', 'at', 'by', 'from', 'new', 'best', 'top', 'first', 'last', 'most']);
  
  const uniqueWords = titleWords.filter(w => !commonWords.has(w) && !OVERUSED_WORDS.includes(w));
  if (uniqueWords.length >= 4) {
    bonusPoints += 5;
    bonuses.push({ reason: 'Specific/unique vocabulary', amount: 5 });
  }
  
  // Proper nouns (names, brands) add specificity
  const properNouns = (cleanTitle.match(/\b[A-Z][a-z]+\b/g) || []).filter(w => !commonWords.has(w.toLowerCase()));
  if (properNouns.length >= 1) {
    bonusPoints += 4;
    bonuses.push({ reason: 'Specific names/brands', amount: 4 });
  }
  
  // Numbers that aren't round (7 instead of 10)
  const specificNumbers = (cleanTitle.match(/\b\d+\b/g) || []).filter(n => parseInt(n) % 5 !== 0 && parseInt(n) > 1);
  if (specificNumbers.length > 0) {
    bonusPoints += 3;
    bonuses.push({ reason: 'Specific (non-round) numbers', amount: 3 });
  }
  
  // Question that starts uniquely
  if (/^(do|can|should|could|would|will|did|has|have|is|are)\s+/i.test(cleanTitle)) {
    bonusPoints += 3;
    bonuses.push({ reason: 'Engaging question format', amount: 3 });
  }
  
  bonusPoints = Math.min(15, bonusPoints);
  originalityScore += bonusPoints;
  
  // Clamp score to 0-100
  originalityScore = Math.max(0, Math.min(100, originalityScore));
  
  // Generate grade
  let grade, verdict;
  if (originalityScore >= 85) {
    grade = 'A+';
    verdict = 'Highly Original';
  } else if (originalityScore >= 75) {
    grade = 'A';
    verdict = 'Original';
  } else if (originalityScore >= 65) {
    grade = 'B+';
    verdict = 'Fairly Original';
  } else if (originalityScore >= 55) {
    grade = 'B';
    verdict = 'Balanced';
  } else if (originalityScore >= 45) {
    grade = 'C+';
    verdict = 'Common Patterns';
  } else if (originalityScore >= 35) {
    grade = 'C';
    verdict = 'Generic';
  } else {
    grade = 'D';
    verdict = 'Very Generic';
  }
  
  // Generate suggestions
  if (originalityScore < 50 && suggestions.length < 3) {
    suggestions.push('Try combining patterns in unexpected ways');
  }
  if (patternDeduction > 15 && suggestions.length < 3) {
    suggestions.push('Consider subverting expectations: "I Tried X... And Quit On Day 1"');
  }
  if (similarTitles.length > 3 && suggestions.length < 3) {
    suggestions.push('Your title is very similar to current trending - add a unique angle');
  }
  if (originalityScore > 85 && suggestions.length < 3) {
    suggestions.push('Great originality! Make sure your title still follows proven CTR principles');
  }
  
  return {
    title: cleanTitle,
    score: originalityScore,
    grade,
    verdict,
    deductions,
    bonuses,
    matchedPatterns: matches,
    similarTitles: similarTitles.slice(0, 5),
    suggestions: suggestions.slice(0, 3),
    breakdown: {
      patternPenalty: patternDeduction,
      overusedWordsPenalty: overusedDeduction,
      similarityPenalty: similarityDeduction,
      structurePenalty: structureDeduction,
      uniquenessBonus: bonusPoints
    }
  };
}

// Originality analysis endpoint
app.post('/api/originality', express.json(), async (req, res) => {
  try {
    const { title, includeTrending } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    // Get trending titles for comparison if requested and available
    let trendingTitles = [];
    if (includeTrending !== false) {
      // Use cached trending data if available
      const cacheKeys = Object.keys(cache.trending);
      if (cacheKeys.length > 0) {
        const recentCache = cache.trending[cacheKeys[0]];
        if (recentCache && recentCache.data && recentCache.data.videos) {
          trendingTitles = recentCache.data.videos.map(v => v.title);
        }
      }
      
      // Also add demo videos if no cache
      if (trendingTitles.length === 0) {
        trendingTitles = demoVideos.map(v => v.title);
      }
    }
    
    const result = analyzeOriginality(title, trendingTitles);
    result.comparedAgainst = trendingTitles.length;
    
    res.json(result);
  } catch (error) {
    console.error('Originality analysis error:', error);
    res.status(500).json({ error: 'Originality analysis failed' });
  }
});

// Thumbnail Synergy Advisor
app.post('/api/thumbnail-synergy', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeThumbnailSynergy(title);
    res.json(result);
  } catch (error) {
    console.error('Thumbnail synergy error:', error);
    res.status(500).json({ error: 'Thumbnail synergy analysis failed' });
  }
});

// SEO & Searchability Analysis
app.post('/api/seo', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeSEO(title);
    res.json(result);
  } catch (error) {
    console.error('SEO analysis error:', error);
    res.status(500).json({ error: 'SEO analysis failed' });
  }
});

// ============================================
// CTR (CLICK-THROUGH RATE) PREDICTOR
// ============================================
function analyzeCTR(title) {
  const charCount = title.length;
  const wordCount = title.split(/\s+/).filter(w => w).length;
  const words = title.toLowerCase().split(/\s+/).filter(w => w);
  const lowerTitle = title.toLowerCase();
  
  // Base CTR range (industry average is 4-5%, good is 8-10%+)
  let baseCTR = 5.0; // Starting point (average)
  
  // ===== PSYCHOLOGICAL CLICK TRIGGERS =====
  const triggers = {
    curiosityGap: { score: 0, max: 25, found: [], description: 'Creates information gap that viewers want to close' },
    emotionalHook: { score: 0, max: 20, found: [], description: 'Triggers emotional response (excitement, fear, surprise)' },
    socialProof: { score: 0, max: 15, found: [], description: 'Demonstrates credibility or popular validation' },
    specificity: { score: 0, max: 15, found: [], description: 'Concrete details that build trust' },
    urgency: { score: 0, max: 10, found: [], description: 'Creates time pressure or fear of missing out' },
    clarity: { score: 0, max: 15, found: [], description: 'Instantly communicates the value proposition' }
  };
  
  // Curiosity Gap triggers
  const curiosityPatterns = [
    { pattern: /\b(secret|hidden|revealed|truth|real reason|actually)\b/i, weight: 5, name: 'Secret/Reveal' },
    { pattern: /\b(nobody|no one|everyone).*(knows?|talks?|tells?)/i, weight: 5, name: 'Hidden knowledge' },
    { pattern: /\b(shocking|surprising|unexpected|unbelievable)\b/i, weight: 4, name: 'Surprise element' },
    { pattern: /\.{3}|…/, weight: 3, name: 'Ellipsis (incomplete thought)' },
    { pattern: /^(why|what|how|when|who)\b/i, weight: 3, name: 'Question opener' },
    { pattern: /\?$/, weight: 3, name: 'Ends with question' },
    { pattern: /\b(you won't believe|wait until you see|this is why)\b/i, weight: 4, name: 'Tease phrase' },
    { pattern: /\b(finally|at last|the wait is over)\b/i, weight: 3, name: 'Anticipation builder' },
    { pattern: /\[.*\]|\(.*\)/i, weight: 2, name: 'Brackets (extra info tease)' }
  ];
  
  // Emotional triggers
  const emotionPatterns = [
    { pattern: /\b(amazing|incredible|insane|mind.?blow|unbelievable)\b/i, weight: 4, name: 'High-arousal positive' },
    { pattern: /\b(scary|terrifying|creepy|nightmare|horrifying)\b/i, weight: 4, name: 'Fear trigger' },
    { pattern: /\b(hilarious|funny|laugh|epic fail)\b/i, weight: 4, name: 'Humor trigger' },
    { pattern: /\b(beautiful|stunning|gorgeous|breathtaking)\b/i, weight: 3, name: 'Aesthetic appeal' },
    { pattern: /\b(angry|furious|outrage|disgusting|unacceptable)\b/i, weight: 4, name: 'Anger trigger' },
    { pattern: /\b(life.?chang|transform|changed my life|game.?chang)\b/i, weight: 4, name: 'Transformation' },
    { pattern: /\b(emotional|moved|tears|crying|heartwarming)\b/i, weight: 3, name: 'Emotional response' },
    { pattern: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u, weight: 2, name: 'Emoji visual appeal' },
    { pattern: /!{2,}|!$/, weight: 2, name: 'Exclamation emphasis' }
  ];
  
  // Social proof patterns
  const socialProofPatterns = [
    { pattern: /\b(\d+[kmb]?\+?\s*(views?|subscribers?|followers?|watched))/i, weight: 4, name: 'View/subscriber count' },
    { pattern: /\b(viral|trending|everyone|world)\b/i, weight: 3, name: 'Viral indicator' },
    { pattern: /\b(celebrity|famous|star|professional)\b/i, weight: 3, name: 'Celebrity/authority' },
    { pattern: /\b(expert|doctor|scientist|engineer|pro)\b/i, weight: 4, name: 'Expert credibility' },
    { pattern: /\b(award|winner|best-?selling|#1|number one)\b/i, weight: 4, name: 'Achievement proof' },
    { pattern: /\b(tried|tested|experiment|results?|worked)\b/i, weight: 3, name: 'Personal validation' },
    { pattern: /\b(official|exclusive|premiere|first look)\b/i, weight: 3, name: 'Exclusive access' }
  ];
  
  // Specificity patterns
  const specificityPatterns = [
    { pattern: /\b\d+\b/, weight: 4, name: 'Contains numbers' },
    { pattern: /\$[\d,]+|\d+%/, weight: 4, name: 'Money/percentage' },
    { pattern: /\b\d+\s*(hours?|days?|weeks?|months?|years?|minutes?|seconds?)\b/i, weight: 4, name: 'Time duration' },
    { pattern: /\b(step.by.step|complete|full|detailed)\b/i, weight: 3, name: 'Comprehensiveness' },
    { pattern: /\b(beginner|advanced|intermediate|pro)\b/i, weight: 2, name: 'Skill level' },
    { pattern: /\b(tutorial|guide|review|comparison|explained)\b/i, weight: 3, name: 'Content format' },
    { pattern: /\b20\d{2}\b/, weight: 3, name: 'Current year (freshness)' }
  ];
  
  // Urgency patterns
  const urgencyPatterns = [
    { pattern: /\b(now|today|immediately|hurry|quick|fast)\b/i, weight: 4, name: 'Immediate action' },
    { pattern: /\b(limited|last chance|before it's gone|ending soon)\b/i, weight: 4, name: 'Scarcity' },
    { pattern: /\b(don't miss|must see|need to|have to)\b/i, weight: 3, name: 'FOMO language' },
    { pattern: /\b(urgent|breaking|just happened|right now)\b/i, weight: 4, name: 'Time sensitivity' },
    { pattern: /\b(before|after|while)\b/i, weight: 2, name: 'Time framing' }
  ];
  
  // Clarity indicators
  const clarityPatterns = [
    { pattern: /^(how to|what is|why|the best|top \d+|ultimate)/i, weight: 4, name: 'Clear format' },
    { pattern: /\b(vs\.?|versus|or|compared?)\b/i, weight: 3, name: 'Comparison clarity' },
    { pattern: /:.+$/, weight: 2, name: 'Colon structure (topic: detail)' },
    { pattern: /\|/, weight: 2, name: 'Pipe separator (multi-info)' }
  ];
  
  // Check all patterns
  const checkPatterns = (patterns, trigger) => {
    patterns.forEach(p => {
      if (p.pattern.test(title)) {
        triggers[trigger].score += p.weight;
        triggers[trigger].found.push(p.name);
      }
    });
    // Normalize to max
    triggers[trigger].score = Math.min(triggers[trigger].score, triggers[trigger].max);
  };
  
  checkPatterns(curiosityPatterns, 'curiosityGap');
  checkPatterns(emotionPatterns, 'emotionalHook');
  checkPatterns(socialProofPatterns, 'socialProof');
  checkPatterns(specificityPatterns, 'specificity');
  checkPatterns(urgencyPatterns, 'urgency');
  checkPatterns(clarityPatterns, 'clarity');
  
  // Clarity bonus for length optimization (50-60 chars is ideal)
  if (charCount >= 45 && charCount <= 65) {
    triggers.clarity.score = Math.min(triggers.clarity.score + 5, triggers.clarity.max);
    triggers.clarity.found.push('Optimal length (45-65 chars)');
  } else if (charCount < 30) {
    triggers.clarity.score = Math.max(0, triggers.clarity.score - 3);
  } else if (charCount > 80) {
    triggers.clarity.score = Math.max(0, triggers.clarity.score - 5);
  }
  
  // Word count clarity (8-12 words optimal)
  if (wordCount >= 7 && wordCount <= 12) {
    triggers.clarity.score = Math.min(triggers.clarity.score + 3, triggers.clarity.max);
    triggers.clarity.found.push('Optimal word count (7-12 words)');
  }
  
  // Calculate total trigger score (0-100)
  const totalTriggerScore = Object.values(triggers).reduce((sum, t) => sum + t.score, 0);
  const maxTriggerScore = Object.values(triggers).reduce((sum, t) => sum + t.max, 0);
  const triggerPct = (totalTriggerScore / maxTriggerScore) * 100;
  
  // ===== CTR CALCULATION =====
  // Map trigger score to CTR boost (0-100 -> 0-8 percentage points)
  const ctrBoost = (triggerPct / 100) * 8;
  
  // Penalties
  let ctrPenalty = 0;
  const penalties = [];
  
  // Too long (truncation in search)
  if (charCount > 70) {
    ctrPenalty += 1.5;
    penalties.push({ reason: 'Title may truncate in search results', impact: -1.5 });
  }
  
  // Too short (lacks information)
  if (charCount < 25) {
    ctrPenalty += 1.0;
    penalties.push({ reason: 'Title too short - lacks context', impact: -1.0 });
  }
  
  // ALL CAPS (spammy)
  const capsRatio = (title.match(/[A-Z]/g) || []).length / (title.match(/[a-zA-Z]/g) || []).length;
  if (capsRatio > 0.6 && charCount > 10) {
    ctrPenalty += 1.0;
    penalties.push({ reason: 'Excessive caps looks spammy', impact: -1.0 });
  }
  
  // Clickbait warning words
  if (/\b(click here|subscribe|like and subscribe|watch till end)\b/i.test(title)) {
    ctrPenalty += 0.8;
    penalties.push({ reason: 'CTA in title reduces trust', impact: -0.8 });
  }
  
  // Calculate final CTR estimate
  const estimatedCTR = Math.max(1.5, Math.min(15, baseCTR + ctrBoost - ctrPenalty));
  
  // CTR range (±1.5%)
  const ctrLow = Math.max(1, estimatedCTR - 1.5).toFixed(1);
  const ctrHigh = Math.min(18, estimatedCTR + 1.5).toFixed(1);
  
  // ===== CONTEXT-SPECIFIC CTR =====
  // Different contexts have different CTR behaviors
  const contexts = {
    search: {
      name: 'Search Results',
      icon: '🔍',
      base: estimatedCTR,
      modifier: 0,
      notes: []
    },
    suggested: {
      name: 'Suggested Videos',
      icon: '▶️',
      base: estimatedCTR,
      modifier: 0,
      notes: []
    },
    homepage: {
      name: 'Homepage/Browse',
      icon: '🏠',
      base: estimatedCTR,
      modifier: 0,
      notes: []
    },
    notifications: {
      name: 'Notifications',
      icon: '🔔',
      base: estimatedCTR,
      modifier: 0,
      notes: []
    }
  };
  
  // Search-specific adjustments
  if (triggers.clarity.score >= 10) {
    contexts.search.modifier += 1.5;
    contexts.search.notes.push('Clear format boosts search CTR');
  }
  if (charCount <= 55) {
    contexts.search.modifier += 0.5;
    contexts.search.notes.push('Title fits without truncation');
  } else if (charCount > 60) {
    contexts.search.modifier -= 1.0;
    contexts.search.notes.push('May truncate in search');
  }
  
  // Suggested-specific adjustments (emotion and curiosity matter more)
  if (triggers.emotionalHook.score >= 10) {
    contexts.suggested.modifier += 1.5;
    contexts.suggested.notes.push('Emotional hook works well for suggested');
  }
  if (triggers.curiosityGap.score >= 12) {
    contexts.suggested.modifier += 1.0;
    contexts.suggested.notes.push('Curiosity gap drives suggested clicks');
  }
  
  // Homepage-specific (visual appeal, broad interest)
  if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) {
    contexts.homepage.modifier += 0.5;
    contexts.homepage.notes.push('Emoji adds visual pop on homepage');
  }
  if (triggers.socialProof.score >= 8) {
    contexts.homepage.modifier += 1.0;
    contexts.homepage.notes.push('Social proof helps browsing decisions');
  }
  
  // Notification-specific (urgency and FOMO)
  if (triggers.urgency.score >= 5) {
    contexts.notifications.modifier += 2.0;
    contexts.notifications.notes.push('Urgency drives notification clicks');
  }
  if (charCount <= 45) {
    contexts.notifications.modifier += 0.5;
    contexts.notifications.notes.push('Short titles work better in notifications');
  } else if (charCount > 60) {
    contexts.notifications.modifier -= 1.5;
    contexts.notifications.notes.push('Long titles get cut off in notifications');
  }
  
  // Calculate context CTRs
  Object.keys(contexts).forEach(key => {
    const ctx = contexts[key];
    ctx.ctr = Math.max(1.5, Math.min(18, ctx.base + ctx.modifier)).toFixed(1);
  });
  
  // ===== BENCHMARK COMPARISON =====
  const benchmark = {
    poor: { label: 'Below Average', threshold: 4, color: 'red' },
    average: { label: 'Average', threshold: 6, color: 'yellow' },
    good: { label: 'Good', threshold: 8, color: 'green' },
    excellent: { label: 'Excellent', threshold: 10, color: 'blue' },
    viral: { label: 'Viral Potential', threshold: 100, color: 'purple' }
  };
  
  let rating = 'poor';
  if (estimatedCTR >= 10) rating = 'viral';
  else if (estimatedCTR >= 8) rating = 'excellent';
  else if (estimatedCTR >= 6) rating = 'good';
  else if (estimatedCTR >= 4) rating = 'average';
  
  // ===== SUGGESTIONS =====
  const suggestions = [];
  
  // Curiosity gap suggestions
  if (triggers.curiosityGap.score < 8) {
    suggestions.push({
      category: 'curiosityGap',
      text: 'Add a curiosity gap (e.g., "The truth about...", "What nobody tells you...")',
      impact: 'high',
      potentialGain: '+1-2%'
    });
  }
  
  // Emotion suggestions
  if (triggers.emotionalHook.score < 8) {
    suggestions.push({
      category: 'emotionalHook',
      text: 'Add emotional trigger words (amazing, shocking, hilarious, scary)',
      impact: 'high',
      potentialGain: '+1-2%'
    });
  }
  
  // Specificity suggestions
  if (triggers.specificity.score < 8) {
    suggestions.push({
      category: 'specificity',
      text: 'Add specific numbers or timeframes (e.g., "in 5 minutes", "7 tips")',
      impact: 'medium',
      potentialGain: '+0.5-1%'
    });
  }
  
  // Social proof suggestions
  if (triggers.socialProof.score < 5) {
    suggestions.push({
      category: 'socialProof',
      text: 'Add social proof (expert, tested, results, professional)',
      impact: 'medium',
      potentialGain: '+0.5-1%'
    });
  }
  
  // Clarity suggestions
  if (triggers.clarity.score < 8) {
    suggestions.push({
      category: 'clarity',
      text: 'Use a clearer format (How to..., Top 10..., X vs Y)',
      impact: 'medium',
      potentialGain: '+0.5-1%'
    });
  }
  
  // Length suggestions
  if (charCount > 70) {
    suggestions.push({
      category: 'length',
      text: 'Shorten to under 60 characters to prevent truncation',
      impact: 'medium',
      potentialGain: '+0.5-1.5%'
    });
  } else if (charCount < 30) {
    suggestions.push({
      category: 'length',
      text: 'Expand title to 45-60 characters for optimal CTR',
      impact: 'low',
      potentialGain: '+0.5%'
    });
  }
  
  // Urgency suggestions (only if other triggers are present)
  if (triggers.urgency.score < 3 && triggerPct > 30) {
    suggestions.push({
      category: 'urgency',
      text: 'Consider adding urgency for notifications (now, today, must see)',
      impact: 'low',
      potentialGain: '+0.3-0.5%'
    });
  }
  
  // Generate verdict
  let verdict = '';
  if (estimatedCTR >= 10) verdict = '🔥 Viral-level CTR potential!';
  else if (estimatedCTR >= 8) verdict = '✨ Excellent click-through rate expected';
  else if (estimatedCTR >= 6) verdict = '👍 Good CTR - room for optimization';
  else if (estimatedCTR >= 4) verdict = '📊 Average CTR - needs stronger hooks';
  else verdict = '⚠️ Below average - major improvements needed';
  
  return {
    estimatedCTR: estimatedCTR.toFixed(1),
    ctrRange: { low: ctrLow, high: ctrHigh },
    rating,
    ratingLabel: benchmark[rating].label,
    verdict,
    triggers: Object.entries(triggers).map(([key, data]) => ({
      name: key,
      label: {
        curiosityGap: 'Curiosity Gap',
        emotionalHook: 'Emotional Hook',
        socialProof: 'Social Proof',
        specificity: 'Specificity',
        urgency: 'Urgency/FOMO',
        clarity: 'Clarity'
      }[key],
      score: data.score,
      max: data.max,
      percentage: Math.round((data.score / data.max) * 100),
      found: data.found,
      description: data.description
    })),
    contexts: Object.values(contexts),
    penalties,
    suggestions: suggestions.slice(0, 5),
    meta: {
      charCount,
      wordCount,
      triggerScore: Math.round(triggerPct)
    },
    benchmark: {
      current: estimatedCTR.toFixed(1),
      average: '4-5%',
      good: '6-8%',
      excellent: '8-10%',
      viral: '10%+'
    }
  };
}

app.post('/api/ctr', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeCTR(title);
    res.json(result);
  } catch (error) {
    console.error('CTR analysis error:', error);
    res.status(500).json({ error: 'CTR analysis failed' });
  }
});

// ============================================
// VIRAL SHAREABILITY ANALYSIS
// ============================================
app.post('/api/shareability', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeShareability(title);
    res.json(result);
  } catch (error) {
    console.error('Shareability analysis error:', error);
    res.status(500).json({ error: 'Shareability analysis failed' });
  }
});

function analyzeShareability(title) {
  const charCount = title.length;
  const wordCount = title.split(/\s+/).filter(w => w).length;
  const words = title.toLowerCase().split(/\s+/).filter(w => w);
  
  // Platform character limits
  const platforms = {
    twitter: { limit: 280, ideal: 100 },
    facebook: { limit: 63206, ideal: 80 },
    linkedin: { limit: 700, ideal: 70 },
    reddit: { limit: 300, ideal: 100 }
  };
  
  // Viral trigger patterns
  const viralTriggers = {
    controversy: /\b(unpopular|controversial|hot take|debate|vs|versus|wrong|actually|truth)\b/i,
    curiosity: /\b(secret|hidden|revealed|never|nobody|surprising|unexpected|shocking)\b/i,
    emotion: /\b(amazing|incredible|insane|mind.?blow|unbelievable|life.?chang|transform)\b/i,
    urgency: /\b(now|today|must|need|stop|before|hurry|last chance|limited)\b/i,
    relatability: /\b(we all|everyone|you|your|my|i tried|i spent|my experience)\b/i,
    numbers: /\b(\d+|one|two|three|five|seven|ten)\b/i,
    question: /\?/,
    brackets: /[\[\]()]/
  };
  
  // Quotability factors
  const quotabilityChecks = {
    shortEnough: charCount <= 120,
    memorable: /\b(never|always|the only|best|worst|first|last)\b/i.test(title),
    standalone: !title.includes('Part ') && !title.includes('#'),
    noFiller: !/(click here|watch this|subscribe|link in)/i.test(title),
    clear: wordCount >= 3 && wordCount <= 12
  };
  
  // Emotion words for shareability
  const emotionWords = {
    positive: ['amazing', 'incredible', 'beautiful', 'love', 'perfect', 'best', 'awesome', 'brilliant', 'genius'],
    negative: ['worst', 'terrible', 'horrible', 'hate', 'fail', 'disaster', 'wrong', 'mistake', 'avoid'],
    surprise: ['shocking', 'unexpected', 'surprising', 'unbelievable', 'crazy', 'insane', 'wild', 'mindblowing'],
    anger: ['outrage', 'angry', 'furious', 'unacceptable', 'disgusting', 'shameful']
  };
  
  // Calculate scores
  let score = 50; // Base score
  const foundTriggers = [];
  const missingTriggers = [];
  const suggestions = [];
  
  // Check viral triggers
  Object.entries(viralTriggers).forEach(([trigger, pattern]) => {
    if (pattern.test(title)) {
      foundTriggers.push(trigger);
      score += 8;
    } else {
      missingTriggers.push(trigger);
    }
  });
  
  // Quotability scoring
  let quotabilityScore = 0;
  const quotabilityResults = [];
  
  Object.entries(quotabilityChecks).forEach(([check, passed]) => {
    const labels = {
      shortEnough: 'Under 120 characters (tweetable)',
      memorable: 'Contains memorable phrasing',
      standalone: 'Works as standalone (no part numbers)',
      noFiller: 'No call-to-action filler',
      clear: 'Optimal word count (3-12 words)'
    };
    quotabilityResults.push({
      check: labels[check],
      passed
    });
    if (passed) quotabilityScore += 20;
  });
  
  score += Math.round(quotabilityScore * 0.3);
  
  // Emotion detection
  let emotionScore = 0;
  const detectedEmotions = [];
  Object.entries(emotionWords).forEach(([emotion, wordList]) => {
    const found = wordList.filter(w => title.toLowerCase().includes(w));
    if (found.length > 0) {
      detectedEmotions.push({ emotion, words: found });
      emotionScore += 10;
    }
  });
  score += Math.min(emotionScore, 25);
  
  // Length penalties/bonuses
  if (charCount > 100) {
    score -= Math.min((charCount - 100) * 0.3, 15);
    suggestions.push({ text: 'Shorten title for better shareability on Twitter/X', impact: 'high' });
  } else if (charCount >= 50 && charCount <= 80) {
    score += 5;
  }
  
  // Discussion potential
  const discussionTriggers = [
    { pattern: /\?$/, name: 'Ends with question', bonus: 5 },
    { pattern: /\b(debate|vs|versus|or|opinion|thoughts)\b/i, name: 'Invites debate', bonus: 8 },
    { pattern: /\b(agree|disagree|controversial|unpopular)\b/i, name: 'Controversial', bonus: 10 },
    { pattern: /\b(you|your|we|our)\b/i, name: 'Direct address', bonus: 5 }
  ];
  
  let discussionScore = 0;
  discussionTriggers.forEach(t => {
    if (t.pattern.test(title)) discussionScore += t.bonus;
  });
  score += Math.min(discussionScore, 20);
  
  // Platform-specific analysis
  const platformAnalysis = [];
  Object.entries(platforms).forEach(([platform, { limit, ideal }]) => {
    let fit = 'excellent';
    let fitScore = 100;
    
    if (charCount > limit) {
      fit = 'poor';
      fitScore = 30;
    } else if (charCount > ideal * 1.5) {
      fit = 'okay';
      fitScore = 60;
    } else if (charCount <= ideal) {
      fit = 'excellent';
      fitScore = 100;
    } else {
      fit = 'good';
      fitScore = 80;
    }
    
    platformAnalysis.push({
      platform: platform.charAt(0).toUpperCase() + platform.slice(1),
      fit,
      score: fitScore,
      charCount,
      limit,
      ideal
    });
  });
  
  // Generate suggestions
  if (!viralTriggers.question.test(title)) {
    suggestions.push({ text: 'Add a question to spark discussion', impact: 'high' });
  }
  if (!viralTriggers.emotion.test(title) && detectedEmotions.length === 0) {
    suggestions.push({ text: 'Add emotional trigger words (amazing, insane, shocking)', impact: 'high' });
  }
  if (!viralTriggers.controversy.test(title)) {
    suggestions.push({ text: 'Consider a "hot take" angle to drive engagement', impact: 'medium' });
  }
  if (!quotabilityChecks.memorable) {
    suggestions.push({ text: 'Add memorable phrasing (the only, never, best, first)', impact: 'medium' });
  }
  if (charCount > 120 && !suggestions.some(s => s.text.includes('Shorten'))) {
    suggestions.push({ text: 'Keep under 120 chars for easy quoting', impact: 'medium' });
  }
  
  // Cap score at 100
  score = Math.min(Math.max(Math.round(score), 0), 100);
  
  // Generate verdict
  let verdict = 'Average shareability';
  if (score >= 85) verdict = '🔥 Highly viral potential!';
  else if (score >= 70) verdict = '✨ Strong share potential';
  else if (score >= 55) verdict = '👍 Good shareability';
  else if (score >= 40) verdict = '🤔 Could be more shareable';
  else verdict = '⚠️ Low share potential';
  
  // Social share previews
  const sharePreviews = {
    twitter: {
      platform: 'Twitter/X',
      icon: '🐦',
      limit: 280,
      text: charCount <= 250 ? title : title.substring(0, 247) + '...',
      truncated: charCount > 250
    },
    facebook: {
      platform: 'Facebook',
      icon: '📘',
      limit: 80,
      text: charCount <= 80 ? title : title.substring(0, 77) + '...',
      truncated: charCount > 80,
      note: 'Title shown in link preview'
    },
    linkedin: {
      platform: 'LinkedIn',
      icon: '💼',
      limit: 70,
      text: charCount <= 70 ? title : title.substring(0, 67) + '...',
      truncated: charCount > 70
    },
    reddit: {
      platform: 'Reddit',
      icon: '🔶',
      limit: 300,
      text: title,
      truncated: charCount > 300
    }
  };
  
  return {
    score,
    verdict,
    charCount,
    wordCount,
    metrics: {
      quotability: quotabilityScore,
      emotional: emotionScore,
      discussion: discussionScore,
      viralTriggers: foundTriggers.length
    },
    viralTriggers: {
      found: foundTriggers,
      missing: missingTriggers.slice(0, 4)
    },
    quotability: quotabilityResults,
    emotions: detectedEmotions,
    platforms: platformAnalysis,
    sharePreviews,
    suggestions: suggestions.slice(0, 5)
  };
}

// ============================================
// TITLE PSYCHOLOGY DEEP DIVE
// ============================================
function analyzePsychology(title) {
  const lowerTitle = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w);
  const wordCount = words.length;
  
  // ===== COGNITIVE BIASES =====
  const biases = [];
  
  // Curiosity Gap (Loewenstein's Information Gap Theory)
  const curiosityPatterns = [
    { pattern: /\b(secret|hidden|revealed|truth|what|why|how)\b/i, strength: 'strong' },
    { pattern: /\.{3}|…|\?$/, strength: 'medium' },
    { pattern: /\b(nobody knows|you won't believe|wait until)\b/i, strength: 'strong' }
  ];
  const curiosityMatch = curiosityPatterns.find(p => p.pattern.test(title));
  if (curiosityMatch) {
    biases.push({
      name: 'Curiosity Gap',
      icon: '🔮',
      strength: curiosityMatch.strength,
      explanation: 'Creates an information gap that the brain desperately wants to close. When we sense missing information, dopamine is released in anticipation of the reward.',
      howItWorks: 'The viewer\'s brain detects incomplete information and triggers a "need to know" response that drives clicks.',
      example: 'Words like "secret," "truth," "why" signal hidden knowledge worth discovering.'
    });
  }
  
  // Loss Aversion (Kahneman & Tversky)
  const lossPatterns = [
    { pattern: /\b(mistake|avoid|don't|stop|wrong|fail|miss|lose)\b/i, strength: 'strong' },
    { pattern: /\b(before it's too late|last chance|running out)\b/i, strength: 'strong' },
    { pattern: /\b(warning|careful|watch out|danger)\b/i, strength: 'medium' }
  ];
  const lossMatch = lossPatterns.find(p => p.pattern.test(title));
  if (lossMatch) {
    biases.push({
      name: 'Loss Aversion',
      icon: '⚠️',
      strength: lossMatch.strength,
      explanation: 'People feel the pain of losing something 2x more intensely than the pleasure of gaining the same thing. Negative framing triggers protective instincts.',
      howItWorks: 'By highlighting what viewers might lose or miss, you tap into a primal fear response that demands attention.',
      example: '"Mistakes," "avoid," "don\'t miss" trigger fear of negative outcomes.'
    });
  }
  
  // Social Proof (Cialdini)
  const socialPatterns = [
    { pattern: /\b(\d+[kmb]?\s*(views?|people|subscribers?|watched))\b/i, strength: 'strong' },
    { pattern: /\b(everyone|viral|trending|world|popular)\b/i, strength: 'medium' },
    { pattern: /\b(expert|pro|celebrity|famous|doctor)\b/i, strength: 'medium' }
  ];
  const socialMatch = socialPatterns.find(p => p.pattern.test(title));
  if (socialMatch) {
    biases.push({
      name: 'Social Proof',
      icon: '👥',
      strength: socialMatch.strength,
      explanation: 'We look to others\' behavior to determine our own, especially under uncertainty. If many people watched it, it must be worth watching.',
      howItWorks: 'Numbers and popularity signals shortcut the decision process—"if it worked for them, it\'ll work for me."',
      example: 'View counts, "everyone is talking about," expert endorsements signal validation.'
    });
  }
  
  // Authority Bias
  const authorityPatterns = [
    { pattern: /\b(expert|doctor|scientist|professional|certified|official)\b/i, strength: 'strong' },
    { pattern: /\b(research|study|proven|tested|science)\b/i, strength: 'medium' },
    { pattern: /\b(years? of experience|veteran|master)\b/i, strength: 'medium' }
  ];
  const authorityMatch = authorityPatterns.find(p => p.pattern.test(title));
  if (authorityMatch) {
    biases.push({
      name: 'Authority Bias',
      icon: '🎓',
      strength: authorityMatch.strength,
      explanation: 'We trust and follow the lead of credible, knowledgeable experts. Authority signals bypass our skepticism filters.',
      howItWorks: 'Credentials and expertise indicators make viewers trust the content before watching.',
      example: '"Doctor reveals," "expert explains," "scientifically proven" establish credibility.'
    });
  }
  
  // Scarcity (Cialdini)
  const scarcityPatterns = [
    { pattern: /\b(limited|exclusive|only|rare|one.?time)\b/i, strength: 'strong' },
    { pattern: /\b(last chance|ending soon|hurry|before it's gone)\b/i, strength: 'strong' },
    { pattern: /\b(few|remaining|left)\b/i, strength: 'medium' }
  ];
  const scarcityMatch = scarcityPatterns.find(p => p.pattern.test(title));
  if (scarcityMatch) {
    biases.push({
      name: 'Scarcity Effect',
      icon: '⏰',
      strength: scarcityMatch.strength,
      explanation: 'We value things more when they\'re rare or about to become unavailable. Scarcity creates urgency and FOMO.',
      howItWorks: 'Limited availability triggers fear of missing out, pushing immediate action over postponement.',
      example: '"Limited time," "exclusive," "only chance" create artificial time pressure.'
    });
  }
  
  // Anchoring Bias
  const anchorPatterns = [
    { pattern: /\b\$[\d,]+|\d+%|\d+x\b/i, strength: 'strong' },
    { pattern: /\b(from \$?\d+ to|was \d+ now)\b/i, strength: 'strong' },
    { pattern: /\b\d+\s*(times?|more|less|faster|better)\b/i, strength: 'medium' }
  ];
  const anchorMatch = anchorPatterns.find(p => p.pattern.test(title));
  if (anchorMatch) {
    biases.push({
      name: 'Anchoring',
      icon: '⚓',
      strength: anchorMatch.strength,
      explanation: 'The first number we see becomes a reference point for all subsequent judgments. It shapes perception of value.',
      howItWorks: 'Specific numbers give viewers a concrete frame of reference and make claims feel more credible.',
      example: '"$10,000 in 30 days" or "200% faster" anchors expectations around those figures.'
    });
  }
  
  // Bandwagon Effect
  const bandwagonPatterns = [
    { pattern: /\b(everyone|we all|you too|join)\b/i, strength: 'medium' },
    { pattern: /\b(trend|craze|movement|revolution)\b/i, strength: 'medium' },
    { pattern: /\b(finally|it's here|the wait is over)\b/i, strength: 'weak' }
  ];
  const bandwagonMatch = bandwagonPatterns.find(p => p.pattern.test(title));
  if (bandwagonMatch) {
    biases.push({
      name: 'Bandwagon Effect',
      icon: '🎪',
      strength: bandwagonMatch.strength,
      explanation: 'We want to be part of the group. The more people doing something, the more right it feels to join in.',
      howItWorks: 'Suggesting everyone else is already on board makes viewers feel they\'re missing out on a shared experience.',
      example: '"Everyone is doing this," "join the movement" leverage tribal belonging.'
    });
  }
  
  // Negativity Bias
  const negativityPatterns = [
    { pattern: /\b(worst|terrible|horrible|disaster|fail|wrong|bad)\b/i, strength: 'strong' },
    { pattern: /\b(exposed|scam|lie|fake|fraud|warning)\b/i, strength: 'strong' },
    { pattern: /\b(ruined|destroyed|broken|dead)\b/i, strength: 'medium' }
  ];
  const negativityMatch = negativityPatterns.find(p => p.pattern.test(title));
  if (negativityMatch) {
    biases.push({
      name: 'Negativity Bias',
      icon: '💀',
      strength: negativityMatch.strength,
      explanation: 'Negative events have a greater impact on our brain than positive ones. We\'re wired to pay attention to threats.',
      howItWorks: 'Negative words trigger the amygdala\'s threat detection, making the title impossible to ignore.',
      example: '"Worst mistakes," "exposed," "scam" demand protective attention.'
    });
  }
  
  // Self-Serving Bias (Personal Relevance)
  const selfPatterns = [
    { pattern: /\b(you|your|you're|yourself)\b/i, strength: 'strong' },
    { pattern: /\b(my|i|me|i'm|i've)\b/i, strength: 'medium' },
    { pattern: /\b(personal|custom|for you)\b/i, strength: 'medium' }
  ];
  const selfMatch = selfPatterns.find(p => p.pattern.test(title));
  if (selfMatch) {
    biases.push({
      name: 'Self-Relevance Effect',
      icon: '🪞',
      strength: selfMatch.strength,
      explanation: 'We pay more attention to information that relates directly to us. Personal pronouns create instant connection.',
      howItWorks: '"You" and "your" make the title feel like a personal message rather than broadcast content.',
      example: '"What you\'re doing wrong," "your biggest mistake" speak directly to the viewer.'
    });
  }
  
  // ===== QUESTIONS PLANTED =====
  const questionsPlanted = [];
  
  // Analyze what questions the title raises
  if (/\bwhy\b/i.test(title)) {
    questionsPlanted.push({ question: 'What\'s the reason behind this?', trigger: 'Why' });
  }
  if (/\bhow\b/i.test(title)) {
    questionsPlanted.push({ question: 'What\'s the method or process?', trigger: 'How' });
  }
  if (/\bwhat\b/i.test(title)) {
    questionsPlanted.push({ question: 'What exactly is being referred to?', trigger: 'What' });
  }
  if (/\bsecret|hidden|truth\b/i.test(title)) {
    questionsPlanted.push({ question: 'What don\'t I know that I should?', trigger: 'Secret/Hidden' });
  }
  if (/\?$/.test(title)) {
    questionsPlanted.push({ question: 'I need to find out the answer', trigger: 'Question mark' });
  }
  if (/\.{3}|…/.test(title)) {
    questionsPlanted.push({ question: 'What comes after the ellipsis?', trigger: 'Ellipsis' });
  }
  if (/\bnobody|no one\b/i.test(title)) {
    questionsPlanted.push({ question: 'Why doesn\'t anyone know/talk about this?', trigger: 'Nobody' });
  }
  if (/\bthis\b/i.test(title) && !/this is/i.test(title)) {
    questionsPlanted.push({ question: 'What is "this" referring to?', trigger: 'Vague "this"' });
  }
  if (/\bhappened|results?\b/i.test(title)) {
    questionsPlanted.push({ question: 'What was the outcome?', trigger: 'Results tease' });
  }
  if (/\bfinally\b/i.test(title)) {
    questionsPlanted.push({ question: 'What was everyone waiting for?', trigger: 'Finally' });
  }
  if (/\bactually\b/i.test(title)) {
    questionsPlanted.push({ question: 'What\'s the real truth vs what I thought?', trigger: 'Actually' });
  }
  if (/\bvs\.?|versus\b/i.test(title)) {
    questionsPlanted.push({ question: 'Which one wins the comparison?', trigger: 'VS' });
  }
  
  // ===== EMOTIONAL JOURNEY =====
  const emotions = [];
  
  const emotionDetectors = [
    { pattern: /\b(amazing|incredible|awesome|fantastic|brilliant)\b/i, emotion: 'Wonder', icon: '✨', intensity: 'high' },
    { pattern: /\b(shocked|shocking|jaw.?drop|mind.?blow|unbelievable)\b/i, emotion: 'Surprise', icon: '😱', intensity: 'high' },
    { pattern: /\b(scary|terrifying|creepy|horror|nightmare)\b/i, emotion: 'Fear', icon: '😨', intensity: 'high' },
    { pattern: /\b(angry|furious|outrage|unacceptable|disgusting)\b/i, emotion: 'Anger', icon: '😤', intensity: 'high' },
    { pattern: /\b(sad|emotional|heartbreak|devastating|tragic)\b/i, emotion: 'Sadness', icon: '😢', intensity: 'high' },
    { pattern: /\b(hilarious|funny|laugh|comedy|joke)\b/i, emotion: 'Amusement', icon: '😂', intensity: 'high' },
    { pattern: /\b(satisfying|relaxing|calming|soothing|peaceful)\b/i, emotion: 'Calm', icon: '😌', intensity: 'medium' },
    { pattern: /\b(exciting|thrilling|epic|adventure|intense)\b/i, emotion: 'Excitement', icon: '🔥', intensity: 'high' },
    { pattern: /\b(curious|wondering|mystery|puzzle|discover)\b/i, emotion: 'Curiosity', icon: '🤔', intensity: 'medium' },
    { pattern: /\b(inspiring|motivated|pumped|ready)\b/i, emotion: 'Inspiration', icon: '💪', intensity: 'medium' },
    { pattern: /\b(nostalgic|remember|throwback|classic|old.?school)\b/i, emotion: 'Nostalgia', icon: '🥹', intensity: 'medium' },
    { pattern: /\b(love|beautiful|gorgeous|stunning|perfect)\b/i, emotion: 'Admiration', icon: '😍', intensity: 'medium' }
  ];
  
  emotionDetectors.forEach(e => {
    if (e.pattern.test(title)) {
      emotions.push({
        emotion: e.emotion,
        icon: e.icon,
        intensity: e.intensity
      });
    }
  });
  
  // If no explicit emotions, infer from structure
  if (emotions.length === 0) {
    if (/\?$/.test(title)) {
      emotions.push({ emotion: 'Curiosity', icon: '🤔', intensity: 'medium', inferred: true });
    }
    if (/!$/.test(title)) {
      emotions.push({ emotion: 'Excitement', icon: '🔥', intensity: 'low', inferred: true });
    }
    if (/\b(how to|guide|tutorial)\b/i.test(title)) {
      emotions.push({ emotion: 'Anticipation', icon: '📚', intensity: 'low', inferred: true });
    }
  }
  
  // ===== IMPLICIT PROMISES =====
  const promises = [];
  
  const promiseDetectors = [
    { pattern: /\bhow to\b/i, promise: 'You will learn a skill or method', category: 'Education' },
    { pattern: /\b\d+\s*(things?|tips?|ways?|tricks?|hacks?)\b/i, promise: 'You will get a structured, digestible list', category: 'Organization' },
    { pattern: /\bi tried|i tested|experiment\b/i, promise: 'You will see real results from someone who did it', category: 'Validation' },
    { pattern: /\breview|honest|truth\b/i, promise: 'You will get an unbiased opinion', category: 'Trust' },
    { pattern: /\bvs\.?|versus|comparison\b/i, promise: 'You will be able to make a decision', category: 'Decision' },
    { pattern: /\b(complete|full|ultimate|everything)\b/i, promise: 'You won\'t need to look elsewhere', category: 'Completeness' },
    { pattern: /\bfor beginners?\b/i, promise: 'You won\'t be overwhelmed or lost', category: 'Accessibility' },
    { pattern: /\bin \d+ minutes?\b/i, promise: 'This won\'t take long', category: 'Time' },
    { pattern: /\bfree\b/i, promise: 'No money required', category: 'Value' },
    { pattern: /\bstep.by.step\b/i, promise: 'Easy to follow along', category: 'Clarity' },
    { pattern: /\bresults?\b/i, promise: 'You will see tangible outcomes', category: 'Proof' },
    { pattern: /\bsecret|hidden|revealed\b/i, promise: 'You will gain exclusive knowledge', category: 'Exclusivity' },
    { pattern: /\bchanged my life|transform\b/i, promise: 'This could significantly impact you too', category: 'Impact' },
    { pattern: /\b20\d{2}\b/, promise: 'This information is current', category: 'Freshness' },
    { pattern: /\bmistakes?|avoid|don't\b/i, promise: 'You will prevent problems', category: 'Protection' }
  ];
  
  promiseDetectors.forEach(p => {
    if (p.pattern.test(title)) {
      promises.push({
        promise: p.promise,
        category: p.category
      });
    }
  });
  
  // ===== PSYCHOLOGICAL HOOKS =====
  const hooks = [];
  
  const hookDetectors = [
    { pattern: /^(why|what|how|when|who|which)\b/i, hook: 'Question Lead', description: 'Opens with a question to immediately engage analytical thinking', power: 8 },
    { pattern: /\bi\s+(tried|tested|spent|made|built|did)\b/i, hook: 'Personal Story', description: 'First-person narrative creates relatability and authenticity', power: 9 },
    { pattern: /\bnobody|no one|everyone\b/i, hook: 'Exclusivity Claim', description: 'Suggests insider knowledge that sets viewer apart', power: 7 },
    { pattern: /\btruth|real|actually|really\b/i, hook: 'Revelation Frame', description: 'Implies misconceptions will be corrected', power: 8 },
    { pattern: /\b\d+\s*(days?|hours?|weeks?|months?)\b/i, hook: 'Time Investment', description: 'Specific duration adds credibility and sets expectations', power: 7 },
    { pattern: /\$[\d,]+|\d+%/i, hook: 'Concrete Numbers', description: 'Specific figures bypass skepticism and create anchor points', power: 8 },
    { pattern: /\b(never|always|only|best|worst|first|last)\b/i, hook: 'Absolute Language', description: 'Superlatives create strong claims that demand attention', power: 6 },
    { pattern: /\[\w+\]|\(\w+\)/i, hook: 'Bracket Tease', description: 'Brackets signal bonus information or context', power: 5 },
    { pattern: /\bvs\.?\b|versus/i, hook: 'Conflict Frame', description: 'Competition triggers desire to see who wins', power: 7 },
    { pattern: /\bfinally|at last\b/i, hook: 'Relief Promise', description: 'Suggests a long wait is over, triggering satisfaction anticipation', power: 6 }
  ];
  
  hookDetectors.forEach(h => {
    if (h.pattern.test(title)) {
      hooks.push({
        name: h.hook,
        description: h.description,
        power: h.power
      });
    }
  });
  
  // ===== PSYCHOLOGY SCORE =====
  let psychScore = 30; // Base
  
  // Add for biases found
  psychScore += biases.length * 10;
  biases.forEach(b => {
    if (b.strength === 'strong') psychScore += 5;
  });
  
  // Add for questions planted
  psychScore += Math.min(questionsPlanted.length * 5, 20);
  
  // Add for emotions
  psychScore += emotions.length * 8;
  emotions.forEach(e => {
    if (e.intensity === 'high') psychScore += 3;
  });
  
  // Add for promises
  psychScore += Math.min(promises.length * 5, 15);
  
  // Add for hooks
  psychScore += hooks.reduce((sum, h) => sum + h.power, 0) / 2;
  
  // Cap at 100
  psychScore = Math.min(Math.round(psychScore), 100);
  
  // Grade
  let grade, verdict;
  if (psychScore >= 85) {
    grade = 'A+';
    verdict = 'Psychologically compelling';
  } else if (psychScore >= 75) {
    grade = 'A';
    verdict = 'Strong psychological appeal';
  } else if (psychScore >= 65) {
    grade = 'B+';
    verdict = 'Good psychological triggers';
  } else if (psychScore >= 55) {
    grade = 'B';
    verdict = 'Decent engagement potential';
  } else if (psychScore >= 45) {
    grade = 'C+';
    verdict = 'Some psychological elements';
  } else if (psychScore >= 35) {
    grade = 'C';
    verdict = 'Weak psychological appeal';
  } else {
    grade = 'D';
    verdict = 'Needs psychological hooks';
  }
  
  // Generate insights
  const insights = [];
  
  if (biases.length === 0) {
    insights.push({
      type: 'suggestion',
      text: 'Add cognitive bias triggers (curiosity gap, social proof, or scarcity) to increase psychological pull'
    });
  }
  
  if (questionsPlanted.length === 0) {
    insights.push({
      type: 'suggestion',
      text: 'Plant a question in the viewer\'s mind using words like "why," "how," or by ending with "?"'
    });
  }
  
  if (emotions.length === 0 || emotions.every(e => e.inferred)) {
    insights.push({
      type: 'suggestion',
      text: 'Add emotional trigger words (amazing, shocking, hilarious) to create stronger reactions'
    });
  }
  
  if (promises.length === 0) {
    insights.push({
      type: 'suggestion', 
      text: 'Make an implicit promise about what the viewer will gain (knowledge, entertainment, solutions)'
    });
  }
  
  if (biases.length >= 2 && hooks.length >= 2) {
    insights.push({
      type: 'strength',
      text: 'Great balance of multiple psychological triggers working together'
    });
  }
  
  if (biases.some(b => b.name === 'Curiosity Gap') && questionsPlanted.length >= 2) {
    insights.push({
      type: 'strength',
      text: 'Strong curiosity-driven title that will nag viewers until they click'
    });
  }
  
  return {
    score: psychScore,
    grade,
    verdict,
    biases: biases.slice(0, 5),
    biasCount: biases.length,
    questionsPlanted: questionsPlanted.slice(0, 5),
    emotions,
    promises: promises.slice(0, 5),
    hooks: hooks.sort((a, b) => b.power - a.power).slice(0, 5),
    insights: insights.slice(0, 4),
    summary: {
      biasesTriggered: biases.length,
      questionsRaised: questionsPlanted.length,
      emotionsEvoked: emotions.length,
      promisesMade: promises.length,
      hooksUsed: hooks.length
    }
  };
}

app.post('/api/psychology', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzePsychology(title);
    res.json(result);
  } catch (error) {
    console.error('Psychology analysis error:', error);
    res.status(500).json({ error: 'Psychology analysis failed' });
  }
});

// Title Energy Meter Analysis
app.post('/api/energy', express.json(), (req, res) => {
  try {
    const { title, contentType } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeEnergy(title, contentType || 'general');
    res.json(result);
  } catch (error) {
    console.error('Energy analysis error:', error);
    res.status(500).json({ error: 'Energy analysis failed' });
  }
});

function analyzeEnergy(title, contentType = 'general') {
  let energyScore = 0;
  const factors = [];
  const lowerTitle = title.toLowerCase();
  
  // === PUNCTUATION ENERGY ===
  const exclamationCount = (title.match(/!/g) || []).length;
  const questionCount = (title.match(/\?/g) || []).length;
  
  if (exclamationCount >= 3) {
    energyScore += 22;
    factors.push({ factor: 'Multiple exclamations', impact: +22, icon: '❗' });
  } else if (exclamationCount >= 1) {
    energyScore += 12;
    factors.push({ factor: 'Exclamation mark', impact: +12, icon: '❗' });
  }
  
  if (questionCount >= 2) {
    energyScore += 8;
    factors.push({ factor: 'Multiple questions', impact: +8, icon: '❓' });
  } else if (questionCount === 1) {
    energyScore += 5;
    factors.push({ factor: 'Question mark', impact: +5, icon: '❓' });
  }
  
  // === CAPS ENERGY ===
  const capsWords = title.match(/\b[A-Z]{2,}\b/g) || [];
  const capsRatio = capsWords.join('').length / title.replace(/\s/g, '').length;
  
  if (capsRatio > 0.5) {
    energyScore += 25;
    factors.push({ factor: 'Heavy CAPS usage', impact: +25, icon: '🔠' });
  } else if (capsRatio > 0.2) {
    energyScore += 15;
    factors.push({ factor: 'Some CAPS emphasis', impact: +15, icon: '🔠' });
  } else if (capsWords.length > 0) {
    energyScore += 8;
    factors.push({ factor: 'Strategic CAPS', impact: +8, icon: '🔠' });
  }
  
  // === HIGH-ENERGY WORDS ===
  const extremeWords = ['insane', 'crazy', 'unbelievable', 'mind-blowing', 'shocking', 'jaw-dropping', 'explosive', 'wild', 'extreme', 'intense', 'massive', 'epic'];
  const foundExtreme = extremeWords.filter(w => lowerTitle.includes(w));
  if (foundExtreme.length > 0) {
    const impact = Math.min(foundExtreme.length * 12, 24);
    energyScore += impact;
    factors.push({ factor: `High-energy words (${foundExtreme.join(', ')})`, impact: +impact, icon: '🔥' });
  }
  
  const urgentWords = ['now', 'today', 'urgent', 'hurry', 'fast', 'quick', 'breaking', 'finally', 'immediately', 'rush'];
  const foundUrgent = urgentWords.filter(w => lowerTitle.includes(w));
  if (foundUrgent.length > 0) {
    const impact = Math.min(foundUrgent.length * 5, 10);
    energyScore += impact;
    factors.push({ factor: `Urgency words (${foundUrgent.join(', ')})`, impact: +impact, icon: '⚡' });
  }
  
  const calmWords = ['calm', 'peaceful', 'relaxing', 'gentle', 'quiet', 'serene', 'soothing', 'meditation', 'mindful', 'ambient', 'soft', 'slow'];
  const foundCalm = calmWords.filter(w => lowerTitle.includes(w));
  if (foundCalm.length > 0) {
    const impact = Math.min(foundCalm.length * -8, -16);
    energyScore += impact;
    factors.push({ factor: `Calming words (${foundCalm.join(', ')})`, impact: impact, icon: '🧘' });
  }
  
  // === EMOJI ENERGY ===
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = title.match(emojiRegex) || [];
  const highEnergyEmojis = ['🔥', '💥', '⚡', '🚀', '💪', '😱', '🤯', '😤', '💀', '⚠️', '🎉', '🙀'];
  const lowEnergyEmojis = ['😴', '💤', '☮️', '🌸', '🌿', '☁️', '🧘', '😌', '💆'];
  
  const foundHighEmoji = emojis.filter(e => highEnergyEmojis.includes(e));
  const foundLowEmoji = emojis.filter(e => lowEnergyEmojis.includes(e));
  
  if (foundHighEmoji.length > 0) {
    const impact = Math.min(foundHighEmoji.length * 6, 12);
    energyScore += impact;
    factors.push({ factor: `High-energy emojis`, impact: +impact, icon: foundHighEmoji[0] || '🔥' });
  }
  if (foundLowEmoji.length > 0) {
    const impact = Math.min(foundLowEmoji.length * -6, -12);
    energyScore += impact;
    factors.push({ factor: `Calming emojis`, impact: impact, icon: foundLowEmoji[0] || '😌' });
  }
  
  // === SENTENCE STRUCTURE ===
  const wordCount = title.split(/\s+/).length;
  if (wordCount <= 4) {
    energyScore += 5;
    factors.push({ factor: 'Short punchy title', impact: +5, icon: '📏' });
  }
  
  // All caps sentence detection
  if (title === title.toUpperCase() && title.length > 10) {
    energyScore += 10;
    factors.push({ factor: 'ALL CAPS TITLE', impact: +10, icon: '📣' });
  }
  
  // Ellipsis (...)
  if (/\.{3,}/.test(title)) {
    energyScore -= 5;
    factors.push({ factor: 'Ellipsis (slower pacing)', impact: -5, icon: '⏸️' });
  }
  
  // === NUMERICAL INTENSITY ===
  const numbers = title.match(/\d+/g) || [];
  const largeNumbers = numbers.filter(n => parseInt(n) >= 1000);
  if (largeNumbers.length > 0) {
    energyScore += 5;
    factors.push({ factor: 'Big numbers', impact: +5, icon: '📊' });
  }
  
  // === SUPERLATIVES ===
  const superlatives = ['best', 'worst', 'most', 'least', 'biggest', 'smallest', 'fastest', 'craziest', 'ultimate', 'extreme'];
  const foundSuperlatives = superlatives.filter(w => lowerTitle.includes(w));
  if (foundSuperlatives.length > 0) {
    energyScore += 7;
    factors.push({ factor: `Superlatives (${foundSuperlatives.join(', ')})`, impact: +7, icon: '🏆' });
  }
  
  // === COMBO BONUS ===
  const positiveFactors = factors.filter(f => f.impact > 0).length;
  if (positiveFactors >= 4) {
    const comboBonus = Math.min((positiveFactors - 3) * 8, 20);
    energyScore += comboBonus;
    factors.push({ factor: `Energy combo (${positiveFactors} factors)`, impact: +comboBonus, icon: '⚡' });
  }
  
  // Normalize to 1-10 scale
  energyScore = Math.max(0, Math.min(100, energyScore));
  const energyLevel = Math.max(1, Math.min(10, Math.round(energyScore / 10)));
  
  // Energy level labels and descriptions
  const energyLabels = {
    1: { label: 'Zen', icon: '🧘', color: '#4ade80', desc: 'Calm and contemplative' },
    2: { label: 'Mellow', icon: '😌', color: '#86efac', desc: 'Relaxed and easygoing' },
    3: { label: 'Chill', icon: '🌊', color: '#a7f3d0', desc: 'Laid-back vibe' },
    4: { label: 'Casual', icon: '👋', color: '#fef08a', desc: 'Friendly and approachable' },
    5: { label: 'Engaging', icon: '💬', color: '#fde047', desc: 'Conversational energy' },
    6: { label: 'Upbeat', icon: '🎵', color: '#fdba74', desc: 'Positive momentum' },
    7: { label: 'Excited', icon: '✨', color: '#fb923c', desc: 'Building enthusiasm' },
    8: { label: 'Intense', icon: '🔥', color: '#f87171', desc: 'Strong emotional pull' },
    9: { label: 'Hype', icon: '🚀', color: '#ef4444', desc: 'Maximum excitement' },
    10: { label: 'EXPLOSIVE', icon: '💥', color: '#dc2626', desc: 'Over-the-top energy' }
  };
  
  const currentEnergy = energyLabels[energyLevel];
  
  // Content type recommendations
  const contentRecommendations = {
    'tutorial': { ideal: [4, 5, 6], desc: 'Tutorials work best with engaging but not overwhelming energy' },
    'entertainment': { ideal: [6, 7, 8], desc: 'Entertainment content benefits from upbeat to intense energy' },
    'gaming': { ideal: [7, 8, 9], desc: 'Gaming content thrives on excitement and hype' },
    'vlog': { ideal: [4, 5, 6], desc: 'Vlogs feel authentic with casual to engaging energy' },
    'news': { ideal: [5, 6, 7], desc: 'News needs urgency without feeling spammy' },
    'asmr': { ideal: [1, 2, 3], desc: 'ASMR content should be zen to chill' },
    'meditation': { ideal: [1, 2], desc: 'Meditation needs minimal, calming energy' },
    'reaction': { ideal: [7, 8, 9], desc: 'Reaction videos thrive on hype and intensity' },
    'review': { ideal: [4, 5, 6], desc: 'Reviews work best with balanced, trustworthy energy' },
    'music': { ideal: [5, 6, 7, 8], desc: 'Music varies - match the genre energy' },
    'educational': { ideal: [4, 5, 6], desc: 'Educational content needs engaged but focused energy' },
    'comedy': { ideal: [6, 7, 8], desc: 'Comedy benefits from upbeat, playful energy' },
    'general': { ideal: [5, 6, 7], desc: 'Most content works well in the engaging-excited range' }
  };
  
  const recommendation = contentRecommendations[contentType] || contentRecommendations['general'];
  const isIdeal = recommendation.ideal.includes(energyLevel);
  
  let matchStatus, matchAdvice;
  if (isIdeal) {
    matchStatus = 'perfect';
    matchAdvice = `Great! This energy level is ideal for ${contentType} content.`;
  } else if (energyLevel < Math.min(...recommendation.ideal)) {
    matchStatus = 'low';
    const diff = Math.min(...recommendation.ideal) - energyLevel;
    matchAdvice = `Consider adding ${diff > 2 ? 'more' : 'some'} energy for ${contentType} content. Try power words, emojis, or emphasis.`;
  } else {
    matchStatus = 'high';
    const diff = energyLevel - Math.max(...recommendation.ideal);
    matchAdvice = `Energy might be ${diff > 2 ? 'too intense' : 'slightly high'} for ${contentType}. Consider toning down caps or extreme words.`;
  }
  
  // Suggestions
  const suggestions = [];
  
  if (energyLevel <= 3 && contentType !== 'asmr' && contentType !== 'meditation') {
    suggestions.push({ action: 'Add an exclamation mark', effect: '+8 energy', example: title.replace(/\.$/, '') + '!' });
    suggestions.push({ action: 'Add a high-energy emoji', effect: '+6 energy', example: '🔥 ' + title });
    suggestions.push({ action: 'Use CAPS for key word', effect: '+6-12 energy', example: title.replace(/\b(\w{4,})\b/i, (m) => m.toUpperCase()) });
  }
  
  if (energyLevel >= 8 && contentType !== 'gaming' && contentType !== 'reaction') {
    suggestions.push({ action: 'Reduce CAPS words', effect: '-6 to -20 energy', example: title.replace(/\b([A-Z]{2,})\b/g, m => m.charAt(0) + m.slice(1).toLowerCase()) });
    suggestions.push({ action: 'Remove extra exclamations', effect: '-8 energy', example: title.replace(/!+/g, '') });
  }
  
  // Energy comparison data for visualization
  const barSegments = [];
  for (let i = 1; i <= 10; i++) {
    barSegments.push({
      level: i,
      label: energyLabels[i].label,
      icon: energyLabels[i].icon,
      color: energyLabels[i].color,
      isIdeal: recommendation.ideal.includes(i),
      isCurrent: i === energyLevel
    });
  }
  
  return {
    level: energyLevel,
    label: currentEnergy.label,
    icon: currentEnergy.icon,
    color: currentEnergy.color,
    description: currentEnergy.desc,
    rawScore: energyScore,
    factors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    contentType,
    recommendation: {
      idealRange: recommendation.ideal,
      idealMin: energyLabels[Math.min(...recommendation.ideal)],
      idealMax: energyLabels[Math.max(...recommendation.ideal)],
      desc: recommendation.desc
    },
    match: {
      status: matchStatus,
      isIdeal,
      advice: matchAdvice
    },
    suggestions,
    barSegments
  };
}

// ============================================
// TITLE MEMORABILITY ANALYZER
// ============================================

// Memorability Analysis API
app.post('/api/memorability', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeMemorability(title);
    res.json(result);
  } catch (error) {
    console.error('Memorability analysis error:', error);
    res.status(500).json({ error: 'Memorability analysis failed' });
  }
});

function analyzeMemorability(title) {
  let memoryScore = 50; // Start at baseline
  const factors = [];
  const suggestions = [];
  const lowerTitle = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  
  // ===== CHUNKING ANALYSIS =====
  // Optimal memory chunks: 3-5 items (Miller's Law suggests 7±2, but for titles shorter is better)
  let chunkScore = 0;
  const significantWords = words.filter(w => w.length > 3 && !/^(the|and|for|with|from|that|this|what|when|where|which|your|have|will|been|were|are|was|can|all|but|not|you|they|its|had)$/i.test(w));
  const chunkCount = significantWords.length;
  
  if (chunkCount >= 2 && chunkCount <= 4) {
    chunkScore = 15;
    factors.push({ factor: `Optimal chunk count (${chunkCount} key words)`, impact: +15, icon: '🧩', desc: 'Easy to hold in working memory' });
  } else if (chunkCount >= 5 && chunkCount <= 6) {
    chunkScore = 8;
    factors.push({ factor: `Good chunk count (${chunkCount} key words)`, impact: +8, icon: '🧩', desc: 'Manageable memory load' });
  } else if (chunkCount === 1) {
    chunkScore = 5;
    factors.push({ factor: 'Single key concept', impact: +5, icon: '🧩', desc: 'Very simple, but may lack distinctiveness' });
  } else if (chunkCount > 6) {
    chunkScore = -10;
    factors.push({ factor: `Too many chunks (${chunkCount} key words)`, impact: -10, icon: '🧩', desc: 'Exceeds working memory capacity' });
    suggestions.push({ text: 'Simplify: keep 3-5 key concepts maximum', type: 'warning' });
  }
  memoryScore += chunkScore;
  
  // ===== DISTINCTIVENESS =====
  // Unique/unusual words stand out and are remembered
  const unusualWords = ['impossible', 'secret', 'shocking', 'crazy', 'insane', 'unbelievable', 'nobody', 'everyone', 'never', 'always', 'worst', 'best', 'only', 'first', 'last', 'ultimate', 'forbidden', 'hidden', 'ancient', 'strange', 'weird', 'bizarre', 'epic', 'legendary', 'deadly', 'genius', 'brutal', 'ruthless', 'savage', 'mind-blowing', 'jaw-dropping'];
  const foundUnusual = unusualWords.filter(w => lowerTitle.includes(w));
  
  if (foundUnusual.length >= 2) {
    memoryScore += 12;
    factors.push({ factor: `Multiple distinctive words: ${foundUnusual.join(', ')}`, impact: +12, icon: '✨', desc: 'Stands out from typical titles' });
  } else if (foundUnusual.length === 1) {
    memoryScore += 8;
    factors.push({ factor: `Distinctive word: ${foundUnusual[0]}`, impact: +8, icon: '✨', desc: 'Creates mental highlight' });
  } else {
    suggestions.push({ text: 'Add a distinctive word to make the title stand out', type: 'tip' });
  }
  
  // ===== CONCRETE VS ABSTRACT =====
  // Concrete nouns create mental images and are easier to remember
  const concreteNouns = ['money', 'car', 'house', 'phone', 'face', 'hand', 'door', 'food', 'water', 'fire', 'tree', 'dog', 'cat', 'child', 'man', 'woman', 'person', 'body', 'heart', 'eyes', 'gold', 'diamond', 'castle', 'mountain', 'ocean', 'sky', 'gun', 'knife', 'camera', 'computer', 'book', 'ball', 'pizza', 'coffee', 'cake', 'burger', 'billion', 'million', 'dollar'];
  const foundConcrete = concreteNouns.filter(w => lowerTitle.includes(w));
  
  if (foundConcrete.length >= 2) {
    memoryScore += 10;
    factors.push({ factor: `Multiple concrete images: ${foundConcrete.join(', ')}`, impact: +10, icon: '🖼️', desc: 'Creates vivid mental pictures' });
  } else if (foundConcrete.length === 1) {
    memoryScore += 6;
    factors.push({ factor: `Concrete imagery: ${foundConcrete[0]}`, impact: +6, icon: '🖼️', desc: 'Anchors memory with visual' });
  }
  
  // ===== NUMBERS =====
  // Specific numbers are memorable and concrete
  const numbers = title.match(/\d+/g);
  if (numbers && numbers.length > 0) {
    const specificNumber = numbers.find(n => parseInt(n) > 2 && parseInt(n) < 100);
    if (specificNumber) {
      memoryScore += 10;
      factors.push({ factor: `Specific number: ${specificNumber}`, impact: +10, icon: '🔢', desc: 'Numbers create concrete anchors' });
    } else {
      memoryScore += 5;
      factors.push({ factor: 'Contains number', impact: +5, icon: '🔢', desc: 'Numbers aid recall' });
    }
  }
  
  // ===== RHYTHM & PATTERN =====
  // Alliteration, rhyme, and rhythm make titles more memorable
  let rhythmScore = 0;
  
  // Check for alliteration (words starting with same letter)
  const firstLetters = significantWords.map(w => w[0].toLowerCase());
  const letterCounts = {};
  firstLetters.forEach(l => letterCounts[l] = (letterCounts[l] || 0) + 1);
  const hasAlliteration = Object.values(letterCounts).some(count => count >= 2);
  
  if (hasAlliteration) {
    rhythmScore += 8;
    const allitLetter = Object.entries(letterCounts).find(([l, c]) => c >= 2)?.[0];
    const allitWords = significantWords.filter(w => w[0].toLowerCase() === allitLetter);
    factors.push({ factor: `Alliteration: "${allitWords.join(', ')}"`, impact: +8, icon: '🎵', desc: 'Sound patterns stick in memory' });
  }
  
  // Check for word patterns (repeated structures)
  if (/\b(\w+)\s+(vs\.?|versus|or|and)\s+(\w+)\b/i.test(title)) {
    rhythmScore += 6;
    factors.push({ factor: 'Comparative structure (X vs Y)', impact: +6, icon: '⚖️', desc: 'Binary contrast is easy to recall' });
  }
  
  // Check for parallel structure (X, Y, and Z)
  if (/\b\w+,\s+\w+,?\s+(and|&)\s+\w+\b/i.test(title)) {
    rhythmScore += 5;
    factors.push({ factor: 'List pattern (X, Y, and Z)', impact: +5, icon: '📋', desc: 'Grouped items reinforce each other' });
  }
  
  memoryScore += rhythmScore;
  
  // ===== EMOTIONAL CHARGE =====
  // Emotionally charged words are remembered better
  const emotionalWords = ['love', 'hate', 'fear', 'angry', 'happy', 'sad', 'crying', 'laughing', 'amazing', 'terrible', 'beautiful', 'ugly', 'terrifying', 'exciting', 'disgusting', 'heartbreaking', 'hilarious', 'furious', 'devastated', 'thrilled', 'shocked', 'hurt', 'die', 'dead', 'kill', 'destroy', 'save', 'rescue', 'revenge', 'betray', 'cheat'];
  const foundEmotional = emotionalWords.filter(w => lowerTitle.includes(w));
  
  if (foundEmotional.length > 0) {
    const emotionBonus = Math.min(foundEmotional.length * 7, 14);
    memoryScore += emotionBonus;
    factors.push({ factor: `Emotional words: ${foundEmotional.join(', ')}`, impact: +emotionBonus, icon: '❤️', desc: 'Emotions strengthen memory encoding' });
  }
  
  // ===== STORY ELEMENTS =====
  // Titles that hint at a story are more memorable
  const storyWords = ['story', 'journey', 'adventure', 'battle', 'fight', 'quest', 'mission', 'escape', 'discovery', 'transformation', 'rise', 'fall', 'revenge', 'mystery', 'truth', 'lies', 'betrayal', 'sacrifice'];
  const foundStory = storyWords.filter(w => lowerTitle.includes(w));
  
  if (foundStory.length > 0) {
    memoryScore += 8;
    factors.push({ factor: `Story element: ${foundStory.join(', ')}`, impact: +8, icon: '📖', desc: 'Narrative hooks engage memory' });
  }
  
  // Personal pronouns suggest personal stories
  if (/\b(i|my|me|we|our)\b/i.test(title)) {
    memoryScore += 5;
    factors.push({ factor: 'Personal narrative framing', impact: +5, icon: '👤', desc: 'Personal stories are more engaging' });
  }
  
  // ===== EMOJI MEMORABILITY =====
  const emojis = title.match(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu) || [];
  if (emojis.length === 1 || emojis.length === 2) {
    memoryScore += 7;
    factors.push({ factor: `Memorable emoji: ${emojis.join(' ')}`, impact: +7, icon: '😀', desc: 'Visual icons create memory anchors' });
  } else if (emojis.length > 3) {
    memoryScore -= 5;
    factors.push({ factor: `Too many emojis (${emojis.length})`, impact: -5, icon: '😵', desc: 'Emoji overload dilutes impact' });
  }
  
  // ===== LENGTH PENALTY =====
  // Very long titles are harder to remember
  if (title.length > 70) {
    const penalty = Math.min(Math.floor((title.length - 70) / 10) * 5, 15);
    memoryScore -= penalty;
    factors.push({ factor: `Long title (${title.length} chars)`, impact: -penalty, icon: '📏', desc: 'Longer titles are harder to recall' });
    suggestions.push({ text: `Shorten to under 70 characters (currently ${title.length})`, type: 'warning' });
  } else if (title.length < 25 && title.length > 0) {
    memoryScore += 5;
    factors.push({ factor: 'Concise length', impact: +5, icon: '📏', desc: 'Short titles are easy to remember' });
  }
  
  // ===== UNIQUENESS CHECK =====
  // Generic/cliché openings are forgettable
  const genericOpenings = ['how to', 'top 10', 'best of', 'what is', 'why you', 'things you', 'the truth', 'you won\'t believe', 'this is why'];
  const hasGenericOpening = genericOpenings.some(g => lowerTitle.startsWith(g));
  
  if (hasGenericOpening) {
    memoryScore -= 8;
    factors.push({ factor: 'Generic opening pattern', impact: -8, icon: '📋', desc: 'Common formats blend together in memory' });
    suggestions.push({ text: 'Start with something more unique than common phrases', type: 'tip' });
  }
  
  // ===== PROPER NOUNS =====
  // Named entities (people, brands, places) are highly memorable
  const capsWords = words.filter(w => /^[A-Z][a-z]+$/.test(w) && w.length > 2);
  if (capsWords.length > 0) {
    memoryScore += 6;
    factors.push({ factor: `Named entity: ${capsWords.join(', ')}`, impact: +6, icon: '🏷️', desc: 'Names create strong memory anchors' });
  }
  
  // ===== QUESTION FORMAT =====
  // Questions engage active thinking and are memorable
  if (title.includes('?')) {
    memoryScore += 5;
    factors.push({ factor: 'Question format', impact: +5, icon: '❓', desc: 'Questions prompt mental engagement' });
  }
  
  // ===== FINAL SCORE CALCULATION =====
  memoryScore = Math.max(0, Math.min(100, memoryScore));
  
  // Determine grade
  let grade, verdict, color;
  if (memoryScore >= 85) {
    grade = 'A+';
    verdict = 'Highly Memorable';
    color = '#22c55e';
  } else if (memoryScore >= 75) {
    grade = 'A';
    verdict = 'Very Memorable';
    color = '#4ade80';
  } else if (memoryScore >= 65) {
    grade = 'B+';
    verdict = 'Memorable';
    color = '#84cc16';
  } else if (memoryScore >= 55) {
    grade = 'B';
    verdict = 'Fairly Memorable';
    color = '#eab308';
  } else if (memoryScore >= 45) {
    grade = 'C';
    verdict = 'Average Memorability';
    color = '#f59e0b';
  } else if (memoryScore >= 35) {
    grade = 'D';
    verdict = 'Somewhat Forgettable';
    color = '#f97316';
  } else {
    grade = 'F';
    verdict = 'Easily Forgotten';
    color = '#ef4444';
  }
  
  // Add contextual suggestions if score is low
  if (memoryScore < 60) {
    if (!hasAlliteration && !foundEmotional.length) {
      suggestions.push({ text: 'Try alliteration or emotional words to make it stick', type: 'tip' });
    }
    if (!numbers && !foundConcrete.length) {
      suggestions.push({ text: 'Add a specific number or concrete noun for mental imagery', type: 'tip' });
    }
  }
  
  // Identify the "memory hooks" - what makes this title stick
  const hooks = [];
  if (foundUnusual.length) hooks.push({ hook: 'Distinctive Words', words: foundUnusual, icon: '✨' });
  if (foundConcrete.length) hooks.push({ hook: 'Visual Imagery', words: foundConcrete, icon: '🖼️' });
  if (foundEmotional.length) hooks.push({ hook: 'Emotional Charge', words: foundEmotional, icon: '❤️' });
  if (numbers) hooks.push({ hook: 'Concrete Numbers', words: numbers, icon: '🔢' });
  if (foundStory.length) hooks.push({ hook: 'Story Element', words: foundStory, icon: '📖' });
  if (hasAlliteration) hooks.push({ hook: 'Sound Pattern', words: ['alliteration'], icon: '🎵' });
  
  // Recall test simulation - what parts would someone remember?
  const recallWords = [];
  words.forEach(word => {
    const lw = word.toLowerCase().replace(/[^a-z]/g, '');
    if (foundUnusual.includes(lw) || foundConcrete.includes(lw) || foundEmotional.includes(lw) || 
        foundStory.includes(lw) || /^\d+$/.test(word) || /^[A-Z][a-z]+$/.test(word)) {
      recallWords.push(word);
    }
  });
  
  return {
    score: Math.round(memoryScore),
    grade,
    verdict,
    color,
    factors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    suggestions,
    hooks,
    analysis: {
      chunkCount,
      totalWords: wordCount,
      significantWords: significantWords.length,
      hasAlliteration,
      hasNumbers: !!numbers,
      hasEmotionalWords: foundEmotional.length > 0,
      hasStoryElement: foundStory.length > 0,
      emojiCount: emojis.length
    },
    recallSimulation: {
      likelyRecalled: recallWords,
      recallRate: wordCount > 0 ? Math.round((recallWords.length / wordCount) * 100) : 0
    }
  };
}

// Target Audience Analysis
app.post('/api/audience', express.json(), (req, res) => {
  try {
    const { title, niche } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeAudience(title, niche || '');
    res.json(result);
  } catch (error) {
    console.error('Audience analysis error:', error);
    res.status(500).json({ error: 'Audience analysis failed' });
  }
});

function analyzeAudience(title, niche) {
  const lower = title.toLowerCase();
  const words = lower.split(/\s+/);
  
  // Demographics signals
  const demoSignals = {
    teen: {
      words: ['tiktok', 'roblox', 'fortnite', 'minecraft', 'trending', 'viral', 'challenge', 'prank', 'meme', 'gen z', 'no cap', 'fr fr', 'slay', 'bussin', 'bestie', 'school', 'homework', 'high school'],
      emoji: ['😂', '💀', '🔥', '😭', '✨', '🙌'],
      weight: 0
    },
    young: {
      words: ['startup', 'side hustle', 'passive income', 'investing', 'crypto', 'nft', 'gym', 'fitness', 'aesthetic', 'grind', 'productivity', 'morning routine', 'college', 'university', 'career', 'job', 'dating', 'relationship', 'apartment'],
      emoji: ['💪', '📈', '🚀', '💰'],
      weight: 0
    },
    adult: {
      words: ['professional', 'business', 'leadership', 'management', 'salary', 'negotiate', 'mortgage', 'wedding', 'marriage', 'baby', 'parenting', 'kids', 'career', 'promotion', 'home', 'house'],
      emoji: ['👔', '🏠', '👶'],
      weight: 0
    },
    mid: {
      words: ['retirement', 'investment', 'portfolio', '401k', 'college fund', 'teenager', 'empty nest', 'midlife', 'health', 'cholesterol', 'blood pressure', 'doctor', 'aging'],
      emoji: ['📊', '🏡'],
      weight: 0
    },
    mature: {
      words: ['retirement', 'grandchildren', 'medicare', 'social security', 'pension', 'estate', 'legacy', 'wisdom', 'tradition', 'classic', 'vintage', 'memory', 'history'],
      emoji: ['🌅', '📚'],
      weight: 0
    }
  };
  
  // Intent signals
  const intentSignals = {
    entertainment: {
      words: ['funny', 'hilarious', 'prank', 'challenge', 'react', 'watch', 'reaction', 'try', 'taste', 'epic', 'fail', 'compilation', 'best', 'worst', 'crazy', 'insane', 'unbelievable', 'unexpected', 'satisfying', 'asmr'],
      patterns: [/\breact(ing|ion)?\b/, /\bwatch(ing)?\b/, /\btry(ing)?\b/, /\bepic\b/, /\bfail\b/],
      weight: 0
    },
    learning: {
      words: ['learn', 'tutorial', 'guide', 'course', 'explained', 'understand', 'basics', 'beginner', 'advanced', 'masterclass', 'lesson', 'education', 'how to', 'what is', 'why', 'history of'],
      patterns: [/\bhow to\b/, /\bwhat is\b/, /\bwhy (do|does|is|are)\b/, /\blearn(ing)?\b/, /\bguide\b/],
      weight: 0
    },
    problem: {
      words: ['fix', 'solve', 'solution', 'problem', 'issue', 'error', 'troubleshoot', 'repair', 'broken', 'not working', 'help', 'stuck', 'mistake', 'wrong', 'avoid'],
      patterns: [/\bfix(ing|ed)?\b/, /\bsolv(e|ing)\b/, /\bnot working\b/, /\bwon't\b/, /\bcan't\b/],
      weight: 0
    },
    inspiration: {
      words: ['motivation', 'inspire', 'success', 'story', 'journey', 'transformation', 'changed', 'dream', 'achieve', 'goal', 'life', 'mindset', 'believe', 'possible', 'impossible'],
      patterns: [/\bmy (journey|story)\b/, /\bchanged my life\b/, /\bhow i\b/, /\bi (achieved|made|built)\b/],
      weight: 0
    },
    news: {
      words: ['breaking', 'update', 'news', 'happening', 'just', 'new', 'announced', 'leaked', 'confirmed', 'official', 'latest', '2024', '2025', 'today', 'now', 'live'],
      patterns: [/\bbreaking\b/, /\bjust (in|announced|leaked|happened)\b/, /\bnew(s)?\b/, /\b202[4-9]\b/],
      weight: 0
    },
    purchase: {
      words: ['review', 'unboxing', 'worth it', 'vs', 'versus', 'comparison', 'best', 'buy', 'buying guide', 'should you', 'honest', 'truth about', 'before you buy', 'months later', 'year later'],
      patterns: [/\breview\b/, /\bvs\.?\b/, /\bworth (it|the)\b/, /\bshould (you|i)\b/, /\bbefore you buy\b/],
      weight: 0
    }
  };
  
  // Interest areas mapping
  const interestMap = {
    tech: { icon: '💻', words: ['tech', 'computer', 'software', 'app', 'phone', 'iphone', 'android', 'gadget', 'ai', 'coding', 'programming'] },
    gaming: { icon: '🎮', words: ['game', 'gaming', 'playstation', 'xbox', 'nintendo', 'pc', 'stream', 'gameplay', 'walkthrough', 'speedrun'] },
    fitness: { icon: '💪', words: ['workout', 'fitness', 'gym', 'exercise', 'muscle', 'weight', 'training', 'cardio', 'yoga', 'diet', 'nutrition'] },
    finance: { icon: '💰', words: ['money', 'invest', 'stock', 'crypto', 'wealth', 'budget', 'save', 'income', 'finance', 'business'] },
    beauty: { icon: '💄', words: ['makeup', 'beauty', 'skincare', 'hair', 'fashion', 'style', 'outfit', 'glow', 'aesthetic', 'look'] },
    food: { icon: '🍳', words: ['recipe', 'cook', 'food', 'eat', 'restaurant', 'meal', 'taste', 'chef', 'kitchen', 'bake'] },
    travel: { icon: '✈️', words: ['travel', 'trip', 'vacation', 'destination', 'hotel', 'flight', 'explore', 'adventure', 'country', 'city'] },
    music: { icon: '🎵', words: ['music', 'song', 'album', 'artist', 'band', 'concert', 'sing', 'guitar', 'piano', 'beat'] },
    entertainment: { icon: '🎬', words: ['movie', 'film', 'tv', 'show', 'series', 'netflix', 'celebrity', 'drama', 'comedy', 'actor'] },
    education: { icon: '📚', words: ['learn', 'study', 'school', 'science', 'history', 'math', 'language', 'skill', 'course', 'knowledge'] },
    diy: { icon: '🔨', words: ['diy', 'craft', 'make', 'build', 'project', 'home improvement', 'renovation', 'design', 'create', 'handmade'] },
    lifestyle: { icon: '🌿', words: ['routine', 'life', 'day in', 'vlog', 'morning', 'night', 'productive', 'minimalist', 'organize', 'self care'] }
  };
  
  // Calculate demographic weights
  Object.keys(demoSignals).forEach(age => {
    const signals = demoSignals[age];
    signals.words.forEach(word => {
      if (lower.includes(word)) signals.weight += 15;
    });
    signals.emoji.forEach(e => {
      if (title.includes(e)) signals.weight += 10;
    });
  });
  
  // Default distribution if no signals
  let totalDemoWeight = Object.values(demoSignals).reduce((sum, s) => sum + s.weight, 0);
  if (totalDemoWeight === 0) {
    // Default: young adult skew for YouTube
    demoSignals.teen.weight = 15;
    demoSignals.young.weight = 30;
    demoSignals.adult.weight = 30;
    demoSignals.mid.weight = 15;
    demoSignals.mature.weight = 10;
    totalDemoWeight = 100;
  }
  
  // Normalize demographics
  const demographics = {};
  let primaryAge = { name: '', pct: 0 };
  Object.keys(demoSignals).forEach(age => {
    const pct = Math.round((demoSignals[age].weight / totalDemoWeight) * 100);
    demographics[age] = pct;
    if (pct > primaryAge.pct) {
      primaryAge = { name: age, pct };
    }
  });
  
  // Calculate intent weights
  Object.keys(intentSignals).forEach(intent => {
    const signals = intentSignals[intent];
    signals.words.forEach(word => {
      if (lower.includes(word)) signals.weight += 12;
    });
    signals.patterns.forEach(pattern => {
      if (pattern.test(lower)) signals.weight += 15;
    });
  });
  
  // Default intent distribution
  let totalIntentWeight = Object.values(intentSignals).reduce((sum, s) => sum + s.weight, 0);
  if (totalIntentWeight === 0) {
    intentSignals.entertainment.weight = 40;
    intentSignals.learning.weight = 30;
    totalIntentWeight = 70;
  }
  
  // Normalize intents
  const intent = {};
  let primaryIntent = { name: '', pct: 0 };
  Object.keys(intentSignals).forEach(i => {
    const pct = Math.round((intentSignals[i].weight / totalIntentWeight) * 100);
    intent[i] = Math.min(100, pct);
    if (pct > primaryIntent.pct) {
      primaryIntent = { name: i, pct };
    }
  });
  
  // Generate content expectations
  const expectations = [];
  
  if (lower.includes('how to') || lower.includes('tutorial') || lower.includes('guide')) {
    expectations.push({ icon: '📋', text: 'Step-by-step instructions or demonstration', strength: 'Strong expectation' });
  }
  if (lower.includes('review') || lower.includes('honest')) {
    expectations.push({ icon: '⚖️', text: 'Balanced pros and cons assessment', strength: 'Strong expectation' });
  }
  if (lower.includes('vs') || lower.includes('versus') || lower.includes('comparison')) {
    expectations.push({ icon: '🔄', text: 'Side-by-side feature comparison', strength: 'Strong expectation' });
  }
  if (/\d+\s*(tips?|ways?|secrets?|tricks?|hacks?)/.test(lower)) {
    expectations.push({ icon: '📝', text: `List format with specific number of items`, strength: 'Strong expectation' });
  }
  if (lower.includes('story') || lower.includes('journey') || /\bi (tried|did|made|went)\b/.test(lower)) {
    expectations.push({ icon: '📖', text: 'Personal narrative with beginning, middle, and outcome', strength: 'Moderate expectation' });
  }
  if (lower.includes('unboxing') || lower.includes('first look')) {
    expectations.push({ icon: '📦', text: 'Reveal and initial impressions of a product', strength: 'Strong expectation' });
  }
  if (lower.includes('explained') || lower.includes('what is')) {
    expectations.push({ icon: '💡', text: 'Clear explanation of concept or topic', strength: 'Strong expectation' });
  }
  if (lower.includes('truth') || lower.includes('secret') || lower.includes('nobody')) {
    expectations.push({ icon: '🔓', text: 'Insider information or hidden details', strength: 'Moderate expectation' });
  }
  if (lower.includes('reaction') || lower.includes('react to')) {
    expectations.push({ icon: '😲', text: 'Genuine emotional response to content', strength: 'Strong expectation' });
  }
  
  // Default expectation if none found
  if (expectations.length === 0) {
    if (intentSignals.entertainment.weight > intentSignals.learning.weight) {
      expectations.push({ icon: '🎭', text: 'Entertaining and engaging content', strength: 'General expectation' });
    } else {
      expectations.push({ icon: '📚', text: 'Informative and useful content', strength: 'General expectation' });
    }
  }
  
  // Identify interests from title
  const interests = [];
  Object.entries(interestMap).forEach(([category, data]) => {
    const matches = data.words.filter(w => lower.includes(w));
    if (matches.length > 0) {
      interests.push({
        icon: data.icon,
        name: category.charAt(0).toUpperCase() + category.slice(1),
        strong: matches.length >= 2
      });
    }
  });
  
  // Default interests based on detected intent
  if (interests.length === 0) {
    if (intentSignals.entertainment.weight > 0) {
      interests.push({ icon: '🎬', name: 'Entertainment', strong: false });
    }
    if (intentSignals.learning.weight > 0) {
      interests.push({ icon: '📚', name: 'Learning', strong: false });
    }
  }
  
  // Niche alignment analysis
  let nicheAlignment = 50;
  const nicheSignals = [];
  
  const nicheKeywords = {
    gaming: ['game', 'gaming', 'play', 'stream', 'gameplay', 'controller', 'console', 'pc', 'mobile', 'multiplayer', 'battle', 'quest', 'level', 'boss', 'gamer'],
    tech: ['tech', 'device', 'gadget', 'app', 'software', 'review', 'specs', 'feature', 'update', 'release', 'iphone', 'android', 'laptop'],
    education: ['learn', 'teach', 'explain', 'understand', 'study', 'course', 'lesson', 'tutorial', 'guide', 'beginner', 'advanced', 'tips', 'basics'],
    entertainment: ['funny', 'comedy', 'react', 'prank', 'challenge', 'vlog', 'story', 'drama', 'celebrity', 'show'],
    howto: ['how to', 'diy', 'tutorial', 'step by step', 'guide', 'tips', 'tricks', 'hack', 'easy', 'simple'],
    music: ['song', 'music', 'cover', 'remix', 'beat', 'lyrics', 'album', 'artist', 'concert', 'playlist'],
    news: ['breaking', 'update', 'news', 'latest', 'announce', 'reveal', 'confirm', 'report', '2024', '2025'],
    fitness: ['workout', 'exercise', 'fitness', 'gym', 'muscle', 'weight', 'diet', 'nutrition', 'health', 'body'],
    finance: ['money', 'invest', 'stock', 'crypto', 'income', 'wealth', 'budget', 'business', 'profit', 'financial']
  };
  
  if (niche && nicheKeywords[niche]) {
    const keywords = nicheKeywords[niche];
    let matchCount = 0;
    
    keywords.forEach(keyword => {
      if (lower.includes(keyword)) {
        matchCount++;
        nicheSignals.push({ icon: '✓', text: `Contains "${keyword}"`, type: 'positive' });
      }
    });
    
    nicheAlignment = Math.min(100, 30 + (matchCount * 15));
    
    if (matchCount === 0) {
      nicheSignals.push({ icon: '⚠️', text: `No ${niche} keywords detected`, type: 'negative' });
    }
    
    if (nicheAlignment >= 70) {
      nicheSignals.push({ icon: '🎯', text: 'Strong niche alignment', type: 'positive' });
    }
  } else if (!niche) {
    nicheSignals.push({ icon: 'ℹ️', text: 'Select a niche for alignment analysis', type: 'neutral' });
  }
  
  // Generate insights
  const insights = [];
  
  // Age-based insights
  const ageLabels = {
    teen: '13-17 (Gen Z/Alpha)',
    young: '18-24 (Young Adults)',
    adult: '25-34 (Millennials)',
    mid: '35-44 (Mid-career)',
    mature: '45+ (Gen X/Boomers)'
  };
  
  if (primaryAge.pct > 40) {
    insights.push({
      icon: '👥',
      text: `This title strongly targets ${ageLabels[primaryAge.name]} viewers.`,
      type: 'positive'
    });
  } else {
    insights.push({
      icon: 'ℹ️',
      text: `Title appeals broadly across age groups. Consider adding specific generational references to target more precisely.`,
      type: 'tip'
    });
  }
  
  // Intent insights
  const intentLabels = {
    entertainment: 'entertainment seekers',
    learning: 'learners seeking knowledge',
    problem: 'problem solvers needing solutions',
    inspiration: 'viewers seeking motivation',
    news: 'people wanting updates',
    purchase: 'buyers researching decisions'
  };
  
  if (primaryIntent.pct > 50) {
    insights.push({
      icon: '🎯',
      text: `Clear intent signal: primarily attracts ${intentLabels[primaryIntent.name]}.`,
      type: 'positive'
    });
  }
  
  // Mixed intent warning
  const strongIntents = Object.entries(intent).filter(([_, pct]) => pct > 30);
  if (strongIntents.length > 2) {
    insights.push({
      icon: '⚠️',
      text: `Mixed signals: title suggests multiple viewer intents. Consider focusing on one primary purpose.`,
      type: 'warning'
    });
  }
  
  // Niche mismatch warning
  if (niche && nicheAlignment < 50) {
    insights.push({
      icon: '⚠️',
      text: `Low ${niche} alignment. Add niche-specific keywords to attract the right audience.`,
      type: 'warning'
    });
  }
  
  // Expectation clarity
  if (expectations.length >= 2) {
    insights.push({
      icon: '✅',
      text: `Title sets clear content expectations — viewers will know what to expect.`,
      type: 'positive'
    });
  }
  
  // Calculate overall match score
  let matchScore = 50;
  if (primaryAge.pct > 35) matchScore += 10;
  if (primaryIntent.pct > 45) matchScore += 15;
  if (expectations.length >= 2) matchScore += 10;
  if (niche && nicheAlignment > 60) matchScore += 15;
  if (interests.length >= 2) matchScore += 5;
  matchScore = Math.min(100, matchScore);
  
  // Generate verdict
  let verdict = 'Needs Clarity';
  if (matchScore >= 85) verdict = 'Laser Targeted';
  else if (matchScore >= 70) verdict = 'Well Targeted';
  else if (matchScore >= 55) verdict = 'Moderately Targeted';
  
  // Generate niche fit text
  let nicheFit = niche 
    ? `${nicheAlignment}% aligned with ${niche.charAt(0).toUpperCase() + niche.slice(1)}` 
    : 'Select a niche above for alignment analysis';
  
  // Primary demographic text
  const primaryDemoText = {
    teen: 'Primarily attracts 13-17 year olds (Gen Z/Alpha)',
    young: 'Primarily attracts 18-24 year olds (Young Adults)',
    adult: 'Primarily attracts 25-34 year olds (Millennials)',
    mid: 'Primarily attracts 35-44 year olds (Mid-career)',
    mature: 'Primarily attracts 45+ year olds (Gen X/Boomers)'
  };
  
  const primaryDemoIcons = {
    teen: '🧒',
    young: '🧑',
    adult: '👨',
    mid: '🧑‍💼',
    mature: '👴'
  };
  
  // Primary intent text
  const primaryIntentText = {
    entertainment: '🎭 Viewers primarily want to be entertained',
    learning: '📚 Viewers primarily want to learn something',
    problem: '🔧 Viewers primarily want to solve a problem',
    inspiration: '✨ Viewers primarily want inspiration or motivation',
    news: '📰 Viewers primarily want to stay informed',
    purchase: '🛒 Viewers primarily want to make a buying decision'
  };
  
  const primaryIntentIcons = {
    entertainment: '🎭',
    learning: '📚',
    problem: '🔧',
    inspiration: '✨',
    news: '📰',
    purchase: '🛒'
  };
  
  return {
    matchScore,
    verdict,
    nicheFit,
    demographics,
    primaryDemo: {
      icon: primaryDemoIcons[primaryAge.name] || '👤',
      text: primaryDemoText[primaryAge.name] || 'Balanced age appeal'
    },
    intent,
    primaryIntent: {
      icon: primaryIntentIcons[primaryIntent.name] || '🎯',
      text: primaryIntentText[primaryIntent.name] || 'Mixed viewer intent'
    },
    expectations,
    interests,
    nicheAlignment,
    nicheSignals,
    insights
  };
}

// ============================================
// VOICE & TONE ANALYZER
// ============================================

app.post('/api/voice-tone', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    const result = analyzeVoiceTone(title);
    res.json(result);
  } catch (error) {
    console.error('Voice tone analysis error:', error);
    res.status(500).json({ error: 'Voice tone analysis failed' });
  }
});

function analyzeVoiceTone(title) {
  const lower = title.toLowerCase();
  const words = lower.split(/\s+/);
  const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();

  // Voice dimensions (0-100, 50 = neutral)
  const dimensions = {
    formality: { score: 50, label: 'Formality', left: 'Casual', right: 'Formal' },
    energy: { score: 50, label: 'Energy', left: 'Calm', right: 'Intense' },
    warmth: { score: 50, label: 'Warmth', left: 'Distant', right: 'Friendly' },
    confidence: { score: 50, label: 'Confidence', left: 'Tentative', right: 'Authoritative' },
    edge: { score: 50, label: 'Edge', left: 'Safe', right: 'Provocative' },
    creativity: { score: 50, label: 'Creativity', left: 'Conventional', right: 'Original' }
  };

  const detectedTraits = [];
  const voiceSignals = [];

  // ===== FORMALITY ANALYSIS =====
  const casualWords = ['hey', 'yo', 'lol', 'omg', 'idk', 'tbh', 'ngl', 'bruh', 'bro', 'dude', 'gonna', 'wanna', 'gotta', 'kinda', 'sorta', 'like', 'stuff', 'thing', 'super', 'totally', 'literally', 'basically', 'honestly', 'actually', 'anyways'];
  const formalWords = ['comprehensive', 'analysis', 'professional', 'essential', 'fundamental', 'introduction', 'guide', 'tutorial', 'explained', 'understanding', 'strategies', 'techniques', 'methodology', 'overview', 'examination', 'definitive', 'complete', 'ultimate'];
  const slangWords = ['sus', 'slay', 'bussin', 'cap', 'no cap', 'fire', 'lit', 'vibe', 'lowkey', 'highkey', 'fam', 'goat', 'fr', 'ong', 'bet', 'facts', 'based', 'mid'];
  
  const foundCasual = casualWords.filter(w => lower.includes(w));
  const foundFormal = formalWords.filter(w => lower.includes(w));
  const foundSlang = slangWords.filter(w => lower.includes(w));
  
  if (foundSlang.length > 0) {
    dimensions.formality.score -= 25;
    voiceSignals.push({ signal: 'Slang terms', impact: 'casual', words: foundSlang });
  }
  if (foundCasual.length > 0) {
    dimensions.formality.score -= 10 * Math.min(foundCasual.length, 3);
    voiceSignals.push({ signal: 'Casual language', impact: 'casual', words: foundCasual });
  }
  if (foundFormal.length > 0) {
    dimensions.formality.score += 12 * Math.min(foundFormal.length, 3);
    voiceSignals.push({ signal: 'Formal vocabulary', impact: 'formal', words: foundFormal });
  }

  // Contractions = casual
  const hasContractions = /(n't|'s|'re|'ve|'ll|'d|i'm|you're|they're)/i.test(title);
  if (hasContractions) {
    dimensions.formality.score -= 8;
    voiceSignals.push({ signal: 'Contractions', impact: 'casual' });
  }

  // ===== ENERGY ANALYSIS =====
  const capsCount = (title.match(/[A-Z]{2,}/g) || []).length;
  const exclamationCount = (title.match(/!/g) || []).length;
  const emojiCount = (title.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu) || []).length;
  const intensifiers = ['insane', 'crazy', 'incredible', 'unbelievable', 'mind-blowing', 'epic', 'massive', 'extreme', 'wild', 'shocking', 'explosive', 'ultimate', 'absolute'];
  const calmWords = ['simple', 'easy', 'gentle', 'quiet', 'peaceful', 'calm', 'relaxed', 'soft', 'subtle', 'minimalist'];

  const foundIntensifiers = intensifiers.filter(w => lower.includes(w));
  const foundCalm = calmWords.filter(w => lower.includes(w));

  if (capsCount > 0) {
    dimensions.energy.score += 8 * Math.min(capsCount, 3);
    voiceSignals.push({ signal: 'CAPS emphasis', impact: 'high-energy', count: capsCount });
  }
  if (exclamationCount > 0) {
    dimensions.energy.score += 10 * Math.min(exclamationCount, 2);
    voiceSignals.push({ signal: 'Exclamations', impact: 'high-energy', count: exclamationCount });
  }
  if (emojiCount > 0) {
    dimensions.energy.score += 5 * Math.min(emojiCount, 3);
  }
  if (foundIntensifiers.length > 0) {
    dimensions.energy.score += 12 * Math.min(foundIntensifiers.length, 2);
    voiceSignals.push({ signal: 'Intensifier words', impact: 'high-energy', words: foundIntensifiers });
  }
  if (foundCalm.length > 0) {
    dimensions.energy.score -= 15 * foundCalm.length;
    voiceSignals.push({ signal: 'Calming words', impact: 'low-energy', words: foundCalm });
  }

  // ===== WARMTH ANALYSIS =====
  const friendlyWords = ['you', 'your', "you're", 'we', 'our', 'us', 'friend', 'everyone', 'together', 'help', 'share', 'love', 'amazing', 'awesome', 'wonderful', 'beautiful', 'fun', 'enjoy', 'welcome'];
  const distantWords = ['one', 'people', 'users', 'consumers', 'individuals', 'analysis', 'data', 'report', 'study', 'examination'];
  const personalPronouns = lower.match(/\b(i|my|me|we|our|us)\b/g) || [];
  const directAddress = lower.match(/\b(you|your|you're)\b/g) || [];

  const foundFriendly = friendlyWords.filter(w => lower.includes(w));
  const foundDistant = distantWords.filter(w => lower.includes(w));

  if (directAddress.length > 0) {
    dimensions.warmth.score += 15;
    voiceSignals.push({ signal: 'Direct address (you/your)', impact: 'warm' });
  }
  if (personalPronouns.length > 0) {
    dimensions.warmth.score += 10;
    voiceSignals.push({ signal: 'Personal pronouns (I/we)', impact: 'personal' });
  }
  if (foundFriendly.length > 0) {
    dimensions.warmth.score += 8 * Math.min(foundFriendly.length, 2);
  }
  if (foundDistant.length > 0) {
    dimensions.warmth.score -= 10 * foundDistant.length;
    voiceSignals.push({ signal: 'Impersonal language', impact: 'distant', words: foundDistant });
  }

  // Questions increase warmth (conversational)
  if (title.includes('?')) {
    dimensions.warmth.score += 10;
    voiceSignals.push({ signal: 'Question format', impact: 'conversational' });
  }

  // ===== CONFIDENCE ANALYSIS =====
  const confidenceWords = ['proven', 'guaranteed', 'definitive', 'the', 'ultimate', 'best', 'only', 'truth', 'fact', 'exactly', 'always', 'never', 'must', 'will'];
  const tentativeWords = ['maybe', 'might', 'could', 'possibly', 'perhaps', 'probably', 'think', 'believe', 'seems', 'appears', 'trying', 'attempt'];
  const numbersInTitle = cleanTitle.match(/\d+/g);

  const foundConfident = confidenceWords.filter(w => lower.includes(w));
  const foundTentative = tentativeWords.filter(w => lower.includes(w));

  if (foundConfident.length > 0) {
    dimensions.confidence.score += 12 * Math.min(foundConfident.length, 3);
    voiceSignals.push({ signal: 'Confident claims', impact: 'authoritative', words: foundConfident });
  }
  if (foundTentative.length > 0) {
    dimensions.confidence.score -= 15 * foundTentative.length;
    voiceSignals.push({ signal: 'Hedging language', impact: 'tentative', words: foundTentative });
  }
  if (numbersInTitle && numbersInTitle.length > 0) {
    dimensions.confidence.score += 8;
    voiceSignals.push({ signal: 'Specific numbers', impact: 'credible' });
  }

  // ===== EDGE/PROVOCATIVENESS ANALYSIS =====
  const provocativeWords = ['controversial', 'truth', 'secret', 'exposed', 'scam', 'lie', 'wrong', 'hate', 'worst', 'destroy', 'ruin', 'fail', 'disaster', 'brutal', 'honest', 'unpopular', 'rant', 'triggered', 'cancel', 'toxic'];
  const safeWords = ['helpful', 'useful', 'tips', 'beginner', 'introduction', 'basics', 'overview', 'getting started', 'friendly', 'family', 'wholesome', 'cozy'];
  const negativeFrame = /\b(don't|stop|never|avoid|quit|worst|terrible|bad|wrong|hate)\b/i.test(title);

  const foundProvocative = provocativeWords.filter(w => lower.includes(w));
  const foundSafe = safeWords.filter(w => lower.includes(w));

  if (foundProvocative.length > 0) {
    dimensions.edge.score += 18 * Math.min(foundProvocative.length, 2);
    voiceSignals.push({ signal: 'Provocative language', impact: 'edgy', words: foundProvocative });
  }
  if (negativeFrame) {
    dimensions.edge.score += 10;
    voiceSignals.push({ signal: 'Negative framing', impact: 'edgy' });
  }
  if (foundSafe.length > 0) {
    dimensions.edge.score -= 12 * foundSafe.length;
    voiceSignals.push({ signal: 'Safe/approachable terms', impact: 'safe', words: foundSafe });
  }

  // ===== CREATIVITY ANALYSIS =====
  const clichePhrases = ['you won\'t believe', 'what happens next', 'changed my life', 'game changer', 'went wrong', 'this is why', 'here\'s why', 'top 10', 'top 5', 'number 1', 'blew my mind', 'shocking truth'];
  const uncommonWords = ['bizarre', 'peculiar', 'absurd', 'whimsical', 'surreal', 'paradox', 'enigma', 'odyssey', 'renaissance', 'metamorphosis'];
  const hasMetaphor = /like a|as if|became|turned into/i.test(title);
  const hasAlliteration = /\b(\w)\w*\s+\1\w*/i.test(title);
  const hasRhyme = /\b(\w+)ing\b.*\b\w+ing\b|\b(\w+)tion\b.*\b\w+tion\b/i.test(title);

  const foundCliches = clichePhrases.filter(p => lower.includes(p));
  const foundUncommon = uncommonWords.filter(w => lower.includes(w));

  if (foundCliches.length > 0) {
    dimensions.creativity.score -= 15 * foundCliches.length;
    voiceSignals.push({ signal: 'Cliché phrases', impact: 'conventional', words: foundCliches });
  }
  if (foundUncommon.length > 0) {
    dimensions.creativity.score += 15 * foundUncommon.length;
    voiceSignals.push({ signal: 'Unusual vocabulary', impact: 'creative', words: foundUncommon });
  }
  if (hasAlliteration) {
    dimensions.creativity.score += 10;
    voiceSignals.push({ signal: 'Alliteration', impact: 'creative' });
  }
  if (hasMetaphor) {
    dimensions.creativity.score += 12;
    voiceSignals.push({ signal: 'Metaphorical language', impact: 'creative' });
  }
  if (emojiCount >= 2) {
    dimensions.creativity.score += 8;
  }

  // Clamp all scores to 0-100
  for (const key of Object.keys(dimensions)) {
    dimensions[key].score = Math.max(0, Math.min(100, dimensions[key].score));
  }

  // Determine dominant voice traits
  const traits = [];
  
  if (dimensions.formality.score < 35) traits.push({ trait: 'Casual', icon: '😎', desc: 'Relaxed, conversational tone' });
  else if (dimensions.formality.score > 65) traits.push({ trait: 'Professional', icon: '👔', desc: 'Polished, business-appropriate' });
  
  if (dimensions.energy.score > 70) traits.push({ trait: 'High-Energy', icon: '⚡', desc: 'Exciting, attention-grabbing' });
  else if (dimensions.energy.score < 30) traits.push({ trait: 'Calm', icon: '🧘', desc: 'Measured, relaxed pace' });
  
  if (dimensions.warmth.score > 65) traits.push({ trait: 'Warm & Friendly', icon: '🤗', desc: 'Approachable, personal' });
  else if (dimensions.warmth.score < 35) traits.push({ trait: 'Detached', icon: '🔬', desc: 'Objective, impersonal' });
  
  if (dimensions.confidence.score > 70) traits.push({ trait: 'Authoritative', icon: '🎯', desc: 'Confident, definitive claims' });
  else if (dimensions.confidence.score < 30) traits.push({ trait: 'Exploratory', icon: '🔍', desc: 'Open-ended, questioning' });
  
  if (dimensions.edge.score > 65) traits.push({ trait: 'Provocative', icon: '🔥', desc: 'Bold, challenges conventions' });
  else if (dimensions.edge.score < 35) traits.push({ trait: 'Safe', icon: '🌿', desc: 'Non-controversial, approachable' });
  
  if (dimensions.creativity.score > 65) traits.push({ trait: 'Creative', icon: '🎨', desc: 'Original, distinctive phrasing' });
  else if (dimensions.creativity.score < 35) traits.push({ trait: 'Conventional', icon: '📋', desc: 'Familiar, expected format' });

  // Calculate overall voice profile
  const avgScore = Object.values(dimensions).reduce((sum, d) => sum + d.score, 0) / 6;
  
  // Determine primary voice archetype
  let archetype = { name: 'Balanced', emoji: '⚖️', desc: 'A neutral, versatile voice that can work across contexts' };
  
  if (dimensions.energy.score > 70 && dimensions.edge.score > 60) {
    archetype = { name: 'Hype Creator', emoji: '🚀', desc: 'High energy, provocative — great for entertainment and viral content' };
  } else if (dimensions.formality.score > 60 && dimensions.confidence.score > 60) {
    archetype = { name: 'Expert Authority', emoji: '🎓', desc: 'Professional and confident — ideal for educational content' };
  } else if (dimensions.warmth.score > 65 && dimensions.formality.score < 45) {
    archetype = { name: 'Best Friend', emoji: '💬', desc: 'Casual and approachable — connects well with younger audiences' };
  } else if (dimensions.creativity.score > 65 && dimensions.edge.score > 50) {
    archetype = { name: 'Bold Creator', emoji: '🎪', desc: 'Creative and daring — stands out with unique angles' };
  } else if (dimensions.confidence.score > 60 && dimensions.energy.score < 40) {
    archetype = { name: 'Calm Expert', emoji: '📚', desc: 'Measured authority — builds trust through steady confidence' };
  } else if (dimensions.warmth.score > 60 && dimensions.edge.score < 40) {
    archetype = { name: 'Supportive Guide', emoji: '🌟', desc: 'Friendly and safe — great for tutorials and how-tos' };
  } else if (dimensions.edge.score > 60 && dimensions.formality.score < 40) {
    archetype = { name: 'Rebel', emoji: '⚡', desc: 'Edgy and casual — appeals to audiences who like bold takes' };
  }

  // Content type recommendations based on voice
  const recommendations = [];
  
  if (dimensions.formality.score > 60 && dimensions.confidence.score > 55) {
    recommendations.push({ type: 'Tutorial/Educational', fit: 'Excellent', icon: '📚' });
  } else {
    recommendations.push({ type: 'Tutorial/Educational', fit: dimensions.formality.score > 45 ? 'Good' : 'Mismatch', icon: '📚' });
  }
  
  if (dimensions.energy.score > 55 && dimensions.warmth.score > 45) {
    recommendations.push({ type: 'Entertainment/Vlogs', fit: 'Excellent', icon: '🎬' });
  } else {
    recommendations.push({ type: 'Entertainment/Vlogs', fit: dimensions.energy.score > 40 ? 'Good' : 'Mismatch', icon: '🎬' });
  }
  
  if (dimensions.edge.score > 55 && dimensions.confidence.score > 50) {
    recommendations.push({ type: 'Commentary/Opinion', fit: 'Excellent', icon: '💭' });
  } else {
    recommendations.push({ type: 'Commentary/Opinion', fit: dimensions.edge.score > 40 ? 'Good' : 'Mismatch', icon: '💭' });
  }
  
  if (dimensions.creativity.score > 55 && dimensions.warmth.score > 50) {
    recommendations.push({ type: 'Storytelling', fit: 'Excellent', icon: '📖' });
  } else {
    recommendations.push({ type: 'Storytelling', fit: dimensions.creativity.score > 40 ? 'Good' : 'Mismatch', icon: '📖' });
  }

  // Consistency tips
  const tips = [];
  
  const extremes = Object.entries(dimensions).filter(([k, v]) => v.score < 25 || v.score > 75);
  if (extremes.length >= 3) {
    tips.push({ tip: 'Strong, distinctive voice — stay consistent across your titles', icon: '✨' });
  } else if (extremes.length === 0) {
    tips.push({ tip: 'Neutral voice — consider amplifying one dimension to stand out', icon: '💡' });
  }
  
  if (dimensions.formality.score < 40 && dimensions.confidence.score > 60) {
    tips.push({ tip: 'Casual yet confident — engaging combo for building authority while staying relatable', icon: '👍' });
  }
  
  if (dimensions.energy.score > 70 && dimensions.warmth.score < 40) {
    tips.push({ tip: 'High energy but distant — consider adding "you/your" to connect with viewers', icon: '🤝' });
  }
  
  if (dimensions.edge.score > 65 && dimensions.warmth.score > 60) {
    tips.push({ tip: 'Provocative yet friendly — rare combo that can build loyal audiences', icon: '🌟' });
  }

  return {
    dimensions,
    traits,
    archetype,
    recommendations,
    tips,
    signals: voiceSignals.slice(0, 10)
  };
}

// ============================================
// TITLE SPEAKABILITY ANALYZER
// ============================================
// Analyzes how easy a title is to pronounce and say out loud
// Important for video intros, podcasts, and word-of-mouth sharing

app.post('/api/speakability', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    const result = analyzeSpeakability(title);
    res.json(result);
  } catch (error) {
    console.error('Speakability analysis error:', error);
    res.status(500).json({ error: 'Speakability analysis failed' });
  }
});

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 2) return 1;
  
  // Basic syllable counting heuristics
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function analyzeSpeakability(title) {
  let speakScore = 70; // Start at baseline
  const factors = [];
  const suggestions = [];
  const words = title.split(/\s+/).filter(w => w.length > 0);
  const cleanWords = words.map(w => w.replace(/[^a-zA-Z']/g, '')).filter(w => w.length > 0);
  
  // ===== SYLLABLE ANALYSIS =====
  const syllableCounts = cleanWords.map(w => countSyllables(w));
  const totalSyllables = syllableCounts.reduce((a, b) => a + b, 0);
  const avgSyllablesPerWord = cleanWords.length > 0 ? totalSyllables / cleanWords.length : 0;
  
  // Optimal: 1.5-2.0 syllables per word average
  if (avgSyllablesPerWord <= 1.8) {
    speakScore += 12;
    factors.push({ factor: `Smooth rhythm (${avgSyllablesPerWord.toFixed(1)} syllables/word avg)`, impact: +12, icon: '🎵', desc: 'Easy flowing speech pattern' });
  } else if (avgSyllablesPerWord <= 2.3) {
    speakScore += 5;
    factors.push({ factor: `Moderate rhythm (${avgSyllablesPerWord.toFixed(1)} syllables/word avg)`, impact: +5, icon: '🎵', desc: 'Acceptable speech flow' });
  } else {
    speakScore -= 10;
    factors.push({ factor: `Complex rhythm (${avgSyllablesPerWord.toFixed(1)} syllables/word avg)`, impact: -10, icon: '🎵', desc: 'Heavy syllable load slows speech' });
    suggestions.push({ text: 'Replace multi-syllable words with simpler alternatives', type: 'warning' });
  }
  
  // ===== LONG WORDS =====
  const longWords = cleanWords.filter(w => w.length >= 10);
  if (longWords.length === 0) {
    speakScore += 8;
    factors.push({ factor: 'No tongue-twisters', impact: +8, icon: '✅', desc: 'All words are easy to pronounce' });
  } else if (longWords.length === 1) {
    speakScore -= 3;
    factors.push({ factor: `Long word: "${longWords[0]}"`, impact: -3, icon: '📏', desc: 'One complex word — manageable' });
  } else {
    speakScore -= longWords.length * 5;
    factors.push({ factor: `${longWords.length} long words`, impact: -(longWords.length * 5), icon: '📏', desc: 'Multiple complex words slow delivery' });
    suggestions.push({ text: `Simplify: "${longWords[0]}" → shorter synonym`, type: 'tip' });
  }
  
  // ===== AWKWARD CONSONANT CLUSTERS =====
  const awkwardClusters = /[bcdfghjklmnpqrstvwxz]{4,}/gi;
  const clusterMatches = title.match(awkwardClusters) || [];
  if (clusterMatches.length > 0) {
    speakScore -= clusterMatches.length * 6;
    factors.push({ factor: `Consonant cluster: "${clusterMatches[0]}"`, impact: -(clusterMatches.length * 6), icon: '🗣️', desc: 'Hard to articulate quickly' });
    suggestions.push({ text: 'Avoid words with many consonants in a row', type: 'warning' });
  }
  
  // ===== DIFFICULT SOUNDS =====
  const difficultPatterns = [
    { pattern: /\b\w*thr\w*\b/gi, name: 'th-r combo', penalty: 3 },
    { pattern: /\b\w*sts\b/gi, name: '-sts ending', penalty: 4 },
    { pattern: /\b\w*sks\b/gi, name: '-sks ending', penalty: 4 },
    { pattern: /\b\w*xth\w*\b/gi, name: 'xth combo', penalty: 5 },
    { pattern: /\b\w*schm\w*\b/gi, name: 'schm sound', penalty: 3 },
    { pattern: /\b\w*ghth\w*\b/gi, name: 'ghth combo', penalty: 5 },
  ];
  
  let difficultCount = 0;
  difficultPatterns.forEach(({ pattern, name, penalty }) => {
    const matches = title.match(pattern);
    if (matches) {
      difficultCount++;
      speakScore -= penalty;
      factors.push({ factor: `Tricky sound: ${name}`, impact: -penalty, icon: '👅', desc: `"${matches[0]}" requires careful pronunciation` });
    }
  });
  
  if (difficultCount === 0) {
    speakScore += 5;
    factors.push({ factor: 'No tricky sound combos', impact: +5, icon: '👍', desc: 'Clean articulation throughout' });
  }
  
  // ===== REPEATED SOUNDS (Alliteration - good for speakability) =====
  const firstSounds = cleanWords.map(w => w.substring(0, 2).toLowerCase());
  const soundCounts = {};
  firstSounds.forEach(s => soundCounts[s] = (soundCounts[s] || 0) + 1);
  const hasAlliteration = Object.values(soundCounts).some(c => c >= 2);
  
  if (hasAlliteration) {
    speakScore += 8;
    const allitSound = Object.entries(soundCounts).find(([s, c]) => c >= 2)?.[0];
    factors.push({ factor: `Alliteration: "${allitSound}..."`, impact: +8, icon: '🔁', desc: 'Repeated sounds flow naturally' });
  }
  
  // ===== TITLE LENGTH =====
  // Speaking time: ~150 words/minute = 2.5 words/second
  const speakingTime = (words.length / 2.5).toFixed(1);
  
  if (words.length <= 8) {
    speakScore += 10;
    factors.push({ factor: `Quick to say (~${speakingTime}s)`, impact: +10, icon: '⚡', desc: 'Fits easily in video intro' });
  } else if (words.length <= 12) {
    speakScore += 3;
    factors.push({ factor: `Moderate length (~${speakingTime}s)`, impact: +3, icon: '⏱️', desc: 'Takes a breath to say' });
  } else {
    speakScore -= 8;
    factors.push({ factor: `Long to speak (~${speakingTime}s)`, impact: -8, icon: '⏱️', desc: 'May need to be shortened in speech' });
    suggestions.push({ text: 'Consider a shorter version for video intros', type: 'tip' });
  }
  
  // ===== PUNCTUATION PAUSES =====
  const pauses = (title.match(/[,\-:;—]/g) || []).length;
  if (pauses >= 1 && pauses <= 2) {
    speakScore += 6;
    factors.push({ factor: 'Natural pause points', impact: +6, icon: '⏸️', desc: 'Punctuation creates breathing room' });
  } else if (pauses > 3) {
    speakScore -= 5;
    factors.push({ factor: `Too many pauses (${pauses})`, impact: -5, icon: '⏸️', desc: 'Choppy when spoken aloud' });
  }
  
  // ===== QUESTION INTONATION =====
  if (title.endsWith('?')) {
    speakScore += 4;
    factors.push({ factor: 'Question intonation', impact: +4, icon: '❓', desc: 'Natural rising tone at end' });
  }
  
  // ===== NUMBERS =====
  const numbers = title.match(/\d+/g) || [];
  if (numbers.length > 0) {
    const bigNumbers = numbers.filter(n => parseInt(n) >= 1000);
    if (bigNumbers.length > 0) {
      speakScore -= 5;
      factors.push({ factor: `Large number: ${bigNumbers[0]}`, impact: -5, icon: '🔢', desc: 'Big numbers take longer to say' });
      suggestions.push({ text: 'Consider "1K" instead of "1000" for easier speech', type: 'tip' });
    } else {
      speakScore += 3;
      factors.push({ factor: 'Simple numbers', impact: +3, icon: '🔢', desc: 'Short numbers flow well in speech' });
    }
  }
  
  // ===== ACRONYMS =====
  const acronyms = title.match(/\b[A-Z]{2,}\b/g) || [];
  if (acronyms.length > 0) {
    if (acronyms.length === 1 && acronyms[0].length <= 3) {
      factors.push({ factor: `Acronym: ${acronyms[0]}`, impact: 0, icon: '🔤', desc: 'Short acronym is fine' });
    } else {
      speakScore -= acronyms.length * 3;
      factors.push({ factor: `${acronyms.length} acronym(s)`, impact: -(acronyms.length * 3), icon: '🔤', desc: 'Acronyms can break speech flow' });
    }
  }
  
  // ===== EMOJI (can't be spoken) =====
  const emojis = title.match(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu) || [];
  if (emojis.length > 0) {
    factors.push({ factor: `${emojis.length} emoji (skip when speaking)`, impact: 0, icon: '😊', desc: 'Emojis are visual-only' });
    suggestions.push({ text: 'Remember: emojis are skipped in speech — title still works without them', type: 'info' });
  }
  
  // ===== NATURAL WORD ORDER =====
  // Check for awkward constructions
  const awkwardPatterns = [
    { pattern: /\b(very|really|extremely|incredibly)\s+(very|really|extremely|incredibly)\b/i, penalty: 5, desc: 'Redundant intensifiers' },
    { pattern: /\b(the|a|an)\s+(the|a|an)\b/i, penalty: 8, desc: 'Double articles' },
    { pattern: /\b\w+ly\s+\w+ly\b/i, penalty: 4, desc: 'Adjacent adverbs' },
  ];
  
  awkwardPatterns.forEach(({ pattern, penalty, desc }) => {
    if (pattern.test(title)) {
      speakScore -= penalty;
      factors.push({ factor: desc, impact: -penalty, icon: '⚠️', desc: 'Awkward when spoken' });
    }
  });
  
  // ===== FINAL SCORE =====
  speakScore = Math.max(0, Math.min(100, speakScore));
  
  // Grade and verdict
  let grade, verdict, color;
  if (speakScore >= 85) {
    grade = 'A+';
    verdict = 'Rolls Off the Tongue';
    color = '#22c55e';
  } else if (speakScore >= 75) {
    grade = 'A';
    verdict = 'Very Speakable';
    color = '#4ade80';
  } else if (speakScore >= 65) {
    grade = 'B';
    verdict = 'Easy to Say';
    color = '#84cc16';
  } else if (speakScore >= 55) {
    grade = 'C';
    verdict = 'Moderate Flow';
    color = '#facc15';
  } else if (speakScore >= 45) {
    grade = 'D';
    verdict = 'A Bit Awkward';
    color = '#fb923c';
  } else {
    grade = 'F';
    verdict = 'Tongue Twister';
    color = '#ef4444';
  }
  
  // Speaking guide
  const speakingGuide = {
    syllables: totalSyllables,
    words: words.length,
    speakingTime: `~${speakingTime}s`,
    rhythm: avgSyllablesPerWord <= 1.8 ? 'Quick & punchy' : avgSyllablesPerWord <= 2.3 ? 'Measured' : 'Deliberate',
  };
  
  // Clean version (for speaking)
  const cleanVersion = title.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '').replace(/\s+/g, ' ').trim();
  
  // Generate speakable alternatives if score is low
  const alternatives = [];
  if (speakScore < 60) {
    // Suggest simplified versions
    if (longWords.length > 0) {
      const simplified = title.replace(new RegExp(`\\b${longWords[0]}\\b`, 'i'), '[simpler word]');
      alternatives.push({ title: simplified, reason: 'Replace long word' });
    }
    if (words.length > 10) {
      alternatives.push({ title: words.slice(0, 8).join(' ') + '...', reason: 'Shortened version' });
    }
  }
  
  return {
    score: speakScore,
    grade,
    verdict,
    color,
    factors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    suggestions,
    speakingGuide,
    cleanVersion,
    alternatives
  };
}

// ============================================
// CLICKBAIT / AUTHENTICITY ANALYZER
// ============================================
app.post('/api/clickbait', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeClickbait(title);
    res.json(result);
  } catch (error) {
    console.error('Clickbait analysis error:', error);
    res.status(500).json({ error: 'Clickbait analysis failed' });
  }
});

function analyzeClickbait(title) {
  const lower = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  
  // Initialize scores
  let clickbaitScore = 50; // Start neutral
  const clickbaitIndicators = [];
  const authenticityIndicators = [];
  
  // ===== CLICKBAIT INDICATORS =====
  
  // Sensational/exaggerated words
  const sensationalWords = [
    { words: ['insane', 'crazy', 'mind-blowing', 'mind blowing', 'unbelievable', 'shocking', 'jaw-dropping', 'jaw dropping'], weight: 8, desc: 'Extreme reaction words' },
    { words: ['you won\'t believe', 'wait until you see', 'i can\'t believe'], weight: 12, desc: 'Disbelief hook' },
    { words: ['gone wrong', 'gone sexual', 'gone viral', 'not clickbait'], weight: 15, desc: 'Classic clickbait phrase' },
    { words: ['destroys', 'obliterates', 'annihilates', 'demolishes'], weight: 6, desc: 'Violent hyperbole' },
    { words: ['secret', 'secrets', 'they don\'t want you to know', 'nobody knows'], weight: 8, desc: 'Conspiracy framing' },
    { words: ['literally', 'actually'], weight: 3, desc: 'Overemphasis words' },
    { words: ['best ever', 'worst ever', 'of all time', 'in history'], weight: 5, desc: 'Superlative claims' },
    { words: ['changed my life', 'will change your life', 'life-changing'], weight: 7, desc: 'Life change promise' },
    { words: ['exposed', 'caught', 'busted', 'exposed the truth'], weight: 9, desc: 'Exposé framing' },
    { words: ['what happened next', 'you\'ll never guess', 'the results will shock you'], weight: 12, desc: 'Teaser withholding' },
  ];
  
  sensationalWords.forEach(({ words: wordList, weight, desc }) => {
    const found = wordList.filter(w => lower.includes(w));
    if (found.length > 0) {
      clickbaitScore += weight;
      clickbaitIndicators.push({ indicator: desc, examples: found, weight, icon: '🎪' });
    }
  });
  
  // ALL CAPS words (excluding common acronyms)
  const capsWords = title.match(/\b[A-Z]{2,}\b/g) || [];
  const realCaps = capsWords.filter(w => !['DIY', 'USA', 'UK', 'PC', 'TV', 'AI', 'VS', 'CEO', 'FAQ', 'VR', 'AR', 'NFT', 'CEO', 'USB', 'LED', 'HD', 'NBA', 'NFL', 'WWE', 'UFC'].includes(w));
  if (realCaps.length > 0) {
    const capsWeight = Math.min(realCaps.length * 4, 12);
    clickbaitScore += capsWeight;
    clickbaitIndicators.push({ indicator: 'CAPS for emphasis', examples: realCaps, weight: capsWeight, icon: '📢' });
  }
  
  // Excessive punctuation
  const exclamationCount = (title.match(/!/g) || []).length;
  if (exclamationCount >= 2) {
    const weight = Math.min(exclamationCount * 3, 10);
    clickbaitScore += weight;
    clickbaitIndicators.push({ indicator: 'Multiple exclamation marks', examples: [`${exclamationCount}x !`], weight, icon: '❗' });
  }
  
  // Ellipsis teasing
  if (/\.{3}|…/.test(title)) {
    clickbaitScore += 6;
    clickbaitIndicators.push({ indicator: 'Ellipsis teasing', examples: ['...'], weight: 6, icon: '⏸️' });
  }
  
  // Vague promises / withholding info
  const vaguePatterns = [
    { pattern: /\bthis\b(?!\s+(is|was|will|has|had|should|could|would|might|must|video|channel|game|app))/i, weight: 4, desc: 'Vague "this" reference' },
    { pattern: /\bit\b\s+(changed|works|happened|finally)/i, weight: 5, desc: 'Undefined "it"' },
    { pattern: /\bthe reason\b/i, weight: 4, desc: 'Withheld reason' },
    { pattern: /\bwhat\s+(really|actually)\s+(happened|works)/i, weight: 6, desc: 'Reality teaser' },
  ];
  
  vaguePatterns.forEach(({ pattern, weight, desc }) => {
    if (pattern.test(title)) {
      clickbaitScore += weight;
      clickbaitIndicators.push({ indicator: desc, examples: [title.match(pattern)?.[0] || ''], weight, icon: '🎭' });
    }
  });
  
  // Emojis (mild clickbait signal)
  const emojiMatches = title.match(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu) || [];
  if (emojiMatches.length >= 2) {
    const weight = Math.min(emojiMatches.length * 2, 8);
    clickbaitScore += weight;
    clickbaitIndicators.push({ indicator: 'Multiple emojis', examples: emojiMatches.slice(0, 5), weight, icon: '🎨' });
  }
  
  // Numbers used for hype (not specific stats)
  if (/\b(1000|10000|million|billion|100%)\b/i.test(title) && !/\$|€|£|subscribers|views/.test(title)) {
    clickbaitScore += 5;
    clickbaitIndicators.push({ indicator: 'Big round numbers (not specific)', examples: [title.match(/\b(1000|10000|million|billion|100%)\b/i)?.[0] || ''], weight: 5, icon: '💯' });
  }
  
  // ===== AUTHENTICITY INDICATORS =====
  
  // Specific numbers (not round)
  const specificNumbers = title.match(/\b\d+(\.\d+)?\b/g) || [];
  const hasSpecificNumber = specificNumbers.some(n => {
    const num = parseFloat(n);
    return num > 0 && num !== 10 && num !== 100 && num !== 1000 && num % 10 !== 0 && num < 10000;
  });
  if (hasSpecificNumber) {
    clickbaitScore -= 8;
    authenticityIndicators.push({ indicator: 'Specific numbers', examples: specificNumbers.slice(0, 3), weight: 8, icon: '📊' });
  }
  
  // Technical/educational language
  const technicalPatterns = [
    { words: ['how to', 'tutorial', 'guide', 'explained', 'step by step', 'walkthrough'], weight: 10, desc: 'Educational framing' },
    { words: ['review', 'comparison', 'versus', 'vs'], weight: 6, desc: 'Objective format' },
    { words: ['analysis', 'breakdown', 'deep dive', 'in-depth'], weight: 8, desc: 'Analytical approach' },
  ];
  
  technicalPatterns.forEach(({ words: wordList, weight, desc }) => {
    const found = wordList.filter(w => lower.includes(w));
    if (found.length > 0) {
      clickbaitScore -= weight;
      authenticityIndicators.push({ indicator: desc, examples: found, weight, icon: '📚' });
    }
  });
  
  // Year references (often indicate updates/relevance)
  const currentYear = new Date().getFullYear();
  if (new RegExp(`\\b(${currentYear}|${currentYear + 1})\\b`).test(title)) {
    clickbaitScore -= 4;
    authenticityIndicators.push({ indicator: 'Current year reference', examples: [title.match(new RegExp(`\\b(${currentYear}|${currentYear + 1})\\b`))?.[0] || ''], weight: 4, icon: '📅' });
  }
  
  // Brackets with context (often professional)
  if (/\[(full|complete|updated|official|[0-9]{4})\]/i.test(title)) {
    clickbaitScore -= 6;
    authenticityIndicators.push({ indicator: 'Informative brackets', examples: [title.match(/\[([^\]]+)\]/)?.[1] || ''], weight: 6, icon: '🏷️' });
  }
  
  // Honest/humble language
  const honestPatterns = [
    { words: ['honest', 'my experience', 'my opinion', 'i think', 'in my view'], weight: 6, desc: 'Personal perspective' },
    { words: ['pros and cons', 'the good and bad', 'worth it?', 'should you'], weight: 7, desc: 'Balanced framing' },
    { words: ['update', 'follow-up', 'one year later', 'months later'], weight: 5, desc: 'Follow-up content' },
    { words: ['beginner', 'basics', 'fundamentals', 'introduction', 'intro to'], weight: 6, desc: 'Accessible framing' },
  ];
  
  honestPatterns.forEach(({ words: wordList, weight, desc }) => {
    const found = wordList.filter(w => lower.includes(w));
    if (found.length > 0) {
      clickbaitScore -= weight;
      authenticityIndicators.push({ indicator: desc, examples: found, weight, icon: '✅' });
    }
  });
  
  // Question format (often educational)
  if (/\?$/.test(title.trim()) && !/\bwhat\s+(happens|happened)\b/i.test(lower)) {
    clickbaitScore -= 4;
    authenticityIndicators.push({ indicator: 'Genuine question format', examples: ['?'], weight: 4, icon: '❓' });
  }
  
  // Specific product/tool names (not vague)
  const hasProperNouns = title.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g)?.filter(w => 
    !['I', 'The', 'This', 'What', 'Why', 'How', 'When', 'Where', 'My', 'You', 'Your'].includes(w)
  ) || [];
  if (hasProperNouns.length >= 1) {
    clickbaitScore -= 5;
    authenticityIndicators.push({ indicator: 'Named subjects/products', examples: hasProperNouns.slice(0, 3), weight: 5, icon: '🎯' });
  }
  
  // ===== CALCULATE FINAL SCORE =====
  clickbaitScore = Math.max(0, Math.min(100, clickbaitScore));
  
  // Determine position on spectrum
  let position, verdict, color, emoji;
  if (clickbaitScore >= 80) {
    position = 'Maximum Bait';
    verdict = 'Heavy clickbait — may feel deceptive to many viewers';
    color = '#ef4444';
    emoji = '🎪';
  } else if (clickbaitScore >= 65) {
    position = 'High Bait';
    verdict = 'Strong clickbait elements — works for entertainment niches';
    color = '#f97316';
    emoji = '🎭';
  } else if (clickbaitScore >= 50) {
    position = 'Moderate Bait';
    verdict = 'Balanced approach — attention-grabbing but not excessive';
    color = '#eab308';
    emoji = '⚖️';
  } else if (clickbaitScore >= 35) {
    position = 'Subtle Bait';
    verdict = 'Mild clickbait — professional yet engaging';
    color = '#22c55e';
    emoji = '✨';
  } else if (clickbaitScore >= 20) {
    position = 'Authentic';
    verdict = 'Honest and direct — builds trust with audience';
    color = '#3b82f6';
    emoji = '✅';
  } else {
    position = 'Pure Authentic';
    verdict = 'Very straightforward — great for educational/professional content';
    color = '#8b5cf6';
    emoji = '🎓';
  }
  
  // Audience fit analysis
  const audienceFit = [];
  if (clickbaitScore >= 60) {
    audienceFit.push({ audience: 'Entertainment viewers', fit: 'excellent', icon: '🎬' });
    audienceFit.push({ audience: 'Younger demographics', fit: 'good', icon: '🧑' });
    audienceFit.push({ audience: 'Professional audience', fit: 'poor', icon: '👔' });
    audienceFit.push({ audience: 'Educational seekers', fit: 'poor', icon: '📖' });
  } else if (clickbaitScore >= 40) {
    audienceFit.push({ audience: 'General audience', fit: 'excellent', icon: '👥' });
    audienceFit.push({ audience: 'Entertainment viewers', fit: 'good', icon: '🎬' });
    audienceFit.push({ audience: 'Professional audience', fit: 'good', icon: '👔' });
    audienceFit.push({ audience: 'Educational seekers', fit: 'good', icon: '📖' });
  } else {
    audienceFit.push({ audience: 'Professional audience', fit: 'excellent', icon: '👔' });
    audienceFit.push({ audience: 'Educational seekers', fit: 'excellent', icon: '📖' });
    audienceFit.push({ audience: 'General audience', fit: 'good', icon: '👥' });
    audienceFit.push({ audience: 'Entertainment viewers', fit: 'moderate', icon: '🎬' });
  }
  
  // Generate suggestions based on score
  const suggestions = [];
  if (clickbaitScore >= 70) {
    suggestions.push({ action: 'Remove extreme words', effect: 'More trustworthy', icon: '🎯' });
    suggestions.push({ action: 'Add specific details/numbers', effect: 'Builds credibility', icon: '📊' });
    suggestions.push({ action: 'Use educational framing', effect: 'Appeals to broader audience', icon: '📚' });
    if (realCaps.length > 0) {
      suggestions.push({ action: 'Reduce ALL CAPS', effect: 'Less aggressive feel', icon: '📝' });
    }
  } else if (clickbaitScore <= 30) {
    suggestions.push({ action: 'Add curiosity hook', effect: 'Increases click appeal', icon: '🎪' });
    suggestions.push({ action: 'Use power words', effect: 'More emotional impact', icon: '⚡' });
    suggestions.push({ action: 'Add emoji', effect: 'Visual attention', icon: '🎨' });
    suggestions.push({ action: 'Create information gap', effect: 'Drives clicks', icon: '🔮' });
  }
  
  // Spectrum visualization data
  const spectrum = {
    score: clickbaitScore,
    labels: [
      { pos: 0, label: '🎓 Pure Authentic' },
      { pos: 25, label: '✅ Authentic' },
      { pos: 50, label: '⚖️ Balanced' },
      { pos: 75, label: '🎭 High Bait' },
      { pos: 100, label: '🎪 Max Bait' }
    ]
  };
  
  // Content type recommendations
  const contentRecs = [];
  if (clickbaitScore >= 60) {
    contentRecs.push({ type: 'Entertainment', match: 'Excellent', icon: '🎬' });
    contentRecs.push({ type: 'Reaction Videos', match: 'Excellent', icon: '😱' });
    contentRecs.push({ type: 'Challenges', match: 'Good', icon: '🏆' });
    contentRecs.push({ type: 'Tutorials', match: 'Avoid', icon: '❌' });
    contentRecs.push({ type: 'Reviews', match: 'Risky', icon: '⚠️' });
  } else if (clickbaitScore >= 35) {
    contentRecs.push({ type: 'Most Content', match: 'Good', icon: '✅' });
    contentRecs.push({ type: 'Reviews', match: 'Good', icon: '📝' });
    contentRecs.push({ type: 'Vlogs', match: 'Excellent', icon: '📹' });
    contentRecs.push({ type: 'Entertainment', match: 'Good', icon: '🎬' });
    contentRecs.push({ type: 'Educational', match: 'Moderate', icon: '📚' });
  } else {
    contentRecs.push({ type: 'Tutorials', match: 'Excellent', icon: '📚' });
    contentRecs.push({ type: 'Educational', match: 'Excellent', icon: '🎓' });
    contentRecs.push({ type: 'Reviews', match: 'Excellent', icon: '📝' });
    contentRecs.push({ type: 'Professional', match: 'Excellent', icon: '👔' });
    contentRecs.push({ type: 'Entertainment', match: 'Too dry', icon: '⚠️' });
  }
  
  return {
    score: clickbaitScore,
    position,
    verdict,
    color,
    emoji,
    spectrum,
    clickbaitIndicators: clickbaitIndicators.sort((a, b) => b.weight - a.weight),
    authenticityIndicators: authenticityIndicators.sort((a, b) => b.weight - a.weight),
    audienceFit,
    contentRecs,
    suggestions: suggestions.slice(0, 4),
    summary: {
      clickbaitCount: clickbaitIndicators.length,
      authenticityCount: authenticityIndicators.length,
      dominant: clickbaitIndicators.length > authenticityIndicators.length ? 'clickbait' : 
                clickbaitIndicators.length < authenticityIndicators.length ? 'authentic' : 'balanced'
    }
  };
}

// ============================================
// YOUTUBE SHORTS TITLE OPTIMIZER
// ============================================
app.post('/api/shorts-optimize', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const result = analyzeShortsOptimization(title);
    res.json(result);
  } catch (error) {
    console.error('Shorts optimization error:', error);
    res.status(500).json({ error: 'Shorts analysis failed' });
  }
});

function analyzeShortsOptimization(title) {
  const lower = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w.length > 0);
  const charCount = title.length;
  const wordCount = words.length;
  
  // Initialize
  let shortsScore = 50;
  const factors = [];
  const suggestions = [];
  const hashtags = [];
  
  // ===== LENGTH ANALYSIS (Shorts need SHORTER titles) =====
  // Shorts optimal: 30-50 chars, max ~70 before truncation on mobile
  if (charCount <= 40) {
    shortsScore += 20;
    factors.push({ factor: 'Perfect Shorts length', impact: +20, icon: '📏', desc: `${charCount} chars — ideal for mobile scroll` });
  } else if (charCount <= 55) {
    shortsScore += 12;
    factors.push({ factor: 'Good Shorts length', impact: +12, icon: '📏', desc: `${charCount} chars — fits most screens` });
  } else if (charCount <= 70) {
    shortsScore += 3;
    factors.push({ factor: 'Acceptable length', impact: +3, icon: '📏', desc: `${charCount} chars — may truncate on some devices` });
  } else {
    shortsScore -= 15;
    factors.push({ factor: 'Too long for Shorts', impact: -15, icon: '⚠️', desc: `${charCount} chars — will truncate on mobile` });
    suggestions.push({ text: 'Shorten to under 50 characters for best mobile visibility', type: 'critical', icon: '✂️' });
  }
  
  // ===== HASHTAG ANALYSIS =====
  const hashtagRegex = /#[\w]+/g;
  const foundHashtags = title.match(hashtagRegex) || [];
  const hasShortHashtag = foundHashtags.some(h => h.toLowerCase() === '#shorts' || h.toLowerCase() === '#short');
  const hasViralHashtag = foundHashtags.some(h => ['#viral', '#fyp', '#foryou', '#trending'].includes(h.toLowerCase()));
  
  if (hasShortHashtag) {
    shortsScore += 10;
    factors.push({ factor: '#shorts hashtag', impact: +10, icon: '#️⃣', desc: 'Signals Shorts format to algorithm' });
  } else {
    suggestions.push({ text: 'Add #shorts to help YouTube categorize as a Short', type: 'tip', icon: '#️⃣' });
  }
  
  if (hasViralHashtag) {
    shortsScore += 5;
    factors.push({ factor: 'Viral/discovery hashtag', impact: +5, icon: '🔥', desc: 'May boost discoverability' });
  }
  
  // Niche hashtags (check for any additional hashtags)
  const nicheHashtags = foundHashtags.filter(h => !['#shorts', '#short', '#viral', '#fyp', '#foryou', '#trending'].includes(h.toLowerCase()));
  if (nicheHashtags.length > 0 && nicheHashtags.length <= 3) {
    shortsScore += 8;
    factors.push({ factor: `Niche hashtags (${nicheHashtags.length})`, impact: +8, icon: '🎯', desc: `${nicheHashtags.join(' ')} — targets specific audience` });
  } else if (nicheHashtags.length > 3) {
    shortsScore -= 5;
    factors.push({ factor: 'Too many hashtags', impact: -5, icon: '⚠️', desc: 'More than 3 niche hashtags looks spammy' });
    suggestions.push({ text: 'Use 1-3 relevant niche hashtags max', type: 'warning', icon: '📉' });
  }
  
  // ===== HOOK STRENGTH (First 2-3 words CRITICAL for Shorts) =====
  const firstThreeWords = words.slice(0, 3).join(' ').toLowerCase();
  const firstWord = words[0]?.toLowerCase() || '';
  
  // Strong Shorts hooks
  const strongHooks = [
    { patterns: ['pov:', 'pov', 'when', 'me when', 'that moment when'], name: 'POV/Relatable hook', bonus: 15 },
    { patterns: ['wait for it', 'watch this', 'watch till the end', 'wait until'], name: 'Anticipation hook', bonus: 12 },
    { patterns: ['this is', 'this guy', 'this man', 'this woman', 'this person', 'this dog', 'this cat'], name: 'Demonstrative hook', bonus: 10 },
    { patterns: ['did you know', 'bet you didn\'t know', 'most people don\'t'], name: 'Knowledge gap', bonus: 12 },
    { patterns: ['day', 'day 1', 'day 2', 'part', 'part 1', 'part 2', 'ep', 'episode'], name: 'Series hook', bonus: 10 },
    { patterns: ['i tried', 'i tested', 'i made', 'i found', 'i discovered'], name: 'Personal experiment', bonus: 10 },
    { patterns: ['how to', 'how i', 'learn', 'tutorial', 'easy'], name: 'Tutorial hook', bonus: 8 },
    { patterns: ['never', 'always', 'stop', 'don\'t', 'why you should'], name: 'Imperative hook', bonus: 10 },
    { patterns: ['only', 'just', 'literally', 'actually'], name: 'Emphasis words', bonus: 5 },
    { patterns: ['$', 'free', 'money', 'hack', 'trick', 'secret'], name: 'Value/curiosity hook', bonus: 8 },
  ];
  
  let hookFound = false;
  strongHooks.forEach(({ patterns, name, bonus }) => {
    if (hookFound) return;
    if (patterns.some(p => firstThreeWords.includes(p) || lower.startsWith(p))) {
      hookFound = true;
      shortsScore += bonus;
      factors.push({ factor: name, impact: +bonus, icon: '🎣', desc: `Strong Shorts opener` });
    }
  });
  
  if (!hookFound) {
    shortsScore -= 5;
    factors.push({ factor: 'No strong hook', impact: -5, icon: '💭', desc: 'First 3 words need to grab attention' });
    suggestions.push({ text: 'Start with a hook: "POV:", "Wait for it", "This is...", or "Day 1:"', type: 'tip', icon: '🎣' });
  }
  
  // ===== EMOJI USAGE (More important for Shorts) =====
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = title.match(emojiRegex) || [];
  const emojiCount = emojis.length;
  
  if (emojiCount >= 1 && emojiCount <= 2) {
    shortsScore += 10;
    factors.push({ factor: 'Perfect emoji use', impact: +10, icon: '😊', desc: `${emojiCount} emoji — grabs attention in feed` });
  } else if (emojiCount === 0) {
    shortsScore -= 3;
    factors.push({ factor: 'No emojis', impact: -3, icon: '📝', desc: 'Emojis help Shorts stand out in scroll' });
    suggestions.push({ text: 'Add 1-2 relevant emojis to catch the eye', type: 'tip', icon: '✨' });
  } else if (emojiCount > 3) {
    shortsScore -= 5;
    factors.push({ factor: 'Too many emojis', impact: -5, icon: '🎪', desc: `${emojiCount} emojis — looks cluttered` });
    suggestions.push({ text: 'Reduce to 1-2 emojis for cleaner look', type: 'warning', icon: '✂️' });
  } else {
    shortsScore += 6;
    factors.push({ factor: 'Good emoji use', impact: +6, icon: '😊', desc: `${emojiCount} emojis` });
  }
  
  // ===== CAPS USAGE (Strategic caps work better in Shorts) =====
  const capsWords = title.match(/\b[A-Z]{2,}\b/g) || [];
  const capsCount = capsWords.length;
  
  if (capsCount === 1) {
    shortsScore += 6;
    factors.push({ factor: 'Strategic CAPS', impact: +6, icon: '🔠', desc: `"${capsWords[0]}" — emphasis without overload` });
  } else if (capsCount > 2) {
    shortsScore -= 8;
    factors.push({ factor: 'Too many CAPS', impact: -8, icon: '⚠️', desc: 'Excessive caps looks spammy' });
    suggestions.push({ text: 'Use CAPS sparingly — one word max for emphasis', type: 'warning', icon: '🔡' });
  }
  
  // ===== CURIOSITY GAP (Critical for scroll-stopping) =====
  const curiosityTriggers = [
    '...', '!?', '??', 'what happens', 'you won\'t believe', 'wait', 'omg', 'insane',
    'crazy', 'shocking', 'finally', 'reveal', 'secret', 'hack', 'truth'
  ];
  const hasCuriosity = curiosityTriggers.some(t => lower.includes(t));
  
  if (hasCuriosity) {
    shortsScore += 8;
    factors.push({ factor: 'Curiosity trigger', impact: +8, icon: '❓', desc: 'Creates scroll-stopping intrigue' });
  }
  
  // ===== NUMBERS (Quick value signal) =====
  const hasNumber = /\d/.test(title);
  if (hasNumber) {
    shortsScore += 5;
    factors.push({ factor: 'Contains number', impact: +5, icon: '🔢', desc: 'Numbers signal specific value' });
  }
  
  // ===== MOBILE READABILITY =====
  const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / wordCount;
  if (avgWordLength <= 5) {
    shortsScore += 5;
    factors.push({ factor: 'Easy to scan', impact: +5, icon: '👀', desc: 'Short words = fast mobile reading' });
  } else if (avgWordLength > 7) {
    shortsScore -= 5;
    factors.push({ factor: 'Complex words', impact: -5, icon: '📖', desc: 'Shorter words scan better on mobile' });
    suggestions.push({ text: 'Use simpler, shorter words for mobile viewers', type: 'tip', icon: '📱' });
  }
  
  // ===== TRENDING SHORTS PATTERNS =====
  const trendingPatterns = [
    { pattern: /\bpart\s*\d+/i, name: 'Series format', bonus: 5 },
    { pattern: /\bday\s*\d+/i, name: 'Day series', bonus: 8 },
    { pattern: /\b(satisfying|asmr|oddly satisfying)/i, name: 'Satisfying content', bonus: 6 },
    { pattern: /\b(life hack|hack|hacks)\b/i, name: 'Life hack format', bonus: 5 },
    { pattern: /\bstorytime\b/i, name: 'Storytime', bonus: 6 },
    { pattern: /\b(challenge|trying|i tried)\b/i, name: 'Challenge format', bonus: 5 },
    { pattern: /\b(reaction|reacting)\b/i, name: 'Reaction format', bonus: 4 },
    { pattern: /\b(tier list|ranking)\b/i, name: 'Ranking format', bonus: 5 },
    { pattern: /\b(expectation|reality|vs)\b/i, name: 'Comparison format', bonus: 5 },
    { pattern: /\b(before|after)\b/i, name: 'Transformation', bonus: 6 },
  ];
  
  let patternMatches = [];
  trendingPatterns.forEach(({ pattern, name, bonus }) => {
    if (pattern.test(title)) {
      patternMatches.push(name);
      shortsScore += bonus;
      factors.push({ factor: name, impact: +bonus, icon: '📈', desc: 'Trending Shorts format' });
    }
  });
  
  // ===== CALCULATE FINAL SCORE =====
  shortsScore = Math.min(Math.max(shortsScore, 0), 100);
  
  // Grade
  let grade, gradeColor, verdict;
  if (shortsScore >= 85) { grade = 'A+'; gradeColor = '#22c55e'; verdict = 'Excellent for Shorts! Ready to go viral 🚀'; }
  else if (shortsScore >= 75) { grade = 'A'; gradeColor = '#22c55e'; verdict = 'Great Shorts title — should perform well 👍'; }
  else if (shortsScore >= 65) { grade = 'B'; gradeColor = '#84cc16'; verdict = 'Good title, minor tweaks could help 📈'; }
  else if (shortsScore >= 55) { grade = 'C'; gradeColor = '#eab308'; verdict = 'Average — needs optimization for Shorts 🔧'; }
  else if (shortsScore >= 40) { grade = 'D'; gradeColor = '#f97316'; verdict = 'Below average for Shorts format ⚠️'; }
  else { grade = 'F'; gradeColor = '#ef4444'; verdict = 'Not optimized for Shorts — significant changes needed 🛠️'; }
  
  // Suggested hashtags based on content
  const suggestedHashtags = ['#shorts'];
  if (lower.includes('funny') || lower.includes('comedy') || lower.includes('lol')) {
    suggestedHashtags.push('#funny', '#comedy');
  }
  if (lower.includes('learn') || lower.includes('how to') || lower.includes('tutorial')) {
    suggestedHashtags.push('#learn', '#education');
  }
  if (lower.includes('food') || lower.includes('recipe') || lower.includes('cooking')) {
    suggestedHashtags.push('#food', '#cooking');
  }
  if (lower.includes('fitness') || lower.includes('workout') || lower.includes('gym')) {
    suggestedHashtags.push('#fitness', '#workout');
  }
  if (lower.includes('gaming') || lower.includes('game')) {
    suggestedHashtags.push('#gaming');
  }
  if (lower.includes('music') || lower.includes('song')) {
    suggestedHashtags.push('#music');
  }
  if (lower.includes('beauty') || lower.includes('makeup') || lower.includes('skincare')) {
    suggestedHashtags.push('#beauty');
  }
  if (lower.includes('travel') || lower.includes('trip')) {
    suggestedHashtags.push('#travel');
  }
  if (lower.includes('tech') || lower.includes('iphone') || lower.includes('android')) {
    suggestedHashtags.push('#tech');
  }
  
  // Add trending generic hashtags if none specific found
  if (suggestedHashtags.length === 1) {
    suggestedHashtags.push('#viral', '#trending', '#fyp');
  }
  
  // Generate optimized version suggestions
  const optimizedVersions = [];
  
  // Version 1: Add hashtags if missing
  if (!hasShortHashtag) {
    const withHashtag = title.length + 8 <= 70 ? `${title} #shorts` : title.substring(0, 62) + ' #shorts';
    optimizedVersions.push({ version: withHashtag, change: 'Added #shorts', icon: '#️⃣' });
  }
  
  // Version 2: Shorter hook version
  if (charCount > 50) {
    // Extract core message and shorten
    const coreWords = words.slice(0, Math.min(6, words.length));
    const shortened = coreWords.join(' ') + (foundHashtags.length > 0 ? ' ' + foundHashtags[0] : ' #shorts');
    if (shortened.length < charCount) {
      optimizedVersions.push({ version: shortened, change: 'Shortened for mobile', icon: '📱' });
    }
  }
  
  // Version 3: Add hook if missing
  if (!hookFound && words.length > 2) {
    const hooks = ['POV: ', 'Wait for it — ', 'This is '];
    const hook = hooks[Math.floor(Math.random() * hooks.length)];
    const hooked = hook + lower;
    if (hooked.length <= 70) {
      optimizedVersions.push({ version: hooked, change: 'Added scroll-stopping hook', icon: '🎣' });
    }
  }
  
  // Version 4: Add emoji if missing
  if (emojiCount === 0) {
    const emojisToTry = ['🔥', '😱', '✨', '💯', '👀'];
    const emoji = emojisToTry[Math.floor(Math.random() * emojisToTry.length)];
    const withEmoji = `${emoji} ${title}`;
    if (withEmoji.length <= 70) {
      optimizedVersions.push({ version: withEmoji, change: 'Added attention-grabbing emoji', icon: '✨' });
    }
  }
  
  return {
    score: shortsScore,
    grade,
    gradeColor,
    verdict,
    charCount,
    wordCount,
    factors: factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)),
    suggestions: suggestions.slice(0, 5),
    hashtags: {
      found: foundHashtags,
      suggested: suggestedHashtags.slice(0, 5),
      hasShorts: hasShortHashtag
    },
    patterns: patternMatches,
    optimizedVersions: optimizedVersions.slice(0, 4),
    comparison: {
      vsLongForm: shortsScore > 60 ? 'Better for Shorts' : 'May work better as long-form title',
      scrollStopPotential: hookFound && (emojiCount > 0 || curiosityTriggers.some(t => lower.includes(t))) ? 'High' : hookFound ? 'Medium' : 'Low'
    }
  };
}

// ============================================
// SEASONALITY & TIMING ADVISOR
// ============================================

// Comprehensive seasonal/event calendar
const seasonalCalendar = {
  // Major holidays by month (month is 0-indexed in JS)
  holidays: [
    // January
    { name: "New Year", month: 0, dayRange: [1, 10], keywords: ['new year', 'resolution', 'fresh start', 'new years', 'january goals'], emojis: ['🎉', '🥳', '✨', '🎊'] },
    { name: "Martin Luther King Day", month: 0, week: 3, keywords: ['mlk', 'martin luther king', 'civil rights', 'dream'], region: 'US' },
    // February
    { name: "Super Bowl", month: 1, dayRange: [1, 15], keywords: ['super bowl', 'superbowl', 'football', 'halftime', 'commercials', 'nfl'], region: 'US', emojis: ['🏈', '🏆'] },
    { name: "Valentine's Day", month: 1, dayRange: [7, 14], keywords: ['valentine', 'love', 'romantic', 'date night', 'couple', 'relationship', 'gift ideas'], emojis: ['❤️', '💕', '💝', '🌹'] },
    { name: "Presidents Day", month: 1, week: 3, keywords: ['presidents day', 'sale'], region: 'US' },
    // March
    { name: "St. Patrick's Day", month: 2, dayRange: [10, 17], keywords: ['st patrick', 'irish', 'lucky', 'green', 'shamrock'], emojis: ['☘️', '🍀', '💚'] },
    { name: "March Madness", month: 2, dayRange: [14, 31], keywords: ['march madness', 'ncaa', 'bracket', 'basketball tournament', 'college basketball'], region: 'US', emojis: ['🏀'] },
    { name: "Spring Break", month: 2, dayRange: [1, 31], keywords: ['spring break', 'vacation', 'beach trip'], emojis: ['🏖️', '☀️', '🌴'] },
    // April
    { name: "Easter", month: 3, dayRange: [1, 25], keywords: ['easter', 'bunny', 'egg hunt', 'spring'], emojis: ['🐰', '🥚', '🐣', '🌷'] },
    { name: "Earth Day", month: 3, dayRange: [18, 22], keywords: ['earth day', 'environment', 'sustainability', 'eco', 'green', 'planet'], emojis: ['🌍', '🌱', '♻️'] },
    { name: "Tax Season", month: 3, dayRange: [1, 18], keywords: ['tax', 'taxes', 'irs', 'refund', 'filing', 'deduction'], region: 'US', emojis: ['📊', '💰'] },
    // May
    { name: "Mother's Day", month: 4, week: 2, keywords: ['mother', 'mom', 'mama', 'gift for her', 'mothers day'], emojis: ['💐', '👩', '❤️', '🌸'] },
    { name: "Memorial Day", month: 4, week: -1, keywords: ['memorial day', 'bbq', 'summer kickoff', 'sale'], region: 'US', emojis: ['🇺🇸', '🎆'] },
    { name: "Graduation Season", month: 4, dayRange: [1, 31], keywords: ['graduation', 'graduate', 'diploma', 'class of', 'commencement'], emojis: ['🎓', '🎉'] },
    // June
    { name: "Father's Day", month: 5, week: 3, keywords: ['father', 'dad', 'daddy', 'gift for him', 'fathers day'], emojis: ['👨', '🎁', '💙'] },
    { name: "Pride Month", month: 5, dayRange: [1, 30], keywords: ['pride', 'lgbtq', 'rainbow', 'love is love'], emojis: ['🏳️‍🌈', '❤️', '🌈'] },
    { name: "Summer Solstice", month: 5, dayRange: [18, 24], keywords: ['summer', 'solstice', 'longest day'], emojis: ['☀️', '🌞'] },
    // July
    { name: "4th of July", month: 6, dayRange: [1, 7], keywords: ['4th of july', 'fourth of july', 'independence', 'fireworks', 'america', 'patriotic'], region: 'US', emojis: ['🇺🇸', '🎆', '🎇', '🗽'] },
    { name: "Amazon Prime Day", month: 6, dayRange: [10, 20], keywords: ['prime day', 'amazon deals', 'shopping', 'sale'], emojis: ['📦', '🛒', '💰'] },
    // August
    { name: "Back to School", month: 7, dayRange: [1, 31], keywords: ['back to school', 'school supplies', 'student', 'college', 'dorm', 'freshman'], emojis: ['📚', '✏️', '🎒', '🏫'] },
    // September
    { name: "Labor Day", month: 8, week: 1, keywords: ['labor day', 'end of summer', 'sale'], region: 'US', emojis: ['👷', '🛠️'] },
    { name: "Fall/Autumn", month: 8, dayRange: [15, 30], keywords: ['fall', 'autumn', 'cozy', 'pumpkin spice', 'sweater weather'], emojis: ['🍂', '🍁', '🎃'] },
    // October
    { name: "Halloween", month: 9, dayRange: [1, 31], keywords: ['halloween', 'costume', 'scary', 'spooky', 'haunted', 'trick or treat', 'pumpkin', 'horror'], emojis: ['🎃', '👻', '🦇', '💀', '🕷️'] },
    { name: "Breast Cancer Awareness", month: 9, dayRange: [1, 31], keywords: ['breast cancer', 'pink ribbon', 'awareness'], emojis: ['🎀'] },
    // November
    { name: "Election Day", month: 10, week: 1, keywords: ['election', 'vote', 'voting', 'politics', 'ballot'], region: 'US', emojis: ['🗳️', '🇺🇸'] },
    { name: "Veterans Day", month: 10, dayRange: [9, 11], keywords: ['veterans', 'military', 'thank you for service'], region: 'US', emojis: ['🎖️', '🇺🇸'] },
    { name: "Thanksgiving", month: 10, week: 4, keywords: ['thanksgiving', 'turkey', 'thankful', 'family dinner', 'gratitude'], region: 'US', emojis: ['🦃', '🍂', '🥧'] },
    { name: "Black Friday", month: 10, dayRange: [20, 30], keywords: ['black friday', 'deals', 'sale', 'shopping', 'discount', 'doorbuster'], emojis: ['🛒', '💰', '🏷️'] },
    { name: "Cyber Monday", month: 10, dayRange: [25, 30], keywords: ['cyber monday', 'online deals', 'tech deals'], emojis: ['💻', '🛒', '💰'] },
    // December
    { name: "Christmas", month: 11, dayRange: [1, 26], keywords: ['christmas', 'xmas', 'holiday', 'santa', 'gift', 'present', 'festive', 'winter wonderland'], emojis: ['🎄', '🎅', '🎁', '⛄', '❄️'] },
    { name: "Hanukkah", month: 11, dayRange: [1, 31], keywords: ['hanukkah', 'chanukah', 'menorah', 'dreidel'], emojis: ['🕎', '✡️'] },
    { name: "New Year's Eve", month: 11, dayRange: [27, 31], keywords: ['new years eve', 'countdown', 'celebration', 'year in review', 'best of'], emojis: ['🎉', '🥂', '🎆', '✨'] },
    { name: "Year in Review", month: 11, dayRange: [15, 31], keywords: ['year in review', 'best of', 'top 10', 'wrapped', 'recap', 'rewind'], emojis: ['📊', '🏆', '✨'] }
  ],
  
  // Seasons with broader content themes
  seasons: [
    { name: "Winter", months: [11, 0, 1], keywords: ['winter', 'cold', 'snow', 'cozy', 'warm', 'fireplace', 'hot chocolate'], emojis: ['❄️', '⛄', '🧣', '☕'] },
    { name: "Spring", months: [2, 3, 4], keywords: ['spring', 'bloom', 'fresh', 'renewal', 'cleaning', 'garden', 'flower'], emojis: ['🌸', '🌷', '🌱', '🦋'] },
    { name: "Summer", months: [5, 6, 7], keywords: ['summer', 'beach', 'vacation', 'hot', 'pool', 'sun', 'travel', 'outdoor'], emojis: ['☀️', '🏖️', '🌴', '🍦'] },
    { name: "Fall", months: [8, 9, 10], keywords: ['fall', 'autumn', 'leaves', 'pumpkin', 'cozy', 'sweater', 'harvest'], emojis: ['🍂', '🍁', '🎃', '🧥'] }
  ],
  
  // Evergreen content themes that work year-round
  evergreen: ['how to', 'tutorial', 'guide', 'tips', 'review', 'explained', 'basics', 'beginner', 'vs', 'comparison', 'best', 'worst']
};

// Get current seasonal context
function getSeasonalContext(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  const dayOfWeek = date.getDay();
  
  // Calculate week of month
  const firstDayOfMonth = new Date(date.getFullYear(), month, 1);
  const weekOfMonth = Math.ceil((day + firstDayOfMonth.getDay()) / 7);
  
  // Get last week of month check
  const lastDayOfMonth = new Date(date.getFullYear(), month + 1, 0).getDate();
  const isLastWeek = day > lastDayOfMonth - 7;
  
  const activeEvents = [];
  const upcomingEvents = [];
  const recentlyPassed = [];
  
  for (const event of seasonalCalendar.holidays) {
    const isActive = event.month === month && (
      (event.dayRange && day >= event.dayRange[0] && day <= event.dayRange[1]) ||
      (event.week === weekOfMonth) ||
      (event.week === -1 && isLastWeek)
    );
    
    // Check if event is upcoming (within next 30 days)
    const eventMonth = event.month;
    const eventStartDay = event.dayRange ? event.dayRange[0] : (event.week ? event.week * 7 : 15);
    
    let daysUntil = 0;
    if (eventMonth === month && eventStartDay > day) {
      daysUntil = eventStartDay - day;
    } else if (eventMonth === (month + 1) % 12) {
      daysUntil = (lastDayOfMonth - day) + eventStartDay;
    }
    
    // Check if recently passed (within last 7 days)
    let daysSince = 0;
    const eventEndDay = event.dayRange ? event.dayRange[1] : (event.week ? event.week * 7 + 6 : 20);
    if (eventMonth === month && eventEndDay < day) {
      daysSince = day - eventEndDay;
    } else if (eventMonth === (month - 1 + 12) % 12) {
      daysSince = day + (30 - eventEndDay);
    }
    
    if (isActive) {
      activeEvents.push({ ...event, status: 'active', daysLeft: event.dayRange ? event.dayRange[1] - day : 7 });
    } else if (daysUntil > 0 && daysUntil <= 45) {
      upcomingEvents.push({ ...event, status: 'upcoming', daysUntil });
    } else if (daysSince > 0 && daysSince <= 7) {
      recentlyPassed.push({ ...event, status: 'passed', daysSince });
    }
  }
  
  // Sort by relevance
  upcomingEvents.sort((a, b) => a.daysUntil - b.daysUntil);
  
  // Get current season
  const currentSeason = seasonalCalendar.seasons.find(s => s.months.includes(month));
  
  return {
    date: date.toISOString().split('T')[0],
    month,
    day,
    currentSeason,
    activeEvents,
    upcomingEvents: upcomingEvents.slice(0, 5),
    recentlyPassed
  };
}

// Analyze title for seasonal relevance
function analyzeSeasonality(title, date = new Date()) {
  const lower = title.toLowerCase();
  const context = getSeasonalContext(date);
  
  const findings = {
    detectedThemes: [],
    timing: { status: 'neutral', message: '' },
    opportunities: [],
    warnings: [],
    suggestions: [],
    keywords: [],
    seasonalScore: 50
  };
  
  let scoreAdjust = 0;
  
  // Check for seasonal keywords in title
  for (const event of context.activeEvents) {
    const matches = event.keywords.filter(kw => lower.includes(kw));
    if (matches.length > 0) {
      findings.detectedThemes.push({
        theme: event.name,
        status: '🟢 Perfect Timing',
        keywords: matches,
        emojis: event.emojis || [],
        message: `"${event.name}" content is trending NOW! Great timing.`
      });
      scoreAdjust += 20;
      findings.timing = { status: 'optimal', message: `Perfect timing for ${event.name} content!`, icon: '🎯' };
    }
  }
  
  // Check for upcoming events mentioned (early bird opportunity)
  for (const event of context.upcomingEvents) {
    const matches = event.keywords.filter(kw => lower.includes(kw));
    if (matches.length > 0) {
      if (event.daysUntil <= 14) {
        findings.detectedThemes.push({
          theme: event.name,
          status: '🟡 Early Bird',
          keywords: matches,
          emojis: event.emojis || [],
          message: `${event.name} is ${event.daysUntil} days away. Good timing to publish!`
        });
        scoreAdjust += 10;
      } else {
        findings.warnings.push({
          type: 'early',
          icon: '⏰',
          theme: event.name,
          message: `${event.name} is ${event.daysUntil} days away. Consider waiting or scheduling.`,
          suggestion: `Publish in ${Math.max(1, event.daysUntil - 14)} days for better timing`
        });
        scoreAdjust -= 5;
      }
    }
  }
  
  // Check for recently passed events (late to the party)
  for (const event of context.recentlyPassed) {
    const matches = event.keywords.filter(kw => lower.includes(kw));
    if (matches.length > 0) {
      findings.warnings.push({
        type: 'late',
        icon: '⚠️',
        theme: event.name,
        message: `${event.name} ended ${event.daysSince} days ago. Interest is declining.`,
        suggestion: event.daysSince <= 3 
          ? 'You might still catch the tail end of interest' 
          : 'Consider pivoting to evergreen content or waiting until next year'
      });
      scoreAdjust -= 15;
    }
  }
  
  // Check for off-season content
  const allHolidays = seasonalCalendar.holidays;
  for (const holiday of allHolidays) {
    const matches = holiday.keywords.filter(kw => lower.includes(kw));
    if (matches.length > 0) {
      const isActive = context.activeEvents.some(e => e.name === holiday.name);
      const isUpcoming = context.upcomingEvents.some(e => e.name === holiday.name);
      const isPassed = context.recentlyPassed.some(e => e.name === holiday.name);
      
      if (!isActive && !isUpcoming && !isPassed) {
        // Calculate months until this event
        let monthsUntil = holiday.month - context.month;
        if (monthsUntil <= 0) monthsUntil += 12;
        
        if (monthsUntil > 2) {
          findings.warnings.push({
            type: 'off-season',
            icon: '❄️',
            theme: holiday.name,
            message: `${holiday.name} is ${monthsUntil} months away. Very off-season.`,
            suggestion: `Wait until ${monthsUntil <= 3 ? 'next month' : getMonthName(holiday.month - 1)} to publish`
          });
          scoreAdjust -= 25;
        }
      }
    }
  }
  
  // Check current season alignment
  if (context.currentSeason) {
    const seasonMatches = context.currentSeason.keywords.filter(kw => lower.includes(kw));
    if (seasonMatches.length > 0) {
      findings.detectedThemes.push({
        theme: context.currentSeason.name,
        status: '🟢 In Season',
        keywords: seasonMatches,
        emojis: context.currentSeason.emojis,
        message: `${context.currentSeason.name} content is seasonally relevant right now.`
      });
      scoreAdjust += 10;
    }
    
    // Check for wrong season
    const otherSeasons = seasonalCalendar.seasons.filter(s => s.name !== context.currentSeason.name);
    for (const season of otherSeasons) {
      const wrongSeasonMatches = season.keywords.filter(kw => lower.includes(kw));
      if (wrongSeasonMatches.length > 0) {
        // Is this season coming up?
        const seasonMonths = season.months;
        const currentMonth = context.month;
        const nextSeasonMonth = seasonMonths.find(m => m >= currentMonth) || seasonMonths[0];
        let monthsAway = nextSeasonMonth - currentMonth;
        if (monthsAway < 0) monthsAway += 12;
        
        if (monthsAway > 2) {
          findings.warnings.push({
            type: 'wrong-season',
            icon: '🗓️',
            theme: season.name,
            message: `"${wrongSeasonMatches[0]}" is ${season.name} content. ${season.name} is ${monthsAway} months away.`,
            suggestion: `Consider evergreen alternatives or schedule for ${getMonthName(nextSeasonMonth)}`
          });
          scoreAdjust -= 15;
        }
      }
    }
  }
  
  // Check for evergreen content
  const evergreenMatches = seasonalCalendar.evergreen.filter(kw => lower.includes(kw));
  if (evergreenMatches.length > 0 && findings.detectedThemes.length === 0) {
    findings.detectedThemes.push({
      theme: 'Evergreen',
      status: '🌲 Year-Round',
      keywords: evergreenMatches,
      emojis: ['✅', '📈', '🎯'],
      message: 'Evergreen content works any time of year!'
    });
    scoreAdjust += 5;
  }
  
  // Generate opportunities
  for (const event of context.upcomingEvents.slice(0, 3)) {
    findings.opportunities.push({
      event: event.name,
      daysUntil: event.daysUntil,
      icon: event.emojis?.[0] || '📅',
      keywords: event.keywords.slice(0, 5),
      message: event.daysUntil <= 7 
        ? `🔥 Hot opportunity: ${event.name} in ${event.daysUntil} days!`
        : event.daysUntil <= 14
        ? `📈 Coming up: ${event.name} in ${event.daysUntil} days`
        : `📅 Plan ahead: ${event.name} in ${event.daysUntil} days`,
      urgency: event.daysUntil <= 7 ? 'high' : event.daysUntil <= 14 ? 'medium' : 'low'
    });
  }
  
  // Generate keyword suggestions based on current context
  const suggestedKeywords = [];
  for (const event of context.activeEvents) {
    suggestedKeywords.push(...event.keywords.slice(0, 3));
  }
  for (const event of context.upcomingEvents.slice(0, 2)) {
    if (event.daysUntil <= 14) {
      suggestedKeywords.push(...event.keywords.slice(0, 2));
    }
  }
  if (context.currentSeason) {
    suggestedKeywords.push(...context.currentSeason.keywords.slice(0, 3));
  }
  findings.keywords = [...new Set(suggestedKeywords)].slice(0, 10);
  
  // Generate title suggestions if seasonal issues found
  if (findings.warnings.length > 0) {
    // Suggest evergreen alternatives
    const evergreenSuggestions = [];
    
    for (const warning of findings.warnings) {
      if (warning.type === 'off-season' || warning.type === 'late') {
        // Try to create evergreen version
        let evergreenTitle = title;
        for (const holiday of allHolidays) {
          for (const kw of holiday.keywords) {
            if (lower.includes(kw)) {
              // Replace with generic term
              const generic = kw.includes('gift') ? 'gift' : 
                             kw.includes('party') ? 'party' :
                             kw.includes('decoration') ? 'home decor' : '';
              if (generic) {
                evergreenTitle = evergreenTitle.replace(new RegExp(kw, 'gi'), generic);
              }
            }
          }
        }
        if (evergreenTitle !== title) {
          findings.suggestions.push({
            type: 'evergreen',
            original: title,
            suggested: evergreenTitle,
            reason: 'Evergreen version that works year-round'
          });
        }
      }
    }
  }
  
  // Calculate final score
  findings.seasonalScore = Math.min(100, Math.max(0, 50 + scoreAdjust));
  
  // Set timing status if not already set
  if (findings.timing.status === 'neutral') {
    if (findings.warnings.length > 0) {
      findings.timing = { 
        status: 'suboptimal', 
        message: 'Consider timing - see warnings below', 
        icon: '⚠️' 
      };
    } else if (findings.detectedThemes.length > 0) {
      findings.timing = { 
        status: 'good', 
        message: 'No timing issues detected', 
        icon: '✅' 
      };
    } else {
      findings.timing = { 
        status: 'neutral', 
        message: 'No strong seasonal signals detected', 
        icon: '➖' 
      };
    }
  }
  
  return {
    ...findings,
    context: {
      date: context.date,
      currentSeason: context.currentSeason?.name || 'Unknown',
      activeNow: context.activeEvents.map(e => e.name),
      comingUp: context.upcomingEvents.slice(0, 3).map(e => ({ name: e.name, days: e.daysUntil }))
    }
  };
}

function getMonthName(monthIndex) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  return months[(monthIndex + 12) % 12];
}

// API endpoint for seasonality analysis
app.post('/api/seasonality', express.json(), (req, res) => {
  try {
    const { title, date } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }
    
    const analysisDate = date ? new Date(date) : new Date();
    const result = analyzeSeasonality(title, analysisDate);
    
    res.json(result);
  } catch (error) {
    console.error('Seasonality analysis error:', error);
    res.status(500).json({ error: 'Seasonality analysis failed' });
  }
});

// API endpoint to get current seasonal context (for opportunities panel)
app.get('/api/seasonality/context', (req, res) => {
  try {
    const dateParam = req.query.date;
    const date = dateParam ? new Date(dateParam) : new Date();
    const context = getSeasonalContext(date);
    
    // Add more detail for the UI
    const enrichedContext = {
      ...context,
      currentSeasonEmojis: context.currentSeason?.emojis || [],
      hotRightNow: context.activeEvents.map(e => ({
        name: e.name,
        emojis: e.emojis || [],
        keywords: e.keywords.slice(0, 5),
        daysLeft: e.daysLeft
      })),
      upcomingOpportunities: context.upcomingEvents.map(e => ({
        name: e.name,
        emojis: e.emojis || [],
        keywords: e.keywords.slice(0, 5),
        daysUntil: e.daysUntil,
        urgency: e.daysUntil <= 7 ? 'hot' : e.daysUntil <= 14 ? 'warm' : 'plan'
      }))
    };
    
    res.json(enrichedContext);
  } catch (error) {
    console.error('Seasonality context error:', error);
    res.status(500).json({ error: 'Failed to get seasonal context' });
  }
});

// Smart Emoji Suggestions endpoint
app.post('/api/emoji-suggestions', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.json({ error: 'Title required' });
    }

    const lower = title.toLowerCase();
    const words = lower.split(/\s+/);
    
    // Topic-based emoji mappings
    const topicEmojis = {
      tech: { emojis: ['💻', '🖥️', '📱', '🤖', '⚙️', '🔧', '💡', '🚀'], keywords: ['tech', 'phone', 'app', 'code', 'software', 'computer', 'ai', 'robot', 'gadget', 'device', 'programming', 'developer'] },
      gaming: { emojis: ['🎮', '🕹️', '👾', '🏆', '⚔️', '🎯', '💀', '🔥'], keywords: ['game', 'gaming', 'play', 'fortnite', 'minecraft', 'gta', 'valorant', 'xbox', 'playstation', 'nintendo', 'steam', 'esports', 'fps', 'rpg'] },
      food: { emojis: ['🍕', '🍔', '🍳', '👨‍🍳', '🍴', '😋', '🥗', '🍰'], keywords: ['food', 'cook', 'recipe', 'eat', 'meal', 'kitchen', 'restaurant', 'chef', 'delicious', 'tasty', 'breakfast', 'dinner', 'lunch'] },
      fitness: { emojis: ['💪', '🏋️', '🏃', '🧘', '🥊', '🏆', '💯', '🔥'], keywords: ['fitness', 'workout', 'gym', 'exercise', 'muscle', 'weight', 'body', 'health', 'strong', 'training', 'cardio', 'gains'] },
      money: { emojis: ['💰', '💵', '📈', '🏦', '💎', '🚀', '📊', '💸'], keywords: ['money', 'invest', 'crypto', 'bitcoin', 'stock', 'finance', 'rich', 'wealth', 'income', 'passive', 'millionaire', 'profit', 'trading'] },
      beauty: { emojis: ['💄', '💅', '✨', '👸', '🌸', '💕', '🪞', '💫'], keywords: ['beauty', 'makeup', 'skincare', 'hair', 'fashion', 'style', 'glow', 'routine', 'skin', 'nails', 'lipstick'] },
      travel: { emojis: ['✈️', '🌍', '🗺️', '🏖️', '🏔️', '🌅', '📸', '🧳'], keywords: ['travel', 'trip', 'vacation', 'flight', 'hotel', 'country', 'city', 'adventure', 'explore', 'destination', 'tourism'] },
      education: { emojis: ['📚', '🎓', '✏️', '🧠', '💡', '📖', '🎯', '✅'], keywords: ['learn', 'study', 'school', 'course', 'tutorial', 'education', 'lesson', 'teach', 'guide', 'tips', 'explained', 'how'] },
      music: { emojis: ['🎵', '🎤', '🎸', '🎹', '🎧', '🔊', '🎶', '🎼'], keywords: ['music', 'song', 'album', 'concert', 'sing', 'artist', 'band', 'guitar', 'piano', 'beat', 'lyrics'] },
      entertainment: { emojis: ['🎬', '📺', '🍿', '⭐', '🎭', '🎪', '😂', '🤣'], keywords: ['movie', 'show', 'series', 'netflix', 'watch', 'review', 'trailer', 'celebrity', 'funny', 'comedy', 'drama'] },
      sports: { emojis: ['⚽', '🏀', '🏈', '🎾', '🏆', '🥇', '💪', '🔥'], keywords: ['sport', 'football', 'basketball', 'soccer', 'tennis', 'match', 'game', 'team', 'win', 'championship', 'athlete'] },
      science: { emojis: ['🔬', '🧪', '🧬', '🌍', '🚀', '⚛️', '🔭', '💡'], keywords: ['science', 'research', 'experiment', 'discovery', 'space', 'physics', 'chemistry', 'biology', 'nasa', 'universe'] },
      news: { emojis: ['📰', '🚨', '⚡', '🔴', '📢', '🗞️', '⏰', '❗'], keywords: ['news', 'breaking', 'update', 'announce', 'report', 'latest', 'urgent', 'alert', 'live', 'happening'] },
      pets: { emojis: ['🐕', '🐱', '🐾', '❤️', '🦮', '🐶', '😍', '🥰'], keywords: ['dog', 'cat', 'pet', 'puppy', 'kitten', 'animal', 'cute', 'adopt', 'rescue'] },
      diy: { emojis: ['🔨', '🛠️', '🎨', '✂️', '🧵', '📐', '💡', '✨'], keywords: ['diy', 'craft', 'make', 'build', 'create', 'project', 'handmade', 'homemade', 'hack', 'transform'] },
      cars: { emojis: ['🚗', '🏎️', '🔧', '⚡', '🛞', '💨', '🏁', '🔥'], keywords: ['car', 'auto', 'vehicle', 'drive', 'speed', 'tesla', 'engine', 'racing', 'electric', 'supercar'] },
      relationship: { emojis: ['❤️', '💕', '💔', '👫', '💑', '😍', '🥰', '💘'], keywords: ['relationship', 'love', 'dating', 'boyfriend', 'girlfriend', 'marriage', 'couple', 'romance', 'date', 'crush'] }
    };

    // Tone-based emoji mappings
    const toneEmojis = {
      excited: { emojis: ['🔥', '⚡', '💥', '🚀', '🎉', '😱', '🤯', '✨'], triggers: ['amazing', 'incredible', 'insane', 'crazy', 'unbelievable', 'mind-blowing', 'epic', 'ultimate', 'wow', '!'] },
      curious: { emojis: ['🤔', '👀', '❓', '🧐', '💭', '🔍', '🤨', '👁️'], triggers: ['why', 'how', 'what', 'secret', 'hidden', 'truth', 'revealed', 'discover', '?'] },
      warning: { emojis: ['⚠️', '🚨', '❌', '🛑', '😬', '💀', '😱', '‼️'], triggers: ['don\'t', 'never', 'stop', 'mistake', 'wrong', 'warning', 'danger', 'avoid', 'worst', 'bad'] },
      positive: { emojis: ['✅', '👍', '🙌', '💯', '🎯', '⭐', '🏆', '✨'], triggers: ['best', 'perfect', 'great', 'awesome', 'success', 'win', 'top', 'easy', 'simple', 'works'] },
      educational: { emojis: ['📚', '💡', '🎓', '✏️', '📖', '🧠', '📝', '🎯'], triggers: ['learn', 'explain', 'guide', 'tutorial', 'tips', 'tricks', 'how to', 'step', 'beginner', 'master'] },
      urgent: { emojis: ['⏰', '⚡', '🚨', '🔴', '❗', '⏳', '💨', '🏃'], triggers: ['now', 'today', 'hurry', 'quick', 'fast', 'urgent', 'limited', 'before', 'immediately', 'asap'] },
      emotional: { emojis: ['😭', '😂', '🥺', '😍', '💔', '🥰', '😢', '❤️'], triggers: ['cry', 'laugh', 'emotional', 'touching', 'heartbreaking', 'love', 'feel', 'sad', 'happy', 'tear'] },
      shocking: { emojis: ['😱', '🤯', '💀', '👀', '😳', '🫣', '😨', '🙀'], triggers: ['shocking', 'you won\'t believe', 'impossible', 'unexpected', 'plot twist', 'caught', 'exposed', 'busted'] }
    };

    // Trending emojis on YouTube (based on common usage patterns)
    const trendingEmojis = ['🔥', '😱', '💀', '🤯', '👀', '⚡', '✨', '🚀', '💯', '😂'];

    // Find matching topics
    const matchedTopics = [];
    for (const [topic, data] of Object.entries(topicEmojis)) {
      const matchCount = data.keywords.filter(kw => lower.includes(kw)).length;
      if (matchCount > 0) {
        matchedTopics.push({ topic, emojis: data.emojis, score: matchCount });
      }
    }
    matchedTopics.sort((a, b) => b.score - a.score);

    // Find matching tones
    const matchedTones = [];
    for (const [tone, data] of Object.entries(toneEmojis)) {
      const matchCount = data.triggers.filter(t => lower.includes(t)).length;
      if (matchCount > 0) {
        matchedTones.push({ tone, emojis: data.emojis, score: matchCount });
      }
    }
    matchedTones.sort((a, b) => b.score - a.score);

    // Generate top picks (best recommendations)
    const topPicks = [];
    const usedEmojis = new Set();

    // First: best topic match
    if (matchedTopics.length > 0) {
      const topTopic = matchedTopics[0];
      for (const emoji of topTopic.emojis.slice(0, 2)) {
        if (!usedEmojis.has(emoji)) {
          topPicks.push({
            emoji,
            label: topTopic.topic,
            reason: `Matches your ${topTopic.topic} topic`,
            match: Math.min(95, 60 + topTopic.score * 15)
          });
          usedEmojis.add(emoji);
          if (topPicks.length >= 2) break;
        }
      }
    }

    // Second: best tone match
    if (matchedTones.length > 0) {
      const topTone = matchedTones[0];
      for (const emoji of topTone.emojis.slice(0, 2)) {
        if (!usedEmojis.has(emoji)) {
          topPicks.push({
            emoji,
            label: topTone.tone,
            reason: `Matches your ${topTone.tone} tone`,
            match: Math.min(90, 55 + topTone.score * 15)
          });
          usedEmojis.add(emoji);
          if (topPicks.length >= 4) break;
        }
      }
    }

    // Third: trending emojis (fallback)
    for (const emoji of trendingEmojis) {
      if (!usedEmojis.has(emoji) && topPicks.length < 6) {
        topPicks.push({
          emoji,
          label: 'trending',
          reason: 'Popular on YouTube right now',
          match: 70
        });
        usedEmojis.add(emoji);
      }
    }

    // Build category lists
    const topicList = matchedTopics.length > 0 
      ? matchedTopics[0].emojis.slice(0, 8) 
      : ['💻', '🎮', '📱', '🎬', '🎵', '📚', '💰', '✨'];
    
    const toneList = matchedTones.length > 0
      ? matchedTones[0].emojis.slice(0, 8)
      : ['🔥', '👀', '😱', '✅', '💡', '⚡', '🤔', '🎯'];

    // Generate contextual tip
    const tips = [
      '1-2 well-placed emojis can boost click-through rate by 10-15%',
      'Emojis at the START of titles get more attention in search results',
      'Match emoji energy to your content — don\'t oversell with 🔥 on calm content',
      'Trending titles use 1 emoji 73% of the time — 2 is max',
      'Fire 🔥 and eyes 👀 are the most clicked emojis on YouTube',
      'Question titles work great with 🤔 or 👀 to amplify curiosity'
    ];

    // Check for existing emojis
    const existingEmoji = title.match(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu);
    let tip = tips[Math.floor(Math.random() * tips.length)];
    if (existingEmoji && existingEmoji.length >= 2) {
      tip = '⚠️ Your title already has ' + existingEmoji.length + ' emoji(s) — more may look spammy';
    } else if (existingEmoji && existingEmoji.length === 1) {
      tip = '✓ You already have 1 emoji — that\'s often the sweet spot!';
    }

    res.json({
      topPicks: topPicks.slice(0, 6),
      byCategory: {
        topic: topicList,
        tone: toneList,
        trending: trendingEmojis.slice(0, 8)
      },
      tip,
      detectedTopic: matchedTopics[0]?.topic || null,
      detectedTone: matchedTones[0]?.tone || null
    });

  } catch (e) {
    console.error('Emoji suggestions error:', e);
    res.status(500).json({ error: 'Failed to generate emoji suggestions' });
  }
});

// Generate title variations
app.post('/api/generate', express.json(), (req, res) => {
  try {
    const { title, topic } = req.body;
    
    if (!title && !topic) {
      return res.status(400).json({ error: 'title or topic is required' });
    }

    const variations = generateVariations(title || topic);
    res.json({ variations });
  } catch (error) {
    console.error('Generation error:', error);
    res.status(500).json({ error: 'Generation failed' });
  }
});

// Rewrite a title using popular patterns
app.post('/api/rewrite', express.json(), (req, res) => {
  try {
    const { title, style } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    
    const rewrites = rewriteTitle(title, style);
    res.json({ original: title, rewrites });
  } catch (error) {
    console.error('Rewrite error:', error);
    res.status(500).json({ error: 'Rewrite failed' });
  }
});

function rewriteTitle(original, style = 'all') {
  const rewrites = [];
  
  // Extract the core topic (rough extraction)
  const topic = original
    .replace(/[[\](){}]/g, '')
    .replace(/\d+/g, '')
    .replace(/[!?.,]/g, '')
    .replace(/\b(the|a|an|is|are|was|were|this|that|how|why|what)\b/gi, '')
    .trim()
    .substring(0, 50);

  // Question rewrites
  if (style === 'all' || style === 'question') {
    rewrites.push({
      style: 'Question',
      title: `Why ${topic} Changes Everything?`,
      reasoning: 'Questions create curiosity gaps'
    });
    rewrites.push({
      style: 'Question',
      title: `Is ${topic} Worth It in 2024?`,
      reasoning: 'Direct viewer question + year = relevance'
    });
  }

  // Challenge/story rewrites
  if (style === 'all' || style === 'story') {
    rewrites.push({
      style: 'Challenge',
      title: `I Tried ${topic} for 30 Days - Here's What Happened`,
      reasoning: 'Personal journey + cliffhanger'
    });
    rewrites.push({
      style: 'Story',
      title: `How ${topic} Changed My Life`,
      reasoning: 'Transformation story arc'
    });
  }

  // List/number rewrites
  if (style === 'all' || style === 'list') {
    rewrites.push({
      style: 'List',
      title: `7 ${topic} Secrets Nobody Tells You`,
      reasoning: 'Specific number + exclusivity'
    });
    rewrites.push({
      style: 'List',
      title: `5 ${topic} Mistakes You're Making`,
      reasoning: 'Number + negative frame (avoidance)'
    });
  }

  // Shock/reaction rewrites
  if (style === 'all' || style === 'shock') {
    rewrites.push({
      style: 'Reaction',
      title: `${topic} Left Everyone Speechless`,
      reasoning: 'Promise of amazement'
    });
    rewrites.push({
      style: 'Shock',
      title: `The Truth About ${topic} (Nobody Talks About This)`,
      reasoning: 'Revelation + exclusivity'
    });
  }

  // Comparison rewrites
  if (style === 'all' || style === 'compare') {
    rewrites.push({
      style: 'Comparison',
      title: `${topic} vs The Alternative - Which Wins?`,
      reasoning: 'Comparison + question hook'
    });
  }

  // Bracket/context rewrites
  if (style === 'all' || style === 'bracket') {
    rewrites.push({
      style: 'Context',
      title: `${topic} [Full Guide 2024]`,
      reasoning: 'Bracketed context signals depth'
    });
    rewrites.push({
      style: 'Context',
      title: `${topic} (You Won't Believe #3)`,
      reasoning: 'Parenthetical tease'
    });
  }

  return rewrites.slice(0, 8);
}

// ============================================
// MULTI-PLATFORM TITLE ADAPTOR
// ============================================
// Adapts YouTube titles for TikTok, Instagram, LinkedIn, Twitter, and Facebook

const PLATFORM_SPECS = {
  tiktok: {
    name: 'TikTok',
    icon: '🎵',
    maxLength: 150,
    optimalLength: { min: 20, max: 80 },
    hashtagLimit: 5,
    characteristics: ['casual', 'trendy', 'emoji-friendly', 'hook-first'],
    commonHashtags: ['#fyp', '#foryou', '#viral', '#trending', '#tiktokviral'],
    toneShift: 'more casual and trendy',
  },
  instagram: {
    name: 'Instagram Reels',
    icon: '📸',
    maxLength: 2200, // caption limit
    optimalLength: { min: 30, max: 125 },
    hashtagLimit: 30, // but 3-5 in caption is best
    characteristics: ['aesthetic', 'emoji-rich', 'question-engaging', 'call-to-action'],
    commonHashtags: ['#reels', '#reelsviral', '#instagood', '#explore', '#trending'],
    toneShift: 'aesthetic and engaging',
  },
  twitter: {
    name: 'Twitter/X',
    icon: '𝕏',
    maxLength: 280,
    optimalLength: { min: 40, max: 120 },
    hashtagLimit: 2,
    characteristics: ['concise', 'punchy', 'conversational', 'thread-friendly'],
    commonHashtags: [],
    toneShift: 'conversational and shareable',
  },
  linkedin: {
    name: 'LinkedIn',
    icon: '💼',
    maxLength: 700, // first line visible
    optimalLength: { min: 50, max: 150 },
    hashtagLimit: 5,
    characteristics: ['professional', 'value-driven', 'insight-focused', 'credibility'],
    commonHashtags: ['#leadership', '#productivity', '#learning', '#career', '#growth'],
    toneShift: 'professional and insightful',
  },
  facebook: {
    name: 'Facebook',
    icon: '📘',
    maxLength: 500,
    optimalLength: { min: 40, max: 150 },
    hashtagLimit: 3,
    characteristics: ['relatable', 'shareable', 'emotional', 'community-focused'],
    commonHashtags: [],
    toneShift: 'relatable and shareable',
  }
};

function adaptTitleForPlatform(title, platform) {
  const spec = PLATFORM_SPECS[platform];
  if (!spec) return null;

  const lower = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w.length > 0);
  let adapted = title;
  const changes = [];
  let score = 70; // Base score

  // Remove YouTube-specific elements
  const ytPatterns = ['#shorts', '#short', '#youtube', '| full video', '(full video)', '[full video]'];
  ytPatterns.forEach(p => {
    if (lower.includes(p.toLowerCase())) {
      adapted = adapted.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '').trim();
      changes.push({ type: 'removed', detail: `Removed YouTube-specific: ${p}` });
    }
  });

  // Platform-specific adaptations
  switch (platform) {
    case 'tiktok':
      adapted = adaptForTikTok(adapted, changes);
      break;
    case 'instagram':
      adapted = adaptForInstagram(adapted, changes);
      break;
    case 'twitter':
      adapted = adaptForTwitter(adapted, changes);
      break;
    case 'linkedin':
      adapted = adaptForLinkedIn(adapted, changes);
      break;
    case 'facebook':
      adapted = adaptForFacebook(adapted, changes);
      break;
  }

  // Clean up double spaces
  adapted = adapted.replace(/\s+/g, ' ').trim();

  // Calculate platform fit score
  score = calculatePlatformScore(adapted, spec);

  // Generate variations
  const variations = generatePlatformVariations(title, platform, spec);

  return {
    platform,
    platformName: spec.name,
    icon: spec.icon,
    original: title,
    adapted,
    changes,
    score,
    scoreLabel: score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 55 ? 'Fair' : 'Needs Work',
    charCount: adapted.length,
    optimal: spec.optimalLength,
    maxLength: spec.maxLength,
    isWithinOptimal: adapted.length >= spec.optimalLength.min && adapted.length <= spec.optimalLength.max,
    suggestedHashtags: spec.commonHashtags.slice(0, 3),
    characteristics: spec.characteristics,
    variations
  };
}

function adaptForTikTok(title, changes) {
  let adapted = title;

  // Make more casual - remove overly formal words
  const formalToTikTok = {
    'tutorial': 'hack',
    'guide': 'tips',
    'discover': 'check out',
    'learn': 'try',
    'incredible': 'insane',
    'amazing': 'crazy',
    'important': 'need to know',
  };

  Object.entries(formalToTikTok).forEach(([formal, tiktok]) => {
    if (adapted.toLowerCase().includes(formal)) {
      adapted = adapted.replace(new RegExp(formal, 'gi'), tiktok);
      changes.push({ type: 'tiktok', detail: `"${formal}" → "${tiktok}" (TikTok style)` });
    }
  });

  // Add hook if missing
  if (!adapted.toLowerCase().startsWith('pov') && 
      !adapted.toLowerCase().startsWith('wait') && 
      !adapted.toLowerCase().startsWith('this')) {
    // Don't auto-add, but note it
    if (!changes.some(c => c.detail.includes('hook'))) {
      changes.push({ type: 'suggestion', detail: 'Consider starting with "POV:", "Wait for it", or "This is"' });
    }
  }

  // Shorten if too long
  if (adapted.length > 80) {
    const shortened = adapted.split(' ').slice(0, 10).join(' ');
    if (shortened.length < adapted.length) {
      adapted = shortened + '...';
      changes.push({ type: 'shortened', detail: 'Shortened for TikTok scroll' });
    }
  }

  return adapted;
}

function adaptForInstagram(title, changes) {
  let adapted = title;

  // Add engaging question if it's a statement
  if (!adapted.includes('?') && !adapted.includes('!')) {
    changes.push({ type: 'suggestion', detail: 'Consider adding a question or call-to-action for engagement' });
  }

  // Instagram loves emojis - ensure at least one if none present
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  if (!emojiRegex.test(adapted)) {
    changes.push({ type: 'suggestion', detail: 'Add 1-3 emojis for Instagram visual appeal' });
  }

  // Add line break for readability if long
  if (adapted.length > 80 && !adapted.includes('\n')) {
    const midPoint = Math.floor(adapted.length / 2);
    const spaceNearMid = adapted.indexOf(' ', midPoint);
    if (spaceNearMid > 0) {
      adapted = adapted.substring(0, spaceNearMid) + '\n' + adapted.substring(spaceNearMid + 1);
      changes.push({ type: 'formatted', detail: 'Added line break for readability' });
    }
  }

  return adapted;
}

function adaptForTwitter(title, changes) {
  let adapted = title;

  // Twitter is all about being concise and conversational
  // Remove brackets and parentheses content
  const bracketContent = adapted.match(/\[.*?\]|\(.*?\)/g);
  if (bracketContent) {
    bracketContent.forEach(bc => {
      adapted = adapted.replace(bc, '').trim();
      changes.push({ type: 'removed', detail: `Removed brackets: ${bc}` });
    });
  }

  // Shorten to tweet-friendly length
  if (adapted.length > 120) {
    const shortened = adapted.split(' ').slice(0, 15).join(' ');
    adapted = shortened.endsWith('.') || shortened.endsWith('!') || shortened.endsWith('?') 
      ? shortened 
      : shortened + '...';
    changes.push({ type: 'shortened', detail: 'Shortened for Twitter engagement' });
  }

  // Make conversational
  if (!adapted.includes('?') && adapted.length < 100) {
    changes.push({ type: 'suggestion', detail: 'Consider making it a question or adding opinion for engagement' });
  }

  return adapted;
}

function adaptForLinkedIn(title, changes) {
  let adapted = title;

  // LinkedIn prefers professional, value-driven content
  // Remove excessive emojis (keep max 1-2)
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = adapted.match(emojiRegex) || [];
  if (emojis.length > 2) {
    let count = 0;
    adapted = adapted.replace(emojiRegex, (match) => {
      count++;
      return count <= 1 ? match : '';
    });
    changes.push({ type: 'professional', detail: 'Reduced emojis for professional tone' });
  }

  // Remove clickbait words
  const clickbaitWords = ['insane', 'crazy', 'mind-blown', 'omg', 'wtf', 'lol'];
  clickbaitWords.forEach(word => {
    if (adapted.toLowerCase().includes(word)) {
      adapted = adapted.replace(new RegExp(word, 'gi'), '').trim();
      changes.push({ type: 'professional', detail: `Removed casual word: ${word}` });
    }
  });

  // Add professional framing
  const valueWords = ['insights', 'learned', 'strategy', 'framework', 'lessons', 'approach'];
  const hasValueWord = valueWords.some(w => adapted.toLowerCase().includes(w));
  if (!hasValueWord) {
    changes.push({ type: 'suggestion', detail: 'Consider adding insight/lesson framing for LinkedIn' });
  }

  // Clean up ALL CAPS (except acronyms)
  adapted = adapted.replace(/\b[A-Z]{4,}\b/g, match => {
    const common = ['CEO', 'CFO', 'API', 'ROI', 'KPI', 'SEO', 'B2B', 'B2C', 'SaaS', 'AI', 'ML'];
    if (common.includes(match)) return match;
    changes.push({ type: 'professional', detail: `Converted CAPS: ${match}` });
    return match.charAt(0) + match.slice(1).toLowerCase();
  });

  return adapted;
}

function adaptForFacebook(title, changes) {
  let adapted = title;

  // Facebook is about relatability and sharing
  // Keep emojis but not excessive
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = adapted.match(emojiRegex) || [];
  if (emojis.length > 3) {
    let count = 0;
    adapted = adapted.replace(emojiRegex, (match) => {
      count++;
      return count <= 2 ? match : '';
    });
    changes.push({ type: 'cleaned', detail: 'Reduced emojis for Facebook' });
  }

  // Facebook loves relatable content
  const relatableStarters = ['ever wonder', 'you know when', 'we\'ve all', 'that moment when'];
  const hasRelatable = relatableStarters.some(s => adapted.toLowerCase().includes(s));
  if (!hasRelatable && !adapted.includes('?')) {
    changes.push({ type: 'suggestion', detail: 'Consider making it relatable or asking a question' });
  }

  // Optimal Facebook length
  if (adapted.length > 150) {
    changes.push({ type: 'suggestion', detail: 'Consider shortening — Facebook shows ~125 chars before truncation' });
  }

  return adapted;
}

function calculatePlatformScore(title, spec) {
  let score = 70;

  // Length scoring
  const len = title.length;
  if (len >= spec.optimalLength.min && len <= spec.optimalLength.max) {
    score += 15;
  } else if (len < spec.optimalLength.min) {
    score -= 5;
  } else if (len > spec.optimalLength.max) {
    score -= Math.min(15, Math.floor((len - spec.optimalLength.max) / 20) * 5);
  }

  // Emoji check
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  const emojis = title.match(emojiRegex) || [];
  if (spec.characteristics.includes('emoji-friendly') || spec.characteristics.includes('emoji-rich')) {
    if (emojis.length >= 1 && emojis.length <= 3) score += 10;
  } else {
    if (emojis.length <= 2) score += 5;
    if (emojis.length > 3) score -= 5;
  }

  // Engagement elements
  if (title.includes('?')) score += 5;
  if (title.includes('!')) score += 3;

  // Hook check
  const hookStarters = ['how', 'why', 'what', 'when', 'this', 'here', 'the', 'my', 'i'];
  const firstWord = title.split(' ')[0]?.toLowerCase();
  if (hookStarters.includes(firstWord)) score += 5;

  // Cap at 100
  return Math.min(100, Math.max(0, score));
}

function generatePlatformVariations(title, platform, spec) {
  const variations = [];
  const cleanTitle = title.replace(/#\w+/g, '').trim();

  switch (platform) {
    case 'tiktok':
      variations.push({ text: `POV: ${cleanTitle}`, reason: 'POV hook for relatability' });
      variations.push({ text: `Wait for it... ${cleanTitle.substring(0, 50)}`, reason: 'Anticipation hook' });
      if (cleanTitle.length > 30) {
        variations.push({ text: cleanTitle.split(' ').slice(0, 8).join(' ') + ' 🤯 #fyp', reason: 'Short + trending hashtag' });
      }
      break;

    case 'instagram':
      variations.push({ text: `✨ ${cleanTitle} ✨\n\nSave this for later! 🔖`, reason: 'Aesthetic + CTA' });
      variations.push({ text: `${cleanTitle} 👇\n\nDouble tap if you agree!`, reason: 'Engagement CTA' });
      variations.push({ text: `Can we talk about ${cleanTitle.toLowerCase()}? 💭`, reason: 'Conversational' });
      break;

    case 'twitter':
      variations.push({ text: `Thread: ${cleanTitle} 🧵`, reason: 'Thread format' });
      variations.push({ text: `Hot take: ${cleanTitle}`, reason: 'Opinion hook' });
      if (cleanTitle.length < 200) {
        variations.push({ text: `${cleanTitle}\n\nThoughts? 👇`, reason: 'Discussion starter' });
      }
      break;

    case 'linkedin':
      variations.push({ text: `Here's what I learned about ${cleanTitle.toLowerCase()}:`, reason: 'Learning frame' });
      variations.push({ text: `${cleanTitle}\n\n3 key takeaways in the comments 👇`, reason: 'Value promise' });
      variations.push({ text: `Unpopular opinion: ${cleanTitle}`, reason: 'Engagement hook' });
      break;

    case 'facebook':
      variations.push({ text: `You won't believe ${cleanTitle.toLowerCase()} 😱`, reason: 'Curiosity hook' });
      variations.push({ text: `${cleanTitle}\n\nTag someone who needs to see this!`, reason: 'Share CTA' });
      variations.push({ text: `Can anyone relate to ${cleanTitle.toLowerCase()}? 🙋`, reason: 'Community question' });
      break;
  }

  return variations.slice(0, 3);
}

// Multi-Platform Adaptor API endpoint
app.post('/api/platform-adapt', express.json(), (req, res) => {
  try {
    const { title, platforms } = req.body;

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }

    const targetPlatforms = platforms || ['tiktok', 'instagram', 'twitter', 'linkedin', 'facebook'];
    const results = {};

    targetPlatforms.forEach(platform => {
      if (PLATFORM_SPECS[platform]) {
        results[platform] = adaptTitleForPlatform(title, platform);
      }
    });

    res.json({
      original: title,
      platforms: results,
      summary: {
        bestFit: Object.entries(results)
          .sort((a, b) => b[1].score - a[1].score)[0]?.[0] || null,
        scores: Object.fromEntries(
          Object.entries(results).map(([p, r]) => [p, r.score])
        )
      }
    });
  } catch (error) {
    console.error('Platform adapt error:', error);
    res.status(500).json({ error: 'Platform adaptation failed' });
  }
});

// ============================================
// TITLE BRAINSTORMER - Topic to Complete Titles
// ============================================

// Generate comprehensive title ideas from a topic across all patterns
function brainstormTitles(topic, niche = 'general') {
  const ideas = [];
  const cleanTopic = topic.trim();
  
  if (!cleanTopic) return ideas;
  
  // Capitalize first letter of topic for proper title case
  const Topic = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
  const topicLower = cleanTopic.toLowerCase();
  
  // Niche-specific power words
  const nichePowerWords = {
    gaming: ['INSANE', 'BROKEN', 'OP', 'META', 'PRO'],
    tech: ['NEW', 'BEST', 'ULTIMATE', 'GAME-CHANGING'],
    education: ['COMPLETE', 'ESSENTIAL', 'MASTER', 'FINALLY'],
    entertainment: ['CRAZY', 'HILARIOUS', 'EPIC', 'WILD'],
    fitness: ['TRANSFORM', 'SHRED', 'GAINS', 'RESULTS'],
    finance: ['PROVEN', 'PASSIVE', 'WEALTH', 'SECRET'],
    howto: ['EASY', 'SIMPLE', 'COMPLETE', 'BEGINNER'],
    cooking: ['PERFECT', 'EASY', 'DELICIOUS', 'SECRET'],
    beauty: ['STUNNING', 'FLAWLESS', 'PERFECT', 'SECRETS'],
    travel: ['HIDDEN', 'ULTIMATE', 'MUST-SEE', 'BUDGET'],
    general: ['AMAZING', 'ULTIMATE', 'MUST-KNOW', 'REAL']
  };
  
  const powerWords = nichePowerWords[niche] || nichePowerWords.general;
  const power = powerWords[Math.floor(Math.random() * powerWords.length)];
  
  // Pattern: Challenge/Experiment
  ideas.push({
    title: `I Tried ${Topic} for 30 Days - Here's What Happened`,
    pattern: 'Challenge',
    category: 'Story',
    emoji: '🧪'
  });
  ideas.push({
    title: `I Did ${Topic} Every Day for a Week (Honest Results)`,
    pattern: 'Challenge',
    category: 'Story',
    emoji: '🧪'
  });
  ideas.push({
    title: `${Topic} for 7 Days Straight - Was It Worth It?`,
    pattern: 'Challenge',
    category: 'Story',
    emoji: '🧪'
  });
  
  // Pattern: Question Hook
  ideas.push({
    title: `Why Does ${Topic} Actually Work?`,
    pattern: 'Question',
    category: 'Curiosity',
    emoji: '❓'
  });
  ideas.push({
    title: `Is ${Topic} Really Worth It in 2024?`,
    pattern: 'Question',
    category: 'Curiosity',
    emoji: '❓'
  });
  ideas.push({
    title: `What Happens When You Try ${Topic}?`,
    pattern: 'Question',
    category: 'Curiosity',
    emoji: '❓'
  });
  
  // Pattern: Listicle/Number
  ideas.push({
    title: `7 ${Topic} Secrets Nobody Tells You`,
    pattern: 'Listicle',
    category: 'Value',
    emoji: '📝'
  });
  ideas.push({
    title: `5 ${Topic} Mistakes You're Probably Making`,
    pattern: 'Listicle',
    category: 'Value',
    emoji: '📝'
  });
  ideas.push({
    title: `10 ${Topic} Tips I Wish I Knew Sooner`,
    pattern: 'Listicle',
    category: 'Value',
    emoji: '📝'
  });
  ideas.push({
    title: `3 ${Topic} Hacks That Actually Work`,
    pattern: 'Listicle',
    category: 'Value',
    emoji: '📝'
  });
  
  // Pattern: How-To
  ideas.push({
    title: `How To Master ${Topic} (Complete Guide)`,
    pattern: 'How-To',
    category: 'Educational',
    emoji: '🎓'
  });
  ideas.push({
    title: `${Topic} for Beginners: Everything You Need to Know`,
    pattern: 'How-To',
    category: 'Educational',
    emoji: '🎓'
  });
  ideas.push({
    title: `The Ultimate ${Topic} Tutorial [2024]`,
    pattern: 'How-To',
    category: 'Educational',
    emoji: '🎓'
  });
  
  // Pattern: Revelation/Truth
  ideas.push({
    title: `The Truth About ${Topic} Nobody Talks About`,
    pattern: 'Revelation',
    category: 'Curiosity',
    emoji: '💡'
  });
  ideas.push({
    title: `What They Don't Tell You About ${Topic}`,
    pattern: 'Revelation',
    category: 'Curiosity',
    emoji: '💡'
  });
  ideas.push({
    title: `${Topic}: The Hidden Truth Finally Revealed`,
    pattern: 'Revelation',
    category: 'Curiosity',
    emoji: '💡'
  });
  
  // Pattern: Comparison
  ideas.push({
    title: `${Topic}: Cheap vs Expensive - Is It Worth It?`,
    pattern: 'Comparison',
    category: 'Value',
    emoji: '⚔️'
  });
  ideas.push({
    title: `${Topic} vs The Alternative - Which Wins?`,
    pattern: 'Comparison',
    category: 'Value',
    emoji: '⚔️'
  });
  
  // Pattern: Results/Transformation
  ideas.push({
    title: `How ${Topic} Changed My Life (Real Results)`,
    pattern: 'Results',
    category: 'Story',
    emoji: '📈'
  });
  ideas.push({
    title: `My ${Topic} Journey - Before and After`,
    pattern: 'Results',
    category: 'Story',
    emoji: '📈'
  });
  
  // Pattern: Warning/Mistakes
  ideas.push({
    title: `STOP Making These ${Topic} Mistakes`,
    pattern: 'Warning',
    category: 'Value',
    emoji: '⚠️'
  });
  ideas.push({
    title: `${Topic}: Why Most People Fail (And How to Succeed)`,
    pattern: 'Warning',
    category: 'Value',
    emoji: '⚠️'
  });
  ideas.push({
    title: `The #1 ${Topic} Mistake Beginners Make`,
    pattern: 'Warning',
    category: 'Value',
    emoji: '⚠️'
  });
  
  // Pattern: Superlative/Best
  ideas.push({
    title: `The ${power} ${Topic} Guide You'll Ever Need`,
    pattern: 'Superlative',
    category: 'Value',
    emoji: '🏆'
  });
  ideas.push({
    title: `The Best ${Topic} Strategy for 2024`,
    pattern: 'Superlative',
    category: 'Value',
    emoji: '🏆'
  });
  
  // Pattern: Controversy/Opinion
  ideas.push({
    title: `Unpopular Opinion: ${Topic} Is Overrated`,
    pattern: 'Controversy',
    category: 'Opinion',
    emoji: '🔥'
  });
  ideas.push({
    title: `Why I Stopped ${Topic} (And What I Do Instead)`,
    pattern: 'Controversy',
    category: 'Opinion',
    emoji: '🔥'
  });
  
  // Pattern: Urgency/Trending
  ideas.push({
    title: `${Topic} Is Changing - Here's What You Need to Know`,
    pattern: 'Urgency',
    category: 'Trending',
    emoji: '⚡'
  });
  ideas.push({
    title: `Why Everyone's Talking About ${Topic} Right Now`,
    pattern: 'Urgency',
    category: 'Trending',
    emoji: '⚡'
  });
  
  // Pattern: Authority/Expert
  ideas.push({
    title: `A Pro Explains: ${Topic} in Under 10 Minutes`,
    pattern: 'Authority',
    category: 'Educational',
    emoji: '👨‍🏫'
  });
  ideas.push({
    title: `Expert Reveals: The Right Way to Do ${Topic}`,
    pattern: 'Authority',
    category: 'Educational',
    emoji: '👨‍🏫'
  });
  
  // Pattern: Story/Personal
  ideas.push({
    title: `How I Finally Figured Out ${Topic}`,
    pattern: 'Personal',
    category: 'Story',
    emoji: '📖'
  });
  ideas.push({
    title: `My Honest ${Topic} Experience After 1 Year`,
    pattern: 'Personal',
    category: 'Story',
    emoji: '📖'
  });
  
  // Pattern: Curiosity Gap
  ideas.push({
    title: `${Topic}: You're Doing It Wrong (Here's Why)`,
    pattern: 'Curiosity Gap',
    category: 'Curiosity',
    emoji: '🤔'
  });
  ideas.push({
    title: `The ${Topic} Trick That Changes Everything`,
    pattern: 'Curiosity Gap',
    category: 'Curiosity',
    emoji: '🤔'
  });
  
  // Pattern: Social Proof
  ideas.push({
    title: `Why Millions Are Switching to ${Topic}`,
    pattern: 'Social Proof',
    category: 'Trending',
    emoji: '👥'
  });
  ideas.push({
    title: `${Topic}: What Everyone Gets Wrong`,
    pattern: 'Social Proof',
    category: 'Value',
    emoji: '👥'
  });
  
  // Score each title
  const scoredIdeas = ideas.map(idea => {
    const scoreResult = scoreTitle(idea.title, niche);
    return {
      ...idea,
      score: scoreResult.score,
      grade: scoreResult.grade
    };
  });
  
  // Sort by score descending
  scoredIdeas.sort((a, b) => b.score - a.score);
  
  return scoredIdeas;
}

// Brainstorm API endpoint
app.post('/api/brainstorm', express.json(), (req, res) => {
  try {
    const { topic, niche = 'general' } = req.body;
    
    if (!topic) {
      return res.status(400).json({ error: 'topic is required' });
    }
    
    const ideas = brainstormTitles(topic, niche);
    
    // Group by category for UI
    const byCategory = {};
    ideas.forEach(idea => {
      if (!byCategory[idea.category]) {
        byCategory[idea.category] = [];
      }
      byCategory[idea.category].push(idea);
    });
    
    res.json({
      topic,
      niche,
      ideas,
      byCategory,
      count: ideas.length,
      topIdea: ideas[0] || null,
      avgScore: ideas.length > 0 ? Math.round(ideas.reduce((a, b) => a + b.score, 0) / ideas.length) : 0
    });
  } catch (error) {
    console.error('Brainstorm error:', error);
    res.status(500).json({ error: 'Brainstorm failed' });
  }
});

// ============================================
// TITLE WIZARD - Guided title creation for beginners
// ============================================
app.post('/api/title-wizard', express.json(), (req, res) => {
  try {
    const { topic, contentType, energy = 50, tone = 50, approach = 50 } = req.body;
    
    if (!topic || !contentType) {
      return res.status(400).json({ error: 'topic and contentType are required' });
    }
    
    const titles = generateWizardTitles(topic, contentType, { energy, tone, approach });
    
    // Find best pick based on score and style match
    const bestPick = titles.reduce((best, current) => 
      (current.score > best.score || (current.score === best.score && current.styleMatch > best.styleMatch)) 
        ? current : best
    , titles[0]);
    
    if (bestPick) {
      bestPick.isBestPick = true;
      bestPick.reasoning = generateBestPickReasoning(bestPick, contentType);
    }
    
    res.json({
      topic,
      contentType,
      style: { energy, tone, approach },
      titles,
      bestPick,
      count: titles.length,
      avgScore: titles.length > 0 ? Math.round(titles.reduce((a, b) => a + b.score, 0) / titles.length) : 0
    });
  } catch (error) {
    console.error('Title wizard error:', error);
    res.status(500).json({ error: 'Title wizard failed' });
  }
});

function generateWizardTitles(topic, contentType, style) {
  const titles = [];
  const currentYear = new Date().getFullYear();
  
  // Clean topic - remove common prefixes to prevent redundancy
  let cleanedTopic = topic.trim();
  
  // Extract verb form for "how to X" style templates
  let verbTopic = cleanedTopic;
  const prefixesToRemove = [
    /^how to\s+/i,
    /^why\s+/i,
    /^what\s+/i,
    /^the\s+/i,
    /^learn\s+/i,
    /^learning\s+/i,
    /^best\s+/i,
    /^top\s+/i,
    /^my\s+/i,
    /^i\s+/i
  ];
  
  for (const prefix of prefixesToRemove) {
    cleanedTopic = cleanedTopic.replace(prefix, '');
    verbTopic = verbTopic.replace(prefix, '');
  }
  
  // Detect if topic already ends with -ing (gerund form like "video editing", "cooking")
  const wordsLower = cleanedTopic.toLowerCase().split(/\s+/);
  const lastWord = wordsLower[wordsLower.length - 1];
  const isAlreadyGerund = lastWord.endsWith('ing') && lastWord.length > 4;
  
  // Convert verb phrases to noun form for some templates
  // "edit videos" → "Video Editing"
  // "cook pasta" → "Cooking Pasta"
  let nounTopic = cleanedTopic;
  let verbForm = cleanedTopic; // For "how to X" templates - needs verb infinitive
  
  // Common verb-to-noun conversions
  const verbConversions = {
    'edit': 'Editing',
    'cook': 'Cooking',
    'play': 'Playing',
    'make': 'Making',
    'build': 'Building',
    'create': 'Creating',
    'learn': 'Learning',
    'use': 'Using',
    'start': 'Starting',
    'setup': 'Setting Up',
    'set up': 'Setting Up',
    'grow': 'Growing',
    'get': 'Getting',
    'lose': 'Losing',
    'save': 'Saving',
    'invest': 'Investing',
    'trade': 'Trading',
    'fix': 'Fixing',
    'install': 'Installing'
  };
  
  // Gerund to verb conversions (reverse)
  const gerundToVerb = {
    'editing': 'Edit',
    'cooking': 'Cook',
    'playing': 'Play',
    'making': 'Make',
    'building': 'Build',
    'creating': 'Create',
    'learning': 'Learn',
    'using': 'Use',
    'starting': 'Start',
    'growing': 'Grow',
    'getting': 'Get',
    'losing': 'Lose',
    'saving': 'Save',
    'investing': 'Invest',
    'trading': 'Trade',
    'fixing': 'Fix',
    'installing': 'Install',
    'drawing': 'Draw',
    'painting': 'Paint',
    'writing': 'Write',
    'coding': 'Code',
    'programming': 'Program',
    'designing': 'Design',
    'streaming': 'Stream',
    'gaming': 'Game',
    'filming': 'Film',
    'recording': 'Record',
    'singing': 'Sing',
    'dancing': 'Dance',
    'running': 'Run',
    'walking': 'Walk',
    'swimming': 'Swim',
    'training': 'Train',
    'working': 'Work'
  };
  
  // Try to convert verb forms to noun forms
  const words = cleanedTopic.toLowerCase().split(/\s+/);
  if (words.length >= 2) {
    const firstWord = words[0];
    if (verbConversions[firstWord]) {
      // Convert "edit videos" to "Video Editing"
      const restOfWords = words.slice(1).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      nounTopic = restOfWords.replace(/s$/i, '') + ' ' + verbConversions[firstWord];
    }
  } else if (words.length === 1 && verbConversions[words[0]]) {
    // Single word verb like "cook" → "Cooking"
    nounTopic = verbConversions[words[0]];
  }
  
  // If topic is already gerund form, create a verb form for "how to X" templates
  if (isAlreadyGerund) {
    // "video editing" → "edit videos" for verb contexts
    if (gerundToVerb[lastWord]) {
      if (wordsLower.length === 1) {
        // Just "cooking" → "Cook"
        verbForm = gerundToVerb[lastWord].toLowerCase();
      } else {
        // "video editing" → "edit videos"
        const prefix = wordsLower.slice(0, -1).join(' ');
        verbForm = gerundToVerb[lastWord].toLowerCase() + ' ' + prefix;
      }
    }
  }
  
  // Title case function for proper capitalization
  const toTitleCase = (str) => {
    return str.split(' ').map(word => {
      // Keep some words lowercase
      if (['a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'].includes(word.toLowerCase())) {
        return word.toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }).join(' ');
  };
  
  // Capitalize first letter of cleaned topic (for verb form templates)
  const Topic = toTitleCase(cleanedTopic);
  // Noun form for some templates
  const NounTopic = toTitleCase(nounTopic);
  // Verb form for "how to X" and "learn to X" templates
  const VerbTopic = toTitleCase(verbForm);
  
  // Content type specific templates
  // Use NounTopic for noun-based templates, VerbTopic for verb-based templates ("how to", "learn to")
  const templates = {
    tutorial: [
      { template: isAlreadyGerund ? `How to ${VerbTopic} (Complete Beginner's Guide)` : `How to ${Topic} (Complete Beginner's Guide)`, pattern: 'How-To', energy: 30 },
      { template: `${NounTopic} Tutorial for Beginners [${currentYear}]`, pattern: 'Tutorial', energy: 20 },
      { template: isAlreadyGerund ? `Learn ${NounTopic} in 10 Minutes` : `Learn to ${Topic} in 10 Minutes`, pattern: 'How-To', energy: 40 },
      { template: `The Ultimate ${NounTopic} Guide`, pattern: 'Comprehensive', energy: 35 },
      { template: `Master ${NounTopic} Step by Step`, pattern: 'Tutorial', energy: 30 },
      { template: `${NounTopic}: Everything You Need to Know`, pattern: 'Comprehensive', energy: 25 },
      { template: `Stop Making These ${NounTopic} Mistakes`, pattern: 'Warning', energy: 55 },
      { template: `7 ${NounTopic} Tips I Wish I Knew Earlier`, pattern: 'Listicle', energy: 45 },
      { template: `${NounTopic} Made Simple (Even for Beginners)`, pattern: 'How-To', energy: 25 },
      { template: `Why Your ${NounTopic} Isn't Working (And How to Fix It)`, pattern: 'Problem-Solution', energy: 50 }
    ],
    gaming: [
      { template: `${Topic} - INSANE Gameplay`, pattern: 'Showcase', energy: 80 },
      { template: `I Can't Believe This Worked in ${Topic}`, pattern: 'Story', energy: 75 },
      { template: `${Topic} Tips the Pros Don't Tell You`, pattern: 'Secrets', energy: 60 },
      { template: `This ${Topic} Strategy is BROKEN`, pattern: 'Discovery', energy: 85 },
      { template: `${Topic} Challenge Gone Wrong`, pattern: 'Challenge', energy: 70 },
      { template: `My FIRST Time Playing ${Topic}`, pattern: 'Personal', energy: 55 },
      { template: `${Topic}: From Noob to Pro`, pattern: 'Journey', energy: 65 },
      { template: `The BEST ${Topic} Build [${currentYear}]`, pattern: 'Guide', energy: 50 },
      { template: `Is ${Topic} Worth It in ${currentYear}?`, pattern: 'Question', energy: 45 },
      { template: `${Topic} Made Me RAGE QUIT`, pattern: 'Reaction', energy: 90 }
    ],
    tech: [
      { template: `${Topic} Review: Worth Your Money?`, pattern: 'Review', energy: 40 },
      { template: `${Topic}: The Honest Truth After 30 Days`, pattern: 'Long-term Review', energy: 35 },
      { template: `Why I Switched to ${Topic}`, pattern: 'Personal', energy: 45 },
      { template: `${Topic} vs The Competition - Which Wins?`, pattern: 'Comparison', energy: 50 },
      { template: `5 Reasons to Get ${Topic} (And 2 Reasons Not To)`, pattern: 'Balanced Review', energy: 40 },
      { template: `${Topic} Setup Guide for Beginners`, pattern: 'Tutorial', energy: 25 },
      { template: `Hidden Features in ${Topic} You Didn't Know`, pattern: 'Discovery', energy: 55 },
      { template: `Is ${Topic} Still Good in ${currentYear}?`, pattern: 'Question', energy: 35 },
      { template: `${Topic} Unboxing + First Impressions`, pattern: 'Unboxing', energy: 45 },
      { template: `The Problem With ${Topic} Nobody Talks About`, pattern: 'Controversy', energy: 60 }
    ],
    finance: [
      { template: `How I Made Money With ${Topic}`, pattern: 'Personal', energy: 55 },
      { template: `${Topic} Explained in 5 Minutes`, pattern: 'Educational', energy: 30 },
      { template: `${Topic}: The Beginner's Investment Guide`, pattern: 'Tutorial', energy: 25 },
      { template: `Is ${Topic} a Scam? (Honest Review)`, pattern: 'Investigation', energy: 50 },
      { template: `5 ${Topic} Mistakes That Cost Me Money`, pattern: 'Warning', energy: 55 },
      { template: `${Topic} for Passive Income [${currentYear}]`, pattern: 'Guide', energy: 40 },
      { template: `Why ${Topic} Will Make You Rich (Or Broke)`, pattern: 'Controversy', energy: 65 },
      { template: `The Truth About ${Topic} Nobody Tells You`, pattern: 'Revelation', energy: 50 },
      { template: `${Topic}: How to Get Started With $100`, pattern: 'How-To', energy: 35 },
      { template: `My ${Topic} Results After 1 Year`, pattern: 'Results', energy: 45 }
    ],
    cooking: [
      { template: `${Topic} Recipe That Changed My Life`, pattern: 'Personal', energy: 50 },
      { template: `How to Make Perfect ${Topic} Every Time`, pattern: 'How-To', energy: 30 },
      { template: `${Topic} in Under 15 Minutes`, pattern: 'Quick', energy: 40 },
      { template: `The Secret to Restaurant-Quality ${Topic}`, pattern: 'Secrets', energy: 45 },
      { template: `I Tested 10 ${Topic} Recipes - Here's the Best`, pattern: 'Comparison', energy: 55 },
      { template: `${Topic} But Make It Easy`, pattern: 'Simple', energy: 25 },
      { template: `5 ${Topic} Mistakes You're Making`, pattern: 'Warning', energy: 50 },
      { template: `The Only ${Topic} Recipe You'll Ever Need`, pattern: 'Ultimate', energy: 40 },
      { template: `Pro Chef's ${Topic} vs Mine`, pattern: 'Comparison', energy: 60 },
      { template: `${Topic} for Beginners (Step by Step)`, pattern: 'Tutorial', energy: 20 }
    ],
    fitness: [
      { template: `${Topic} Workout That Actually Works`, pattern: 'Effective', energy: 55 },
      { template: `I Did ${Topic} for 30 Days - Results`, pattern: 'Challenge', energy: 65 },
      { template: `${Topic} for Beginners (No Equipment)`, pattern: 'Accessible', energy: 35 },
      { template: `The Science Behind ${Topic}`, pattern: 'Educational', energy: 30 },
      { template: `Why You're Not Seeing ${Topic} Results`, pattern: 'Problem', energy: 50 },
      { template: `${Topic}: 10 Minute Daily Routine`, pattern: 'Quick', energy: 45 },
      { template: `How I Got Results With ${Topic}`, pattern: 'Personal', energy: 55 },
      { template: `${Topic} Mistakes Keeping You Stuck`, pattern: 'Warning', energy: 55 },
      { template: `${Topic} vs Traditional Methods - What Works Better?`, pattern: 'Comparison', energy: 45 },
      { template: `Full ${Topic} Guide for ${currentYear}`, pattern: 'Comprehensive', energy: 35 }
    ],
    education: [
      { template: `${Topic} Explained Simply`, pattern: 'Educational', energy: 25 },
      { template: `Understanding ${Topic} in 10 Minutes`, pattern: 'Quick Learn', energy: 35 },
      { template: `${Topic}: What Your Teacher Didn't Tell You`, pattern: 'Revelation', energy: 50 },
      { template: `How to Remember ${Topic} Forever`, pattern: 'Study Tips', energy: 40 },
      { template: `The History of ${Topic} (Animated)`, pattern: 'Story', energy: 35 },
      { template: `${Topic}: Common Misconceptions Debunked`, pattern: 'Myth-Busting', energy: 45 },
      { template: `Why ${Topic} Actually Matters`, pattern: 'Importance', energy: 40 },
      { template: `${Topic} for Complete Beginners`, pattern: 'Introductory', energy: 20 },
      { template: `The Fascinating Science of ${Topic}`, pattern: 'Discovery', energy: 45 },
      { template: `Learn ${Topic} The Easy Way`, pattern: 'Simplified', energy: 30 }
    ],
    vlog: [
      { template: `A Day in My Life: ${Topic}`, pattern: 'Day in Life', energy: 45 },
      { template: `I Tried ${Topic} for a Week`, pattern: 'Challenge', energy: 55 },
      { template: `${Topic} Changed Everything`, pattern: 'Transformation', energy: 60 },
      { template: `My Honest ${Topic} Experience`, pattern: 'Personal', energy: 40 },
      { template: `Why I Started ${Topic}`, pattern: 'Story', energy: 45 },
      { template: `${Topic} Vlog: What Really Happened`, pattern: 'Behind Scenes', energy: 50 },
      { template: `Life Update: ${Topic}`, pattern: 'Update', energy: 35 },
      { template: `I Can't Believe ${Topic} Happened`, pattern: 'Shocking', energy: 70 },
      { template: `${Topic}: The Good, Bad and Ugly`, pattern: 'Honest', energy: 50 },
      { template: `Spending 24 Hours ${Topic}`, pattern: 'Challenge', energy: 65 }
    ],
    music: [
      { template: `Reacting to ${Topic}`, pattern: 'Reaction', energy: 55 },
      { template: `${Topic} Cover (My Version)`, pattern: 'Cover', energy: 45 },
      { template: `How to Play ${Topic} for Beginners`, pattern: 'Tutorial', energy: 30 },
      { template: `${Topic}: Producer Breakdown`, pattern: 'Analysis', energy: 35 },
      { template: `Why ${Topic} Is a Masterpiece`, pattern: 'Appreciation', energy: 50 },
      { template: `Making ${Topic} in 1 Hour`, pattern: 'Challenge', energy: 60 },
      { template: `First Time Hearing ${Topic} (Reaction)`, pattern: 'Reaction', energy: 60 },
      { template: `${Topic} But I Changed the Genre`, pattern: 'Remix', energy: 55 },
      { template: `${Topic}: The Hidden Details You Missed`, pattern: 'Discovery', energy: 45 },
      { template: `Learning ${Topic} in 24 Hours`, pattern: 'Challenge', energy: 65 }
    ],
    beauty: [
      { template: `${Topic} Tutorial for Beginners`, pattern: 'Tutorial', energy: 30 },
      { template: `Get Ready With Me: ${Topic}`, pattern: 'GRWM', energy: 40 },
      { template: `${Topic} That Changed My Routine`, pattern: 'Discovery', energy: 50 },
      { template: `Testing Viral ${Topic} Trend`, pattern: 'Testing', energy: 55 },
      { template: `${Topic}: What Works vs What Doesn't`, pattern: 'Honest', energy: 45 },
      { template: `My Go-To ${Topic} Routine`, pattern: 'Personal', energy: 35 },
      { template: `${Topic} on a Budget (Dupes!)`, pattern: 'Budget', energy: 45 },
      { template: `The Truth About ${Topic}`, pattern: 'Revelation', energy: 50 },
      { template: `${Topic} for Every Occasion`, pattern: 'Guide', energy: 35 },
      { template: `I Tried ${Topic} So You Don't Have To`, pattern: 'Testing', energy: 55 }
    ],
    diy: [
      { template: `DIY ${Topic} (Beginner Friendly)`, pattern: 'DIY', energy: 35 },
      { template: `Building ${Topic} From Scratch`, pattern: 'Build', energy: 45 },
      { template: `${Topic} Makeover on a Budget`, pattern: 'Transformation', energy: 50 },
      { template: `How I Made ${Topic} for Under $50`, pattern: 'Budget', energy: 45 },
      { template: `${Topic} Transformation - Before & After`, pattern: 'Transformation', energy: 55 },
      { template: `Easy ${Topic} Project Anyone Can Do`, pattern: 'Accessible', energy: 30 },
      { template: `${Topic} Hacks That Actually Work`, pattern: 'Hacks', energy: 50 },
      { template: `My ${Topic} Project Went Wrong`, pattern: 'Story', energy: 60 },
      { template: `${Topic} Ideas for Small Spaces`, pattern: 'Ideas', energy: 35 },
      { template: `The Ultimate ${Topic} Guide`, pattern: 'Comprehensive', energy: 40 }
    ],
    news: [
      { template: `${Topic}: Everything We Know So Far`, pattern: 'Update', energy: 45 },
      { template: `${Topic} Explained: What It Means for You`, pattern: 'Explainer', energy: 40 },
      { template: `Why ${Topic} is a Big Deal`, pattern: 'Analysis', energy: 50 },
      { template: `${Topic}: The Full Story`, pattern: 'Deep Dive', energy: 40 },
      { template: `My Take on ${Topic}`, pattern: 'Commentary', energy: 55 },
      { template: `${Topic} - What Nobody Is Telling You`, pattern: 'Revelation', energy: 60 },
      { template: `${Topic} Update: Latest News`, pattern: 'Update', energy: 35 },
      { template: `Reacting to ${Topic}`, pattern: 'Reaction', energy: 55 },
      { template: `The Problem With ${Topic}`, pattern: 'Critique', energy: 55 },
      { template: `${Topic}: Unpopular Opinion`, pattern: 'Opinion', energy: 60 }
    ]
  };
  
  // Get templates for content type (fallback to tutorial if not found)
  const contentTemplates = templates[contentType] || templates.tutorial;
  
  // Apply style adjustments
  contentTemplates.forEach(t => {
    let title = t.template;
    
    // Adjust based on energy preference (low energy = calm, high = exciting)
    // If user wants higher energy than template, add excitement
    const energyDiff = style.energy - t.energy;
    if (energyDiff > 30) {
      // User wants much more energy - add power words/punctuation
      if (!title.includes('!') && Math.random() > 0.5) {
        title = title.replace(/[.?]?$/, '!');
      }
    } else if (energyDiff < -30) {
      // User wants calmer - remove excessive punctuation
      title = title.replace(/!/g, '');
    }
    
    // Tone adjustment (professional vs casual)
    if (style.tone > 70) {
      // More casual - might use contractions, simpler words
      title = title.replace(/Cannot/g, "Can't").replace(/Will not/g, "Won't");
    } else if (style.tone < 30) {
      // More professional - avoid slang
      title = title.replace(/INSANE|CRAZY|WILD/gi, 'Incredible');
    }
    
    // Score the title
    const scoreResult = scoreTitle(title, contentType);
    
    // Calculate style match score (how well it matches user preferences)
    const styleMatch = 100 - Math.abs(style.energy - t.energy);
    
    titles.push({
      title,
      score: scoreResult.score,
      grade: scoreResult.grade,
      pattern: t.pattern,
      styleMatch,
      energy: t.energy
    });
  });
  
  // Sort by score descending
  titles.sort((a, b) => b.score - a.score);
  
  return titles;
}

function generateBestPickReasoning(title, contentType) {
  const reasons = [];
  
  if (title.score >= 80) {
    reasons.push('High optimization score');
  }
  
  if (title.grade === 'A+' || title.grade === 'A') {
    reasons.push(`Excellent grade (${title.grade})`);
  }
  
  if (title.styleMatch > 80) {
    reasons.push('Matches your preferred style');
  }
  
  // Content type specific reasoning
  const typeReasons = {
    tutorial: 'Clear educational intent',
    gaming: 'Engaging for gaming audience',
    tech: 'Professional and informative',
    finance: 'Trust-building format',
    cooking: 'Practical and actionable',
    fitness: 'Motivating and results-focused',
    education: 'Clear learning promise',
    vlog: 'Personal and relatable',
    music: 'Creative and engaging',
    beauty: 'Trend-aware and helpful',
    diy: 'Practical with clear outcome',
    news: 'Timely and informative'
  };
  
  if (typeReasons[contentType]) {
    reasons.push(typeReasons[contentType]);
  }
  
  // Pattern-specific reasoning
  if (title.pattern === 'How-To' || title.pattern === 'Tutorial') {
    reasons.push('Tutorial format performs well in search');
  } else if (title.pattern === 'Listicle') {
    reasons.push('Numbered lists get high click-through rates');
  } else if (title.pattern === 'Question') {
    reasons.push('Questions create curiosity');
  } else if (title.pattern === 'Challenge') {
    reasons.push('Challenge format drives engagement');
  }
  
  return reasons.length > 0 ? reasons.join(' • ') : 'Well-optimized title for your content type';
}

// Steal This Structure - generate niche-specific variations from a pattern
app.post('/api/steal-structure', express.json(), (req, res) => {
  try {
    const { pattern, niche, topic } = req.body;
    
    if (!pattern) {
      return res.status(400).json({ error: 'pattern is required' });
    }

    const variations = generateStructureVariations(pattern, niche, topic);
    res.json({ variations, pattern, niche });
  } catch (error) {
    console.error('Steal structure error:', error);
    res.status(500).json({ error: 'Generation failed' });
  }
});

// Decode a title - break it down into components
app.post('/api/decode', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    
    const decoded = decodeTitle(title);
    res.json(decoded);
  } catch (error) {
    console.error('Decode error:', error);
    res.status(500).json({ error: 'Decode failed' });
  }
});

function decodeTitle(title) {
  const components = [];
  const lowerTitle = title.toLowerCase();
  
  // Detect hook type
  if (title.includes('?')) {
    components.push({ type: 'hook', value: 'Question', desc: 'Creates curiosity' });
  } else if (/^(how|why|what|when|where|who)/i.test(title)) {
    components.push({ type: 'hook', value: 'How/Why Opener', desc: 'Educational intent' });
  } else if (/^(i |my |we )/i.test(title)) {
    components.push({ type: 'hook', value: 'Personal', desc: 'First-person story' });
  } else if (/^(this|the |a )/i.test(title)) {
    components.push({ type: 'hook', value: 'Statement', desc: 'Direct claim' });
  }

  // Detect numbers
  const numberMatch = title.match(/\d+/g);
  if (numberMatch) {
    const num = parseInt(numberMatch[0]);
    if (num <= 10) {
      components.push({ type: 'number', value: `List (${num})`, desc: 'Listicle format' });
    } else if (num > 1000) {
      components.push({ type: 'number', value: 'Large Number', desc: 'Impressive stat/result' });
    } else if (/days?|weeks?|months?|hours?|years?/i.test(title)) {
      components.push({ type: 'number', value: 'Timeframe', desc: 'Challenge/journey format' });
    } else {
      components.push({ type: 'number', value: 'Specific Number', desc: 'Adds credibility' });
    }
  }

  // Detect brackets
  if (/\[.*\]/.test(title)) {
    const bracketContent = title.match(/\[(.*?)\]/)?.[1] || '';
    components.push({ type: 'bracket', value: `[${bracketContent.substring(0, 20)}]`, desc: 'Context/tag' });
  }
  if (/\(.*\)/.test(title)) {
    const parenContent = title.match(/\((.*?)\)/)?.[1] || '';
    components.push({ type: 'bracket', value: `(${parenContent.substring(0, 20)})`, desc: 'Clarification' });
  }

  // Detect emotional words
  const emotionalWords = ['insane', 'crazy', 'amazing', 'incredible', 'shocking', 'unbelievable', 'secret', 'finally', 'never', 'always'];
  const foundEmotional = emotionalWords.filter(w => lowerTitle.includes(w));
  if (foundEmotional.length > 0) {
    components.push({ type: 'emotion', value: foundEmotional[0].toUpperCase(), desc: 'Emotional trigger' });
  }

  // Detect CAPS
  const capsWords = title.match(/\b[A-Z]{2,}\b/g);
  if (capsWords && capsWords.length > 0) {
    components.push({ type: 'emphasis', value: capsWords.join(', '), desc: 'Visual emphasis' });
  }

  // Detect separators
  if (title.includes(' - ')) {
    components.push({ type: 'structure', value: 'Dash separator', desc: 'Two-part title' });
  }
  if (title.includes(' | ')) {
    components.push({ type: 'structure', value: 'Pipe separator', desc: 'Segment/brand tag' });
  }
  if (title.includes(':')) {
    components.push({ type: 'structure', value: 'Colon', desc: 'Topic: detail format' });
  }

  // Detect emoji
  const emojiMatch = title.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu);
  if (emojiMatch) {
    components.push({ type: 'visual', value: emojiMatch.join(''), desc: 'Emoji attention' });
  }

  // Detect common patterns
  if (/left.*speechless|blew.*mind|shocked/i.test(title)) {
    components.push({ type: 'pattern', value: 'Reaction hook', desc: 'Promise of amazement' });
  }
  if (/tried.*for.*days?/i.test(title)) {
    components.push({ type: 'pattern', value: 'Challenge format', desc: 'Journey/experiment' });
  }
  if (/vs\.?|versus/i.test(title)) {
    components.push({ type: 'pattern', value: 'Comparison', desc: 'X vs Y format' });
  }
  if (/don't|stop|never|avoid/i.test(title)) {
    components.push({ type: 'pattern', value: 'Negative frame', desc: 'Warning/avoidance' });
  }

  return {
    title,
    length: title.length,
    wordCount: title.split(/\s+/).length,
    components,
    structure: analyzeStructure(title)
  };
}

function analyzeStructure(title) {
  // Break title into segments
  const segments = title.split(/\s*[-|:]\s*/).filter(s => s.trim());
  
  if (segments.length === 1) {
    return { type: 'Single block', segments };
  } else if (segments.length === 2) {
    return { type: 'Two-part', segments, hint: 'Hook + Context' };
  } else {
    return { type: 'Multi-segment', segments };
  }
}

// Generate variations based on a viral structure
function generateStructureVariations(pattern, niche = 'general', topic = '') {
  const nicheExamples = {
    gaming: ['this game', 'speedrun', 'gameplay', 'boss fight', 'strategy', 'build'],
    tech: ['this phone', 'AI tool', 'app', 'gadget', 'setup', 'software'],
    education: ['learning', 'study method', 'concept', 'skill', 'technique'],
    entertainment: ['challenge', 'experiment', 'prank', 'reaction', 'storytime'],
    fitness: ['workout', 'diet', 'transformation', 'routine', 'exercise'],
    finance: ['investment', 'side hustle', 'savings hack', 'money strategy'],
    howto: ['DIY project', 'recipe', 'technique', 'hack', 'method'],
    general: ['this', 'method', 'approach', 'discovery', 'thing']
  };

  const subjects = nicheExamples[niche] || nicheExamples.general;
  const userTopic = topic || subjects[Math.floor(Math.random() * subjects.length)];
  
  const variations = [];
  
  // Pattern-specific templates
  const patternTemplates = {
    'I tried X for Y days': [
      `I tried ${userTopic} for 30 days - here's what happened`,
      `I tried ${userTopic} for a week and it changed everything`,
      `30 days of ${userTopic} - my honest results`,
      `I did ${userTopic} every day for a month`,
      `${userTopic} for 7 days straight - was it worth it?`
    ],
    'What happens when': [
      `What happens when you ${userTopic}?`,
      `What happens if you try ${userTopic}?`,
      `We tested ${userTopic} - what happens next will surprise you`,
      `What really happens when you ${userTopic}`,
      `I wanted to know what happens when ${userTopic}`
    ],
    'X left Y speechless': [
      `This ${userTopic} left experts speechless`,
      `${userTopic} left everyone speechless`,
      `My ${userTopic} results left doctors speechless`,
      `This ${userTopic} discovery left scientists speechless`,
      `${userTopic} left my audience speechless`
    ],
    'The truth about': [
      `The truth about ${userTopic} nobody tells you`,
      `The real truth about ${userTopic}`,
      `What they don't tell you about ${userTopic}`,
      `The truth about ${userTopic} (finally revealed)`,
      `${userTopic}: the truth they're hiding`
    ],
    'X vs Y': [
      `${userTopic} vs the competition - which wins?`,
      `Old ${userTopic} vs new ${userTopic}`,
      `${userTopic}: cheap vs expensive`,
      `${userTopic} vs ${userTopic} 2.0 - full comparison`,
      `Budget ${userTopic} vs premium - worth it?`
    ],
    'Number + list': [
      `7 ${userTopic} mistakes you're making`,
      `5 ${userTopic} hacks that actually work`,
      `10 ${userTopic} tips I wish I knew sooner`,
      `3 ${userTopic} secrets pros don't share`,
      `${userTopic}: 5 things beginners always get wrong`
    ],
    'Nobody talks about': [
      `Nobody talks about this ${userTopic} problem`,
      `Why nobody talks about ${userTopic}`,
      `The ${userTopic} issue nobody addresses`,
      `${userTopic}: what nobody is saying`,
      `Nobody wants to talk about this ${userTopic} truth`
    ],
    'CAPS emphasis': [
      `This ${userTopic} is INSANE`,
      `${userTopic} is BROKEN and nobody knows`,
      `I found the BEST ${userTopic}`,
      `${userTopic} - this changes EVERYTHING`,
      `The REAL reason ${userTopic} works`
    ],
    'Question hook': [
      `Is ${userTopic} worth it?`,
      `Should you try ${userTopic}?`,
      `Why does ${userTopic} work so well?`,
      `Can ${userTopic} really do this?`,
      `What makes ${userTopic} different?`
    ]
  };

  // Get templates for this pattern or use generic
  const templates = patternTemplates[pattern] || [
    `${userTopic} - ${pattern}`,
    `My ${userTopic} using ${pattern}`,
    `${pattern} with ${userTopic}`,
    `How ${userTopic} proves ${pattern}`,
    `${pattern}: the ${userTopic} edition`
  ];

  templates.forEach(t => {
    variations.push({
      title: t,
      pattern,
      score: null // Will be scored client-side if needed
    });
  });

  return variations;
}

// Title scoring function (with optional trend context and custom weights)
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
  
  // Clean title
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
  
  // 1. Length Score (optimal: 40-60 chars)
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
  
  // 2. Clarity Score (readable, not clickbait overload)
  let clarityScore = 15;
  
  // Deduct for excessive caps
  const capsWords = (cleanTitle.match(/\b[A-Z]{3,}\b/g) || []).length;
  if (capsWords > 2) {
    clarityScore -= 5;
    suggestions.push('Reduce ALL CAPS usage - it can look spammy');
  }
  
  // Deduct for too many special chars
  const specialChars = (cleanTitle.match(/[!?]{2,}/g) || []).length;
  if (specialChars > 0) {
    clarityScore -= 3;
    suggestions.push('Avoid multiple punctuation marks (!! or ??)');
  }
  
  // Bonus for proper capitalization
  if (/^[A-Z]/.test(cleanTitle)) {
    clarityScore += 2;
  }
  
  scores.clarity = Math.max(0, Math.min(20, clarityScore));
  breakdown.push({ factor: 'Clarity', score: scores.clarity, note: 'Readability and professionalism' });
  
  // 3. Emotion Score (power words, sentiment)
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
  
  // Emoji bonus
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
  
  // 4. Curiosity Score (questions, hooks, open loops)
  let curiosityScore = 0;
  
  // Question bonus
  if (cleanTitle.includes('?')) {
    curiosityScore += 8;
    breakdown.push({ factor: 'Question', score: 8, note: 'Creates curiosity' });
  }
  
  // "How to" / "Why" / "What" bonus
  if (/^(how|why|what|when|where|who)\b/i.test(cleanTitle)) {
    curiosityScore += 7;
    breakdown.push({ factor: 'Curiosity Hook', score: 7, note: 'Strong opening' });
  }
  
  // Number bonus (listicles perform well)
  if (/\b\d+\b/.test(cleanTitle)) {
    curiosityScore += 5;
    breakdown.push({ factor: 'Number', score: 5, note: 'Numbers attract attention' });
  } else {
    suggestions.push('Consider adding a number (e.g., "5 Ways to..." or "in 2024")');
  }
  
  // Bracket bonus [Tutorial] (Official) etc
  if (/[\[\(]/.test(cleanTitle)) {
    curiosityScore += 3;
    breakdown.push({ factor: 'Brackets', score: 3, note: 'Adds context' });
  }
  
  scores.curiosity = Math.min(20, curiosityScore);
  
  // 5. Specificity Score (concrete details)
  let specificityScore = 0;
  
  // Year mention
  if (/20\d{2}/.test(cleanTitle)) {
    specificityScore += 5;
    breakdown.push({ factor: 'Year', score: 5, note: 'Shows freshness' });
  }
  
  // Specific numbers (not just "many" or "some")
  const specificNumbers = cleanTitle.match(/\b\d+\b/g) || [];
  if (specificNumbers.length > 0) {
    specificityScore += 3;
  }
  
  // Time references
  if (/\b(minutes?|hours?|days?|weeks?|seconds?)\b/i.test(cleanTitle)) {
    specificityScore += 4;
    breakdown.push({ factor: 'Time Reference', score: 4, note: 'Sets expectations' });
  }
  
  // Colon (usually indicates specificity)
  if (cleanTitle.includes(':')) {
    specificityScore += 3;
    breakdown.push({ factor: 'Colon', score: 3, note: 'Topic + detail structure' });
  }
  
  // Word count bonus (5-10 words is optimal)
  if (wordCount >= 5 && wordCount <= 10) {
    specificityScore += 5;
  }
  
  scores.specificity = Math.min(20, specificityScore);
  
  // Pattern matching bonus
  let patternBonus = 0;
  const matchedPatterns = [];
  
  // Check for high-performing patterns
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
    // Test against original title (preserves case and punctuation)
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

  // Boost for currently trending patterns (emerging formats)
  const emergingPatterns = ['Question hook', 'What happens when', 'I tried X for Y days'];
  const fadingPatterns = ['CAPS emphasis']; // Overused, less effective now
  
  const usesEmerging = matchedPatterns.some(p => emergingPatterns.includes(p));
  const usesFading = matchedPatterns.some(p => fadingPatterns.includes(p));
  
  if (usesEmerging) {
    patternBonus += 2;
    breakdown.push({ factor: 'Trending Format', score: 2, note: 'Uses currently hot pattern' });
  }
  
  if (usesFading) {
    suggestions.push('Consider: ALL CAPS is overused — try subtler emphasis');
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
  
  // Normalize to 100 scale based on weight sum
  const weightSum = Object.values(weights).reduce((a, b) => a + (b || 1), 0);
  const maxPossible = (weightSum * 20) + 5; // 20 per category (weighted) + 5 pattern bonus
  const total = Math.round((rawTotal / maxPossible) * 100);
  
  // Grade (based on normalized score)
  let grade;
  if (total >= 85) grade = 'A+';
  else if (total >= 75) grade = 'A';
  else if (total >= 65) grade = 'B+';
  else if (total >= 55) grade = 'B';
  else if (total >= 45) grade = 'C+';
  else if (total >= 35) grade = 'C';
  else grade = 'D';

  // Niche-specific recommendations
  const nicheRecs = getNicheRecommendations(niche, cleanTitle);

  return {
    title: cleanTitle,
    score: Math.min(total, 100), // Cap at 100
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

// Niche-specific title recommendations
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

  // Check if title uses niche-relevant words
  const usesNicheWords = nicheData.good.some(word => lowerTitle.includes(word));
  
  if (!usesNicheWords && nicheData.good.length > 0) {
    recommendations.push(`For ${niche}: consider using words like "${nicheData.good.slice(0, 3).join('", "')}"`);
  }

  // Add format suggestions
  if (nicheData.formats.length > 0) {
    recommendations.push(nicheData.formats[Math.floor(Math.random() * nicheData.formats.length)]);
  }

  // Add warnings
  recommendations.push(...nicheData.warnings);

  return recommendations;
}

// Generate title variations
function generateVariations(input) {
  const variations = [];
  const words = input.split(/\s+/);
  
  // Templates based on successful YouTube patterns
  const templates = [
    // Question formats
    `Why ${input} Changes Everything`,
    `What Happens When ${input}?`,
    `Is ${input} Worth It in 2024?`,
    
    // Number formats
    `7 ${input} Secrets Nobody Tells You`,
    `${input}: 5 Things I Wish I Knew Sooner`,
    `Top 10 ${input} Mistakes to Avoid`,
    
    // Hook formats
    `I Tried ${input} for 30 Days - Here's What Happened`,
    `The Truth About ${input} (Nobody's Talking About This)`,
    `${input} - Everything You Need to Know`,
    
    // Emotional formats
    `The ULTIMATE Guide to ${input}`,
    `${input} Changed My Life (Not Clickbait)`,
    `Why Everyone's WRONG About ${input}`,
    
    // Tutorial formats
    `${input} Tutorial for Beginners (2024)`,
    `How to Master ${input} in 10 Minutes`,
    `${input} Explained Simply`,
    
    // Comparison/review
    `${input} Review: Honest Opinion After 1 Year`,
    `${input} vs The Competition - Which Is Better?`
  ];
  
  // Add power word variations of the original
  const powerPrefixes = ['The REAL', 'The SECRET', 'The ULTIMATE', 'Why'];
  const powerSuffixes = ['(You NEED to See This)', '- This Changes Everything', '[2024 Guide]', '🔥'];
  
  // Original with enhancements
  variations.push({
    title: input,
    type: 'Original',
    note: 'Your input'
  });
  
  // Add a power prefix
  const randomPrefix = powerPrefixes[Math.floor(Math.random() * powerPrefixes.length)];
  variations.push({
    title: `${randomPrefix} ${input}`,
    type: 'Power Prefix',
    note: 'Added emotional hook'
  });
  
  // Add a suffix
  const randomSuffix = powerSuffixes[Math.floor(Math.random() * powerSuffixes.length)];
  variations.push({
    title: `${input} ${randomSuffix}`,
    type: 'Power Suffix',
    note: 'Added curiosity element'
  });
  
  // Template variations
  templates.slice(0, 8).forEach((template, i) => {
    variations.push({
      title: template,
      type: 'Template',
      note: ['Question hook', 'Number hook', 'Curiosity hook', 'Emotional hook'][Math.floor(i / 2) % 4]
    });
  });
  
  // Return unique variations, scored
  const seen = new Set();
  const unique = variations.filter(v => {
    if (seen.has(v.title.toLowerCase())) return false;
    seen.add(v.title.toLowerCase());
    return true;
  });
  
  return unique.map(v => ({
    ...v,
    score: scoreTitle(v.title).score
  })).sort((a, b) => b.score - a.score);
}

// Tracked channels storage (in-memory, persisted to file)
const TRACKED_FILE = path.join(__dirname, 'data', 'tracked-channels.json');
let trackedChannels = [];

// Load tracked channels
function loadTrackedChannels() {
  try {
    if (fs.existsSync(TRACKED_FILE)) {
      trackedChannels = JSON.parse(fs.readFileSync(TRACKED_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Failed to load tracked channels:', e);
    trackedChannels = [];
  }
}

// Save tracked channels
function saveTrackedChannels() {
  try {
    const dir = path.dirname(TRACKED_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(TRACKED_FILE, JSON.stringify(trackedChannels, null, 2));
  } catch (e) {
    console.error('Failed to save tracked channels:', e);
  }
}

// Initialize tracked channels
loadTrackedChannels();

// Search for channels
app.get('/api/channels/search', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }

    const url = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=10&key=${YOUTUBE_API_KEY}`;
    trackQuota('search.list');
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error.message });
    }

    const channels = data.items.map(item => ({
      id: item.id.channelId,
      title: item.snippet.title,
      description: item.snippet.description?.substring(0, 150) || '',
      thumbnail: item.snippet.thumbnails.default?.url || '',
      isTracked: trackedChannels.some(c => c.id === item.id.channelId)
    }));

    res.json({ channels });
  } catch (error) {
    console.error('Channel search error:', error);
    res.status(500).json({ error: 'Failed to search channels' });
  }
});

// Get tracked channels
app.get('/api/channels/tracked', (req, res) => {
  res.json({ channels: trackedChannels });
});

// Get recent activity from all tracked channels (videos from last 48h)
app.get('/api/channels/recent-activity', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    if (trackedChannels.length === 0) {
      return res.json({ recentVideos: [], channelsChecked: 0 });
    }

    const hoursBack = parseInt(req.query.hours) || 48;
    const cutoffDate = new Date(Date.now() - hoursBack * 60 * 60 * 1000);
    const recentVideos = [];

    // Limit to first 10 tracked channels to conserve quota
    const channelsToCheck = trackedChannels.slice(0, 10);

    for (const channel of channelsToCheck) {
      try {
        // Get channel's uploads playlist
        const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channel.id}&key=${YOUTUBE_API_KEY}`;
        trackQuota('channels.list');
        const channelRes = await fetch(channelUrl);
        const channelData = await channelRes.json();

        if (!channelData.items || channelData.items.length === 0) continue;

        const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

        // Get recent videos (just 5 per channel to conserve quota)
        const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=5&key=${YOUTUBE_API_KEY}`;
        trackQuota('playlistItems.list');
        const videosRes = await fetch(videosUrl);
        const videosData = await videosRes.json();

        if (videosData.error || !videosData.items) continue;

        // Get video statistics
        const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
        if (!videoIds) continue;

        const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        trackQuota('videos.list');
        const statsRes = await fetch(statsUrl);
        const statsData = await statsRes.json();

        const statsMap = {};
        (statsData.items || []).forEach(v => {
          statsMap[v.id] = v.statistics;
        });

        // Filter to recent videos only
        for (const item of videosData.items) {
          const publishedAt = new Date(item.snippet.publishedAt);
          if (publishedAt >= cutoffDate) {
            const videoId = item.snippet.resourceId.videoId;
            const stats = statsMap[videoId] || {};
            recentVideos.push({
              id: videoId,
              title: item.snippet.title,
              publishedAt: item.snippet.publishedAt,
              thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
              viewCount: parseInt(stats.viewCount) || 0,
              likeCount: parseInt(stats.likeCount) || 0,
              commentCount: parseInt(stats.commentCount) || 0,
              channelId: channel.id,
              channelTitle: channel.title,
              channelThumbnail: channel.thumbnail
            });
          }
        }
      } catch (e) {
        console.error(`Error checking channel ${channel.id}:`, e.message);
      }
    }

    // Sort by publish date (newest first)
    recentVideos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    res.json({
      recentVideos,
      channelsChecked: channelsToCheck.length,
      totalTracked: trackedChannels.length,
      cutoffTime: cutoffDate.toISOString()
    });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({ error: 'Failed to check recent activity' });
  }
});

// Get all title changes (A/B tests detected)
app.get('/api/channels/title-changes', (req, res) => {
  const allChanges = trackedChannels
    .filter(c => c.titleChanges && c.titleChanges.length > 0)
    .flatMap(c => c.titleChanges.map(tc => ({
      ...tc,
      channelId: c.id,
      channelTitle: c.title
    })));
  res.json({ 
    changes: allChanges.sort((a, b) => new Date(b.detectedAt) - new Date(a.detectedAt)).slice(0, 50) 
  });
});

// ============================================
// A/B TEST TRACKING ENHANCEMENTS
// ============================================

// Analyze title changes to understand what patterns work
function analyzeAbTestChange(oldTitle, newTitle) {
  const analysis = {
    changes: [],
    oldFeatures: {},
    newFeatures: {}
  };
  
  // Analyze both titles
  function getFeatures(title) {
    const lower = title.toLowerCase();
    return {
      length: title.length,
      wordCount: title.split(/\s+/).filter(w => w).length,
      hasEmoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title),
      hasNumber: /\d/.test(title),
      hasQuestion: title.includes('?'),
      hasBrackets: /[\[\(].*[\]\)]/.test(title),
      hasCaps: /\b[A-Z]{2,}\b/.test(title),
      hasColon: title.includes(':') || title.includes('|'),
      hasPowerWord: ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
        'best', 'worst', 'top', 'insane', 'crazy', 'epic', 'hidden', 'truth'].some(w => lower.includes(w)),
      hasCuriosity: [/why\s/i, /how\s/i, /what\s/i, /secret/i, /truth/i, /reveal/i].some(p => p.test(title)),
      hasUrgency: ['now', 'today', 'finally', 'just', 'breaking', 'new'].some(w => lower.includes(w)),
      format: detectFormat(title)
    };
  }
  
  function detectFormat(title) {
    const lower = title.toLowerCase();
    if (/^\d+\s/.test(title) || /\stop\s?\d+/i.test(title)) return 'listicle';
    if (title.includes('?')) return 'question';
    if (/^how\s(to|i)/i.test(title)) return 'how-to';
    if (/^why\s/i.test(title)) return 'why';
    if (/^what\s/i.test(title)) return 'what';
    if (/:/.test(title)) return 'structured';
    if (/[\[\(].*[\]\)]/.test(title)) return 'bracketed';
    if (/vs\.?|versus/i.test(title)) return 'comparison';
    if (/review|rating/i.test(title)) return 'review';
    return 'statement';
  }
  
  const oldF = getFeatures(oldTitle);
  const newF = getFeatures(newTitle);
  analysis.oldFeatures = oldF;
  analysis.newFeatures = newF;
  
  // Detect specific changes
  if (newF.length !== oldF.length) {
    analysis.changes.push({
      type: 'length',
      detail: newF.length < oldF.length ? 'shortened' : 'lengthened',
      delta: newF.length - oldF.length
    });
  }
  if (!oldF.hasEmoji && newF.hasEmoji) analysis.changes.push({ type: 'emoji', detail: 'added' });
  if (oldF.hasEmoji && !newF.hasEmoji) analysis.changes.push({ type: 'emoji', detail: 'removed' });
  if (!oldF.hasNumber && newF.hasNumber) analysis.changes.push({ type: 'number', detail: 'added' });
  if (oldF.hasNumber && !newF.hasNumber) analysis.changes.push({ type: 'number', detail: 'removed' });
  if (!oldF.hasQuestion && newF.hasQuestion) analysis.changes.push({ type: 'question', detail: 'added' });
  if (oldF.hasQuestion && !newF.hasQuestion) analysis.changes.push({ type: 'question', detail: 'removed' });
  if (!oldF.hasBrackets && newF.hasBrackets) analysis.changes.push({ type: 'brackets', detail: 'added' });
  if (oldF.hasBrackets && !newF.hasBrackets) analysis.changes.push({ type: 'brackets', detail: 'removed' });
  if (!oldF.hasPowerWord && newF.hasPowerWord) analysis.changes.push({ type: 'powerWord', detail: 'added' });
  if (oldF.hasPowerWord && !newF.hasPowerWord) analysis.changes.push({ type: 'powerWord', detail: 'removed' });
  if (!oldF.hasCuriosity && newF.hasCuriosity) analysis.changes.push({ type: 'curiosity', detail: 'added' });
  if (oldF.hasCuriosity && !newF.hasCuriosity) analysis.changes.push({ type: 'curiosity', detail: 'removed' });
  if (!oldF.hasCaps && newF.hasCaps) analysis.changes.push({ type: 'caps', detail: 'added' });
  if (oldF.hasCaps && !newF.hasCaps) analysis.changes.push({ type: 'caps', detail: 'removed' });
  if (oldF.format !== newF.format) {
    analysis.changes.push({ type: 'format', detail: `${oldF.format} → ${newF.format}` });
  }
  
  return analysis;
}

// Refresh A/B test stats - fetch current views for tracked title changes
app.post('/api/ab-tests/refresh', express.json(), async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }
    
    // Collect all video IDs from title changes
    const videoIds = [];
    trackedChannels.forEach(channel => {
      if (channel.titleChanges) {
        channel.titleChanges.forEach(tc => {
          if (!videoIds.includes(tc.videoId)) {
            videoIds.push(tc.videoId);
          }
        });
      }
    });
    
    if (videoIds.length === 0) {
      return res.json({ updated: 0, changes: [] });
    }
    
    // Fetch current stats in batches of 50
    const statsMap = {};
    for (let i = 0; i < videoIds.length; i += 50) {
      const batch = videoIds.slice(i, i + 50);
      const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics,snippet&id=${batch.join(',')}&key=${YOUTUBE_API_KEY}`;
      trackQuota('videos.list');
      const statsRes = await fetch(statsUrl);
      const statsData = await statsRes.json();
      
      (statsData.items || []).forEach(v => {
        statsMap[v.id] = {
          viewCount: parseInt(v.statistics.viewCount) || 0,
          likeCount: parseInt(v.statistics.likeCount) || 0,
          currentTitle: v.snippet.title,
          publishedAt: v.snippet.publishedAt
        };
      });
    }
    
    // Update title changes with current stats
    let updatedCount = 0;
    const now = new Date().toISOString();
    
    trackedChannels.forEach(channel => {
      if (channel.titleChanges) {
        channel.titleChanges.forEach(tc => {
          const stats = statsMap[tc.videoId];
          if (stats) {
            // Calculate time since change for velocity
            const hoursElapsed = tc.detectedAt 
              ? (new Date() - new Date(tc.detectedAt)) / (1000 * 60 * 60)
              : 24;
            
            // Store initial views if not set
            if (tc.viewsAtChange === undefined && tc.detectedAt) {
              // First refresh - estimate views at change time
              tc.viewsAtChange = tc.currentViews || stats.viewCount * 0.9; // Rough estimate
            }
            
            const previousViews = tc.currentViews || tc.viewsAtChange || 0;
            tc.currentViews = stats.viewCount;
            tc.currentLikes = stats.likeCount;
            tc.publishedAt = stats.publishedAt;
            tc.lastUpdated = now;
            
            // Track views gained since title change
            if (tc.viewsAtChange) {
              tc.viewsGainedSinceChange = stats.viewCount - tc.viewsAtChange;
            }
            
            // Calculate hourly velocity
            if (previousViews > 0 && tc.lastUpdated) {
              const hoursSinceUpdate = Math.max(1, hoursElapsed);
              tc.viewVelocity = Math.round((stats.viewCount - previousViews) / hoursSinceUpdate);
            }
            
            // Add analysis if not present
            if (!tc.analysis) {
              tc.analysis = analyzeAbTestChange(tc.oldTitle, tc.newTitle);
            }
            
            // Check if title reverted or changed again
            if (stats.currentTitle !== tc.newTitle && stats.currentTitle !== tc.oldTitle) {
              tc.status = 'changed-again';
              tc.latestTitle = stats.currentTitle;
            } else if (stats.currentTitle === tc.oldTitle) {
              tc.status = 'reverted';
            } else {
              tc.status = 'active';
            }
            
            updatedCount++;
          }
        });
      }
    });
    
    saveTrackedChannels();
    
    // Return all changes with updated stats
    const allChanges = trackedChannels
      .filter(c => c.titleChanges && c.titleChanges.length > 0)
      .flatMap(c => c.titleChanges.map(tc => ({
        ...tc,
        channelId: c.id,
        channelTitle: c.title
      })));
    
    res.json({
      updated: updatedCount,
      changes: allChanges.sort((a, b) => new Date(b.detectedAt) - new Date(a.detectedAt))
    });
  } catch (error) {
    console.error('A/B test refresh error:', error);
    res.status(500).json({ error: 'Failed to refresh A/B test stats' });
  }
});

// Get A/B test learnings - aggregate insights from all title changes
app.get('/api/ab-tests/learnings', (req, res) => {
  const learnings = {
    totalTests: 0,
    changeTypes: {},
    formatChanges: {},
    performanceByChange: [],
    insights: [],
    topPerformers: []
  };
  
  // Collect all title changes with stats
  const allChanges = [];
  trackedChannels.forEach(channel => {
    if (channel.titleChanges) {
      channel.titleChanges.forEach(tc => {
        if (tc.analysis && tc.viewsGainedSinceChange !== undefined) {
          allChanges.push({
            ...tc,
            channelTitle: channel.title
          });
        }
      });
    }
  });
  
  learnings.totalTests = allChanges.length;
  
  if (allChanges.length === 0) {
    return res.json(learnings);
  }
  
  // Aggregate by change type
  const changeTypeStats = {};
  
  allChanges.forEach(tc => {
    if (!tc.analysis || !tc.analysis.changes) return;
    
    tc.analysis.changes.forEach(change => {
      const key = `${change.type}_${change.detail}`;
      if (!changeTypeStats[key]) {
        changeTypeStats[key] = {
          type: change.type,
          detail: change.detail,
          count: 0,
          totalViewsGained: 0,
          avgViewsGained: 0,
          examples: []
        };
      }
      changeTypeStats[key].count++;
      changeTypeStats[key].totalViewsGained += tc.viewsGainedSinceChange || 0;
      if (changeTypeStats[key].examples.length < 3) {
        changeTypeStats[key].examples.push({
          old: tc.oldTitle,
          new: tc.newTitle,
          views: tc.viewsGainedSinceChange
        });
      }
    });
  });
  
  // Calculate averages and sort by effectiveness
  learnings.performanceByChange = Object.values(changeTypeStats)
    .map(stat => ({
      ...stat,
      avgViewsGained: Math.round(stat.totalViewsGained / stat.count)
    }))
    .sort((a, b) => b.avgViewsGained - a.avgViewsGained);
  
  // Track format transitions
  allChanges.forEach(tc => {
    if (tc.analysis && tc.analysis.oldFeatures && tc.analysis.newFeatures) {
      const oldFormat = tc.analysis.oldFeatures.format;
      const newFormat = tc.analysis.newFeatures.format;
      if (oldFormat !== newFormat) {
        const key = `${oldFormat} → ${newFormat}`;
        if (!learnings.formatChanges[key]) {
          learnings.formatChanges[key] = { count: 0, avgViewsGained: 0, totalViews: 0 };
        }
        learnings.formatChanges[key].count++;
        learnings.formatChanges[key].totalViews += tc.viewsGainedSinceChange || 0;
      }
    }
  });
  
  // Calculate format change averages
  Object.keys(learnings.formatChanges).forEach(key => {
    const fc = learnings.formatChanges[key];
    fc.avgViewsGained = Math.round(fc.totalViews / fc.count);
  });
  
  // Generate insights
  const topChange = learnings.performanceByChange[0];
  if (topChange && topChange.avgViewsGained > 0) {
    learnings.insights.push({
      type: 'winner',
      text: `${topChange.type === 'format' ? 'Changing format' : topChange.detail.charAt(0).toUpperCase() + topChange.detail.slice(1) + ' ' + topChange.type} correlates with +${formatNumber(topChange.avgViewsGained)} avg views`,
      change: topChange
    });
  }
  
  // Find underperformers
  const worstChange = learnings.performanceByChange[learnings.performanceByChange.length - 1];
  if (worstChange && worstChange.avgViewsGained < 0) {
    learnings.insights.push({
      type: 'warning',
      text: `${worstChange.detail.charAt(0).toUpperCase() + worstChange.detail.slice(1)} ${worstChange.type} tends to underperform (${formatNumber(worstChange.avgViewsGained)} views)`,
      change: worstChange
    });
  }
  
  // Find reverted titles (failed A/B tests)
  const reverted = allChanges.filter(tc => tc.status === 'reverted');
  if (reverted.length > 0) {
    learnings.insights.push({
      type: 'info',
      text: `${reverted.length} title change${reverted.length > 1 ? 's' : ''} reverted — creators undid these changes`
    });
  }
  
  // Top performers
  learnings.topPerformers = allChanges
    .filter(tc => tc.viewsGainedSinceChange > 0)
    .sort((a, b) => b.viewsGainedSinceChange - a.viewsGainedSinceChange)
    .slice(0, 5)
    .map(tc => ({
      oldTitle: tc.oldTitle,
      newTitle: tc.newTitle,
      viewsGained: tc.viewsGainedSinceChange,
      channelTitle: tc.channelTitle,
      changes: tc.analysis?.changes || []
    }));
  
  res.json(learnings);
});

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

// ============================================
// NICHE PATTERN GAP ANALYZER
// ============================================

// Detect which viral patterns a title uses
function detectTitlePatterns(title) {
  const patterns = [];
  const lowerTitle = title.toLowerCase();
  
  const viralPatternDefs = [
    // Challenge/Experiment formats
    { id: 'x-for-y-days', regex: /\bi\s+tried\s+.+\s+for\s+\d+/i, label: '⏱️ X for Y Days', type: 'experiment', description: 'Personal challenge format (e.g., "I Tried X for 30 Days")' },
    { id: 'challenge', regex: /\b(challenge|experiment|test(ed|ing)?)\b/i, label: '🧪 Challenge', type: 'experiment', description: 'Challenge or experiment content' },
    
    // Educational formats
    { id: 'how-to', regex: /^(how\s+to|how\s+i)\b/i, label: '📚 How-To', type: 'educational', description: 'Tutorial starting with "How to..."' },
    { id: 'listicle', regex: /^\d+\s+(things?|ways?|tips?|tricks?|reasons?|hacks?|mistakes?|secrets?)\b/i, label: '📋 Listicle', type: 'educational', description: 'List format (e.g., "10 Ways to...")' },
    { id: 'tutorial', regex: /\b(tutorial|guide|explained|breakdown)\b/i, label: '🎓 Tutorial', type: 'educational', description: 'In-depth tutorial or guide' },
    { id: 'beginner', regex: /\b(beginner|complete\s+guide|step.by.step)\b/i, label: '🆕 Beginner', type: 'educational', description: 'Beginner-friendly content' },
    
    // Comparison/Battle formats
    { id: 'versus', regex: /\bvs\.?\s*\b/i, label: '⚔️ Vs', type: 'comparison', description: 'Direct comparison (A vs B)' },
    { id: 'ranking', regex: /\b(better|best|worst)\s+(than|of)\b/i, label: '🏆 Ranking', type: 'comparison', description: 'Ranking or superlative comparison' },
    { id: 'review', regex: /\b(review|honest\s+(opinion|review)|verdict)\b/i, label: '⭐ Review', type: 'comparison', description: 'Product or content review' },
    
    // Story/Personal formats
    { id: 'story', regex: /\b(storytime|story\s+time|my\s+story)\b/i, label: '📖 Story', type: 'story', description: 'Personal storytelling' },
    { id: 'what-happened', regex: /\b(what\s+happened|here'?s?\s+what)\b/i, label: '🎬 What Happened', type: 'story', description: 'Reveal or update format' },
    { id: 'i-made', regex: /\b(i\s+made|i\s+built|i\s+created)\b/i, label: '🛠️ I Made', type: 'story', description: 'Maker/creator content' },
    
    // Curiosity/Hook formats
    { id: 'secret', regex: /\b(secret|hidden|unknown|nobody\s+(knows?|talks?))\b/i, label: '🔮 Secret', type: 'curiosity', description: 'Exclusive or hidden information' },
    { id: 'revealed', regex: /\b(truth|revealed|exposed|real\s+reason)\b/i, label: '💡 Revealed', type: 'curiosity', description: 'Revelation or exposure' },
    { id: 'warning', regex: /\b(you'?re\s+doing\s+it\s+wrong|you\s+need\s+to|stop\s+doing)\b/i, label: '⚠️ Warning', type: 'curiosity', description: 'Corrective or warning format' },
    
    // Reaction/Response formats
    { id: 'reaction', regex: /\b(react(ion|ing|s)?|watching|reacts?\s+to)\b/i, label: '😱 Reaction', type: 'reaction', description: 'Reaction or response content' },
    { id: 'roast', regex: /\b(roast(ing|ed)?|rating|judging)\b/i, label: '🔥 Roast', type: 'reaction', description: 'Roast or critique format' },
    
    // Results/Transformation formats
    { id: 'transform', regex: /\b(before\s*(and|&|n)?\s*after|transformation|results?)\b/i, label: '✨ Transform', type: 'results', description: 'Before/after or transformation' },
    { id: 'finally', regex: /\b(finally|at\s+last|it'?s?\s+here)\b/i, label: '🎉 Finally', type: 'results', description: 'Long-awaited reveal' },
    
    // News/Trending formats
    { id: 'news', regex: /\b(breaking|just\s+(in|happened)|news)\b/i, label: '📰 News', type: 'news', description: 'Breaking news or timely content' },
    { id: 'dated', regex: /\b20\d{2}\b/, label: '📅 Dated', type: 'news', description: 'Year reference for freshness' },
    
    // Urgency/FOMO formats  
    { id: 'urgency', regex: /\b(before\s+(it'?s?|they)\s*(too\s+late|gone|deleted)|hurry|limited)\b/i, label: '⏰ Urgency', type: 'urgency', description: 'Time-sensitive urgency' },
    { id: 'fomo', regex: /\b(don'?t\s+(miss|buy|watch)|must\s+(see|watch|know))\b/i, label: '🚨 FOMO', type: 'urgency', description: 'Fear of missing out' },
    
    // Additional patterns
    { id: 'question', regex: /\?$/, label: '❓ Question', type: 'engagement', description: 'Title ends with a question' },
    { id: 'number-hook', regex: /^\d+\s/i, label: '🔢 Number', type: 'engagement', description: 'Starts with a number' },
    { id: 'bracket', regex: /[\[\(].+[\]\)]/, label: '📦 Bracket', type: 'engagement', description: 'Contains bracketed context' },
    { id: 'emoji', regex: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u, label: '😊 Emoji', type: 'engagement', description: 'Uses emoji for visual appeal' },
    { id: 'all-caps', regex: /\b[A-Z]{3,}\b/, label: '📢 CAPS', type: 'engagement', description: 'Strategic ALL CAPS for emphasis' }
  ];
  
  viralPatternDefs.forEach(p => {
    if (p.regex.test(title)) {
      patterns.push({
        id: p.id,
        label: p.label,
        type: p.type,
        description: p.description
      });
    }
  });
  
  return patterns;
}

// Niche Gap Analysis - find patterns in trending NOT used by competitors
app.get('/api/niche-gaps', async (req, res) => {
  try {
    // Check if we have any tracked channels
    if (trackedChannels.length === 0) {
      return res.json({ 
        error: 'No channels tracked. Track some competitors first to analyze niche gaps.',
        gaps: [],
        competitorPatterns: {},
        trendingPatterns: {}
      });
    }
    
    // Collect all competitor titles (from stored videos)
    const competitorTitles = [];
    trackedChannels.forEach(channel => {
      if (channel.videos && channel.videos.length > 0) {
        channel.videos.forEach(video => {
          competitorTitles.push({
            title: video.title,
            channelTitle: channel.title,
            channelId: channel.id,
            videoId: video.id,
            views: video.viewCount || 0
          });
        });
      }
    });
    
    if (competitorTitles.length === 0) {
      return res.json({ 
        error: 'No competitor videos found. Refresh tracked channels to fetch their videos.',
        gaps: [],
        competitorPatterns: {},
        trendingPatterns: {}
      });
    }
    
    // Get trending videos (use cache if available)
    let trendingVideos = [];
    const regionCode = req.query.region || 'US';
    const cacheKey = `${regionCode}-`;
    
    if (cache.trending[cacheKey] && (Date.now() - cache.trending[cacheKey].timestamp) < CACHE_DURATION) {
      trendingVideos = cache.trending[cacheKey].data.videos || [];
    } else if (YOUTUBE_API_KEY) {
      // Fetch fresh trending if not cached
      try {
        const url = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&chart=mostPopular&regionCode=${regionCode}&maxResults=50&key=${YOUTUBE_API_KEY}`;
        trackQuota('videos.list');
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.items) {
          trendingVideos = data.items.map(item => ({
            id: item.id,
            title: item.snippet.title,
            channelTitle: item.snippet.channelTitle,
            viewCount: parseInt(item.statistics.viewCount) || 0
          }));
          
          // Cache it
          cache.trending[cacheKey] = {
            timestamp: Date.now(),
            data: { videos: trendingVideos, region: regionCode }
          };
        }
      } catch (e) {
        console.error('Failed to fetch trending for niche gaps:', e);
      }
    }
    
    if (trendingVideos.length === 0) {
      return res.json({ 
        error: 'Could not fetch trending videos. Check API key.',
        gaps: [],
        competitorPatterns: {},
        trendingPatterns: {}
      });
    }
    
    // Analyze patterns in competitor titles
    const competitorPatternCounts = {};
    const competitorPatternExamples = {};
    
    competitorTitles.forEach(video => {
      const patterns = detectTitlePatterns(video.title);
      patterns.forEach(p => {
        competitorPatternCounts[p.id] = (competitorPatternCounts[p.id] || 0) + 1;
        if (!competitorPatternExamples[p.id]) {
          competitorPatternExamples[p.id] = [];
        }
        if (competitorPatternExamples[p.id].length < 3) {
          competitorPatternExamples[p.id].push({
            title: video.title,
            channel: video.channelTitle,
            views: video.views
          });
        }
      });
    });
    
    // Analyze patterns in trending titles
    const trendingPatternCounts = {};
    const trendingPatternExamples = {};
    const trendingPatternViews = {};
    
    trendingVideos.forEach(video => {
      const patterns = detectTitlePatterns(video.title);
      patterns.forEach(p => {
        trendingPatternCounts[p.id] = (trendingPatternCounts[p.id] || 0) + 1;
        trendingPatternViews[p.id] = (trendingPatternViews[p.id] || 0) + video.viewCount;
        if (!trendingPatternExamples[p.id]) {
          trendingPatternExamples[p.id] = [];
        }
        if (trendingPatternExamples[p.id].length < 3) {
          trendingPatternExamples[p.id].push({
            title: video.title,
            channel: video.channelTitle,
            views: video.viewCount,
            videoId: video.id
          });
        }
      });
    });
    
    // Find pattern gaps: patterns common in trending but rare/absent in competitors
    const gaps = [];
    const allPatternIds = new Set([
      ...Object.keys(trendingPatternCounts),
      ...Object.keys(competitorPatternCounts)
    ]);
    
    // Get pattern metadata
    const viralPatternDefs = {
      'x-for-y-days': { label: '⏱️ X for Y Days', type: 'experiment', description: 'Personal challenge format', template: 'I Tried [TOPIC] for [TIME] - Here\'s What Happened' },
      'challenge': { label: '🧪 Challenge', type: 'experiment', description: 'Challenge or experiment content', template: 'The [ADJECTIVE] [TOPIC] Challenge' },
      'how-to': { label: '📚 How-To', type: 'educational', description: 'Tutorial starting with How to', template: 'How To [ACTION] in [TIME]' },
      'listicle': { label: '📋 Listicle', type: 'educational', description: 'List format with number', template: '[NUMBER] [TOPIC] Tips That Actually Work' },
      'tutorial': { label: '🎓 Tutorial', type: 'educational', description: 'In-depth guide', template: '[TOPIC] Tutorial for Beginners (Complete Guide)' },
      'beginner': { label: '🆕 Beginner', type: 'educational', description: 'Beginner-friendly content', template: 'Complete Beginner\'s Guide to [TOPIC]' },
      'versus': { label: '⚔️ Vs', type: 'comparison', description: 'Direct A vs B comparison', template: '[OPTION A] vs [OPTION B] - Which Is Better?' },
      'ranking': { label: '🏆 Ranking', type: 'comparison', description: 'Best/worst ranking', template: 'Best [TOPIC] of [YEAR]' },
      'review': { label: '⭐ Review', type: 'comparison', description: 'Product review', template: '[PRODUCT] Review - Honest Opinion After [TIME]' },
      'story': { label: '📖 Story', type: 'story', description: 'Personal storytelling', template: 'My [ADJECTIVE] [TOPIC] Story (Storytime)' },
      'what-happened': { label: '🎬 What Happened', type: 'story', description: 'Reveal format', template: 'What Happened When I [ACTION]' },
      'i-made': { label: '🛠️ I Made', type: 'story', description: 'Maker content', template: 'I Made a [THING] From Scratch' },
      'secret': { label: '🔮 Secret', type: 'curiosity', description: 'Hidden information', template: 'The Secret [TOPIC] Nobody Tells You About' },
      'revealed': { label: '💡 Revealed', type: 'curiosity', description: 'Revelation', template: 'The Truth About [TOPIC] Finally Revealed' },
      'warning': { label: '⚠️ Warning', type: 'curiosity', description: 'Corrective format', template: 'Stop Doing [THING] Wrong - Here\'s Why' },
      'reaction': { label: '😱 Reaction', type: 'reaction', description: 'Reaction content', template: '[NAME] Reacts to [THING] for the First Time' },
      'roast': { label: '🔥 Roast', type: 'reaction', description: 'Roast format', template: 'Rating [THING] - Honest Roast' },
      'transform': { label: '✨ Transform', type: 'results', description: 'Before/after', template: '[TIME] [TOPIC] Transformation - Before & After' },
      'finally': { label: '🎉 Finally', type: 'results', description: 'Long-awaited reveal', template: 'I Finally [ACHIEVEMENT] After [TIME]' },
      'news': { label: '📰 News', type: 'news', description: 'Timely news', template: 'BREAKING: [EVENT] Just Happened' },
      'dated': { label: '📅 Dated', type: 'news', description: 'Year reference', template: '[TOPIC] in [YEAR] - What\'s Changed' },
      'urgency': { label: '⏰ Urgency', type: 'urgency', description: 'Time-sensitive', template: 'Do This BEFORE It\'s Too Late' },
      'fomo': { label: '🚨 FOMO', type: 'urgency', description: 'Fear of missing out', template: 'Don\'t Miss: [EVENT/THING]' },
      'question': { label: '❓ Question', type: 'engagement', description: 'Question format', template: 'Is [TOPIC] Actually Worth It?' },
      'number-hook': { label: '🔢 Number', type: 'engagement', description: 'Number opener', template: '7 [THINGS] That Will [BENEFIT]' },
      'bracket': { label: '📦 Bracket', type: 'engagement', description: 'Bracketed context', template: '[TOPIC] [MAIN CONTENT] (Honest Review)' },
      'emoji': { label: '😊 Emoji', type: 'engagement', description: 'Visual emoji', template: '🔥 [EXCITING TOPIC] 🔥' },
      'all-caps': { label: '📢 CAPS', type: 'engagement', description: 'Strategic emphasis', template: 'This [TOPIC] is INSANE' }
    };
    
    allPatternIds.forEach(patternId => {
      const trendingCount = trendingPatternCounts[patternId] || 0;
      const competitorCount = competitorPatternCounts[patternId] || 0;
      const trendingPct = (trendingCount / trendingVideos.length) * 100;
      const competitorPct = (competitorCount / competitorTitles.length) * 100;
      
      // Gap = pattern is significantly more common in trending than in competitors
      const gapScore = trendingPct - competitorPct;
      
      // Only include if pattern appears in trending AND is underused by competitors
      if (trendingCount >= 2 && gapScore > 5) {
        const meta = viralPatternDefs[patternId] || { label: patternId, type: 'other', description: '', template: '' };
        gaps.push({
          patternId,
          label: meta.label,
          type: meta.type,
          description: meta.description,
          template: meta.template,
          trendingCount,
          trendingPct: Math.round(trendingPct),
          competitorCount,
          competitorPct: Math.round(competitorPct),
          gapScore: Math.round(gapScore),
          avgViews: trendingPatternViews[patternId] ? Math.round(trendingPatternViews[patternId] / trendingCount) : 0,
          trendingExamples: trendingPatternExamples[patternId] || [],
          opportunity: gapScore > 20 ? 'high' : gapScore > 10 ? 'medium' : 'low'
        });
      }
    });
    
    // Sort by gap score (biggest opportunities first)
    gaps.sort((a, b) => b.gapScore - a.gapScore);
    
    // Build summary stats
    const competitorPatternStats = {};
    Object.keys(competitorPatternCounts).forEach(id => {
      competitorPatternStats[id] = {
        count: competitorPatternCounts[id],
        pct: Math.round((competitorPatternCounts[id] / competitorTitles.length) * 100)
      };
    });
    
    const trendingPatternStats = {};
    Object.keys(trendingPatternCounts).forEach(id => {
      trendingPatternStats[id] = {
        count: trendingPatternCounts[id],
        pct: Math.round((trendingPatternCounts[id] / trendingVideos.length) * 100),
        avgViews: trendingPatternViews[id] ? Math.round(trendingPatternViews[id] / trendingPatternCounts[id]) : 0
      };
    });
    
    res.json({
      gaps,
      summary: {
        competitorTitlesAnalyzed: competitorTitles.length,
        trackedChannels: trackedChannels.length,
        trendingVideosAnalyzed: trendingVideos.length,
        gapsFound: gaps.length,
        highOpportunityGaps: gaps.filter(g => g.opportunity === 'high').length
      },
      competitorPatterns: competitorPatternStats,
      trendingPatterns: trendingPatternStats
    });
    
  } catch (error) {
    console.error('Niche gaps error:', error);
    res.status(500).json({ error: 'Failed to analyze niche gaps', gaps: [] });
  }
});

// ============================================
// REGIONAL PATTERN COMPARISON
// ============================================

// Analyze title patterns across multiple regions
app.get('/api/regional-comparison', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const regionsParam = req.query.regions || 'US,GB,IN,JP,BR';
    const regions = regionsParam.split(',').slice(0, 6); // Max 6 regions
    const categoryId = req.query.category || '';
    
    // Region metadata
    const regionNames = {
      'US': '🇺🇸 United States',
      'GB': '🇬🇧 United Kingdom',
      'IN': '🇮🇳 India',
      'JP': '🇯🇵 Japan',
      'BR': '🇧🇷 Brazil',
      'DE': '🇩🇪 Germany',
      'FR': '🇫🇷 France',
      'KR': '🇰🇷 South Korea',
      'MX': '🇲🇽 Mexico',
      'CA': '🇨🇦 Canada',
      'AU': '🇦🇺 Australia',
      'ES': '🇪🇸 Spain',
      'IT': '🇮🇹 Italy',
      'RU': '🇷🇺 Russia',
      'ID': '🇮🇩 Indonesia',
      'PH': '🇵🇭 Philippines',
      'NG': '🇳🇬 Nigeria',
      'SA': '🇸🇦 Saudi Arabia',
      'AE': '🇦🇪 UAE'
    };
    
    const results = {};
    const errors = [];
    
    // Fetch trending from each region (in parallel)
    await Promise.all(regions.map(async (region) => {
      try {
        const cacheKey = `${region}-${categoryId}`;
        const now = Date.now();
        
        // Check cache first
        if (cache.trending[cacheKey] && (now - cache.trending[cacheKey].timestamp) < CACHE_DURATION) {
          results[region] = cache.trending[cacheKey].data.videos;
          return;
        }
        
        let url = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&chart=mostPopular&regionCode=${region}&maxResults=50&key=${YOUTUBE_API_KEY}`;
        if (categoryId) {
          url += `&videoCategoryId=${categoryId}`;
        }
        
        trackQuota('videos.list');
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.error) {
          errors.push({ region, error: data.error.message });
          return;
        }
        
        const videos = data.items.map(item => ({
          id: item.id,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          viewCount: parseInt(item.statistics.viewCount) || 0
        }));
        
        // Cache it
        cache.trending[cacheKey] = {
          timestamp: now,
          data: { videos, region, category: categoryId }
        };
        
        results[region] = videos;
      } catch (e) {
        errors.push({ region, error: e.message });
      }
    }));
    
    // Analyze patterns for each region
    const analysis = {};
    const allPatterns = {};
    
    for (const [region, videos] of Object.entries(results)) {
      if (!videos || videos.length === 0) continue;
      
      const patterns = analyzeRegionalPatterns(videos);
      analysis[region] = {
        name: regionNames[region] || region,
        code: region,
        videoCount: videos.length,
        patterns,
        topTitles: videos.slice(0, 5).map(v => ({ title: v.title, views: v.viewCount }))
      };
      
      // Aggregate patterns for comparison
      for (const [pattern, value] of Object.entries(patterns)) {
        if (!allPatterns[pattern]) {
          allPatterns[pattern] = { regions: {}, min: 100, max: 0, avg: 0 };
        }
        allPatterns[pattern].regions[region] = value;
        if (value < allPatterns[pattern].min) allPatterns[pattern].min = value;
        if (value > allPatterns[pattern].max) allPatterns[pattern].max = value;
      }
    }
    
    // Calculate averages and find significant differences
    const insights = [];
    const regionCount = Object.keys(analysis).length;
    
    for (const [pattern, data] of Object.entries(allPatterns)) {
      const values = Object.values(data.regions);
      data.avg = values.reduce((a, b) => a + b, 0) / values.length;
      data.spread = data.max - data.min;
      
      // Find outliers (regions significantly different from average)
      if (data.spread > 15) { // 15% spread is significant
        const highest = Object.entries(data.regions).sort((a, b) => b[1] - a[1])[0];
        const lowest = Object.entries(data.regions).sort((a, b) => a[1] - b[1])[0];
        
        insights.push({
          pattern,
          type: 'regional_difference',
          message: `${patternLabel(pattern)}: ${regionNames[highest[0]] || highest[0]} leads at ${highest[1]}%, while ${regionNames[lowest[0]] || lowest[0]} uses only ${lowest[1]}%`,
          highRegion: highest[0],
          highValue: highest[1],
          lowRegion: lowest[0],
          lowValue: lowest[1],
          spread: data.spread
        });
      }
    }
    
    // Sort insights by spread (most significant first)
    insights.sort((a, b) => b.spread - a.spread);
    
    // Find unique regional characteristics
    const uniqueFinds = [];
    for (const [region, data] of Object.entries(analysis)) {
      const uniquePatterns = [];
      for (const [pattern, value] of Object.entries(data.patterns)) {
        const avg = allPatterns[pattern]?.avg || 0;
        const diff = value - avg;
        if (Math.abs(diff) > 10) {
          uniquePatterns.push({
            pattern,
            value,
            diff,
            direction: diff > 0 ? 'more' : 'less'
          });
        }
      }
      if (uniquePatterns.length > 0) {
        uniqueFinds.push({
          region,
          regionName: regionNames[region] || region,
          traits: uniquePatterns.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 3)
        });
      }
    }
    
    res.json({
      regions: analysis,
      patterns: allPatterns,
      insights: insights.slice(0, 10),
      uniqueFinds,
      category: categoryId,
      fetchedAt: new Date().toISOString(),
      errors: errors.length > 0 ? errors : undefined
    });
    
  } catch (error) {
    console.error('Regional comparison error:', error);
    res.status(500).json({ error: 'Failed to fetch regional comparison' });
  }
});

// Helper: Analyze patterns for a set of videos
function analyzeRegionalPatterns(videos) {
  const titles = videos.map(v => v.title);
  const total = titles.length;
  
  if (total === 0) return {};
  
  let questions = 0;
  let numbers = 0;
  let emojis = 0;
  let howTo = 0;
  let listicle = 0;
  let caps = 0;
  let brackets = 0;
  let colons = 0;
  let stories = 0;
  let challenges = 0;
  let totalLength = 0;
  let urgency = 0;
  let secrets = 0;
  
  for (const title of titles) {
    const lower = title.toLowerCase();
    totalLength += title.length;
    
    if (/\?/.test(title)) questions++;
    if (/\d/.test(title)) numbers++;
    if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) emojis++;
    if (/^how\s+to\b/i.test(title) || /\bhow\s+to\b/i.test(title)) howTo++;
    if (/^\d+\s|^top\s+\d+|\d+\s*(things|ways|tips|reasons|secrets|mistakes|hacks|ideas|facts|steps)/i.test(title)) listicle++;
    if (/[A-Z]{3,}/.test(title)) caps++;
    if (/[\[\(].*[\]\)]/.test(title)) brackets++;
    if (/:/.test(title)) colons++;
    if (/^(i\s+(tried|spent|tested|bought|made|built|quit|started)|my\s|we\s+(tried|spent))/i.test(title)) stories++;
    if (/challenge|vs\.?|versus|\bvs\b/i.test(title)) challenges++;
    if (/now|today|breaking|just|finally|urgent|last\s*chance|don't\s*miss|hurry/i.test(title)) urgency++;
    if (/secret|hidden|truth|revealed|nobody|no\s*one|they\s*don't/i.test(title)) secrets++;
  }
  
  return {
    questions: Math.round((questions / total) * 100),
    numbers: Math.round((numbers / total) * 100),
    emojis: Math.round((emojis / total) * 100),
    howTo: Math.round((howTo / total) * 100),
    listicle: Math.round((listicle / total) * 100),
    caps: Math.round((caps / total) * 100),
    brackets: Math.round((brackets / total) * 100),
    colons: Math.round((colons / total) * 100),
    stories: Math.round((stories / total) * 100),
    challenges: Math.round((challenges / total) * 100),
    urgency: Math.round((urgency / total) * 100),
    secrets: Math.round((secrets / total) * 100),
    avgLength: Math.round(totalLength / total)
  };
}

// Helper: Get human-readable pattern label
function patternLabel(pattern) {
  const labels = {
    questions: '❓ Questions',
    numbers: '🔢 Numbers',
    emojis: '😀 Emojis',
    howTo: '📚 How-To',
    listicle: '📋 Listicles',
    caps: '🔠 ALL CAPS',
    brackets: '【】 Brackets',
    colons: ': Colons',
    stories: '📖 Personal Stories',
    challenges: '🎯 Challenges/Vs',
    urgency: '⚡ Urgency Words',
    secrets: '🔮 Secrets/Revealed',
    avgLength: '📏 Avg Length'
  };
  return labels[pattern] || pattern;
}

// ============================================
// CATEGORY PATTERN COMPARISON
// ============================================

// YouTube category metadata
const categoryMeta = {
  '1': { name: 'Film & Animation', emoji: '🎬', color: '#e74c3c' },
  '2': { name: 'Autos & Vehicles', emoji: '🚗', color: '#e67e22' },
  '10': { name: 'Music', emoji: '🎵', color: '#9b59b6' },
  '15': { name: 'Pets & Animals', emoji: '🐾', color: '#f39c12' },
  '17': { name: 'Sports', emoji: '⚽', color: '#27ae60' },
  '19': { name: 'Travel & Events', emoji: '✈️', color: '#3498db' },
  '20': { name: 'Gaming', emoji: '🎮', color: '#e74c3c' },
  '22': { name: 'People & Blogs', emoji: '👤', color: '#1abc9c' },
  '23': { name: 'Comedy', emoji: '😂', color: '#f1c40f' },
  '24': { name: 'Entertainment', emoji: '🎭', color: '#e91e63' },
  '25': { name: 'News & Politics', emoji: '📰', color: '#607d8b' },
  '26': { name: 'Howto & Style', emoji: '💅', color: '#ff69b4' },
  '27': { name: 'Education', emoji: '📚', color: '#2196f3' },
  '28': { name: 'Science & Tech', emoji: '🔬', color: '#00bcd4' },
  '29': { name: 'Nonprofits & Activism', emoji: '💚', color: '#4caf50' }
};

app.get('/api/category-comparison', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const categoriesParam = req.query.categories || '20,27,28,24'; // Default: Gaming, Education, Science & Tech, Entertainment
    const categories = categoriesParam.split(',').slice(0, 5); // Max 5 categories
    const region = req.query.region || 'US';
    
    const results = {};
    const errors = [];
    
    // Fetch trending from each category (in parallel)
    await Promise.all(categories.map(async (categoryId) => {
      try {
        const cacheKey = `${region}-${categoryId}`;
        const now = Date.now();
        
        // Check cache first
        if (cache.trending[cacheKey] && (now - cache.trending[cacheKey].timestamp) < CACHE_DURATION) {
          results[categoryId] = cache.trending[cacheKey].data.videos;
          return;
        }
        
        const url = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&chart=mostPopular&regionCode=${region}&videoCategoryId=${categoryId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
        
        trackQuota('videos.list');
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.error) {
          errors.push({ category: categoryId, error: data.error.message });
          return;
        }
        
        const videos = (data.items || []).map(item => ({
          id: item.id,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          viewCount: parseInt(item.statistics.viewCount) || 0
        }));
        
        // Cache it
        cache.trending[cacheKey] = {
          timestamp: now,
          data: { videos, region, category: categoryId }
        };
        
        results[categoryId] = videos;
      } catch (e) {
        errors.push({ category: categoryId, error: e.message });
      }
    }));
    
    // Analyze patterns for each category
    const analysis = {};
    const allPatterns = {};
    
    for (const [categoryId, videos] of Object.entries(results)) {
      if (!videos || videos.length === 0) continue;
      
      const meta = categoryMeta[categoryId] || { name: `Category ${categoryId}`, emoji: '📁', color: '#666' };
      const patterns = analyzeRegionalPatterns(videos); // Reuse the same pattern analysis
      
      analysis[categoryId] = {
        id: categoryId,
        name: meta.name,
        emoji: meta.emoji,
        color: meta.color,
        videoCount: videos.length,
        patterns,
        topTitles: videos.slice(0, 5).map(v => ({ 
          title: v.title, 
          views: v.viewCount,
          channel: v.channelTitle
        }))
      };
      
      // Aggregate patterns for comparison
      for (const [pattern, value] of Object.entries(patterns)) {
        if (!allPatterns[pattern]) {
          allPatterns[pattern] = { categories: {}, min: 100, max: 0, avg: 0 };
        }
        allPatterns[pattern].categories[categoryId] = value;
        if (value < allPatterns[pattern].min) allPatterns[pattern].min = value;
        if (value > allPatterns[pattern].max) allPatterns[pattern].max = value;
      }
    }
    
    // Calculate averages and find significant differences
    const insights = [];
    
    for (const [pattern, data] of Object.entries(allPatterns)) {
      const values = Object.values(data.categories);
      data.avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
      data.spread = data.max - data.min;
      
      // Find outliers (categories significantly different from average)
      if (data.spread > 15) { // 15% spread is significant
        const entries = Object.entries(data.categories);
        const highest = entries.sort((a, b) => b[1] - a[1])[0];
        const lowest = entries.sort((a, b) => a[1] - b[1])[0];
        
        const highMeta = categoryMeta[highest[0]] || { name: highest[0], emoji: '📁' };
        const lowMeta = categoryMeta[lowest[0]] || { name: lowest[0], emoji: '📁' };
        
        insights.push({
          pattern,
          type: 'category_difference',
          message: `${patternLabel(pattern)}: ${highMeta.emoji} ${highMeta.name} leads at ${highest[1]}%, while ${lowMeta.emoji} ${lowMeta.name} uses only ${lowest[1]}%`,
          highCategory: highest[0],
          highValue: highest[1],
          lowCategory: lowest[0],
          lowValue: lowest[1],
          spread: data.spread
        });
      }
    }
    
    // Sort insights by spread (most significant first)
    insights.sort((a, b) => b.spread - a.spread);
    
    // Find unique category characteristics
    const uniqueFinds = [];
    for (const [categoryId, data] of Object.entries(analysis)) {
      const uniquePatterns = [];
      for (const [pattern, value] of Object.entries(data.patterns)) {
        const avg = allPatterns[pattern]?.avg || 0;
        const diff = value - avg;
        if (Math.abs(diff) > 10) {
          uniquePatterns.push({
            pattern,
            label: patternLabel(pattern),
            value,
            diff: Math.round(diff),
            direction: diff > 0 ? 'more' : 'less'
          });
        }
      }
      if (uniquePatterns.length > 0) {
        const meta = categoryMeta[categoryId] || { name: categoryId, emoji: '📁' };
        uniqueFinds.push({
          categoryId,
          categoryName: meta.name,
          categoryEmoji: meta.emoji,
          traits: uniquePatterns.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 3)
        });
      }
    }
    
    // Generate strategic recommendations
    const recommendations = [];
    if (insights.length > 0) {
      const topInsight = insights[0];
      const highMeta = categoryMeta[topInsight.highCategory] || { name: topInsight.highCategory };
      recommendations.push({
        icon: '💡',
        text: `Borrow from ${highMeta.name}: they excel at ${patternLabel(topInsight.pattern).split(' ')[1]} (${topInsight.highValue}% vs ${Math.round(allPatterns[topInsight.pattern].avg)}% avg)`
      });
    }
    
    // Find underutilized patterns
    const avgPatterns = Object.entries(allPatterns)
      .filter(([p]) => p !== 'avgLength')
      .map(([pattern, data]) => ({ pattern, avg: data.avg }))
      .sort((a, b) => a.avg - b.avg);
    
    if (avgPatterns.length > 0 && avgPatterns[0].avg < 20) {
      recommendations.push({
        icon: '🎯',
        text: `${patternLabel(avgPatterns[0].pattern)} is underused across all categories (${avgPatterns[0].avg}%) — opportunity to stand out!`
      });
    }
    
    res.json({
      categories: analysis,
      patterns: allPatterns,
      insights: insights.slice(0, 8),
      uniqueFinds,
      recommendations,
      region,
      availableCategories: categoryMeta,
      fetchedAt: new Date().toISOString(),
      errors: errors.length > 0 ? errors : undefined
    });
    
  } catch (error) {
    console.error('Category comparison error:', error);
    res.status(500).json({ error: 'Failed to fetch category comparison' });
  }
});

// Track a channel
app.post('/api/channels/track', express.json(), async (req, res) => {
  try {
    const { channelId } = req.body;
    
    if (!channelId) {
      return res.status(400).json({ error: 'channelId is required' });
    }

    // Check if already tracked
    if (trackedChannels.some(c => c.id === channelId)) {
      return res.status(400).json({ error: 'Channel already tracked' });
    }

    // Get channel details
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const url = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    trackQuota('channels.list');
    const response = await fetch(url);
    const data = await response.json();

    if (data.error || !data.items || data.items.length === 0) {
      return res.status(400).json({ error: 'Channel not found' });
    }

    const channel = data.items[0];
    const tracked = {
      id: channelId,
      title: channel.snippet.title,
      thumbnail: channel.snippet.thumbnails.default?.url || '',
      subscriberCount: parseInt(channel.statistics.subscriberCount) || 0,
      videoCount: parseInt(channel.statistics.videoCount) || 0,
      addedAt: new Date().toISOString(),
      lastChecked: null,
      videos: []
    };

    trackedChannels.push(tracked);
    saveTrackedChannels();

    res.json({ success: true, channel: tracked });
  } catch (error) {
    console.error('Track channel error:', error);
    res.status(500).json({ error: 'Failed to track channel' });
  }
});

// Untrack a channel
app.delete('/api/channels/track/:channelId', (req, res) => {
  const { channelId } = req.params;
  const index = trackedChannels.findIndex(c => c.id === channelId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Channel not tracked' });
  }

  trackedChannels.splice(index, 1);
  saveTrackedChannels();
  
  res.json({ success: true });
});

// Get recent videos from a channel
app.get('/api/channels/:channelId/videos', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const { channelId } = req.params;
    const maxResults = Math.min(parseInt(req.query.limit) || 15, 50);

    // Get channel's uploads playlist
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    trackQuota('channels.list');
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();

    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

    // Get videos from uploads playlist
    const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`;
    trackQuota('playlistItems.list');
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();

    if (videosData.error) {
      return res.status(400).json({ error: videosData.error.message });
    }

    // Get video statistics
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videos.list');
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();

    const statsMap = {};
    (statsData.items || []).forEach(v => {
      statsMap[v.id] = v.statistics;
    });

    const videos = videosData.items.map(item => {
      const videoId = item.snippet.resourceId.videoId;
      const stats = statsMap[videoId] || {};
      return {
        id: videoId,
        title: item.snippet.title,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
        viewCount: parseInt(stats.viewCount) || 0,
        likeCount: parseInt(stats.likeCount) || 0,
        commentCount: parseInt(stats.commentCount) || 0
      };
    });

    // Update tracked channel's videos and detect title changes
    const trackedIndex = trackedChannels.findIndex(c => c.id === channelId);
    if (trackedIndex !== -1) {
      const oldVideos = trackedChannels[trackedIndex].videos || [];
      const titleChanges = [];
      
      // Detect title changes (A/B testing) with enhanced tracking
      videos.forEach(newV => {
        const oldV = oldVideos.find(o => o.id === newV.id);
        if (oldV && oldV.title !== newV.title) {
          const analysis = analyzeAbTestChange(oldV.title, newV.title);
          titleChanges.push({
            videoId: newV.id,
            oldTitle: oldV.title,
            newTitle: newV.title,
            detectedAt: new Date().toISOString(),
            viewsAtChange: newV.viewCount,
            likesAtChange: newV.likeCount,
            currentViews: newV.viewCount,
            currentLikes: newV.likeCount,
            publishedAt: newV.publishedAt,
            status: 'active',
            analysis: analysis
          });
        }
      });

      // Store title change history (max 20)
      if (titleChanges.length > 0) {
        trackedChannels[trackedIndex].titleChanges = [
          ...titleChanges,
          ...(trackedChannels[trackedIndex].titleChanges || [])
        ].slice(0, 20);
      }

      trackedChannels[trackedIndex].lastChecked = new Date().toISOString();
      trackedChannels[trackedIndex].videos = videos.slice(0, 5);
      saveTrackedChannels();
    }

    res.json({ videos, channelId });
  } catch (error) {
    console.error('Channel videos error:', error);
    res.status(500).json({ error: 'Failed to fetch channel videos' });
  }
});

// ============================================
// COMPETITOR SCORE TIMELINE
// ============================================

app.get('/api/channels/:channelId/score-timeline', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const { channelId } = req.params;
    const maxResults = Math.min(parseInt(req.query.limit) || 25, 50);

    // Get channel info
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    trackQuota('channels.list');
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();

    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const channelInfo = channelData.items[0];
    const uploadsPlaylistId = channelInfo.contentDetails.relatedPlaylists.uploads;

    // Get videos from uploads playlist
    const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`;
    trackQuota('playlistItems.list');
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();

    if (videosData.error) {
      return res.status(400).json({ error: videosData.error.message });
    }

    // Get video statistics
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videos.list');
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();

    const statsMap = {};
    (statsData.items || []).forEach(v => {
      statsMap[v.id] = v.statistics;
    });

    // Score each title and build timeline
    const timeline = videosData.items.map(item => {
      const videoId = item.snippet.resourceId.videoId;
      const stats = statsMap[videoId] || {};
      const title = item.snippet.title;
      const scoreResult = scoreTitle(title);
      
      return {
        id: videoId,
        title: title,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
        viewCount: parseInt(stats.viewCount) || 0,
        likeCount: parseInt(stats.likeCount) || 0,
        commentCount: parseInt(stats.commentCount) || 0,
        score: scoreResult.score,
        grade: scoreResult.grade,
        patterns: detectTitlePatterns(title)
      };
    }).sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt)); // Chronological order

    // Calculate statistics
    const scores = timeline.map(v => v.score);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const bestVideo = timeline.reduce((best, v) => v.score > (best?.score || 0) ? v : best, null);
    const worstVideo = timeline.reduce((worst, v) => v.score < (worst?.score || 100) ? v : worst, null);
    
    // Calculate trend (comparing first half vs second half)
    const midPoint = Math.floor(timeline.length / 2);
    const firstHalf = scores.slice(0, midPoint);
    const secondHalf = scores.slice(midPoint);
    const firstHalfAvg = firstHalf.length > 0 ? firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length : 0;
    const secondHalfAvg = secondHalf.length > 0 ? secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length : 0;
    const trendDelta = secondHalfAvg - firstHalfAvg;
    
    let trend = 'stable';
    if (trendDelta > 5) trend = 'improving';
    else if (trendDelta < -5) trend = 'declining';

    // Find high performers (80+) and exceptional (90+)
    const highPerformers = timeline.filter(v => v.score >= 80);
    const exceptional = timeline.filter(v => v.score >= 90);

    // Pattern analysis - what patterns correlate with high scores
    const patternCorrelation = {};
    timeline.forEach(v => {
      v.patterns.forEach(p => {
        if (!patternCorrelation[p]) {
          patternCorrelation[p] = { count: 0, totalScore: 0 };
        }
        patternCorrelation[p].count++;
        patternCorrelation[p].totalScore += v.score;
      });
    });

    const patternInsights = Object.entries(patternCorrelation)
      .map(([pattern, data]) => ({
        pattern,
        count: data.count,
        avgScore: Math.round(data.totalScore / data.count),
        frequency: Math.round((data.count / timeline.length) * 100)
      }))
      .sort((a, b) => b.avgScore - a.avgScore);

    // Get top 3 best-scoring titles for learning
    const topTitles = [...timeline].sort((a, b) => b.score - a.score).slice(0, 3);

    res.json({
      channelId,
      channelTitle: channelInfo.snippet.title,
      channelThumbnail: channelInfo.snippet.thumbnails.default?.url,
      timeline,
      stats: {
        totalVideos: timeline.length,
        avgScore,
        bestScore: bestVideo?.score || 0,
        worstScore: worstVideo?.score || 0,
        trend,
        trendDelta: Math.round(trendDelta),
        highPerformers: highPerformers.length,
        exceptional: exceptional.length
      },
      bestVideo,
      worstVideo,
      patternInsights: patternInsights.slice(0, 10),
      topTitles
    });
  } catch (error) {
    console.error('Score timeline error:', error);
    res.status(500).json({ error: 'Failed to fetch score timeline' });
  }
});

// Helper function to detect title patterns
function detectTitlePatterns(title) {
  const patterns = [];
  const lower = title.toLowerCase();
  
  if (/\d/.test(title)) patterns.push('Numbers');
  if (title.includes('?')) patterns.push('Question');
  if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) patterns.push('Emoji');
  if (/^how\s(to|i)/i.test(title)) patterns.push('How-To');
  if (/[\[\(].*[\]\)]/.test(title)) patterns.push('Brackets');
  if (/\b[A-Z]{2,}\b/.test(title)) patterns.push('CAPS');
  if (/^\d+\s|top\s?\d+/i.test(title)) patterns.push('Listicle');
  if (/:|\|/.test(title)) patterns.push('Colon');
  if (/vs\.?|versus/i.test(title)) patterns.push('Vs');
  if (/secret|reveal|truth|hidden/i.test(title)) patterns.push('Secret');
  if (/challenge|tried|attempt/i.test(title)) patterns.push('Challenge');
  if (/review|rating|honest/i.test(title)) patterns.push('Review');
  if (/tutorial|guide|explained/i.test(title)) patterns.push('Tutorial');
  if (/^why\s|^what\s/i.test(title)) patterns.push('Why/What');
  if (/20\d{2}/.test(title)) patterns.push('Year');
  if (/finally|at last/i.test(title)) patterns.push('Finally');
  if (/warning|danger|don't/i.test(title)) patterns.push('Warning');
  if (/story|happened|experience/i.test(title)) patterns.push('Story');
  
  return patterns;
}

// ============================================
// COMPETITOR COMPARISON MATRIX
// ============================================

app.post('/api/channels/compare', express.json(), async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const { channelIds } = req.body;
    
    if (!channelIds || !Array.isArray(channelIds) || channelIds.length < 2) {
      return res.status(400).json({ error: 'At least 2 channel IDs required' });
    }
    
    if (channelIds.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 channels can be compared at once' });
    }

    const results = [];
    
    for (const channelId of channelIds) {
      try {
        // Get channel info from tracked channels cache first
        const tracked = trackedChannels.find(c => c.id === channelId);
        
        // Fetch recent videos from channel
        const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
        trackQuota('channels.list');
        const channelRes = await fetch(channelUrl);
        const channelData = await channelRes.json();

        if (!channelData.items || channelData.items.length === 0) {
          results.push({ channelId, error: 'Channel not found' });
          continue;
        }

        const channelInfo = channelData.items[0];
        const uploadsPlaylistId = channelInfo.contentDetails.relatedPlaylists.uploads;

        // Get last 15 videos
        const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=15&key=${YOUTUBE_API_KEY}`;
        trackQuota('playlistItems.list');
        const videosRes = await fetch(videosUrl);
        const videosData = await videosRes.json();

        if (videosData.error || !videosData.items) {
          results.push({ channelId, error: 'Failed to fetch videos' });
          continue;
        }

        // Get video statistics
        const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
        const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        trackQuota('videos.list');
        const statsRes = await fetch(statsUrl);
        const statsData = await statsRes.json();

        const statsMap = {};
        (statsData.items || []).forEach(v => {
          statsMap[v.id] = v.statistics;
        });

        // Build videos array with stats
        const videos = videosData.items.map(item => {
          const videoId = item.snippet.resourceId.videoId;
          const stats = statsMap[videoId] || {};
          return {
            id: videoId,
            title: item.snippet.title,
            publishedAt: item.snippet.publishedAt,
            viewCount: parseInt(stats.viewCount) || 0,
            likeCount: parseInt(stats.likeCount) || 0
          };
        });

        // Analyze patterns
        const titles = videos.map(v => v.title);
        const totalTitles = titles.length;
        
        // Pattern detection
        let emojiCount = 0, numberCount = 0, questionCount = 0, howToCount = 0;
        let bracketsCount = 0, capsCount = 0, listicleCount = 0, colonCount = 0;
        let totalLength = 0, totalScore = 0;
        const patternCounts = {};
        
        titles.forEach(title => {
          totalLength += title.length;
          
          // Score the title
          const scoreData = scoreTitleInternal(title);
          totalScore += scoreData.score;
          
          // Pattern detection
          if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) emojiCount++;
          if (/\d/.test(title)) numberCount++;
          if (/\?/.test(title)) questionCount++;
          if (/how\s+to/i.test(title)) howToCount++;
          if (/[\[\(].*[\]\)]/.test(title)) bracketsCount++;
          if (/[A-Z]{3,}/.test(title)) capsCount++;
          if (/^\d+\s+(things?|ways?|tips?|tricks?|reasons?|steps?|signs?|facts?|mistakes?|hacks?|secrets?|ideas?|methods?)/i.test(title)) listicleCount++;
          if (/:/.test(title)) colonCount++;
          
          // Named patterns
          const patterns = detectTitlePatterns(title);
          patterns.forEach(p => {
            patternCounts[p] = (patternCounts[p] || 0) + 1;
          });
        });

        // Find best performing video
        const bestVideo = videos.reduce((best, v) => (!best || v.viewCount > best.viewCount) ? v : best, null);
        
        // Calculate posting frequency (videos per week based on date range)
        let postsPerWeek = 0;
        if (videos.length >= 2) {
          const newest = new Date(videos[0].publishedAt);
          const oldest = new Date(videos[videos.length - 1].publishedAt);
          const daySpan = Math.max(1, (newest - oldest) / (1000 * 60 * 60 * 24));
          postsPerWeek = Math.round((videos.length / daySpan) * 7 * 10) / 10;
        }

        // Top patterns (sorted by frequency)
        const topPatterns = Object.entries(patternCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([pattern, count]) => ({ pattern, count, pct: Math.round(count / totalTitles * 100) }));

        // Build result
        results.push({
          channelId,
          name: channelInfo.snippet.title,
          thumbnail: channelInfo.snippet.thumbnails.default?.url || channelInfo.snippet.thumbnails.medium?.url,
          subscriberCount: tracked?.subscriberCount || null,
          videosAnalyzed: totalTitles,
          patterns: {
            avgLength: Math.round(totalLength / totalTitles),
            avgScore: Math.round(totalScore / totalTitles),
            emoji: Math.round(emojiCount / totalTitles * 100),
            numbers: Math.round(numberCount / totalTitles * 100),
            questions: Math.round(questionCount / totalTitles * 100),
            howTo: Math.round(howToCount / totalTitles * 100),
            brackets: Math.round(bracketsCount / totalTitles * 100),
            caps: Math.round(capsCount / totalTitles * 100),
            listicle: Math.round(listicleCount / totalTitles * 100),
            colons: Math.round(colonCount / totalTitles * 100)
          },
          topPatterns,
          postsPerWeek,
          lastPosted: videos[0]?.publishedAt || null,
          bestVideo: bestVideo ? {
            title: bestVideo.title,
            views: bestVideo.viewCount,
            id: bestVideo.id
          } : null,
          totalViews: videos.reduce((sum, v) => sum + v.viewCount, 0),
          avgViews: Math.round(videos.reduce((sum, v) => sum + v.viewCount, 0) / totalTitles)
        });

      } catch (channelError) {
        console.error(`Error analyzing channel ${channelId}:`, channelError);
        results.push({ channelId, error: 'Failed to analyze channel' });
      }
    }

    // Determine leaders for each metric
    const leaders = {};
    const metrics = ['avgLength', 'avgScore', 'emoji', 'numbers', 'questions', 'howTo', 'brackets', 'caps', 'listicle', 'postsPerWeek', 'avgViews'];
    
    metrics.forEach(metric => {
      let maxVal = -1;
      let leaderId = null;
      results.forEach(r => {
        if (r.error) return;
        const val = metric === 'postsPerWeek' || metric === 'avgViews' ? r[metric] : r.patterns?.[metric];
        if (val !== undefined && val > maxVal) {
          maxVal = val;
          leaderId = r.channelId;
        }
      });
      if (leaderId && maxVal > 0) {
        leaders[metric] = leaderId;
      }
    });

    res.json({ 
      channels: results,
      leaders,
      comparedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Channel comparison error:', error);
    res.status(500).json({ error: 'Failed to compare channels' });
  }
});

// Helper: Detect named patterns in a title
function detectTitlePatterns(title) {
  const patterns = [];
  const t = title.toLowerCase();
  
  if (/how\s+to/i.test(title)) patterns.push('How-To');
  if (/^\d+\s+(things?|ways?|tips?|tricks?|reasons?|steps?|signs?|facts?|mistakes?|hacks?|secrets?|ideas?|methods?)/i.test(title)) patterns.push('Listicle');
  if (/\?$/.test(title)) patterns.push('Question');
  if (/\bvs\.?\b|\bversus\b/i.test(title)) patterns.push('Vs');
  if (/\bchallenge\b/i.test(title)) patterns.push('Challenge');
  if (/\breview\b/i.test(title)) patterns.push('Review');
  if (/\btutorial\b/i.test(title)) patterns.push('Tutorial');
  if (/\bsecret\b|\brevealed?\b|\bexposed?\b/i.test(title)) patterns.push('Secret');
  if (/\breaction\b/i.test(title)) patterns.push('Reaction');
  if (/\bstory\b|\bstorytime\b/i.test(title)) patterns.push('Story');
  if (/\bwarning\b|\bdon\'?t\b/i.test(title)) patterns.push('Warning');
  if (/\bfinally\b/i.test(title)) patterns.push('Finally');
  if (/\bnew\b|\bjust\s+dropped\b|\bbreaking\b/i.test(title)) patterns.push('News');
  if (/20\d{2}|this\s+year/i.test(title)) patterns.push('Dated');
  if (/\bhurry\b|\blimited\b|\blast\s+chance\b|\bnow\b|\btoday\b/i.test(title)) patterns.push('Urgency');
  if (/\bi\s+(tried|tested|bought|made|spent|went)/i.test(title)) patterns.push('Personal');
  
  return patterns;
}

// ============================================
// VIDEO TRANSCRIPT TITLE GENERATOR
// ============================================

// Extract video ID from various YouTube URL formats
function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/  // Just the ID
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Fetch transcript from YouTube
async function fetchTranscript(videoId) {
  try {
    // First, get the video page to find caption tracks
    const videoPageUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const response = await fetch(videoPageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch video page');
    }
    
    const html = await response.text();
    
    // Extract captions data from the page
    const captionMatch = html.match(/"captions":\s*({[^}]+playerCaptionsTracklistRenderer[^}]+})/);
    if (!captionMatch) {
      // Try alternative pattern
      const altMatch = html.match(/playerCaptionsTracklistRenderer":\s*({[\s\S]*?"captionTracks":\s*\[[\s\S]*?\])/);
      if (!altMatch) {
        throw new Error('No captions available for this video');
      }
    }
    
    // Find the caption URL in the page source
    const captionUrlMatch = html.match(/"baseUrl":"(https:\/\/www\.youtube\.com\/api\/timedtext[^"]+)"/);
    if (!captionUrlMatch) {
      throw new Error('Could not find caption URL');
    }
    
    // Decode the URL
    let captionUrl = captionUrlMatch[1].replace(/\\u0026/g, '&');
    
    // Fetch the captions
    const captionResponse = await fetch(captionUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (!captionResponse.ok) {
      throw new Error('Failed to fetch captions');
    }
    
    const captionText = await captionResponse.text();
    
    // Parse XML captions
    const textMatches = captionText.matchAll(/<text[^>]*>([^<]*)<\/text>/g);
    const segments = [];
    
    for (const match of textMatches) {
      const text = match[1]
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n/g, ' ')
        .trim();
      
      if (text) {
        segments.push(text);
      }
    }
    
    return segments.join(' ');
  } catch (error) {
    console.error('Transcript fetch error:', error.message);
    throw error;
  }
}

// Analyze transcript content for themes and key moments
function analyzeTranscriptContent(transcript) {
  const words = transcript.toLowerCase().split(/\s+/);
  const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 10);
  
  // Frequency analysis (excluding stop words)
  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with',
    'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
    'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where',
    'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or',
    'because', 'until', 'while', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it',
    'we', 'they', 'what', 'which', 'who', 'whom', 'its', 'his', 'her', 'their', 'our', 'your',
    'my', 'me', 'him', 'us', 'them', 'get', 'got', 'going', 'go', 'like', 'know', 'think', 'thing',
    'things', 'really', 'actually', 'basically', 'literally', 'um', 'uh', 'yeah', 'okay', 'right']);
  
  const wordFreq = {};
  const meaningfulWords = words.filter(w => w.length > 3 && !stopWords.has(w) && /^[a-z]+$/.test(w));
  
  for (const word of meaningfulWords) {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  }
  
  // Get top keywords
  const topKeywords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word, count]) => ({ word, count }));
  
  // Extract potential topics/themes
  const topicIndicators = {
    howTo: ['how', 'tutorial', 'guide', 'step', 'learn', 'teach', 'tips', 'tricks', 'hack', 'method'],
    story: ['story', 'happened', 'experience', 'journey', 'adventure', 'time', 'day', 'week', 'month', 'year'],
    review: ['review', 'best', 'worst', 'rating', 'recommend', 'pros', 'cons', 'compare', 'versus', 'vs'],
    list: ['first', 'second', 'third', 'number', 'top', 'list', 'reasons', 'ways', 'things'],
    reaction: ['react', 'reaction', 'watching', 'reacting', 'response', 'thoughts'],
    challenge: ['challenge', 'tried', 'attempt', 'test', 'experiment', 'hours', 'days'],
    news: ['news', 'breaking', 'update', 'announced', 'released', 'new', 'latest'],
    personal: ['my', 'life', 'personal', 'honest', 'truth', 'real', 'confession']
  };
  
  const detectedTopics = [];
  const lowerTranscript = transcript.toLowerCase();
  
  for (const [topic, indicators] of Object.entries(topicIndicators)) {
    const matches = indicators.filter(ind => lowerTranscript.includes(ind));
    if (matches.length >= 2) {
      detectedTopics.push({ topic, confidence: Math.min(matches.length / 3, 1), indicators: matches });
    }
  }
  
  // Find potential hooks (interesting phrases)
  const hookPatterns = [
    /(?:the\s+)?(?:secret|truth|reason|problem|answer|solution|key|trick|hack)\s+(?:is|to|about|behind|for)/gi,
    /(?:why|how|what)\s+(?:you|we|i|they)\s+(?:should|need|must|can|could)/gi,
    /(?:never|always|everything|nothing)\s+(?:do|did|does|have|has|will)/gi,
    /(?:\d+)\s+(?:things|ways|reasons|tips|tricks|steps|secrets|mistakes)/gi,
    /(?:this|that)\s+(?:changed|ruined|saved|destroyed|transformed)/gi
  ];
  
  const hooks = [];
  for (const pattern of hookPatterns) {
    const matches = transcript.match(pattern);
    if (matches) {
      hooks.push(...matches.slice(0, 3));
    }
  }
  
  // Find numbers mentioned (potential list content)
  const numbers = transcript.match(/\b(\d+)\s+(?:things|ways|reasons|tips|steps|methods|mistakes|secrets|hacks|ideas|examples)/gi) || [];
  
  // Detect emotional peaks (sentences with emotional words)
  const emotionalWords = ['amazing', 'incredible', 'shocking', 'surprised', 'crazy', 'insane', 'unbelievable',
    'worst', 'best', 'favorite', 'hate', 'love', 'awesome', 'terrible', 'perfect', 'disaster', 'brilliant'];
  
  const emotionalMoments = sentences.filter(s => 
    emotionalWords.some(w => s.toLowerCase().includes(w))
  ).slice(0, 5);
  
  // Extract key phrases (2-3 word combinations that appear frequently)
  const phrases = {};
  for (let i = 0; i < meaningfulWords.length - 1; i++) {
    const phrase = meaningfulWords[i] + ' ' + meaningfulWords[i + 1];
    phrases[phrase] = (phrases[phrase] || 0) + 1;
  }
  
  const topPhrases = Object.entries(phrases)
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([phrase, count]) => ({ phrase, count }));
  
  return {
    topKeywords,
    topPhrases,
    detectedTopics: detectedTopics.sort((a, b) => b.confidence - a.confidence),
    hooks: [...new Set(hooks)].slice(0, 5),
    numbers: [...new Set(numbers)].slice(0, 3),
    emotionalMoments,
    wordCount: words.length,
    duration: Math.round(words.length / 150) // Rough estimate: 150 words per minute
  };
}

// Generate title suggestions based on content analysis
function generateTitlesFromContent(analysis, videoTitle = '', channelName = '') {
  const { topKeywords, topPhrases, detectedTopics, hooks, numbers, emotionalMoments } = analysis;
  
  const mainKeywords = topKeywords.slice(0, 5).map(k => k.word);
  const mainTopic = mainKeywords[0] || 'topic';
  const secondaryTopic = mainKeywords[1] || '';
  
  const templates = [];
  
  // How-To / Tutorial patterns
  if (detectedTopics.some(t => t.topic === 'howTo')) {
    templates.push(
      `How to ${capitalize(mainTopic)} (The Complete Guide)`,
      `${capitalize(mainTopic)} Tutorial: Everything You Need to Know`,
      `Master ${capitalize(mainTopic)} in Just [X] Minutes`,
      `The Ultimate ${capitalize(mainTopic)} Guide for Beginners`,
      `${capitalize(mainTopic)} 101: From Zero to Pro`
    );
  }
  
  // List patterns
  if (numbers.length > 0 || detectedTopics.some(t => t.topic === 'list')) {
    const num = numbers[0]?.match(/\d+/)?.[0] || '7';
    templates.push(
      `${num} ${capitalize(mainTopic)} Tips That Actually Work`,
      `${num} Things I Wish I Knew About ${capitalize(mainTopic)}`,
      `${num} ${capitalize(mainTopic)} Mistakes You're Making Right Now`,
      `Top ${num} ${capitalize(mainTopic)} Secrets Nobody Tells You`,
      `${num} Ways to Master ${capitalize(mainTopic)} (Fast)`
    );
  }
  
  // Story patterns
  if (detectedTopics.some(t => t.topic === 'story' || t.topic === 'personal')) {
    templates.push(
      `My ${capitalize(mainTopic)} Journey: What Really Happened`,
      `The Truth About ${capitalize(mainTopic)} (My Honest Experience)`,
      `I Tried ${capitalize(mainTopic)} for 30 Days. Here's What Happened.`,
      `Why I Quit ${capitalize(mainTopic)} (And What I Do Now)`,
      `My ${capitalize(mainTopic)} Story Will Shock You`
    );
  }
  
  // Challenge patterns
  if (detectedTopics.some(t => t.topic === 'challenge')) {
    templates.push(
      `I Tried ${capitalize(mainTopic)} for 24 Hours`,
      `${capitalize(mainTopic)} Challenge: Can I Do It?`,
      `Testing ${capitalize(mainTopic)}: Was It Worth It?`,
      `${capitalize(mainTopic)} Experiment Gone Wrong`,
      `I Did ${capitalize(mainTopic)} Every Day for a Week`
    );
  }
  
  // Review patterns
  if (detectedTopics.some(t => t.topic === 'review')) {
    templates.push(
      `${capitalize(mainTopic)} Review: Is It Worth It?`,
      `The Truth About ${capitalize(mainTopic)} (Honest Review)`,
      `${capitalize(mainTopic)} vs ${capitalize(secondaryTopic || 'The Competition')}`,
      `Why ${capitalize(mainTopic)} Changed Everything`,
      `${capitalize(mainTopic)}: The Good, The Bad, The Truth`
    );
  }
  
  // Curiosity gap patterns (always useful)
  templates.push(
    `Why ${capitalize(mainTopic)} is a Game Changer`,
    `The ${capitalize(mainTopic)} Secret Nobody's Talking About`,
    `${capitalize(mainTopic)}: What They Don't Want You to Know`,
    `Stop Making This ${capitalize(mainTopic)} Mistake`,
    `The Real Reason ${capitalize(mainTopic)} Works (And Why Most Fail)`
  );
  
  // Emotional patterns
  if (emotionalMoments.length > 0) {
    templates.push(
      `This ${capitalize(mainTopic)} Changed My Life`,
      `The Most ${getEmotionalAdjective(emotionalMoments)} ${capitalize(mainTopic)} Ever`,
      `I Can't Believe What Happened with ${capitalize(mainTopic)}`,
      `${capitalize(mainTopic)} Left Me Speechless`,
      `Why ${capitalize(mainTopic)} Hit Different This Time`
    );
  }
  
  // Power word patterns
  templates.push(
    `The Ultimate ${capitalize(mainTopic)} Breakdown`,
    `${capitalize(mainTopic)} Explained in [X] Minutes`,
    `Everything Wrong with ${capitalize(mainTopic)}`,
    `${capitalize(mainTopic)} is NOT What You Think`,
    `WATCH THIS Before You Try ${capitalize(mainTopic)}`
  );
  
  // Add hooks if found
  for (const hook of hooks.slice(0, 3)) {
    const cleaned = hook.trim().replace(/^(the\s+)?/i, '');
    if (cleaned.length > 10 && cleaned.length < 50) {
      templates.push(capitalize(cleaned));
    }
  }
  
  // Deduplicate and return unique titles
  const uniqueTitles = [...new Set(templates)];
  
  return uniqueTitles.map(title => ({
    title: title.replace(/\[X\]/g, analysis.duration < 10 ? '5' : '10'),
    pattern: detectPattern(title),
    keywords: mainKeywords.filter(k => title.toLowerCase().includes(k))
  }));
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function getEmotionalAdjective(moments) {
  const text = moments.join(' ').toLowerCase();
  if (text.includes('amazing') || text.includes('incredible')) return 'Amazing';
  if (text.includes('shocking') || text.includes('surprised')) return 'Shocking';
  if (text.includes('worst') || text.includes('terrible')) return 'Brutal';
  if (text.includes('best') || text.includes('favorite')) return 'Incredible';
  return 'Unexpected';
}

function detectPattern(title) {
  const lower = title.toLowerCase();
  if (/^\d+\s/.test(title)) return 'List';
  if (lower.startsWith('how to')) return 'How-To';
  if (lower.includes('review')) return 'Review';
  if (/^(why|what|when|where|who)\s/i.test(title)) return 'Question';
  if (lower.includes('vs') || lower.includes('versus')) return 'Comparison';
  if (lower.includes('secret') || lower.includes('truth')) return 'Curiosity';
  if (lower.includes('mistake') || lower.includes('wrong')) return 'Warning';
  if (lower.includes('ultimate') || lower.includes('complete')) return 'Comprehensive';
  if (lower.includes('i tried') || lower.includes('i did')) return 'Challenge';
  return 'General';
}

// API endpoint: Get video info
app.get('/api/video/:videoId', async (req, res) => {
  const { videoId } = req.params;
  
  if (!YOUTUBE_API_KEY) {
    return res.status(400).json({ error: 'YouTube API key not configured' });
  }
  
  try {
    trackQuota('videos.list');
    
    const response = await fetch(
      `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&id=${videoId}&key=${YOUTUBE_API_KEY}`
    );
    
    if (!response.ok) {
      throw new Error('YouTube API error');
    }
    
    const data = await response.json();
    
    if (!data.items || data.items.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    const video = data.items[0];
    
    res.json({
      id: video.id,
      title: video.snippet.title,
      description: video.snippet.description,
      channelTitle: video.snippet.channelTitle,
      channelId: video.snippet.channelId,
      publishedAt: video.snippet.publishedAt,
      thumbnail: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.default?.url,
      viewCount: parseInt(video.statistics.viewCount || 0),
      likeCount: parseInt(video.statistics.likeCount || 0),
      commentCount: parseInt(video.statistics.commentCount || 0)
    });
  } catch (error) {
    console.error('Video fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video info' });
  }
});

// ============================================
// BEAT THIS TITLE - COMPETITOR ANALYSIS
// ============================================
app.post('/api/beat-title', express.json(), (req, res) => {
  const { title, niche } = req.body;
  
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'Title is required' });
  }
  
  try {
    // Score the original competitor title
    const originalScore = scoreTitle(title, niche);
    
    // Analyze weaknesses
    const weaknesses = analyzeWeaknesses(title, originalScore);
    
    // Generate beating variations
    const variations = generateBeatingVariations(title, originalScore, weaknesses, niche);
    
    res.json({
      original: {
        title: title.trim(),
        score: originalScore.score
      },
      weaknesses,
      variations
    });
  } catch (error) {
    console.error('Beat title error:', error);
    res.status(500).json({ error: 'Failed to analyze competitor title' });
  }
});

// Analyze weaknesses in a competitor title
function analyzeWeaknesses(title, scoreResult) {
  const weaknesses = [];
  const lowerTitle = title.toLowerCase();
  
  // Length issues
  if (title.length < 35) {
    weaknesses.push('Too short — misses opportunity for specificity and hooks');
  } else if (title.length > 70) {
    weaknesses.push('Too long — will be truncated on mobile and notifications');
  }
  
  // Missing hooks
  const hasNumber = /\d/.test(title);
  const hasQuestion = /\?/.test(title);
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title);
  const hasPowerWord = /secret|truth|revealed|shocking|amazing|ultimate|essential|never|always|must|proven|guaranteed|instant|simple|easy|fast|best|worst|first|last|only|free|new/i.test(title);
  const hasCuriosityGap = /why|how|what|discover|learn|find out|the reason|here's|this is/i.test(lowerTitle);
  const hasBrackets = /[\[\(].*[\]\)]/.test(title);
  
  if (!hasNumber) {
    weaknesses.push('No specific numbers — add data points (7 ways, 3 mistakes, 24 hours)');
  }
  if (!hasQuestion && !hasCuriosityGap) {
    weaknesses.push('No curiosity trigger — add a question or mystery element');
  }
  if (!hasEmoji && title.length < 50) {
    weaknesses.push('No emoji — visual hooks grab attention in crowded feeds');
  }
  if (!hasPowerWord) {
    weaknesses.push('Missing power words — add emotional triggers (amazing, shocking, essential)');
  }
  if (!hasBrackets) {
    weaknesses.push('No brackets/parentheses — these boost CTR by adding context [PROVEN]');
  }
  
  // Structure issues
  const words = title.split(/\s+/);
  const firstWord = words[0]?.toLowerCase() || '';
  const weakOpeners = ['the', 'a', 'an', 'my', 'our', 'this', 'that', 'i', 'we'];
  if (weakOpeners.includes(firstWord)) {
    weaknesses.push(`Weak opener "${words[0]}" — start with action verb or hook word`);
  }
  
  // All caps abuse or no emphasis
  const capsWords = title.split(/\s+/).filter(w => w === w.toUpperCase() && w.length > 2 && /[A-Z]/.test(w));
  if (capsWords.length === 0 && title.length > 40) {
    weaknesses.push('No emphasis — strategic CAPS on 1-2 key words adds punch');
  } else if (capsWords.length > 3) {
    weaknesses.push('Too much CAPS — looks spammy, limit to 1-2 key words');
  }
  
  // Vague/generic language
  const vagueWords = ['stuff', 'things', 'something', 'everything', 'various', 'different', 'many', 'some', 'certain'];
  const hasVague = vagueWords.some(w => lowerTitle.includes(w));
  if (hasVague) {
    weaknesses.push('Vague language detected — be specific about what viewers will get');
  }
  
  // Limit to top 5 most impactful
  return weaknesses.slice(0, 5);
}

// Generate variations designed to beat the competitor
function generateBeatingVariations(originalTitle, originalScore, weaknesses, niche) {
  const variations = [];
  const words = originalTitle.split(/\s+/);
  const lowerTitle = originalTitle.toLowerCase();
  
  // Extract topic/subject from title
  const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'i', 'you', 'he', 'she', 'it', 'we', 'they'];
  const keyWords = words.filter(w => !stopWords.includes(w.toLowerCase()) && w.length > 2);
  const topic = keyWords.slice(0, 4).join(' ');
  
  // Power word banks for different improvements
  const powerStarts = ['STOP', 'WARNING:', 'NEVER', "DON'T", 'Why', 'How', 'The REAL', 'SHOCKING:', 'Finally:', 'SECRET:'];
  const powerAdds = ['(MUST WATCH)', '[PROVEN]', '(Real Results)', '[2024 UPDATE]', '(Changed My Life)', '[HONEST REVIEW]', '(No BS)', '[EXPOSED]'];
  const emotionalTriggers = ['actually works', 'nobody tells you', 'changed everything', 'the truth about', 'that actually works', 'you need to know', 'before it\'s too late'];
  
  // Strategy 1: Add number + power word
  if (!/\d/.test(originalTitle)) {
    const num = Math.floor(Math.random() * 5) + 5; // 5-9
    const variation = `${num} ${topic} Tips That ${emotionalTriggers[Math.floor(Math.random() * emotionalTriggers.length)]}`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'Added specific number + emotional hook'
      });
    }
  }
  
  // Strategy 2: Question format with curiosity
  if (!/\?/.test(originalTitle)) {
    const questionStarts = ['Why Does', 'What Makes', 'How Can', 'Is This Why', 'Did You Know'];
    const qStart = questionStarts[Math.floor(Math.random() * questionStarts.length)];
    const variation = `${qStart} ${topic} ${emotionalTriggers[1]}?`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'Question format creates curiosity gap'
      });
    }
  }
  
  // Strategy 3: Add brackets for context
  if (!/[\[\(]/.test(originalTitle)) {
    const bracket = powerAdds[Math.floor(Math.random() * powerAdds.length)];
    let variation = originalTitle.trim();
    if (variation.length + bracket.length <= 80) {
      variation = variation + ' ' + bracket;
      const score = scoreTitle(variation, niche);
      if (score.score > originalScore.score) {
        variations.push({
          title: variation,
          score: score.score,
          improvement: '+' + (score.score - originalScore.score) + ' pts',
          reason: 'Brackets add credibility and context'
        });
      }
    }
  }
  
  // Strategy 4: Power opener
  const firstWord = words[0]?.toLowerCase() || '';
  const weakOpeners = ['the', 'a', 'an', 'my', 'our', 'this', 'that', 'i', 'we'];
  if (weakOpeners.includes(firstWord)) {
    const powerStart = powerStarts[Math.floor(Math.random() * powerStarts.length)];
    const rest = words.slice(1).join(' ');
    const variation = `${powerStart} ${rest}`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'Stronger opener grabs immediate attention'
      });
    }
  }
  
  // Strategy 5: How-to transformation
  if (!/how to/i.test(originalTitle)) {
    const variation = `How to ${topic} (Step-by-Step Guide)`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'How-to format is highly searchable'
      });
    }
  }
  
  // Strategy 6: Add emoji (if none)
  if (!/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(originalTitle)) {
    const emojis = ['🔥', '⚡', '💡', '🚀', '✨', '🎯', '💪', '🏆'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    const variation = `${emoji} ${originalTitle}`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'Emoji adds visual hook in feed'
      });
    }
  }
  
  // Strategy 7: Controversy/Warning angle
  const variation7 = `Why ${topic} is a HUGE Mistake (and What to Do Instead)`;
  const score7 = scoreTitle(variation7, niche);
  if (score7.score > originalScore.score) {
    variations.push({
      title: variation7,
      score: score7.score,
      improvement: '+' + (score7.score - originalScore.score) + ' pts',
      reason: 'Controversy angle drives clicks'
    });
  }
  
  // Strategy 8: "I Tried X" personal angle
  if (!/\bi\b/i.test(originalTitle)) {
    const variation = `I Tried ${topic} for 30 Days — Here's What Happened`;
    const score = scoreTitle(variation, niche);
    if (score.score > originalScore.score) {
      variations.push({
        title: variation,
        score: score.score,
        improvement: '+' + (score.score - originalScore.score) + ' pts',
        reason: 'Personal experiment format is engaging'
      });
    }
  }
  
  // Sort by score (highest first) and take top 5
  variations.sort((a, b) => b.score - a.score);
  return variations.slice(0, 5);
}

// API endpoint: Fetch transcript
app.get('/api/transcript/:videoId', async (req, res) => {
  const { videoId } = req.params;
  
  try {
    const transcript = await fetchTranscript(videoId);
    
    if (!transcript || transcript.length < 50) {
      return res.status(404).json({ error: 'No transcript available for this video' });
    }
    
    const analysis = analyzeTranscriptContent(transcript);
    
    res.json({
      videoId,
      transcript: transcript.slice(0, 10000), // Limit for response size
      analysis,
      transcriptLength: transcript.length
    });
  } catch (error) {
    console.error('Transcript error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch transcript' });
  }
});

// API endpoint: Generate titles from transcript
app.post('/api/generate-titles', express.json(), async (req, res) => {
  const { videoId, transcript, analysis, videoTitle, channelName } = req.body;
  
  if (!analysis && !transcript) {
    return res.status(400).json({ error: 'Transcript or analysis required' });
  }
  
  try {
    // Use provided analysis or generate from transcript
    const contentAnalysis = analysis || analyzeTranscriptContent(transcript);
    
    // Generate title suggestions
    const suggestions = generateTitlesFromContent(contentAnalysis, videoTitle, channelName);
    
    // Score each suggestion (reuse existing scoring logic)
    const scoredSuggestions = suggestions.map(s => {
      const scoreResult = scoreTitle(s.title);
      return {
        ...s,
        score: scoreResult.score,
        breakdown: scoreResult.breakdown
      };
    });
    
    // Sort by score
    scoredSuggestions.sort((a, b) => b.score - a.score);
    
    res.json({
      suggestions: scoredSuggestions.slice(0, 20),
      analysis: contentAnalysis,
      topKeywords: contentAnalysis.topKeywords.slice(0, 10),
      detectedTopics: contentAnalysis.detectedTopics
    });
  } catch (error) {
    console.error('Title generation error:', error);
    res.status(500).json({ error: 'Failed to generate titles' });
  }
});

// ============================================
// AI STYLE-AWARE TITLE ADVISOR
// ============================================

// Analyze a creator's title style from their tracked channel
function analyzeCreatorStyle(titles) {
  if (!titles || titles.length === 0) {
    return null;
  }

  const styleProfile = {
    totalTitles: titles.length,
    avgLength: 0,
    avgWordCount: 0,
    
    // Pattern usage percentages
    patterns: {
      questions: 0,
      numbers: 0,
      howTo: 0,
      listicles: 0,
      emotional: 0,
      brackets: 0,
      colons: 0,
      allCaps: 0,
      emojis: 0,
      ellipsis: 0,
      years: 0,
      comparisons: 0,
      challenges: 0,
      reviews: 0,
      tutorials: 0,
      secrets: 0,
      stories: 0
    },
    
    // Common opening words
    openingWords: {},
    
    // Tone indicators
    tone: {
      energy: 0,      // 0-100: calm to energetic
      formality: 0,   // 0-100: casual to formal
      clickbait: 0,   // 0-100: authentic to clickbaity
      curiosity: 0,   // 0-100: direct to curiosity-driven
    },
    
    // Favorite words (excluding common words)
    favoriteWords: [],
    
    // Punctuation style
    punctuation: {
      questionMarks: 0,
      exclamationMarks: 0,
      ellipsis: 0,
      colons: 0,
      dashes: 0,
      parentheses: 0
    },
    
    // Length distribution
    lengthDistribution: {
      short: 0,   // < 40 chars
      medium: 0,  // 40-60 chars
      long: 0     // > 60 chars
    }
  };

  const wordFrequency = {};
  const openingWordsCount = {};
  const commonWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but', 'with', 'this', 'that', 'it', 'my', 'your', 'i', 'you', 'we', 'they', 'he', 'she', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'can', 'what', 'how', 'why', 'when', 'where', 'who', 'which']);
  
  let totalLength = 0;
  let totalWords = 0;
  let energySignals = 0;
  let formalitySignals = 0;
  let clickbaitSignals = 0;
  let curiositySignals = 0;

  titles.forEach(title => {
    const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
    const lowerTitle = cleanTitle.toLowerCase();
    const words = cleanTitle.split(/\s+/).filter(w => w.length > 0);
    
    totalLength += cleanTitle.length;
    totalWords += words.length;
    
    // Length distribution
    if (cleanTitle.length < 40) styleProfile.lengthDistribution.short++;
    else if (cleanTitle.length <= 60) styleProfile.lengthDistribution.medium++;
    else styleProfile.lengthDistribution.long++;
    
    // Pattern detection
    if (title.includes('?')) styleProfile.patterns.questions++;
    if (/\d+/.test(title)) styleProfile.patterns.numbers++;
    if (/^how\s+to\b/i.test(title) || /\bhow\s+to\b/i.test(title)) styleProfile.patterns.howTo++;
    if (/^\d+\s+(ways|tips|tricks|reasons|things|steps|mistakes|facts|secrets|hacks)/i.test(title)) styleProfile.patterns.listicles++;
    if (/[\[\(].+[\]\)]/.test(title)) styleProfile.patterns.brackets++;
    if (title.includes(':')) styleProfile.patterns.colons++;
    if (/[A-Z]{3,}/.test(title)) styleProfile.patterns.allCaps++;
    if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(title)) styleProfile.patterns.emojis++;
    if (/\.{3}|…/.test(title)) styleProfile.patterns.ellipsis++;
    if (/\b20\d{2}\b/.test(title)) styleProfile.patterns.years++;
    if (/\bvs\.?\b|\bversus\b|\bcompar/i.test(title)) styleProfile.patterns.comparisons++;
    if (/challenge|tried|attempt|experiment/i.test(title)) styleProfile.patterns.challenges++;
    if (/review|honest|opinion|thoughts|worth/i.test(title)) styleProfile.patterns.reviews++;
    if (/tutorial|guide|learn|course|beginner/i.test(title)) styleProfile.patterns.tutorials++;
    if (/secret|hidden|nobody|don't\s+tell/i.test(title)) styleProfile.patterns.secrets++;
    if (/story|journey|how\s+i|my\s+\w+|experience/i.test(title)) styleProfile.patterns.stories++;
    if (/shocking|insane|incredible|unbelievable|mind[\s-]?blow|can't\s+believe/i.test(title)) styleProfile.patterns.emotional++;
    
    // Punctuation
    styleProfile.punctuation.questionMarks += (title.match(/\?/g) || []).length;
    styleProfile.punctuation.exclamationMarks += (title.match(/!/g) || []).length;
    styleProfile.punctuation.ellipsis += (title.match(/\.{3}|…/g) || []).length;
    styleProfile.punctuation.colons += (title.match(/:/g) || []).length;
    styleProfile.punctuation.dashes += (title.match(/[-–—]/g) || []).length;
    styleProfile.punctuation.parentheses += (title.match(/[\(\)\[\]]/g) || []).length;
    
    // Opening word tracking
    if (words.length > 0) {
      const opener = words[0].toLowerCase().replace(/[^\w]/g, '');
      if (opener) {
        openingWordsCount[opener] = (openingWordsCount[opener] || 0) + 1;
      }
    }
    
    // Word frequency (excluding common words)
    words.forEach(word => {
      const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
      if (cleanWord.length >= 3 && !commonWords.has(cleanWord)) {
        wordFrequency[cleanWord] = (wordFrequency[cleanWord] || 0) + 1;
      }
    });
    
    // Tone signals
    // Energy
    if (/!/.test(title)) energySignals += 2;
    if (/[A-Z]{3,}/.test(title)) energySignals += 3;
    if (/🔥|💥|⚡|🚀|😱|🤯|💀/u.test(title)) energySignals += 2;
    if (/insane|crazy|wild|epic|amazing|incredible|shocking/i.test(title)) energySignals += 2;
    
    // Formality (negative = casual, positive = formal)
    if (/\bi\b|\bmy\b/i.test(title)) formalitySignals -= 1;
    if (/gonna|wanna|gotta|ain't|y'all/i.test(title)) formalitySignals -= 2;
    if (/comprehensive|analysis|guide|introduction|overview/i.test(title)) formalitySignals += 2;
    if (/\d{4}|\bupdate\b|\bversion\b/i.test(title)) formalitySignals += 1;
    
    // Clickbait signals
    if (/you won't believe|shocking|this happened|gone wrong|not what you think/i.test(title)) clickbaitSignals += 3;
    if (/[A-Z]{4,}/.test(title)) clickbaitSignals += 2;
    if (/\?.*!|!.*\?/.test(title)) clickbaitSignals += 1;
    if (/\.{3}$|…$/.test(title)) clickbaitSignals += 1;
    if (/\(not clickbait\)|\(real\)|\(honest\)/i.test(title)) clickbaitSignals += 2; // Ironic
    
    // Curiosity signals
    if (/\?/.test(title)) curiositySignals += 2;
    if (/secret|hidden|truth|revealed|finally|actually/i.test(title)) curiositySignals += 2;
    if (/why|what|how|who|when/i.test(title)) curiositySignals += 1;
    if (/\.{3}$|…$/.test(title)) curiositySignals += 1;
  });

  // Calculate averages
  styleProfile.avgLength = Math.round(totalLength / titles.length);
  styleProfile.avgWordCount = Math.round(totalWords / titles.length);
  
  // Convert pattern counts to percentages
  Object.keys(styleProfile.patterns).forEach(key => {
    styleProfile.patterns[key] = Math.round((styleProfile.patterns[key] / titles.length) * 100);
  });
  
  // Convert punctuation to average per title
  Object.keys(styleProfile.punctuation).forEach(key => {
    styleProfile.punctuation[key] = Math.round((styleProfile.punctuation[key] / titles.length) * 10) / 10;
  });
  
  // Convert length distribution to percentages
  Object.keys(styleProfile.lengthDistribution).forEach(key => {
    styleProfile.lengthDistribution[key] = Math.round((styleProfile.lengthDistribution[key] / titles.length) * 100);
  });
  
  // Calculate tone scores (0-100)
  const maxEnergy = titles.length * 9;
  styleProfile.tone.energy = Math.min(100, Math.round((energySignals / maxEnergy) * 100));
  
  const maxFormality = titles.length * 4;
  styleProfile.tone.formality = Math.min(100, Math.max(0, Math.round(50 + (formalitySignals / maxFormality) * 50)));
  
  const maxClickbait = titles.length * 9;
  styleProfile.tone.clickbait = Math.min(100, Math.round((clickbaitSignals / maxClickbait) * 100));
  
  const maxCuriosity = titles.length * 6;
  styleProfile.tone.curiosity = Math.min(100, Math.round((curiositySignals / maxCuriosity) * 100));
  
  // Get top opening words
  styleProfile.openingWords = Object.entries(openingWordsCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .reduce((obj, [word, count]) => {
      obj[word] = Math.round((count / titles.length) * 100);
      return obj;
    }, {});
  
  // Get favorite words
  styleProfile.favoriteWords = Object.entries(wordFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word, count]) => ({
      word,
      count,
      percentage: Math.round((count / titles.length) * 100)
    }));

  return styleProfile;
}

// Calculate how well a title matches a creator's style
function calculateStyleMatch(title, styleProfile) {
  if (!styleProfile) return null;
  
  const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
  const lowerTitle = cleanTitle.toLowerCase();
  const words = cleanTitle.split(/\s+/).filter(w => w.length > 0);
  
  let matchScore = 50; // Start at baseline
  const matchDetails = [];
  const mismatchDetails = [];
  
  // Length match (±15 chars from avg is good)
  const lengthDiff = Math.abs(cleanTitle.length - styleProfile.avgLength);
  if (lengthDiff <= 10) {
    matchScore += 8;
    matchDetails.push({ factor: 'Length matches your style', impact: '+8' });
  } else if (lengthDiff <= 20) {
    matchScore += 4;
    matchDetails.push({ factor: 'Length similar to your style', impact: '+4' });
  } else if (lengthDiff > 30) {
    matchScore -= 5;
    mismatchDetails.push({ factor: `Title length (${cleanTitle.length}) differs from your avg (${styleProfile.avgLength})`, impact: '-5' });
  }
  
  // Pattern matching
  const hasQuestion = title.includes('?');
  const hasNumber = /\d+/.test(title);
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(title);
  const hasBrackets = /[\[\(].+[\]\)]/.test(title);
  const hasHowTo = /\bhow\s+to\b/i.test(title);
  const hasListicle = /^\d+\s+(ways|tips|tricks|reasons|things|steps|mistakes|facts|secrets|hacks)/i.test(title);
  
  // Match patterns the creator uses frequently (>30%)
  if (hasQuestion && styleProfile.patterns.questions >= 30) {
    matchScore += 6;
    matchDetails.push({ factor: `Questions match your style (${styleProfile.patterns.questions}% usage)`, impact: '+6' });
  } else if (hasQuestion && styleProfile.patterns.questions < 15) {
    matchScore -= 3;
    mismatchDetails.push({ factor: `You rarely use questions (${styleProfile.patterns.questions}%)`, impact: '-3' });
  }
  
  if (hasNumber && styleProfile.patterns.numbers >= 40) {
    matchScore += 6;
    matchDetails.push({ factor: `Numbers match your style (${styleProfile.patterns.numbers}% usage)`, impact: '+6' });
  } else if (hasNumber && styleProfile.patterns.numbers < 15) {
    matchScore -= 2;
    mismatchDetails.push({ factor: `You rarely use numbers (${styleProfile.patterns.numbers}%)`, impact: '-2' });
  }
  
  if (hasEmoji && styleProfile.patterns.emojis >= 25) {
    matchScore += 5;
    matchDetails.push({ factor: `Emojis match your style (${styleProfile.patterns.emojis}% usage)`, impact: '+5' });
  } else if (hasEmoji && styleProfile.patterns.emojis < 10) {
    matchScore -= 4;
    mismatchDetails.push({ factor: `You rarely use emojis (${styleProfile.patterns.emojis}%)`, impact: '-4' });
  } else if (!hasEmoji && styleProfile.patterns.emojis >= 40) {
    matchScore -= 3;
    mismatchDetails.push({ factor: `You usually use emojis (${styleProfile.patterns.emojis}%)`, impact: '-3' });
  }
  
  if (hasBrackets && styleProfile.patterns.brackets >= 30) {
    matchScore += 5;
    matchDetails.push({ factor: `Brackets match your style (${styleProfile.patterns.brackets}% usage)`, impact: '+5' });
  }
  
  if (hasHowTo && styleProfile.patterns.howTo >= 20) {
    matchScore += 7;
    matchDetails.push({ factor: `How-to format matches your style (${styleProfile.patterns.howTo}% usage)`, impact: '+7' });
  }
  
  if (hasListicle && styleProfile.patterns.listicles >= 20) {
    matchScore += 7;
    matchDetails.push({ factor: `Listicle format matches your style (${styleProfile.patterns.listicles}% usage)`, impact: '+7' });
  }
  
  // Opening word match
  if (words.length > 0) {
    const opener = words[0].toLowerCase().replace(/[^\w]/g, '');
    if (styleProfile.openingWords[opener] && styleProfile.openingWords[opener] >= 15) {
      matchScore += 6;
      matchDetails.push({ factor: `Opening word "${opener}" is your signature (${styleProfile.openingWords[opener]}% usage)`, impact: '+6' });
    }
  }
  
  // Favorite words match
  const usedFavorites = styleProfile.favoriteWords.filter(fw => 
    lowerTitle.includes(fw.word.toLowerCase())
  );
  if (usedFavorites.length >= 2) {
    matchScore += 5;
    matchDetails.push({ factor: `Uses your signature words: ${usedFavorites.map(f => f.word).join(', ')}`, impact: '+5' });
  } else if (usedFavorites.length === 1) {
    matchScore += 2;
    matchDetails.push({ factor: `Uses your word: "${usedFavorites[0].word}"`, impact: '+2' });
  }
  
  // Tone match
  // Energy level check
  let titleEnergy = 0;
  if (/!/.test(title)) titleEnergy += 25;
  if (/[A-Z]{3,}/.test(title)) titleEnergy += 30;
  if (/🔥|💥|⚡|🚀|😱|🤯|💀/u.test(title)) titleEnergy += 25;
  if (/insane|crazy|wild|epic|amazing|incredible|shocking/i.test(title)) titleEnergy += 20;
  titleEnergy = Math.min(100, titleEnergy);
  
  const energyDiff = Math.abs(titleEnergy - styleProfile.tone.energy);
  if (energyDiff <= 20) {
    matchScore += 5;
    matchDetails.push({ factor: 'Energy level matches your style', impact: '+5' });
  } else if (energyDiff > 40) {
    matchScore -= 4;
    mismatchDetails.push({ factor: `Energy differs from your usual (yours: ${styleProfile.tone.energy}, title: ${titleEnergy})`, impact: '-4' });
  }
  
  // Cap the score
  matchScore = Math.max(0, Math.min(100, matchScore));
  
  // Determine match level
  let matchLevel, matchEmoji;
  if (matchScore >= 80) {
    matchLevel = 'Perfect Match';
    matchEmoji = '💯';
  } else if (matchScore >= 65) {
    matchLevel = 'Strong Match';
    matchEmoji = '✅';
  } else if (matchScore >= 50) {
    matchLevel = 'Moderate Match';
    matchEmoji = '🔶';
  } else if (matchScore >= 35) {
    matchLevel = 'Weak Match';
    matchEmoji = '⚠️';
  } else {
    matchLevel = 'Style Mismatch';
    matchEmoji = '❌';
  }
  
  return {
    score: matchScore,
    level: matchLevel,
    emoji: matchEmoji,
    matches: matchDetails,
    mismatches: mismatchDetails
  };
}

// Generate style-adapted variations
function generateStyledVariations(title, styleProfile) {
  const variations = [];
  const cleanTitle = title.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '').trim();
  
  // If creator uses questions frequently, create a question version
  if (styleProfile.patterns.questions >= 30 && !title.includes('?')) {
    const questionVersion = `Why ${cleanTitle}?`.replace(/Why The /i, 'Why ');
    variations.push({
      title: questionVersion,
      reason: `You use questions ${styleProfile.patterns.questions}% of the time`
    });
  }
  
  // If creator uses emojis frequently
  if (styleProfile.patterns.emojis >= 30 && !/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(title)) {
    const emojiVersion = `${cleanTitle} 🔥`;
    variations.push({
      title: emojiVersion,
      reason: `You use emojis ${styleProfile.patterns.emojis}% of the time`
    });
  }
  
  // If creator uses brackets frequently
  if (styleProfile.patterns.brackets >= 25 && !/[\[\(].+[\]\)]/.test(title)) {
    const bracketVersion = `${cleanTitle} (Must Watch)`;
    variations.push({
      title: bracketVersion,
      reason: `You use brackets ${styleProfile.patterns.brackets}% of the time`
    });
  }
  
  // If creator uses numbers frequently
  if (styleProfile.patterns.numbers >= 35 && !/\d+/.test(title)) {
    const numberVersion = `3 Ways to ${cleanTitle.replace(/^(How|Why|What)\s+(To\s+)?/i, '')}`;
    variations.push({
      title: numberVersion,
      reason: `You use numbers ${styleProfile.patterns.numbers}% of the time`
    });
  }
  
  // Adapt to creator's preferred length
  if (cleanTitle.length > styleProfile.avgLength + 15 && cleanTitle.length > 50) {
    const words = cleanTitle.split(/\s+/);
    const shorterVersion = words.slice(0, Math.ceil(words.length * 0.7)).join(' ');
    if (shorterVersion.length >= 25) {
      variations.push({
        title: shorterVersion,
        reason: `Your titles average ${styleProfile.avgLength} chars (this is ${cleanTitle.length})`
      });
    }
  }
  
  // If creator frequently starts with specific words
  const topOpeners = Object.entries(styleProfile.openingWords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  
  if (topOpeners.length > 0 && topOpeners[0][1] >= 20) {
    const [opener, pct] = topOpeners[0];
    const firstWord = cleanTitle.split(/\s+/)[0].toLowerCase();
    if (firstWord !== opener) {
      let openerVersion = cleanTitle;
      if (opener === 'how') {
        openerVersion = `How ${cleanTitle.replace(/^(The|A|An)\s+/i, '')}`;
      } else if (opener === 'why') {
        openerVersion = `Why ${cleanTitle.replace(/^(The|A|An)\s+/i, '')}`;
      } else if (opener === 'the') {
        openerVersion = `The ${cleanTitle.replace(/^(A|An)\s+/i, '')}`;
      } else if (opener === 'i') {
        openerVersion = `I ${cleanTitle.replace(/^(How|Why|The|A|An)\s+(To\s+)?/i, '')}`;
      }
      if (openerVersion !== cleanTitle) {
        variations.push({
          title: openerVersion,
          reason: `You start with "${opener}" ${pct}% of the time`
        });
      }
    }
  }
  
  return variations.slice(0, 5);
}

// API: Get creator style profile
app.get('/api/style/:channelId', (req, res) => {
  const { channelId } = req.params;
  
  // Find the tracked channel
  const channel = trackedChannels.find(c => c.id === channelId);
  
  if (!channel) {
    return res.status(404).json({ error: 'Channel not tracked. Track a channel first to analyze their style.' });
  }
  
  // Get titles from channel videos
  const titles = (channel.videos || []).map(v => v.title);
  
  if (titles.length < 5) {
    return res.status(400).json({ 
      error: 'Need at least 5 videos to analyze style. View the channel to load more videos.',
      titlesFound: titles.length
    });
  }
  
  const styleProfile = analyzeCreatorStyle(titles);
  
  res.json({
    channelId,
    channelName: channel.title,
    titlesAnalyzed: titles.length,
    profile: styleProfile
  });
});

// API: Check title against creator style
app.post('/api/style/check', express.json(), (req, res) => {
  const { title, channelId } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title required' });
  }
  
  // Find channel and get style
  const channel = trackedChannels.find(c => c.id === channelId);
  
  if (!channel) {
    return res.json({ 
      available: false,
      message: 'No channel selected for style matching'
    });
  }
  
  const titles = (channel.videos || []).map(v => v.title);
  
  if (titles.length < 5) {
    return res.json({
      available: false,
      message: `Need more videos from ${channel.title} (only ${titles.length} loaded)`
    });
  }
  
  const styleProfile = analyzeCreatorStyle(titles);
  const styleMatch = calculateStyleMatch(title, styleProfile);
  const styleVariations = generateStyledVariations(title, styleProfile);
  
  // Also get the "objectively best" score
  const objectiveScore = scoreTitle(title);
  
  res.json({
    available: true,
    channelName: channel.title,
    channelId,
    styleMatch,
    styleProfile,
    styledVariations: styleVariations,
    objectiveScore: objectiveScore.score,
    objectiveGrade: getGrade(objectiveScore.score),
    comparison: {
      styleScore: styleMatch.score,
      objectiveScore: objectiveScore.score,
      recommendation: styleMatch.score > objectiveScore.score 
        ? 'This title fits your brand but may underperform objectively'
        : objectiveScore.score > styleMatch.score + 15
          ? 'Strong performer but different from your usual style'
          : 'Good balance of performance and brand fit'
    }
  });
});

// API: Get list of tracked channels for style dropdown
app.get('/api/style/channels', (req, res) => {
  const channelsForStyle = trackedChannels.map(c => ({
    id: c.id,
    name: c.title,
    thumbnail: c.thumbnail,
    videoCount: (c.videos || []).length,
    hasEnoughData: (c.videos || []).length >= 5
  }));
  
  res.json({ channels: channelsForStyle });
});

// Helper to get grade from score
function getGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'A-';
  if (score >= 80) return 'B+';
  if (score >= 75) return 'B';
  if (score >= 70) return 'B-';
  if (score >= 65) return 'C+';
  if (score >= 60) return 'C';
  if (score >= 55) return 'C-';
  if (score >= 50) return 'D+';
  if (score >= 45) return 'D';
  if (score >= 40) return 'D-';
  return 'F';
}

// ============================================
// VIDEO TITLE OPTIMIZER (RESURRECTION ENGINE)
// ============================================

// Extract channel ID from various URL formats
function extractChannelId(input) {
  input = input.trim();
  
  // Already a channel ID
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(input)) {
    return { type: 'id', value: input };
  }
  
  // @handle format
  const handleMatch = input.match(/@([a-zA-Z0-9_-]+)/);
  if (handleMatch) {
    return { type: 'handle', value: handleMatch[1] };
  }
  
  // Full URL with channel ID
  const channelIdMatch = input.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
  if (channelIdMatch) {
    return { type: 'id', value: channelIdMatch[1] };
  }
  
  // URL with handle
  const urlHandleMatch = input.match(/youtube\.com\/@([a-zA-Z0-9_-]+)/);
  if (urlHandleMatch) {
    return { type: 'handle', value: urlHandleMatch[1] };
  }
  
  // URL with custom username
  const customMatch = input.match(/youtube\.com\/c\/([a-zA-Z0-9_-]+)/);
  if (customMatch) {
    return { type: 'custom', value: customMatch[1] };
  }
  
  // URL with user
  const userMatch = input.match(/youtube\.com\/user\/([a-zA-Z0-9_-]+)/);
  if (userMatch) {
    return { type: 'user', value: userMatch[1] };
  }
  
  // Assume it's a search term
  return { type: 'search', value: input };
}

// Resolve handle/username to channel ID
async function resolveToChannelId(parsed) {
  if (parsed.type === 'id') {
    return parsed.value;
  }
  
  if (parsed.type === 'handle') {
    // Use search to find the channel by handle
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent('@' + parsed.value)}&maxResults=1&key=${YOUTUBE_API_KEY}`;
    trackQuota('search.list');
    const res = await fetch(searchUrl);
    const data = await res.json();
    
    if (data.items && data.items.length > 0) {
      return data.items[0].snippet.channelId;
    }
    return null;
  }
  
  if (parsed.type === 'custom' || parsed.type === 'user' || parsed.type === 'search') {
    // Search for the channel
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(parsed.value)}&maxResults=1&key=${YOUTUBE_API_KEY}`;
    trackQuota('search.list');
    const res = await fetch(searchUrl);
    const data = await res.json();
    
    if (data.items && data.items.length > 0) {
      return data.items[0].snippet.channelId;
    }
    return null;
  }
  
  return null;
}

// Fetch all videos from a channel (up to specified limit with pagination)
async function fetchAllChannelVideos(channelId, maxVideos = 200) {
  const videos = [];
  
  // Get channel info and uploads playlist
  const channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,contentDetails,statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
  trackQuota('channels.list');
  const channelRes = await fetch(channelUrl);
  const channelData = await channelRes.json();
  
  if (!channelData.items || channelData.items.length === 0) {
    throw new Error('Channel not found');
  }
  
  const channel = channelData.items[0];
  const uploadsPlaylistId = channel.contentDetails.relatedPlaylists.uploads;
  
  // Paginate through the uploads playlist
  let nextPageToken = null;
  let fetchedCount = 0;
  
  while (fetchedCount < maxVideos) {
    const remaining = maxVideos - fetchedCount;
    const batchSize = Math.min(remaining, 50);
    
    let videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${batchSize}&key=${YOUTUBE_API_KEY}`;
    if (nextPageToken) {
      videosUrl += `&pageToken=${nextPageToken}`;
    }
    
    trackQuota('playlistItems.list');
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();
    
    if (videosData.error || !videosData.items || videosData.items.length === 0) {
      break;
    }
    
    // Get video statistics
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videos.list');
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();
    
    const statsMap = {};
    (statsData.items || []).forEach(v => {
      statsMap[v.id] = v.statistics;
    });
    
    // Process videos
    for (const item of videosData.items) {
      const videoId = item.snippet.resourceId.videoId;
      const stats = statsMap[videoId] || {};
      
      videos.push({
        id: videoId,
        title: item.snippet.title,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
        viewCount: parseInt(stats.viewCount) || 0,
        likeCount: parseInt(stats.likeCount) || 0,
        commentCount: parseInt(stats.commentCount) || 0
      });
    }
    
    fetchedCount += videosData.items.length;
    nextPageToken = videosData.nextPageToken;
    
    if (!nextPageToken) break;
  }
  
  return {
    channel: {
      id: channelId,
      title: channel.snippet.title,
      description: channel.snippet.description,
      thumbnail: channel.snippet.thumbnails.medium?.url || channel.snippet.thumbnails.default?.url,
      subscriberCount: parseInt(channel.statistics.subscriberCount) || 0,
      totalVideos: parseInt(channel.statistics.videoCount) || 0,
      totalViews: parseInt(channel.statistics.viewCount) || 0
    },
    videos
  };
}

// Generate title suggestions for optimization
function generateOptimizedTitles(originalTitle, issues, niche = '') {
  const suggestions = [];
  const lowerTitle = originalTitle.toLowerCase();
  
  // Extract topic/subject from original title
  const topic = originalTitle
    .replace(/[\[\(].*?[\]\)]/g, '') // Remove brackets
    .replace(/[|:-].*/g, '') // Remove after separators
    .replace(/[!?.,]+$/g, '') // Remove trailing punctuation
    .trim();
  
  // Pattern templates
  const patterns = [
    { template: (t) => `How I ${t} (And You Can Too)`, reason: 'Personal story' },
    { template: (t) => `The Truth About ${t}`, reason: 'Curiosity hook' },
    { template: (t) => `${t} - What Nobody Tells You`, reason: 'Hidden info' },
    { template: (t) => `I Tried ${t} For 30 Days`, reason: 'Challenge format' },
    { template: (t) => `Why ${t} Is Actually Amazing`, reason: 'Contrarian angle' },
    { template: (t) => `${t} Explained in 5 Minutes`, reason: 'Time promise' },
    { template: (t) => `Stop Making This ${t} Mistake`, reason: 'Loss aversion' },
    { template: (t) => `The Ultimate Guide to ${t}`, reason: 'Authority signal' },
    { template: (t) => `${t}: Everything You Need to Know`, reason: 'Comprehensive' },
    { template: (t) => `This ${t} Trick Changed Everything`, reason: 'Transformation' }
  ];
  
  // Add emoji if missing
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(originalTitle);
  const relevantEmojis = ['🔥', '💡', '⚡', '🎯', '✨', '🚀', '💪', '🤯'];
  
  // Generate pattern-based suggestions
  for (const pattern of patterns.slice(0, 5)) {
    let newTitle = pattern.template(topic);
    if (newTitle.length <= 100) {
      if (!hasEmoji && Math.random() > 0.5) {
        const emoji = relevantEmojis[Math.floor(Math.random() * relevantEmojis.length)];
        newTitle = `${emoji} ${newTitle}`;
      }
      suggestions.push({
        title: newTitle,
        reason: pattern.reason
      });
    }
  }
  
  // Add number if missing
  if (!/\d/.test(originalTitle)) {
    const numVariations = [
      `7 ${topic} Tips You Need to Know`,
      `5 Ways to Master ${topic}`,
      `3 ${topic} Secrets Revealed`
    ];
    const pick = numVariations[Math.floor(Math.random() * numVariations.length)];
    if (pick.length <= 100) {
      suggestions.push({ title: pick, reason: 'Added specificity with numbers' });
    }
  }
  
  // Add question format if not present
  if (!originalTitle.includes('?')) {
    const questionVariations = [
      `Is ${topic} Worth It?`,
      `Can ${topic} Really Work?`,
      `What Makes ${topic} So Special?`
    ];
    const pick = questionVariations[Math.floor(Math.random() * questionVariations.length)];
    if (pick.length <= 100) {
      suggestions.push({ title: pick, reason: 'Question creates curiosity' });
    }
  }
  
  return suggestions.slice(0, 5);
}

// API: Scan channel for optimization
app.get('/api/optimizer/scan', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }
    
    const { channel, maxVideos = 100 } = req.query;
    
    if (!channel) {
      return res.status(400).json({ error: 'Channel URL or ID required' });
    }
    
    // Parse and resolve channel
    const parsed = extractChannelId(channel);
    const channelId = await resolveToChannelId(parsed);
    
    if (!channelId) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    // Fetch videos
    const limit = Math.min(parseInt(maxVideos) || 100, 200);
    const result = await fetchAllChannelVideos(channelId, limit);
    
    // Score each video title
    const scoredVideos = [];
    const avgViewCount = result.videos.reduce((sum, v) => sum + v.viewCount, 0) / (result.videos.length || 1);
    
    for (const video of result.videos) {
      // Use the existing score endpoint logic
      const scoreResult = scoreTitleInternal(video.title);
      
      // Calculate potential - lower scores with higher views = good content, bad title
      const viewRatio = video.viewCount / (avgViewCount || 1);
      const underperformanceScore = scoreResult.score < 60 ? (100 - scoreResult.score) * (viewRatio > 0.5 ? 1.5 : 1) : 0;
      
      // Generate issues
      const issues = [];
      if (scoreResult.score < 40) {
        if (!scoreResult.hasNumber) issues.push({ type: 'warning', text: 'No numbers - add specificity' });
        if (!scoreResult.hasEmoji) issues.push({ type: 'info', text: 'Consider adding an emoji' });
        if (scoreResult.charCount > 70) issues.push({ type: 'warning', text: 'Title too long - may be truncated' });
        if (scoreResult.charCount < 30) issues.push({ type: 'info', text: 'Title might be too short' });
        if (!scoreResult.hasQuestion && !scoreResult.hasCuriosity) issues.push({ type: 'warning', text: 'No curiosity hook' });
      } else if (scoreResult.score < 60) {
        if (!scoreResult.hasNumber) issues.push({ type: 'info', text: 'Numbers could improve CTR' });
        if (!scoreResult.hasPowerWord) issues.push({ type: 'info', text: 'Add power words for impact' });
      }
      
      // Generate optimized suggestions
      const suggestions = scoreResult.score < 75 
        ? generateOptimizedTitles(video.title, issues)
        : [];
      
      // Score suggestions
      for (const suggestion of suggestions) {
        const suggestionScore = scoreTitleInternal(suggestion.title);
        suggestion.score = suggestionScore.score;
        suggestion.improvement = suggestionScore.score - scoreResult.score;
      }
      
      // Sort suggestions by improvement
      suggestions.sort((a, b) => b.improvement - a.improvement);
      
      scoredVideos.push({
        ...video,
        score: scoreResult.score,
        grade: getGrade(scoreResult.score),
        breakdown: scoreResult.breakdown,
        issues,
        suggestions: suggestions.slice(0, 3),
        potential: Math.round(underperformanceScore),
        viewRatio: Math.round(viewRatio * 100) / 100
      });
    }
    
    // Sort by potential (highest first)
    scoredVideos.sort((a, b) => b.potential - a.potential);
    
    // Calculate summary stats
    const totalScore = scoredVideos.reduce((sum, v) => sum + v.score, 0);
    const avgScore = Math.round(totalScore / (scoredVideos.length || 1));
    const underperformers = scoredVideos.filter(v => v.score < 60).length;
    
    // Estimate potential CTR lift
    const potentialLift = underperformers > 0 
      ? Math.round((underperformers / scoredVideos.length) * 15 + 5)
      : 0;
    
    res.json({
      channel: result.channel,
      videos: scoredVideos,
      summary: {
        totalVideos: scoredVideos.length,
        avgScore,
        underperformers,
        potentialLift,
        scoreDistribution: {
          critical: scoredVideos.filter(v => v.score < 40).length,
          needsWork: scoredVideos.filter(v => v.score >= 40 && v.score < 60).length,
          okay: scoredVideos.filter(v => v.score >= 60 && v.score < 75).length,
          good: scoredVideos.filter(v => v.score >= 75).length
        }
      }
    });
    
  } catch (error) {
    console.error('Optimizer scan error:', error);
    res.status(500).json({ error: error.message || 'Failed to scan channel' });
  }
});

// Internal title scoring function (used by both /api/score and optimizer)
function scoreTitleInternal(title) {
  let score = 50;
  const breakdown = [];
  
  const charCount = title.length;
  const words = title.split(/\s+/).filter(w => w);
  const wordCount = words.length;
  const lowerTitle = title.toLowerCase();
  
  // Check patterns
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title);
  const hasNumber = /\d/.test(title);
  const hasQuestion = title.includes('?');
  const hasBrackets = /[\[\(].*[\]\)]/.test(title);
  const hasColon = title.includes(':') || title.includes('|');
  const hasAllCaps = /\b[A-Z]{2,}\b/.test(title);
  
  // Power words check
  const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
    'best', 'worst', 'top', 'first', 'last', 'only', 'new', 'free', 'easy', 'simple', 
    'fast', 'quick', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'epic'];
  const hasPowerWord = powerWords.some(w => lowerTitle.includes(w));
  
  // Curiosity patterns
  const curiosityPatterns = [/why\s/i, /how\s/i, /what\s/i, /secret/i, /truth/i, /reveal/i, /hidden/i];
  const hasCuriosity = curiosityPatterns.some(p => p.test(title));
  
  // Length scoring
  if (charCount >= 40 && charCount <= 60) {
    score += 15;
    breakdown.push({ factor: 'Optimal length', score: 15 });
  } else if (charCount >= 30 && charCount <= 70) {
    score += 10;
    breakdown.push({ factor: 'Good length', score: 10 });
  } else if (charCount < 20) {
    score -= 10;
    breakdown.push({ factor: 'Too short', score: -10 });
  } else if (charCount > 80) {
    score -= 10;
    breakdown.push({ factor: 'Too long', score: -10 });
  }
  
  // Pattern bonuses
  if (hasNumber) {
    score += 10;
    breakdown.push({ factor: 'Contains number', score: 10 });
  }
  
  if (hasEmoji) {
    score += 5;
    breakdown.push({ factor: 'Has emoji', score: 5 });
  }
  
  if (hasQuestion) {
    score += 8;
    breakdown.push({ factor: 'Question format', score: 8 });
  }
  
  if (hasBrackets) {
    score += 5;
    breakdown.push({ factor: 'Uses brackets', score: 5 });
  }
  
  if (hasPowerWord) {
    score += 10;
    breakdown.push({ factor: 'Power word', score: 10 });
  }
  
  if (hasCuriosity) {
    score += 10;
    breakdown.push({ factor: 'Curiosity hook', score: 10 });
  }
  
  if (hasColon) {
    score += 3;
    breakdown.push({ factor: 'Structured format', score: 3 });
  }
  
  // Penalties
  if (hasAllCaps && title.match(/\b[A-Z]{2,}\b/g)?.length > 2) {
    score -= 10;
    breakdown.push({ factor: 'Too many CAPS', score: -10 });
  }
  
  // Cap score
  score = Math.min(Math.max(score, 0), 100);
  
  return {
    score,
    breakdown,
    charCount,
    wordCount,
    hasEmoji,
    hasNumber,
    hasQuestion,
    hasBrackets,
    hasPowerWord,
    hasCuriosity
  };
}

// ============================================
// BACKUP & RESTORE API
// ============================================

// ============================================
// WORD SWAP TOOL - Interactive Word Alternatives
// ============================================

// Comprehensive synonym/alternative dictionary for YouTube titles
const wordSwapDictionary = {
  // Verbs - common YouTube title verbs
  'watch': ['see', 'discover', 'witness', 'experience', 'check out', 'observe'],
  'learn': ['discover', 'master', 'understand', 'find out', 'uncover', 'explore'],
  'make': ['create', 'build', 'craft', 'design', 'produce', 'generate'],
  'get': ['grab', 'score', 'unlock', 'achieve', 'earn', 'obtain', 'snag'],
  'try': ['test', 'attempt', 'experiment', 'explore', 'sample', 'tackle'],
  'use': ['leverage', 'utilize', 'apply', 'employ', 'harness', 'master'],
  'find': ['discover', 'uncover', 'reveal', 'locate', 'spot', 'hunt'],
  'buy': ['grab', 'score', 'snag', 'get', 'pick up', 'invest in'],
  'start': ['begin', 'launch', 'kick off', 'dive into', 'jumpstart', 'initiate'],
  'stop': ['quit', 'end', 'avoid', 'ditch', 'drop', 'eliminate'],
  'need': ['must have', 'require', 'want', 'should get', 'deserve'],
  'know': ['understand', 'realize', 'discover', 'learn', 'recognize'],
  'think': ['believe', 'assume', 'expect', 'suppose', 'consider'],
  'show': ['reveal', 'demonstrate', 'expose', 'present', 'unveil', 'display'],
  'tell': ['reveal', 'share', 'expose', 'explain', 'confess', 'admit'],
  'help': ['assist', 'guide', 'support', 'save', 'rescue', 'boost'],
  'change': ['transform', 'revolutionize', 'upgrade', 'evolve', 'shift', 'flip'],
  'fix': ['solve', 'repair', 'cure', 'heal', 'correct', 'rescue'],
  'review': ['test', 'rate', 'analyze', 'examine', 'break down', 'judge'],
  'compare': ['vs', 'battle', 'face off', 'test against', 'rank'],
  'explain': ['break down', 'decode', 'demystify', 'simplify', 'reveal'],
  'react': ['respond', 'watch', 'review', 'experience', 'witness'],
  'rank': ['rate', 'tier', 'score', 'judge', 'compare'],
  
  // Adjectives - intensity boosters
  'good': ['amazing', 'incredible', 'insane', 'perfect', 'unreal', 'elite'],
  'bad': ['terrible', 'horrible', 'worst', 'awful', 'trash', 'brutal'],
  'best': ['ultimate', 'greatest', '#1', 'top-tier', 'god-tier', 'elite', 'S-tier'],
  'worst': ['most terrible', 'absolute trash', 'F-tier', 'bottom-tier', 'garbage'],
  'new': ['brand new', 'latest', 'fresh', 'just released', '2024', 'updated'],
  'old': ['classic', 'vintage', 'legendary', 'OG', 'original', 'retro'],
  'big': ['massive', 'huge', 'giant', 'insane', 'mega', 'enormous'],
  'small': ['tiny', 'mini', 'micro', 'compact', 'pocket-sized'],
  'fast': ['instant', 'quick', 'rapid', 'lightning', 'speed', 'in seconds'],
  'easy': ['simple', 'effortless', 'foolproof', 'beginner-friendly', 'anyone can'],
  'hard': ['impossible', 'challenging', 'brutal', 'insane', 'extreme'],
  'free': ['$0', 'no cost', 'zero dollars', 'completely free', 'at no cost'],
  'cheap': ['budget', 'affordable', 'under $X', 'low-cost', 'dirt cheap', 'bargain'],
  'expensive': ['premium', 'luxury', 'high-end', '$X,000', 'elite', 'pro-level'],
  'important': ['critical', 'essential', 'crucial', 'must-know', 'vital'],
  'simple': ['easy', 'straightforward', 'basic', 'no-brainer', 'effortless'],
  'different': ['unique', 'unusual', 'unexpected', 'weird', 'strange', 'rare'],
  'secret': ['hidden', 'unknown', 'underground', 'insider', 'classified'],
  'real': ['actual', 'honest', 'true', 'genuine', 'authentic', 'raw'],
  'fake': ['scam', 'fraud', 'false', 'counterfeit', 'phony', 'exposed'],
  'amazing': ['incredible', 'insane', 'mind-blowing', 'unbelievable', 'unreal'],
  'beautiful': ['gorgeous', 'stunning', 'breathtaking', 'aesthetic', 'dreamy'],
  'ugly': ['hideous', 'terrible', 'awful', 'cursed', 'nightmare'],
  'funny': ['hilarious', 'hysterical', 'comedy gold', 'LOL', 'too funny'],
  'scary': ['terrifying', 'creepy', 'nightmare', 'disturbing', 'haunting'],
  'interesting': ['fascinating', 'wild', 'crazy', 'mind-blowing', 'eye-opening'],
  'boring': ['dull', 'tired', 'overrated', 'meh', 'underwhelming'],
  
  // Nouns - common YouTube nouns
  'video': ['footage', 'clip', 'content', 'watch', 'vlog'],
  'thing': ['hack', 'trick', 'secret', 'tip', 'method', 'technique'],
  'things': ['hacks', 'tricks', 'secrets', 'tips', 'methods', 'ways'],
  'way': ['method', 'trick', 'hack', 'technique', 'strategy', 'approach'],
  'ways': ['methods', 'tricks', 'hacks', 'techniques', 'strategies', 'steps'],
  'problem': ['issue', 'mistake', 'error', 'nightmare', 'disaster', 'fail'],
  'mistake': ['error', 'fail', 'blunder', 'disaster', 'rookie error'],
  'money': ['cash', '$$$', 'income', 'profit', 'revenue', 'wealth'],
  'time': ['hours', 'minutes', 'days', 'seconds', 'moments', 'instantly'],
  'people': ['everyone', 'viewers', 'subscribers', 'fans', 'beginners', 'pros'],
  'person': ['someone', 'anyone', 'everyone', 'pro', 'beginner', 'expert'],
  'reason': ['why', 'factor', 'cause', 'proof', 'evidence'],
  'reasons': ['why', 'factors', 'causes', 'proofs', 'explanations'],
  'tip': ['hack', 'trick', 'secret', 'strategy', 'pro tip', 'life hack'],
  'tips': ['hacks', 'tricks', 'secrets', 'strategies', 'pro tips'],
  'guide': ['tutorial', 'masterclass', 'breakdown', 'deep dive', 'walkthrough'],
  'tutorial': ['guide', 'how-to', 'masterclass', 'lesson', 'walkthrough'],
  'review': ['honest opinion', 'breakdown', 'deep dive', 'verdict', 'test'],
  'opinion': ['take', 'hot take', 'thoughts', 'verdict', 'honest review'],
  'truth': ['reality', 'facts', 'honest truth', 'real story', 'what they hide'],
  'result': ['outcome', 'transformation', 'before & after', 'final result'],
  'results': ['outcomes', 'transformations', 'before & after', 'final results'],
  'game': ['gameplay', 'playthrough', 'match', 'session', 'challenge'],
  'food': ['meal', 'recipe', 'dish', 'cuisine', 'eats', 'feast'],
  'house': ['home', 'mansion', 'place', 'apartment', 'crib', 'property'],
  'car': ['vehicle', 'ride', 'whip', 'machine', 'beast'],
  'phone': ['device', 'smartphone', 'mobile', 'flagship', 'gadget'],
  
  // Numbers - alternative phrasings
  '3': ['three', '3x', 'triple', 'trio'],
  '5': ['five', '5x', 'top 5', 'quintuple'],
  '7': ['seven', '7x', 'top 7', 'lucky 7'],
  '10': ['ten', '10x', 'top 10', 'decade'],
  '100': ['hundred', '100x', 'century', 'triple digits'],
  
  // Filler words to remove/replace
  'very': ['incredibly', 'extremely', 'insanely', 'ultra', 'super'],
  'really': ['truly', 'actually', 'genuinely', 'seriously', 'legitimately'],
  'just': ['simply', 'only', 'merely', '', 'literally'],
  'actually': ['really', 'literally', 'genuinely', 'seriously', ''],
  'basically': ['essentially', 'simply', '', 'fundamentally'],
  
  // YouTube-specific power swaps
  'i': ['we', '', 'my journey', 'my story'],
  'my': ['our', 'the', 'this', 'ultimate'],
  'this': ['the', 'my', 'ultimate', ''],
  'the': ['this', 'my', 'our', 'ultimate', ''],
};

// Power word categories for smart suggestions
const powerWordCategories = {
  urgency: ['now', 'today', 'immediately', 'urgent', 'limited', 'expires', 'hurry', 'fast', 'quick', 'instant'],
  curiosity: ['secret', 'hidden', 'unknown', 'revealed', 'exposed', 'truth', 'mystery', 'shocking', 'surprising'],
  value: ['free', 'bonus', 'exclusive', 'premium', 'ultimate', 'complete', 'full', 'everything', 'all'],
  emotion: ['amazing', 'incredible', 'insane', 'mind-blowing', 'unbelievable', 'epic', 'legendary', 'perfect'],
  fear: ['avoid', 'never', 'stop', 'warning', 'danger', 'mistake', 'fail', 'worst', 'terrible', 'nightmare'],
  social: ['everyone', 'viral', 'trending', 'famous', 'celebrity', 'millions', 'world'],
  specificity: ['exactly', 'step-by-step', 'proven', 'tested', 'scientific', 'guaranteed', 'works'],
  comparison: ['vs', 'better', 'best', 'worst', 'compared', 'versus', 'winner', 'loser', 'ranked'],
};

// Get word swap suggestions
app.post('/api/word-swap', (req, res) => {
  try {
    const { word, context, fullTitle } = req.body;
    
    if (!word) {
      return res.status(400).json({ error: 'Word is required' });
    }
    
    const lowerWord = word.toLowerCase().trim();
    const suggestions = [];
    
    // 1. Direct dictionary matches
    if (wordSwapDictionary[lowerWord]) {
      wordSwapDictionary[lowerWord].forEach(alt => {
        if (alt !== '') {
          suggestions.push({
            word: alt,
            type: 'synonym',
            description: 'Alternative phrasing'
          });
        } else {
          suggestions.push({
            word: '[remove]',
            type: 'remove',
            description: 'Try removing this word'
          });
        }
      });
    }
    
    // 2. Power word upgrades if current word is weak
    const weakWords = ['good', 'bad', 'nice', 'great', 'cool', 'interesting', 'very', 'really', 'just', 'things', 'stuff'];
    if (weakWords.includes(lowerWord)) {
      // Suggest power words from relevant categories
      const powerSuggestions = [];
      Object.entries(powerWordCategories).forEach(([category, words]) => {
        words.slice(0, 2).forEach(pw => {
          if (!suggestions.find(s => s.word.toLowerCase() === pw)) {
            powerSuggestions.push({
              word: pw,
              type: 'power',
              description: `Power word (${category})`
            });
          }
        });
      });
      suggestions.push(...powerSuggestions.slice(0, 5));
    }
    
    // 3. Context-aware suggestions based on position in title
    if (context === 'start') {
      // First word suggestions - strong openers
      const openers = ['How', 'Why', 'What', 'The', 'This', 'I', 'My', 'Watch', 'Stop', 'Never', 'Always', 'Warning:', 'Finally!'];
      openers.forEach(opener => {
        if (opener.toLowerCase() !== lowerWord && !suggestions.find(s => s.word.toLowerCase() === opener.toLowerCase())) {
          suggestions.push({
            word: opener,
            type: 'opener',
            description: 'Strong title opener'
          });
        }
      });
    }
    
    // 4. Number suggestions if word could be a quantity
    const quantityWords = ['some', 'many', 'few', 'several', 'multiple', 'various', 'lot', 'lots'];
    if (quantityWords.includes(lowerWord)) {
      ['3', '5', '7', '10', '15', '20', '100'].forEach(num => {
        suggestions.push({
          word: num,
          type: 'number',
          description: 'Specific number (more compelling)'
        });
      });
    }
    
    // 5. Trending alternatives (if we have trending data cached)
    // This provides real alternatives from current trending titles
    
    // 6. Remove duplicates and limit
    const uniqueSuggestions = [];
    const seenWords = new Set();
    
    suggestions.forEach(s => {
      const key = s.word.toLowerCase();
      if (!seenWords.has(key) && key !== lowerWord) {
        seenWords.add(key);
        uniqueSuggestions.push(s);
      }
    });
    
    // 7. Calculate score impact preview for top suggestions
    if (fullTitle && uniqueSuggestions.length > 0) {
      // We'll let the frontend handle score preview to avoid complex scoring here
    }
    
    res.json({
      originalWord: word,
      suggestions: uniqueSuggestions.slice(0, 12),
      hasDirectMatch: !!wordSwapDictionary[lowerWord]
    });
    
  } catch (error) {
    console.error('Word swap error:', error);
    res.status(500).json({ error: 'Failed to get word suggestions' });
  }
});

// Get all power words by category
app.get('/api/power-words', (req, res) => {
  res.json({
    categories: powerWordCategories,
    total: Object.values(powerWordCategories).flat().length
  });
});

// ============================================
// CONTENT BRIEF GENERATOR
// ============================================
// Generate a production brief from a title to help create videos that deliver on the title's promise

app.post('/api/content-brief', express.json(), (req, res) => {
  try {
    const { title, contentType } = req.body;
    
    if (!title || title.trim().length < 3) {
      return res.status(400).json({ error: 'Title is required (minimum 3 characters)' });
    }
    
    const brief = generateContentBrief(title.trim(), contentType);
    res.json(brief);
    
  } catch (error) {
    console.error('Content brief error:', error);
    res.status(500).json({ error: 'Failed to generate content brief' });
  }
});

function generateContentBrief(title, contentType = 'auto') {
  const lowerTitle = title.toLowerCase();
  const words = title.split(/\s+/).filter(w => w.length > 0);
  
  // ===== DETECT CONTENT TYPE =====
  const detectedType = detectContentType(lowerTitle, words);
  const finalType = contentType === 'auto' ? detectedType : contentType;
  
  // ===== EXTRACT KEY PROMISES FROM TITLE =====
  const promises = extractTitlePromises(title, lowerTitle);
  
  // ===== GENERATE HOOK SUGGESTIONS =====
  const hooks = generateHookSuggestions(title, lowerTitle, finalType);
  
  // ===== GENERATE KEY POINTS TO COVER =====
  const keyPoints = generateKeyPoints(title, lowerTitle, finalType, promises);
  
  // ===== VIDEO STRUCTURE RECOMMENDATION =====
  const structure = recommendVideoStructure(finalType, promises);
  
  // ===== SUGGESTED VIDEO LENGTH =====
  const lengthRec = suggestVideoLength(finalType, keyPoints);
  
  // ===== THUMBNAIL DIRECTION =====
  const thumbnailDirection = generateThumbnailDirection(title, finalType, promises);
  
  // ===== CALL TO ACTION IDEAS =====
  const ctaIdeas = generateCTAIdeas(finalType, promises);
  
  // ===== AUDIENCE EXPECTATION =====
  const audienceExpectation = analyzeAudienceExpectation(title, lowerTitle, finalType);
  
  // ===== POTENTIAL PITFALLS =====
  const pitfalls = identifyContentPitfalls(title, finalType, promises);
  
  // ===== RETENTION HOOKS =====
  const retentionHooks = generateRetentionHooks(finalType, keyPoints);
  
  return {
    title,
    contentType: finalType,
    detectedType,
    
    // Core Brief Sections
    hooks,
    keyPoints,
    structure,
    
    // Production Guidance
    suggestedLength: lengthRec,
    thumbnailDirection,
    ctaIdeas,
    
    // Audience & Delivery
    audienceExpectation,
    promises,
    pitfalls,
    retentionHooks,
    
    // Meta
    generatedAt: new Date().toISOString()
  };
}

function detectContentType(lowerTitle, words) {
  // Tutorial/How-to
  if (/^how (to|i)|tutorial|guide|learn|step[- ]by[- ]step|beginner/i.test(lowerTitle)) {
    return 'tutorial';
  }
  
  // Review
  if (/review|honest|unboxing|first look|hands[- ]on|tested|worth it/i.test(lowerTitle)) {
    return 'review';
  }
  
  // Listicle
  if (/^\d+\s|top\s+\d+|\d+\s+(ways|things|tips|tricks|reasons|mistakes|secrets|hacks)/i.test(lowerTitle)) {
    return 'listicle';
  }
  
  // Comparison
  if (/\bvs\.?\b|versus|compared|better|comparison|which (one|is)|face[- ]off/i.test(lowerTitle)) {
    return 'comparison';
  }
  
  // Story/Vlog
  if (/i (tried|spent|lived|ate|went|did|bought|made)|day in|vlog|storytime|what happened/i.test(lowerTitle)) {
    return 'story';
  }
  
  // Challenge
  if (/challenge|24 hours|for a (day|week|month)|experiment|can i/i.test(lowerTitle)) {
    return 'challenge';
  }
  
  // Reaction
  if (/react|reacting|reaction|watching|responding/i.test(lowerTitle)) {
    return 'reaction';
  }
  
  // News/Update
  if (/breaking|just happened|update|announced|leaked|official|confirmed|news/i.test(lowerTitle)) {
    return 'news';
  }
  
  // Entertainment/Comedy
  if (/funny|hilarious|funniest|try not to|prank|roast|exposed|drama/i.test(lowerTitle)) {
    return 'entertainment';
  }
  
  // Explanation/Essay
  if (/explained|why (do|does|is|are|did)|the (truth|problem|reason)|deep dive/i.test(lowerTitle)) {
    return 'explainer';
  }
  
  // Gaming
  if (/gameplay|playthrough|let'?s play|speedrun|no damage|world record/i.test(lowerTitle)) {
    return 'gaming';
  }
  
  return 'general';
}

function extractTitlePromises(title, lowerTitle) {
  const promises = [];
  
  // Number promises (e.g., "5 tips" = promise 5 specific tips)
  const numberMatch = lowerTitle.match(/(\d+)\s+(tips|tricks|ways|things|reasons|secrets|hacks|mistakes|steps|ideas|methods)/i);
  if (numberMatch) {
    promises.push({
      type: 'quantity',
      text: `Deliver exactly ${numberMatch[1]} ${numberMatch[2]}`,
      importance: 'critical'
    });
  }
  
  // Time promises
  const timeMatch = lowerTitle.match(/in\s+(\d+)\s+(minutes?|hours?|days?|seconds?)/i);
  if (timeMatch) {
    promises.push({
      type: 'time',
      text: `Show results achievable in ${timeMatch[1]} ${timeMatch[2]}`,
      importance: 'high'
    });
  }
  
  // Result promises
  if (/will change|transform|never.*again|life-changing|game-?changer/i.test(lowerTitle)) {
    promises.push({
      type: 'transformation',
      text: 'Show clear before/after transformation or impact',
      importance: 'high'
    });
  }
  
  // Secret/Reveal promises
  if (/secret|hidden|they don'?t want|no one tells|truth about/i.test(lowerTitle)) {
    promises.push({
      type: 'exclusive',
      text: 'Reveal genuinely uncommon or insider information',
      importance: 'critical'
    });
  }
  
  // Easy/Simple promises
  if (/easy|simple|anyone can|beginner|no experience/i.test(lowerTitle)) {
    promises.push({
      type: 'accessibility',
      text: 'Content must be genuinely accessible to beginners',
      importance: 'high'
    });
  }
  
  // Money promises
  const moneyMatch = lowerTitle.match(/\$[\d,]+|(\d+)k?\s*(dollars?|bucks)/i);
  if (moneyMatch) {
    promises.push({
      type: 'financial',
      text: 'Prove/show the financial claim with evidence',
      importance: 'critical'
    });
  }
  
  // Comparison promises
  if (/vs\.?|versus|better than|compared/i.test(lowerTitle)) {
    promises.push({
      type: 'comparison',
      text: 'Provide fair, thorough comparison with clear verdict',
      importance: 'high'
    });
  }
  
  // Question promises
  if (/\?$/.test(title)) {
    promises.push({
      type: 'answer',
      text: 'Actually answer the question posed in the title',
      importance: 'critical'
    });
  }
  
  // Review/Honest promises
  if (/honest|real|unbiased|truth/i.test(lowerTitle)) {
    promises.push({
      type: 'authenticity',
      text: 'Include genuine criticisms, not just positives',
      importance: 'high'
    });
  }
  
  // Ultimate/Complete promises
  if (/ultimate|complete|everything|all you need/i.test(lowerTitle)) {
    promises.push({
      type: 'comprehensiveness',
      text: 'Cover the topic thoroughly - don\'t leave gaps',
      importance: 'high'
    });
  }
  
  return promises;
}

function generateHookSuggestions(title, lowerTitle, contentType) {
  const hooks = [];
  
  // Type-specific hooks
  const hooksByType = {
    tutorial: [
      { text: "Open with the end result - show what they'll be able to do", timing: '0-5 sec' },
      { text: "State the common mistake most people make", timing: '5-10 sec' },
      { text: "Quick preview of the transformation/outcome", timing: '0-3 sec' }
    ],
    review: [
      { text: "Start with your verdict - don't make them wait", timing: '0-10 sec' },
      { text: "Show the product in action immediately", timing: '0-5 sec' },
      { text: "State the ONE thing viewers need to know", timing: '5-15 sec' }
    ],
    listicle: [
      { text: "Tease the best/most surprising item from your list", timing: '0-10 sec' },
      { text: "Show a quick montage preview of all items", timing: '0-15 sec' },
      { text: "Start with #1 if it's strong, or tease a later item", timing: '0-5 sec' }
    ],
    comparison: [
      { text: "State which one wins (then explain why)", timing: '0-15 sec' },
      { text: "Show both products side-by-side immediately", timing: '0-5 sec' },
      { text: "Highlight the key difference that matters most", timing: '5-15 sec' }
    ],
    story: [
      { text: "Start at the most dramatic/interesting moment", timing: '0-10 sec' },
      { text: "Open with the stakes - what was at risk", timing: '0-15 sec' },
      { text: "Quick flash-forward to the payoff", timing: '0-5 sec' }
    ],
    challenge: [
      { text: "Show a glimpse of the hardest moment", timing: '0-10 sec' },
      { text: "State the rules and stakes clearly", timing: '5-20 sec' },
      { text: "Tease whether you succeeded or failed", timing: '0-5 sec' }
    ],
    explainer: [
      { text: "State the counter-intuitive truth upfront", timing: '0-15 sec' },
      { text: "Open with the question everyone's asking", timing: '0-10 sec' },
      { text: "Present a surprising statistic or fact", timing: '0-10 sec' }
    ],
    news: [
      { text: "Lead with the most important fact", timing: '0-5 sec' },
      { text: "State why this matters to the viewer", timing: '5-15 sec' },
      { text: "Show evidence/source immediately", timing: '0-10 sec' }
    ],
    entertainment: [
      { text: "Start with the funniest/most shocking moment", timing: '0-5 sec' },
      { text: "Set up the premise with high energy", timing: '0-10 sec' },
      { text: "Tease what's coming without spoiling", timing: '0-15 sec' }
    ],
    gaming: [
      { text: "Show the craziest gameplay moment first", timing: '0-5 sec' },
      { text: "State what makes this run/game special", timing: '0-15 sec' },
      { text: "Quick montage of highlights", timing: '0-10 sec' }
    ],
    reaction: [
      { text: "Show your most genuine reaction moment first", timing: '0-10 sec' },
      { text: "Briefly explain what you're reacting to", timing: '5-15 sec' },
      { text: "Tease how your opinion changed", timing: '0-10 sec' }
    ],
    general: [
      { text: "Lead with your most valuable insight", timing: '0-15 sec' },
      { text: "State what viewers will learn/gain", timing: '0-10 sec' },
      { text: "Open with a question that hooks curiosity", timing: '0-5 sec' }
    ]
  };
  
  hooks.push(...(hooksByType[contentType] || hooksByType.general));
  
  // Universal hooks based on title elements
  if (/secret|hidden|they don'?t/i.test(lowerTitle)) {
    hooks.unshift({ text: "Open with 'This is what [authority] doesn't want you to know...'", timing: '0-5 sec', type: 'mystery' });
  }
  
  if (/mistake|wrong|stop doing/i.test(lowerTitle)) {
    hooks.unshift({ text: "Call out the common mistake immediately", timing: '0-10 sec', type: 'problem' });
  }
  
  return hooks;
}

function generateKeyPoints(title, lowerTitle, contentType, promises) {
  const keyPoints = [];
  
  // Extract potential topics from title
  const importantWords = title
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3)
    .filter(w => !/^(this|that|what|when|where|which|about|with|from|your|have|will|into|they|them|than|more|most|just|only|also|even|very|really|some|many|much|like|best|worst|good|great|first|last|new|old|one|two|three|ways|tips|things)$/i.test(w));
  
  // Content-type specific structure
  const structureByType = {
    tutorial: [
      { point: 'Prerequisites/What you need', note: 'List everything needed upfront' },
      { point: 'Core concept explanation', note: 'Explain WHY before HOW' },
      { point: 'Step-by-step walkthrough', note: 'Break into digestible steps' },
      { point: 'Common mistakes to avoid', note: 'Add value beyond basics' },
      { point: 'Final result demonstration', note: 'Show the payoff' }
    ],
    review: [
      { point: 'Quick verdict/rating', note: 'Don\'t bury the lead' },
      { point: 'Key features overview', note: 'What it does' },
      { point: 'Hands-on experience', note: 'Your actual usage' },
      { point: 'Pros and cons', note: 'Be balanced and honest' },
      { point: 'Who is this for?', note: 'Help viewers self-select' },
      { point: 'Value assessment', note: 'Is it worth the price/time?' }
    ],
    listicle: [
      { point: 'Brief intro (keep short!)', note: 'Don\'t pad - get to the list' },
      { point: 'Each item with clear value', note: 'Why each item matters' },
      { point: 'Order strategically', note: 'Save best for last OR lead with best' },
      { point: 'Quick summary/winner', note: 'End with actionable takeaway' }
    ],
    comparison: [
      { point: 'What\'s being compared and why', note: 'Context for the comparison' },
      { point: 'Key criteria/factors', note: 'How you\'ll judge them' },
      { point: 'Side-by-side on each factor', note: 'Fair, direct comparison' },
      { point: 'Clear winner per category', note: 'Don\'t be wishy-washy' },
      { point: 'Overall verdict', note: 'Who should buy which?' }
    ],
    story: [
      { point: 'Set the scene', note: 'Quick context, then action' },
      { point: 'Build tension/stakes', note: 'What could go wrong?' },
      { point: 'Key turning points', note: 'The moments that matter' },
      { point: 'Resolution', note: 'What happened?' },
      { point: 'Lesson/reflection', note: 'What did you learn?' }
    ],
    explainer: [
      { point: 'The question/mystery', note: 'What we\'re exploring' },
      { point: 'Common misconceptions', note: 'What people get wrong' },
      { point: 'The actual explanation', note: 'The real answer' },
      { point: 'Evidence/examples', note: 'Proof and illustration' },
      { point: 'Implications', note: 'Why this matters' }
    ],
    general: [
      { point: 'Hook/intro', note: 'Get attention fast' },
      { point: 'Main content', note: 'Deliver on the title' },
      { point: 'Supporting points', note: 'Add depth and value' },
      { point: 'Conclusion', note: 'Summarize and call to action' }
    ]
  };
  
  keyPoints.push(...(structureByType[contentType] || structureByType.general));
  
  // Add promise-specific points
  promises.forEach(promise => {
    if (promise.type === 'quantity') {
      keyPoints.unshift({ 
        point: promise.text, 
        note: '⚠️ CRITICAL: Viewers will count!', 
        priority: 'critical' 
      });
    }
  });
  
  return keyPoints;
}

function recommendVideoStructure(contentType, promises) {
  const structures = {
    tutorial: {
      name: 'Tutorial Flow',
      sections: ['Hook (result preview)', 'Context/Prerequisites', 'Step-by-step guide', 'Pro tips/mistakes', 'Final demo + CTA'],
      pacing: 'Medium - clear and methodical'
    },
    review: {
      name: 'Review Structure',
      sections: ['Quick verdict', 'Overview', 'Deep dive (features)', 'Real-world use', 'Pros/cons', 'Recommendation'],
      pacing: 'Medium - thorough but not slow'
    },
    listicle: {
      name: 'List Format',
      sections: ['Quick intro', 'Item 1', '...items...', 'Final item (make it good)', 'Summary/Top pick'],
      pacing: 'Fast - keep momentum between items'
    },
    comparison: {
      name: 'Comparison Framework',
      sections: ['Intro (what & why)', 'Criteria setup', 'Factor-by-factor comparison', 'Verdict', 'Recommendations'],
      pacing: 'Medium - fair time to each option'
    },
    story: {
      name: 'Narrative Arc',
      sections: ['Cold open (dramatic moment)', 'Setup', 'Rising action', 'Climax', 'Resolution', 'Reflection'],
      pacing: 'Variable - build tension, release'
    },
    challenge: {
      name: 'Challenge Format',
      sections: ['Rules & stakes', 'Attempt', 'Struggles/fails', 'Progress', 'Result', 'Reflection'],
      pacing: 'Fast with emotional peaks'
    },
    explainer: {
      name: 'Essay Structure',
      sections: ['Hook question', 'Background', 'Main thesis', 'Evidence', 'Counterpoints', 'Conclusion'],
      pacing: 'Medium - intellectual but engaging'
    },
    news: {
      name: 'News Format',
      sections: ['Headline/breaking info', 'Details', 'Context', 'Implications', 'Your take'],
      pacing: 'Fast - get info out quickly'
    },
    entertainment: {
      name: 'Entertainment Flow',
      sections: ['Cold open (best moment)', 'Setup', 'Main content', 'Callbacks/payoffs', 'Ending'],
      pacing: 'Fast - keep energy high'
    },
    gaming: {
      name: 'Gaming Structure',
      sections: ['Highlight teaser', 'Context', 'Main gameplay', 'Key moments', 'Result/wrap-up'],
      pacing: 'Match the game\'s energy'
    },
    general: {
      name: 'Standard Structure',
      sections: ['Hook', 'Intro', 'Main content', 'Supporting content', 'Conclusion', 'CTA'],
      pacing: 'Varies by content'
    }
  };
  
  return structures[contentType] || structures.general;
}

function suggestVideoLength(contentType, keyPoints) {
  const baseLengths = {
    tutorial: { min: 8, optimal: 12, max: 20, note: 'Long enough to teach, short enough to hold attention' },
    review: { min: 8, optimal: 15, max: 25, note: 'Thorough but respect viewer time' },
    listicle: { min: 5, optimal: 10, max: 15, note: 'About 1 min per item is good' },
    comparison: { min: 10, optimal: 15, max: 25, note: 'Fair time to each option' },
    story: { min: 10, optimal: 15, max: 30, note: 'As long as the story needs' },
    challenge: { min: 10, optimal: 18, max: 30, note: 'Long enough for journey, edited tight' },
    explainer: { min: 10, optimal: 18, max: 30, note: 'Depth matters for this format' },
    news: { min: 3, optimal: 8, max: 15, note: 'Get to the point quickly' },
    entertainment: { min: 8, optimal: 12, max: 20, note: 'Don\'t overstay - leave them wanting more' },
    gaming: { min: 10, optimal: 20, max: 45, note: 'Depends on game and format' },
    reaction: { min: 10, optimal: 15, max: 25, note: 'Balance reaction with commentary' },
    general: { min: 8, optimal: 12, max: 20, note: 'Quality over quantity' }
  };
  
  const length = baseLengths[contentType] || baseLengths.general;
  
  // Adjust based on content complexity
  if (keyPoints.length > 6) {
    length.optimal = Math.min(length.optimal + 5, length.max);
    length.note += ' (adjust up for more points)';
  }
  
  return length;
}

function generateThumbnailDirection(title, contentType, promises) {
  const directions = [];
  
  // Content-type specific
  const thumbnailByType = {
    tutorial: [
      'Show the end result prominently',
      'Before/after split if applicable',
      'Your face showing confidence/expertise',
      'Clean, uncluttered layout'
    ],
    review: [
      'Product as hero image',
      'Clear rating visual (stars, score, thumbs)',
      'Your expression (impressed, disappointed, surprised)',
      'Brand/product name visible'
    ],
    listicle: [
      'Number prominently displayed',
      'Collage of items OR single best item',
      'Curiosity-inducing "mystery" element',
      'Energetic, colorful design'
    ],
    comparison: [
      'Both options shown clearly',
      'VS or battle visual',
      'Winner highlighted if clickbaity',
      'Your face showing conflict/decision'
    ],
    story: [
      'Most dramatic moment',
      'Emotional facial expression',
      'Location/context visible',
      'Tension-building elements'
    ],
    challenge: [
      'You doing the challenge',
      'Extreme expression (struggle, shock)',
      'Challenge element clearly visible',
      'Timer or countdown if relevant'
    ],
    explainer: [
      'Question or mystery visual',
      'Intriguing/surprising element',
      'Your face showing curiosity',
      'Diagram or visual metaphor'
    ]
  };
  
  directions.push(...(thumbnailByType[contentType] || [
    'Clear subject/topic visual',
    'Engaging facial expression',
    'High contrast, readable text',
    'Uncluttered composition'
  ]));
  
  // Promise-specific additions
  if (promises.some(p => p.type === 'quantity')) {
    directions.unshift('Number visible and prominent');
  }
  if (promises.some(p => p.type === 'transformation')) {
    directions.unshift('Before/after or transformation visible');
  }
  if (promises.some(p => p.type === 'exclusive')) {
    directions.unshift('Add "exclusive" or "secret" visual cues');
  }
  
  return {
    elements: directions,
    textSuggestion: title.length > 40 ? 
      'Keep thumbnail text to 3-4 words max (title is long)' : 
      'Can use 4-6 words on thumbnail',
    colorTip: 'Use contrasting colors that pop against YouTube red/white UI',
    faceTip: 'Face thumbnails typically get 30% more clicks - show genuine emotion'
  };
}

function generateCTAIdeas(contentType, promises) {
  const ctas = [];
  
  // Content-specific CTAs
  const ctasByType = {
    tutorial: [
      'Show me your results in the comments!',
      'Which step was most helpful?',
      'Save this for later - hit subscribe so you don\'t miss the next tutorial',
      'Try this and let me know how it goes'
    ],
    review: [
      'Would you buy this? Let me know below',
      'Check the links in description for deals',
      'What should I review next?',
      'Subscribe for honest reviews every week'
    ],
    listicle: [
      'Which one was your favorite?',
      'What would you add to this list?',
      'Save this video to reference later',
      'Hit subscribe for more [topic] lists'
    ],
    comparison: [
      'Which would YOU choose?',
      'Vote in the comments: [Option A] or [Option B]',
      'Did I miss anything? Let me know',
      'Subscribe for more comparison videos'
    ],
    story: [
      'Have you experienced something similar?',
      'What would you have done?',
      'Subscribe to follow my journey',
      'Drop a comment if this resonated with you'
    ],
    general: [
      'Let me know your thoughts in the comments',
      'Subscribe for more content like this',
      'Like this video if you found it helpful',
      'Check out my other videos on this topic'
    ]
  };
  
  ctas.push(...(ctasByType[contentType] || ctasByType.general));
  
  // Add engagement-specific CTAs
  ctas.push('Ask viewers a specific question to boost comments');
  
  return ctas;
}

function analyzeAudienceExpectation(title, lowerTitle, contentType) {
  const expectations = {
    mindset: '',
    patience: '',
    expertise: '',
    wants: []
  };
  
  // Mindset
  if (/beginner|first time|new to|getting started/i.test(lowerTitle)) {
    expectations.mindset = 'Learning mode - patient, wants hand-holding';
    expectations.expertise = 'Beginner - explain basics, avoid jargon';
  } else if (/advanced|pro|expert|masterclass/i.test(lowerTitle)) {
    expectations.mindset = 'Optimization mode - wants efficiency, depth';
    expectations.expertise = 'Advanced - skip basics, go deep';
  } else if (/quick|fast|under \d+/i.test(lowerTitle)) {
    expectations.mindset = 'Efficiency mode - wants speed, no fluff';
    expectations.patience = 'Low - get to the point immediately';
  } else {
    expectations.mindset = 'Curious/interested - open to learning';
    expectations.expertise = 'Mixed - balance accessibility with depth';
  }
  
  // Patience level
  if (/explained|deep dive|complete|ultimate/i.test(lowerTitle)) {
    expectations.patience = 'High - willing to invest time for value';
  } else if (!expectations.patience) {
    expectations.patience = 'Medium - needs early payoff to stay';
  }
  
  // What they want
  if (/how to|tutorial|guide/i.test(lowerTitle)) {
    expectations.wants.push('Step-by-step instructions they can follow');
  }
  if (/why|reason|truth/i.test(lowerTitle)) {
    expectations.wants.push('Understanding and insight');
  }
  if (/best|top|review/i.test(lowerTitle)) {
    expectations.wants.push('Recommendations they can trust');
  }
  if (/secret|hidden|hack/i.test(lowerTitle)) {
    expectations.wants.push('Insider knowledge they can\'t find elsewhere');
  }
  if (/money|income|earn|make/i.test(lowerTitle)) {
    expectations.wants.push('Actionable steps to make/save money');
  }
  
  if (expectations.wants.length === 0) {
    expectations.wants.push('Value and entertainment matching the title');
  }
  
  return expectations;
}

function identifyContentPitfalls(title, contentType, promises) {
  const pitfalls = [];
  
  // Universal pitfalls
  pitfalls.push({
    trap: 'Clickbait mismatch',
    description: 'Title promises something the video doesn\'t deliver',
    prevention: 'Ensure every title promise is fulfilled'
  });
  
  // Quantity-related pitfalls
  if (promises.some(p => p.type === 'quantity')) {
    pitfalls.push({
      trap: 'Missing items',
      description: 'Promising X items but delivering fewer',
      prevention: 'Count your items before finalizing - viewers WILL count'
    });
  }
  
  // Time-related pitfalls
  if (promises.some(p => p.type === 'time')) {
    pitfalls.push({
      trap: 'Unrealistic timeline',
      description: 'Promising "in 5 minutes" but requiring hours of work',
      prevention: 'Time your process and be honest about actual time needed'
    });
  }
  
  // Content-type specific pitfalls
  const pitfallsByType = {
    tutorial: [{
      trap: 'Skipping steps',
      description: 'Assuming viewer knowledge, missing crucial steps',
      prevention: 'Test your tutorial with a beginner'
    }],
    review: [{
      trap: 'Being too positive',
      description: 'Sounding like a paid ad rather than honest review',
      prevention: 'Include at least 2-3 genuine criticisms'
    }],
    listicle: [{
      trap: 'Filler items',
      description: 'Padding list with weak entries to hit the number',
      prevention: 'Every item should be genuinely valuable'
    }],
    comparison: [{
      trap: 'Obvious bias',
      description: 'Clearly favoring one option unfairly',
      prevention: 'Give each option fair screen time and consideration'
    }],
    story: [{
      trap: 'Boring chronology',
      description: 'Starting from the beginning instead of the interesting part',
      prevention: 'Open with drama, then flashback if needed'
    }],
    explainer: [{
      trap: 'No clear answer',
      description: 'Exploring a question but never answering it',
      prevention: 'Have a clear thesis and deliver it'
    }]
  };
  
  pitfalls.push(...(pitfallsByType[contentType] || []));
  
  return pitfalls;
}

function generateRetentionHooks(contentType, keyPoints) {
  const hooks = [];
  
  // Pattern interrupts
  hooks.push({
    type: 'pattern-interrupt',
    timing: 'Every 60-90 seconds',
    examples: [
      'Change camera angle or zoom',
      'On-screen graphic or animation',
      'Quick transition effect',
      'B-roll footage cut'
    ]
  });
  
  // Curiosity loops
  hooks.push({
    type: 'curiosity-loop',
    timing: 'At section transitions',
    examples: [
      '"But here\'s where it gets interesting..."',
      '"Now this next part is crucial..."',
      '"Stay with me because this changes everything..."',
      '"The next one is my favorite..."'
    ]
  });
  
  // Progress indicators
  if (keyPoints.length >= 4) {
    hooks.push({
      type: 'progress-indicator',
      timing: 'After each major section',
      examples: [
        'Show numbered progress (2/5)',
        'Visual checklist on screen',
        'Quick recap of what\'s covered'
      ]
    });
  }
  
  // Value previews
  hooks.push({
    type: 'value-preview',
    timing: 'First 30 seconds and mid-video',
    examples: [
      '"By the end of this video, you\'ll know..."',
      '"Coming up, I\'ll show you..."',
      '"Don\'t skip ahead - the best part is at [timestamp]"'
    ]
  });
  
  return hooks;
}

// ============================================
// DESCRIPTION & TAGS GENERATOR
// ============================================

// Generate YouTube description, tags, and pinned comment from title
app.post('/api/generate-metadata', (req, res) => {
  try {
    const { title, niche, channelName = 'Your Channel', includeTimestamps = true } = req.body;
    
    if (!title || title.trim().length === 0) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    const result = generateVideoMetadata(title.trim(), niche, channelName, includeTimestamps);
    res.json(result);
  } catch (error) {
    console.error('Metadata generation error:', error);
    res.status(500).json({ error: 'Failed to generate metadata' });
  }
});

function generateVideoMetadata(title, niche, channelName, includeTimestamps) {
  const lowerTitle = title.toLowerCase();
  const contentType = detectContentType(title);
  
  // Extract key elements from title
  const keywords = extractKeywordsFromTitle(title);
  const mainTopic = extractMainTopic(title);
  const promises = extractTitlePromises(title, lowerTitle);
  
  // Generate description
  const description = generateDescription(title, contentType, mainTopic, keywords, channelName, includeTimestamps, promises);
  
  // Generate tags
  const tags = generateYouTubeTags(title, keywords, mainTopic, niche);
  
  // Generate pinned comment
  const pinnedComment = generatePinnedComment(title, contentType, mainTopic);
  
  // Generate hashtags for description
  const hashtags = generateHashtags(keywords, mainTopic, niche);
  
  return {
    description,
    tags,
    pinnedComment,
    hashtags,
    metadata: {
      contentType,
      mainTopic,
      keywords: keywords.slice(0, 10)
    }
  };
}

function extractKeywordsFromTitle(title) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
    'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
    'my', 'your', 'his', 'her', 'its', 'our', 'their', 'what', 'which', 'who', 'whom',
    'how', 'why', 'when', 'where', 'all', 'each', 'every', 'both', 'few', 'more', 'most',
    'other', 'some', 'such', 'no', 'not', 'only', 'own', 'same', 'so', 'than', 'too',
    'very', 'just', 'can', 'about', 'into', 'through', 'during', 'before', 'after',
    'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here',
    'there', 'any', 'if', 'because', 'until', 'while', 'get', 'got', 'make', 'made',
    'really', 'actually', 'finally', 'never', 'always', 'ever', 'still', 'now', 've'
  ]);
  
  // Clean title and extract words
  const cleanTitle = title
    .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[^\w\s'-]/g, ' ')
    .toLowerCase();
  
  const words = cleanTitle.split(/\s+/).filter(w => 
    w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w)
  );
  
  // Extract phrases (2-3 word combinations)
  const phrases = [];
  const wordArray = cleanTitle.split(/\s+/).filter(w => w.length > 0);
  for (let i = 0; i < wordArray.length - 1; i++) {
    const bigram = `${wordArray[i]} ${wordArray[i + 1]}`;
    if (!stopWords.has(wordArray[i]) || !stopWords.has(wordArray[i + 1])) {
      phrases.push(bigram);
    }
    if (i < wordArray.length - 2) {
      const trigram = `${wordArray[i]} ${wordArray[i + 1]} ${wordArray[i + 2]}`;
      phrases.push(trigram);
    }
  }
  
  // Combine unique keywords
  const allKeywords = [...new Set([...words, ...phrases])];
  
  return allKeywords;
}

function extractMainTopic(title) {
  // Remove common patterns to find core topic
  let topic = title
    .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    .replace(/^(how to|why|what|the truth about|i tried|i spent|my|we|the)/i, '')
    .replace(/\s*(for beginners|tutorial|guide|explained|review|2024|2025|2026|\(.*?\)|\[.*?\])/gi, '')
    .replace(/[!?|]/g, '')
    .trim();
  
  // Get first meaningful phrase (3-5 words)
  const words = topic.split(/\s+/).slice(0, 5);
  return words.join(' ').trim() || title.substring(0, 30);
}

function generateDescription(title, contentType, mainTopic, keywords, channelName, includeTimestamps, promises) {
  const sections = [];
  
  // 1. Hook/Opening Line (based on content type)
  const hooks = {
    tutorial: [
      `Ready to master ${mainTopic}? This step-by-step guide has everything you need.`,
      `Learn ${mainTopic} the easy way. No fluff, just practical steps you can follow.`,
      `${mainTopic} made simple. By the end of this video, you'll know exactly what to do.`
    ],
    review: [
      `Is ${mainTopic} worth it? I put it to the test so you don't have to.`,
      `My honest take on ${mainTopic} after extensive testing. Here's what you need to know.`,
      `${mainTopic} - the good, the bad, and my final verdict.`
    ],
    listicle: [
      `Discover the best ${mainTopic} that actually work.`,
      `These ${mainTopic} will change the way you think about everything.`,
      `I've compiled the ultimate list of ${mainTopic}. Number [X] is a game-changer.`
    ],
    comparison: [
      `${mainTopic} - which one comes out on top? I break it all down.`,
      `The ultimate showdown: everything you need to know to make the right choice.`,
      `Comparing ${mainTopic} so you can make an informed decision.`
    ],
    story: [
      `This is the story of ${mainTopic}. What happened next changed everything.`,
      `You won't believe what happened with ${mainTopic}. Here's the full story.`,
      `${mainTopic} - a journey you need to see to believe.`
    ],
    challenge: [
      `I took on ${mainTopic} and the results surprised even me.`,
      `What happens when you commit to ${mainTopic}? I found out the hard way.`,
      `The ${mainTopic} challenge - here's how it went and what I learned.`
    ],
    explainer: [
      `${mainTopic} finally explained in a way that makes sense.`,
      `Ever wondered about ${mainTopic}? This video breaks it all down.`,
      `The truth about ${mainTopic} that most people get wrong.`
    ],
    general: [
      `Everything you need to know about ${mainTopic} in one video.`,
      `${mainTopic} - let's dive in and explore what this is all about.`,
      `Join me as we explore ${mainTopic} together.`
    ]
  };
  
  const hookOptions = hooks[contentType] || hooks.general;
  sections.push(hookOptions[Math.floor(Math.random() * hookOptions.length)]);
  
  // 2. Value proposition
  if (promises.length > 0) {
    const promiseText = promises.slice(0, 2).map(p => p.text).join(' and ');
    sections.push(`\nIn this video, you'll discover ${promiseText}.`);
  } else {
    sections.push(`\nIn this video, I cover everything you need to know about ${mainTopic}.`);
  }
  
  // 3. Timestamps placeholder
  if (includeTimestamps) {
    const timestampTemplates = {
      tutorial: [
        '0:00 Introduction',
        '0:45 What You\'ll Need',
        '1:30 Step 1 - Getting Started',
        '3:00 Step 2 - Main Process',
        '5:30 Step 3 - Finishing Up',
        '7:00 Pro Tips & Common Mistakes',
        '8:30 Final Results'
      ],
      review: [
        '0:00 Introduction',
        '0:30 First Impressions',
        '2:00 Key Features',
        '4:30 Real-World Testing',
        '6:00 Pros & Cons',
        '7:30 Final Verdict'
      ],
      listicle: [
        '0:00 Introduction',
        '0:30 #1',
        '2:00 #2',
        '3:30 #3',
        '5:00 #4',
        '6:30 #5',
        '8:00 Bonus Tip'
      ],
      general: [
        '0:00 Introduction',
        '1:00 Main Content',
        '5:00 Key Takeaways',
        '7:00 Conclusion'
      ]
    };
    
    const timestamps = timestampTemplates[contentType] || timestampTemplates.general;
    sections.push('\n📑 TIMESTAMPS:\n' + timestamps.join('\n'));
    sections.push('\n(Update timestamps after editing!)');
  }
  
  // 4. CTA section
  const ctas = [
    `\n👍 If you found this helpful, please LIKE and SUBSCRIBE for more content like this!`,
    `💬 Drop a comment below - I read and reply to everyone!`,
    `🔔 Turn on notifications so you never miss a new video.`
  ];
  sections.push(ctas.join('\n'));
  
  // 5. Links placeholder
  sections.push(`\n🔗 LINKS & RESOURCES:\n• Website: [your-link]\n• Gear I Use: [your-link]\n• Related Video: [your-link]`);
  
  // 6. About section
  sections.push(`\n📺 ABOUT THIS CHANNEL:\n${channelName} creates content about ${keywords.slice(0, 3).join(', ')}. Subscribe and join the community!`);
  
  // 7. Disclaimer (if relevant)
  if (/money|income|invest|earn|crypto|stock/i.test(title)) {
    sections.push('\n⚠️ DISCLAIMER: This video is for educational purposes only. Always do your own research before making financial decisions.');
  }
  if (/sponsor|partner|affiliate|#ad/i.test(title)) {
    sections.push('\n📣 DISCLOSURE: This video may contain sponsored content or affiliate links.');
  }
  
  return sections.join('\n');
}

function generateYouTubeTags(title, keywords, mainTopic, niche) {
  const tags = [];
  const maxTags = 30;
  const maxTotalChars = 500;
  
  // Priority 1: Main topic variations
  tags.push(mainTopic);
  tags.push(mainTopic + ' tutorial');
  tags.push(mainTopic + ' guide');
  tags.push('how to ' + mainTopic);
  
  // Priority 2: Keywords from title
  keywords.slice(0, 8).forEach(kw => {
    if (kw.length > 2 && kw.length < 30) {
      tags.push(kw);
    }
  });
  
  // Priority 3: Niche-specific tags
  const nicheTags = {
    gaming: ['gaming', 'gameplay', 'gamer', 'video games', 'lets play'],
    tech: ['tech', 'technology', 'review', 'gadgets', 'tech review'],
    education: ['education', 'learn', 'tutorial', 'how to', 'explained'],
    entertainment: ['entertainment', 'fun', 'comedy', 'vlog'],
    howto: ['how to', 'diy', 'tutorial', 'tips', 'life hacks'],
    fitness: ['fitness', 'workout', 'health', 'exercise', 'gym'],
    finance: ['finance', 'money', 'investing', 'personal finance', 'budget'],
    music: ['music', 'song', 'cover', 'musician', 'musical']
  };
  
  if (niche && nicheTags[niche]) {
    tags.push(...nicheTags[niche]);
  }
  
  // Priority 4: Content type tags
  if (/tutorial|how to/i.test(title)) tags.push('tutorial', 'step by step', 'beginner friendly');
  if (/review/i.test(title)) tags.push('review', 'honest review', 'should you buy');
  if (/\d+/i.test(title)) tags.push('tips', 'list', 'top');
  if (/vs|versus|compare/i.test(title)) tags.push('comparison', 'versus', 'which is better');
  if (/vlog|day in/i.test(title)) tags.push('vlog', 'daily vlog', 'day in my life');
  
  // Priority 5: Year tag
  const currentYear = new Date().getFullYear();
  tags.push(mainTopic + ' ' + currentYear);
  tags.push(currentYear.toString());
  
  // Deduplicate and clean
  const uniqueTags = [...new Set(tags.map(t => t.toLowerCase().trim()))]
    .filter(t => t.length > 1 && t.length < 30);
  
  // Respect character limit
  let totalChars = 0;
  const finalTags = [];
  for (const tag of uniqueTags) {
    if (finalTags.length >= maxTags) break;
    if (totalChars + tag.length + 1 > maxTotalChars) break;
    finalTags.push(tag);
    totalChars += tag.length + 1; // +1 for comma
  }
  
  return {
    list: finalTags,
    formatted: finalTags.join(', '),
    count: finalTags.length,
    charsUsed: totalChars,
    charsRemaining: maxTotalChars - totalChars
  };
}

function generatePinnedComment(title, contentType, mainTopic) {
  const comments = {
    tutorial: [
      `🎯 Quick question for you: What's the #1 thing you want to learn about ${mainTopic}? Drop it below and I might make a video about it!`,
      `📌 PINNED: Which step did you find most helpful? Let me know so I can make more content like this! Also - if you have any questions, ask away 👇`,
      `Hey everyone! Thanks for watching. Did this help? What other ${mainTopic} topics should I cover next? 🤔`
    ],
    review: [
      `⚡ Quick poll: Would you buy this after watching? YES or NO - let me know your thoughts below! 👇`,
      `📌 What's YOUR experience with ${mainTopic}? Share in the comments - I read every single one!`,
      `Honest question: Did my review help you decide? What other products should I review next? 🎯`
    ],
    listicle: [
      `🏆 Which one from this list is YOUR favorite? Drop a number in the comments! Mine is [X] 👇`,
      `📌 Did I miss any good ones? Let me know what should've made the list! Always looking for suggestions.`,
      `Quick question: Have you tried any of these? Which one worked best for you? Share below! ⬇️`
    ],
    comparison: [
      `⚔️ THE REAL QUESTION: Which side are you on? Team A or Team B? Vote in the comments! 👇`,
      `📌 Did my comparison help you decide? Let me know which one you're going with and why!`,
      `Curious: Before watching, which one were you leaning toward? Did your opinion change? 🤔`
    ],
    story: [
      `😱 What would YOU have done in this situation? I'm genuinely curious - drop your answer below! 👇`,
      `📌 This was such a wild experience. Have you ever gone through something similar? Share your story!`,
      `Real talk: What part of this story shocked you the most? Let's discuss in the comments! ⬇️`
    ],
    challenge: [
      `🔥 CHALLENGE: Would YOU try this? Be honest! I want to know who's brave enough 😂👇`,
      `📌 The hardest part was [X]. What challenge should I attempt next? Taking suggestions!`,
      `Okay but seriously - should I make this a series? Smash that like if you want more challenges! 💪`
    ],
    general: [
      `📌 Thanks for watching! What did you think? I love reading your comments - don't be shy! 👇`,
      `Quick question: What topics would you like me to cover next? I'm always looking for video ideas! 🎬`,
      `Hey! If you made it this far, you're awesome. Drop an emoji to let me know you're part of the fam! 🙌`
    ]
  };
  
  const options = comments[contentType] || comments.general;
  
  // Return multiple options for user to choose
  return {
    suggestions: options,
    recommended: options[0],
    tip: 'Pin your comment within the first hour of upload for maximum engagement!'
  };
}

function generateHashtags(keywords, mainTopic, niche) {
  const hashtags = [];
  
  // Main topic as hashtag
  const mainHashtag = '#' + mainTopic.replace(/\s+/g, '').toLowerCase();
  if (mainHashtag.length <= 25) {
    hashtags.push(mainHashtag);
  }
  
  // Niche hashtags
  const nicheHashtags = {
    gaming: ['#gaming', '#gamer', '#videogames'],
    tech: ['#tech', '#technology', '#techreview'],
    education: ['#education', '#learning', '#howto'],
    entertainment: ['#entertainment', '#fun', '#viral'],
    howto: ['#tutorial', '#diy', '#tips'],
    fitness: ['#fitness', '#workout', '#health'],
    finance: ['#money', '#finance', '#investing'],
    music: ['#music', '#musician', '#newmusic']
  };
  
  if (niche && nicheHashtags[niche]) {
    hashtags.push(...nicheHashtags[niche]);
  }
  
  // Shorts hashtag if title suggests it
  if (/short|quick|under \d+ (min|sec)/i.test(mainTopic)) {
    hashtags.unshift('#shorts');
  }
  
  // Year hashtag
  hashtags.push('#' + new Date().getFullYear());
  
  // Take top 3-5 unique hashtags
  return [...new Set(hashtags)].slice(0, 5);
}

// Export all tracked channels data for backup
app.get('/api/backup/export', (req, res) => {
  try {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      trackedChannels: trackedChannels,
      quotaHistory: quotaData.history || []
    };
    res.json(backupData);
  } catch (error) {
    console.error('Backup export error:', error);
    res.status(500).json({ error: 'Failed to export backup' });
  }
});

// Import tracked channels from backup
app.post('/api/backup/import', (req, res) => {
  try {
    const { trackedChannels: importedChannels, replaceMode } = req.body;
    
    if (!importedChannels || !Array.isArray(importedChannels)) {
      return res.status(400).json({ error: 'Invalid backup data: missing trackedChannels array' });
    }
    
    let imported = 0;
    let skipped = 0;
    let replaced = 0;
    
    if (replaceMode) {
      // Replace all tracked channels
      replaced = trackedChannels.length;
      trackedChannels.length = 0; // Clear array
      
      importedChannels.forEach(channel => {
        if (channel.id && channel.title) {
          trackedChannels.push(channel);
          imported++;
        }
      });
    } else {
      // Merge mode: add new channels, skip existing
      importedChannels.forEach(channel => {
        if (!channel.id || !channel.title) return;
        
        const existingIndex = trackedChannels.findIndex(c => c.id === channel.id);
        if (existingIndex === -1) {
          // New channel, add it
          trackedChannels.push(channel);
          imported++;
        } else {
          // Channel exists - merge title changes if any
          const existing = trackedChannels[existingIndex];
          if (channel.titleChanges && channel.titleChanges.length > 0) {
            existing.titleChanges = existing.titleChanges || [];
            const existingChangeIds = new Set(existing.titleChanges.map(tc => tc.detectedAt));
            channel.titleChanges.forEach(tc => {
              if (!existingChangeIds.has(tc.detectedAt)) {
                existing.titleChanges.push(tc);
              }
            });
          }
          skipped++;
        }
      });
    }
    
    saveTrackedChannels();
    
    res.json({ 
      success: true, 
      imported,
      skipped,
      replaced,
      total: trackedChannels.length
    });
  } catch (error) {
    console.error('Backup import error:', error);
    res.status(500).json({ error: 'Failed to import backup: ' + error.message });
  }
});

// ============================================
// PLAYLIST TITLE ANALYZER
// ============================================

// Extract playlist ID from various URL formats
function extractPlaylistId(input) {
  if (!input) return null;
  
  // Direct playlist ID
  if (/^PL[a-zA-Z0-9_-]{32,}$/.test(input) || /^UU[a-zA-Z0-9_-]{22}$/.test(input) || /^[a-zA-Z0-9_-]{34}$/.test(input)) {
    return input;
  }
  
  // URL formats
  try {
    const url = new URL(input);
    const listParam = url.searchParams.get('list');
    if (listParam) return listParam;
  } catch (e) {
    // Not a valid URL, try regex
  }
  
  // Regex fallback for list= parameter
  const match = input.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

// Fetch playlist info and videos
app.get('/api/playlist', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }

    const input = req.query.url || req.query.id;
    if (!input) {
      return res.status(400).json({ error: 'Playlist URL or ID required' });
    }

    const playlistId = extractPlaylistId(input);
    if (!playlistId) {
      return res.status(400).json({ error: 'Could not extract playlist ID from input' });
    }

    const maxResults = Math.min(parseInt(req.query.limit) || 50, 200);
    
    // Get playlist info first
    const playlistInfoUrl = `${YOUTUBE_API_BASE}/playlists?part=snippet,contentDetails&id=${playlistId}&key=${YOUTUBE_API_KEY}`;
    trackQuota('videos.list'); // playlists.list costs same as videos.list (1)
    const playlistInfoRes = await fetch(playlistInfoUrl);
    const playlistInfo = await playlistInfoRes.json();

    if (playlistInfo.error) {
      return res.status(400).json({ error: playlistInfo.error.message });
    }

    if (!playlistInfo.items || playlistInfo.items.length === 0) {
      return res.status(404).json({ error: 'Playlist not found or is private' });
    }

    const playlist = playlistInfo.items[0];
    const playlistData = {
      id: playlist.id,
      title: playlist.snippet.title,
      description: playlist.snippet.description?.substring(0, 300) || '',
      channelTitle: playlist.snippet.channelTitle,
      channelId: playlist.snippet.channelId,
      thumbnail: playlist.snippet.thumbnails?.medium?.url || playlist.snippet.thumbnails?.default?.url,
      videoCount: playlist.contentDetails.itemCount,
      publishedAt: playlist.snippet.publishedAt
    };

    // Fetch playlist items with pagination
    let allVideos = [];
    let nextPageToken = null;
    let fetched = 0;

    while (fetched < maxResults) {
      const batchSize = Math.min(50, maxResults - fetched);
      let itemsUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=${batchSize}&key=${YOUTUBE_API_KEY}`;
      if (nextPageToken) {
        itemsUrl += `&pageToken=${nextPageToken}`;
      }

      trackQuota('playlistItems.list');
      const itemsRes = await fetch(itemsUrl);
      const itemsData = await itemsRes.json();

      if (itemsData.error) {
        break; // Stop on error but return what we have
      }

      if (!itemsData.items || itemsData.items.length === 0) {
        break;
      }

      // Get video IDs to fetch stats
      const videoIds = itemsData.items
        .filter(item => item.snippet.resourceId?.videoId)
        .map(item => item.snippet.resourceId.videoId);

      if (videoIds.length > 0) {
        const videosUrl = `${YOUTUBE_API_BASE}/videos?part=statistics,snippet&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`;
        trackQuota('videos.list');
        const videosRes = await fetch(videosUrl);
        const videosData = await videosRes.json();

        if (videosData.items) {
          const statsMap = new Map(videosData.items.map(v => [v.id, v]));
          
          itemsData.items.forEach(item => {
            const videoId = item.snippet.resourceId?.videoId;
            if (!videoId) return;
            
            const videoStats = statsMap.get(videoId);
            if (!videoStats) return;

            allVideos.push({
              id: videoId,
              title: videoStats.snippet.title,
              channelTitle: videoStats.snippet.channelTitle,
              channelId: videoStats.snippet.channelId,
              publishedAt: videoStats.snippet.publishedAt,
              thumbnail: videoStats.snippet.thumbnails?.medium?.url || videoStats.snippet.thumbnails?.default?.url,
              views: parseInt(videoStats.statistics?.viewCount || 0),
              likes: parseInt(videoStats.statistics?.likeCount || 0),
              comments: parseInt(videoStats.statistics?.commentCount || 0),
              position: item.snippet.position
            });
          });
        }
      }

      fetched += itemsData.items.length;
      nextPageToken = itemsData.nextPageToken;
      
      if (!nextPageToken) break;
    }

    // Sort by position in playlist
    allVideos.sort((a, b) => a.position - b.position);

    // Calculate engagement rates
    allVideos = allVideos.map(v => ({
      ...v,
      engagement: v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(2) : '0.00'
    }));

    // Analyze titles
    const titles = allVideos.map(v => v.title);
    const analysis = analyzePlaylistTitles(titles, allVideos);

    res.json({
      playlist: playlistData,
      videos: allVideos,
      analysis,
      fetched: allVideos.length,
      total: playlistData.videoCount
    });
  } catch (error) {
    console.error('Playlist fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch playlist: ' + error.message });
  }
});

// Analyze titles from a playlist
function analyzePlaylistTitles(titles, videos) {
  if (!titles || titles.length === 0) return null;

  const wordFreq = {};
  const patterns = {
    questions: 0,
    numbers: 0,
    howTo: 0,
    listicle: 0,
    emojis: 0,
    brackets: 0,
    colons: 0
  };
  
  let totalLength = 0;
  let totalViews = 0;
  let bestPerformer = null;
  let bestViewsIndex = -1;

  titles.forEach((title, idx) => {
    totalLength += title.length;
    
    // Pattern detection
    if (/\?/.test(title)) patterns.questions++;
    if (/\d+/.test(title)) patterns.numbers++;
    if (/\bhow\s+to\b/i.test(title)) patterns.howTo++;
    if (/^\d+\s+\w+|top\s+\d+|\d+\s+ways|\d+\s+things|\d+\s+tips/i.test(title)) patterns.listicle++;
    if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) patterns.emojis++;
    if (/[\[\(\{].*[\]\)\}]/.test(title)) patterns.brackets++;
    if (/:/.test(title)) patterns.colons++;

    // Word frequency (excluding common words)
    const words = title.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);
    const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'and', 'or', 'but', 'this', 'that', 'it', 'i', 'you', 'my', 'your', 'we', 'they', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should']);
    
    words.forEach(word => {
      if (word.length > 2 && !stopWords.has(word)) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });

    // Track best performer
    if (videos[idx] && videos[idx].views > totalViews) {
      totalViews = videos[idx].views;
      bestPerformer = videos[idx];
      bestViewsIndex = idx;
    }
  });

  // Get top words
  const topWords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word, count]) => ({ word, count }));

  // Calculate pattern percentages
  const total = titles.length;
  const patternStats = {
    questions: ((patterns.questions / total) * 100).toFixed(0) + '%',
    numbers: ((patterns.numbers / total) * 100).toFixed(0) + '%',
    howTo: ((patterns.howTo / total) * 100).toFixed(0) + '%',
    listicle: ((patterns.listicle / total) * 100).toFixed(0) + '%',
    emojis: ((patterns.emojis / total) * 100).toFixed(0) + '%',
    brackets: ((patterns.brackets / total) * 100).toFixed(0) + '%',
    colons: ((patterns.colons / total) * 100).toFixed(0) + '%'
  };

  return {
    titleCount: total,
    avgLength: Math.round(totalLength / total),
    patterns: patternStats,
    topWords,
    bestPerformer: bestPerformer ? {
      title: bestPerformer.title,
      views: bestPerformer.views,
      id: bestPerformer.id
    } : null
  };
}

// ==================== OUTLIER SUCCESS DECODER ====================
// Analyzes WHY an outlier video performed well by comparing its title to channel patterns
app.post('/api/outlier/decode', express.json(), async (req, res) => {
  try {
    const { title, channelId, videoViews, channelAvgViews, multiplier } = req.body;
    
    if (!title || !channelId) {
      return res.status(400).json({ error: 'Title and channelId are required' });
    }
    
    // Get channel's recent video titles for comparison
    let channelTitles = [];
    
    if (YOUTUBE_API_KEY) {
      try {
        // Check cache first
        const cacheKey = `channel_titles_${channelId}`;
        const now = Date.now();
        
        if (channelStatsCache[cacheKey] && (now - channelStatsCache[cacheKey].timestamp) < 1800000) {
          channelTitles = channelStatsCache[cacheKey].titles;
        } else {
          // Fetch channel's uploads playlist
          const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
          trackQuota('channels.list');
          const channelRes = await fetch(channelUrl);
          const channelData = await channelRes.json();
          
          if (channelData.items && channelData.items[0]) {
            const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;
            
            // Get recent 30 videos
            const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=30&key=${YOUTUBE_API_KEY}`;
            trackQuota('playlistItems.list');
            const playlistRes = await fetch(playlistUrl);
            const playlistData = await playlistRes.json();
            
            if (playlistData.items) {
              channelTitles = playlistData.items.map(v => v.snippet.title);
              
              // Cache titles
              channelStatsCache[cacheKey] = {
                timestamp: now,
                titles: channelTitles
              };
            }
          }
        }
      } catch (err) {
        console.error('Error fetching channel titles:', err.message);
      }
    }
    
    // Analyze the outlier title vs channel patterns
    const analysis = decodeOutlierSuccess(title, channelTitles, videoViews, channelAvgViews, multiplier);
    
    res.json(analysis);
  } catch (error) {
    console.error('Outlier decode error:', error);
    res.status(500).json({ error: 'Failed to decode outlier' });
  }
});

// Decode why an outlier title succeeded
function decodeOutlierSuccess(outlierTitle, channelTitles, videoViews, channelAvgViews, multiplier) {
  const lower = outlierTitle.toLowerCase();
  
  // Calculate channel's typical patterns
  const channelPatterns = analyzeChannelPatterns(channelTitles);
  
  // Analyze the outlier title's patterns
  const outlierPatterns = {
    hasEmoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(outlierTitle),
    hasNumber: /\d+/.test(outlierTitle),
    hasQuestion: outlierTitle.includes('?'),
    hasBrackets: /[\[\(].+[\]\)]/.test(outlierTitle),
    hasCaps: /[A-Z]{3,}/.test(outlierTitle),
    hasHowTo: /^how\s+to\b/i.test(outlierTitle),
    hasListicle: /^\d+\s+(ways?|tips?|tricks?|things?|reasons?|steps?|secrets?|hacks?)/i.test(outlierTitle),
    hasColon: outlierTitle.includes(':') || outlierTitle.includes('|'),
    hasUrgency: /\b(now|today|urgent|hurry|limited|last|final|ends?|before)\b/i.test(outlierTitle),
    hasPowerWords: countPowerWords(outlierTitle) > 0,
    hasPersonal: /\b(i|my|me|we|our)\b/i.test(outlierTitle),
    hasChallenge: /\bchallenge\b/i.test(outlierTitle),
    hasSecret: /\b(secret|revealed|hidden|truth)\b/i.test(outlierTitle),
    hasControversy: /\b(why|actually|wrong|lie|truth|exposed|honest)\b/i.test(outlierTitle),
    length: outlierTitle.length,
    wordCount: outlierTitle.split(/\s+/).length
  };
  
  // Find differences from channel norms
  const differences = [];
  const insights = [];
  
  // Check each pattern for deviation from channel norm
  if (outlierPatterns.hasEmoji && channelPatterns.emojiRate < 30) {
    differences.push({
      factor: 'Added Emoji',
      found: true,
      channelRate: `${channelPatterns.emojiRate}%`,
      unusual: true,
      insight: `This channel rarely uses emojis (${channelPatterns.emojiRate}% of titles), but this title did. Emojis increase visibility and emotional appeal in crowded feeds.`
    });
  }
  
  if (outlierPatterns.hasNumber && channelPatterns.numberRate < 30) {
    differences.push({
      factor: 'Used Numbers',
      found: true,
      channelRate: `${channelPatterns.numberRate}%`,
      unusual: true,
      insight: `Only ${channelPatterns.numberRate}% of this channel's titles use numbers, but this one does. Specific numbers create concrete expectations and signal value.`
    });
  }
  
  if (outlierPatterns.hasQuestion && channelPatterns.questionRate < 20) {
    differences.push({
      factor: 'Question Format',
      found: true,
      channelRate: `${channelPatterns.questionRate}%`,
      unusual: true,
      insight: `Questions are rare for this channel (${channelPatterns.questionRate}%), but this title asks one. Questions create open loops that viewers need to close by clicking.`
    });
  }
  
  if (outlierPatterns.hasHowTo && channelPatterns.howToRate < 20) {
    differences.push({
      factor: 'How-To Format',
      found: true,
      channelRate: `${channelPatterns.howToRate}%`,
      unusual: true,
      insight: `How-to titles are uncommon here (${channelPatterns.howToRate}%), but this one uses it. How-to signals direct value and matches search intent.`
    });
  }
  
  if (outlierPatterns.hasListicle && channelPatterns.listicleRate < 15) {
    differences.push({
      factor: 'Listicle Format',
      found: true,
      channelRate: `${channelPatterns.listicleRate}%`,
      unusual: true,
      insight: `Listicles are rare for this creator (${channelPatterns.listicleRate}%), but this title is one. Numbered lists promise structured value and quick consumption.`
    });
  }
  
  if (outlierPatterns.hasBrackets && channelPatterns.bracketRate < 25) {
    differences.push({
      factor: 'Brackets/Parentheses',
      found: true,
      channelRate: `${channelPatterns.bracketRate}%`,
      unusual: true,
      insight: `Brackets are uncommon (${channelPatterns.bracketRate}%), but used here. Brackets create visual hierarchy and add context that increases perceived value.`
    });
  }
  
  if (outlierPatterns.hasCaps && channelPatterns.capsRate < 20) {
    differences.push({
      factor: 'CAPS Emphasis',
      found: true,
      channelRate: `${channelPatterns.capsRate}%`,
      unusual: true,
      insight: `This channel rarely uses CAPS (${channelPatterns.capsRate}%), but this title does. Strategic caps create emphasis and urgency that grabs attention.`
    });
  }
  
  if (outlierPatterns.hasSecret && channelPatterns.secretRate < 10) {
    differences.push({
      factor: 'Secret/Reveal Hook',
      found: true,
      channelRate: `${channelPatterns.secretRate}%`,
      unusual: true,
      insight: `Secret/reveal language is rare (${channelPatterns.secretRate}%), but used here. This triggers curiosity and FOMO—viewers need to know what's hidden.`
    });
  }
  
  if (outlierPatterns.hasControversy && channelPatterns.controversyRate < 15) {
    differences.push({
      factor: 'Controversy/Truth Hook',
      found: true,
      channelRate: `${channelPatterns.controversyRate}%`,
      unusual: true,
      insight: `Controversy language is uncommon (${channelPatterns.controversyRate}%), but this title uses it. "Why," "actually," "truth" challenge assumptions and demand attention.`
    });
  }
  
  if (outlierPatterns.hasUrgency && channelPatterns.urgencyRate < 15) {
    differences.push({
      factor: 'Urgency/Timeliness',
      found: true,
      channelRate: `${channelPatterns.urgencyRate}%`,
      unusual: true,
      insight: `Urgency words are rare (${channelPatterns.urgencyRate}%), but this title creates time pressure. Urgency triggers fear of missing out.`
    });
  }
  
  // Length analysis
  const lengthDiff = Math.abs(outlierPatterns.length - channelPatterns.avgLength);
  if (lengthDiff > 15) {
    const shorter = outlierPatterns.length < channelPatterns.avgLength;
    differences.push({
      factor: shorter ? 'Shorter Than Usual' : 'Longer Than Usual',
      found: true,
      thisLength: outlierPatterns.length,
      channelAvg: Math.round(channelPatterns.avgLength),
      unusual: true,
      insight: shorter 
        ? `At ${outlierPatterns.length} chars vs the usual ${Math.round(channelPatterns.avgLength)}, this title is notably shorter. Concise titles read faster and create curiosity through what's NOT said.`
        : `At ${outlierPatterns.length} chars vs the usual ${Math.round(channelPatterns.avgLength)}, this title is longer. The extra detail may provide more search keywords or promise more value.`
    });
  }
  
  // Identify power words in the outlier
  const powerWordsFound = findPowerWords(outlierTitle);
  if (powerWordsFound.length > 0) {
    differences.push({
      factor: 'Power Words',
      found: true,
      words: powerWordsFound,
      unusual: false,
      insight: `Contains power words: "${powerWordsFound.join('", "')}". These emotionally charged words trigger psychological responses and increase clicks.`
    });
  }
  
  // Identify unique words not commonly in channel titles
  const uniqueWords = findUniqueWords(outlierTitle, channelTitles);
  if (uniqueWords.length > 0) {
    differences.push({
      factor: 'Unusual Vocabulary',
      found: true,
      words: uniqueWords.slice(0, 5),
      unusual: true,
      insight: `Uses uncommon words for this channel: "${uniqueWords.slice(0, 5).join('", "')}". Novel vocabulary stands out in subscriber feeds.`
    });
  }
  
  // Analyze opener
  const opener = getOpener(outlierTitle);
  if (opener && channelPatterns.commonOpeners && !channelPatterns.commonOpeners.includes(opener.toLowerCase())) {
    differences.push({
      factor: 'Unusual Opener',
      found: true,
      opener: opener,
      usual: channelPatterns.commonOpeners.slice(0, 3).join(', ') || 'varies',
      unusual: true,
      insight: `Opens with "${opener}" instead of typical openers like "${channelPatterns.commonOpeners.slice(0, 3).join('", "')}". A fresh opening pattern breaks expectations.`
    });
  }
  
  // Generate success factors summary
  const successFactors = [];
  
  if (differences.filter(d => d.unusual).length >= 3) {
    successFactors.push('Multiple pattern breaks from channel norm — title stood out as different');
  }
  if (differences.filter(d => d.unusual).length >= 1) {
    successFactors.push('Pattern break from typical channel style created novelty');
  }
  if (outlierPatterns.hasQuestion) {
    successFactors.push('Question format creates open curiosity loop');
  }
  if (outlierPatterns.hasSecret || outlierPatterns.hasControversy) {
    successFactors.push('Curiosity/controversy hook demands attention');
  }
  if (powerWordsFound.length >= 2) {
    successFactors.push('Strong emotional trigger words');
  }
  if (outlierPatterns.hasNumber) {
    successFactors.push('Specific numbers signal concrete value');
  }
  if (outlierPatterns.hasUrgency) {
    successFactors.push('Urgency triggers fear of missing out');
  }
  
  // Generate actionable takeaways
  const takeaways = [];
  differences.filter(d => d.unusual).forEach(diff => {
    switch(diff.factor) {
      case 'Question Format':
        takeaways.push('Try more question-based titles to create curiosity gaps');
        break;
      case 'Used Numbers':
        takeaways.push('Add specific numbers to signal concrete value');
        break;
      case 'Added Emoji':
        takeaways.push('Test adding 1-2 relevant emojis for visual pop');
        break;
      case 'Brackets/Parentheses':
        takeaways.push('Use [brackets] to add context or credibility markers');
        break;
      case 'CAPS Emphasis':
        takeaways.push('Strategically CAPITALIZE 1-2 key words');
        break;
      case 'Secret/Reveal Hook':
        takeaways.push('Frame content as insider knowledge or revelations');
        break;
      case 'Controversy/Truth Hook':
        takeaways.push('Challenge assumptions or promise hidden truths');
        break;
      case 'How-To Format':
        takeaways.push('Format tutorials as "How to [Outcome]" for search intent');
        break;
      case 'Shorter Than Usual':
        takeaways.push('Test shorter, punchier titles that create mystery');
        break;
      case 'Longer Than Usual':
        takeaways.push('Add detail when it increases perceived value');
        break;
    }
  });
  
  return {
    title: outlierTitle,
    multiplier: multiplier || (videoViews && channelAvgViews ? Math.round((videoViews / channelAvgViews) * 10) / 10 : null),
    videoViews,
    channelAvgViews,
    channelSampleSize: channelTitles.length,
    differences: differences.filter(d => d.unusual || d.factor === 'Power Words'),
    successFactors,
    takeaways: [...new Set(takeaways)], // dedupe
    channelPatterns: {
      avgLength: Math.round(channelPatterns.avgLength),
      emojiRate: channelPatterns.emojiRate,
      numberRate: channelPatterns.numberRate,
      questionRate: channelPatterns.questionRate
    }
  };
}

// Analyze a channel's typical title patterns
function analyzeChannelPatterns(titles) {
  if (!titles || titles.length === 0) {
    return {
      avgLength: 50,
      emojiRate: 20,
      numberRate: 30,
      questionRate: 15,
      bracketRate: 20,
      capsRate: 15,
      howToRate: 10,
      listicleRate: 10,
      secretRate: 5,
      controversyRate: 10,
      urgencyRate: 10,
      commonOpeners: []
    };
  }
  
  let hasEmoji = 0, hasNumber = 0, hasQuestion = 0, hasBrackets = 0, hasCaps = 0;
  let hasHowTo = 0, hasListicle = 0, hasSecret = 0, hasControversy = 0, hasUrgency = 0;
  let totalLength = 0;
  const openerCounts = {};
  
  titles.forEach(title => {
    totalLength += title.length;
    
    if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu.test(title)) hasEmoji++;
    if (/\d+/.test(title)) hasNumber++;
    if (title.includes('?')) hasQuestion++;
    if (/[\[\(].+[\]\)]/.test(title)) hasBrackets++;
    if (/[A-Z]{3,}/.test(title)) hasCaps++;
    if (/^how\s+to\b/i.test(title)) hasHowTo++;
    if (/^\d+\s+(ways?|tips?|tricks?|things?|reasons?|steps?|secrets?|hacks?)/i.test(title)) hasListicle++;
    if (/\b(secret|revealed|hidden|truth)\b/i.test(title)) hasSecret++;
    if (/\b(why|actually|wrong|lie|truth|exposed|honest)\b/i.test(title)) hasControversy++;
    if (/\b(now|today|urgent|hurry|limited|last|final|ends?|before)\b/i.test(title)) hasUrgency++;
    
    // Track openers
    const opener = getOpener(title);
    if (opener) {
      const op = opener.toLowerCase();
      openerCounts[op] = (openerCounts[op] || 0) + 1;
    }
  });
  
  const total = titles.length;
  const commonOpeners = Object.entries(openerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
  
  return {
    avgLength: totalLength / total,
    emojiRate: Math.round((hasEmoji / total) * 100),
    numberRate: Math.round((hasNumber / total) * 100),
    questionRate: Math.round((hasQuestion / total) * 100),
    bracketRate: Math.round((hasBrackets / total) * 100),
    capsRate: Math.round((hasCaps / total) * 100),
    howToRate: Math.round((hasHowTo / total) * 100),
    listicleRate: Math.round((hasListicle / total) * 100),
    secretRate: Math.round((hasSecret / total) * 100),
    controversyRate: Math.round((hasControversy / total) * 100),
    urgencyRate: Math.round((hasUrgency / total) * 100),
    commonOpeners
  };
}

// Count power words in a title
function countPowerWords(title) {
  const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
    'best', 'worst', 'top', 'first', 'last', 'only', 'new', 'free', 'easy', 'simple', 
    'fast', 'quick', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'epic',
    'mind-blowing', 'unbelievable', 'guaranteed', 'instantly', 'exclusive', 'rare',
    'massive', 'huge', 'tiny', 'perfect', 'genius', 'brilliant', 'legendary'];
  const lower = title.toLowerCase();
  return powerWords.filter(w => lower.includes(w)).length;
}

// Find specific power words in title
function findPowerWords(title) {
  const powerWords = ['ultimate', 'secret', 'amazing', 'incredible', 'shocking', 'revealed', 'proven', 
    'best', 'worst', 'top', 'first', 'last', 'only', 'new', 'free', 'easy', 'simple', 
    'fast', 'quick', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'epic',
    'mind-blowing', 'unbelievable', 'guaranteed', 'instantly', 'exclusive', 'rare',
    'massive', 'huge', 'tiny', 'perfect', 'genius', 'brilliant', 'legendary'];
  const lower = title.toLowerCase();
  return powerWords.filter(w => lower.includes(w));
}

// Find unique words in outlier not commonly used in channel
function findUniqueWords(outlierTitle, channelTitles) {
  const stopwords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
    'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'and', 
    'but', 'or', 'nor', 'so', 'yet', 'both', 'either', 'neither', 'not', 'only', 'own', 'same', 
    'than', 'too', 'very', 'just', 'can', 'it', 'its', 'this', 'that', 'these', 'those', 'i', 
    'me', 'my', 'you', 'your', 'he', 'she', 'we', 'they', 'his', 'her', 'our', 'their', 'what',
    'which', 'who', 'how', 'when', 'where', 'why', 'all', 'each', 'every', 'no', 'any', 'some']);
  
  // Get all words from channel titles
  const channelWords = new Set();
  channelTitles.forEach(title => {
    const words = title.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/);
    words.forEach(w => {
      if (w.length > 2 && !stopwords.has(w)) {
        channelWords.add(w);
      }
    });
  });
  
  // Find words in outlier that aren't in channel vocabulary
  const outlierWords = outlierTitle.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/);
  const uniqueWords = outlierWords.filter(w => w.length > 2 && !stopwords.has(w) && !channelWords.has(w));
  
  return uniqueWords;
}

// Get the opening word(s) of a title
function getOpener(title) {
  const words = title.replace(/^[^\w]+/, '').split(/\s+/);
  if (words.length === 0) return null;
  
  // Check for two-word openers like "How To", "Why I", etc.
  const twoWord = words.slice(0, 2).join(' ').toLowerCase();
  if (['how to', 'why i', 'why you', 'what if', 'i tried', 'i tested'].includes(twoWord)) {
    return words.slice(0, 2).join(' ');
  }
  
  return words[0];
}

// ============================================
// MY PUBLISHED TITLES TRACKER
// ============================================
// Track titles you've published to YouTube and compare predicted vs actual performance
// Creates a feedback loop to calibrate scoring accuracy

// In-memory storage for published titles (persisted via frontend localStorage)
let publishedTitles = [];

// Add or update a published title entry
app.post('/api/published', express.json(), (req, res) => {
  try {
    const { title, videoId, videoUrl, predictedScore, predictedCTR, publishedAt, notes } = req.body;
    
    if (!title || title.trim().length < 3) {
      return res.status(400).json({ error: 'Title is required (minimum 3 characters)' });
    }
    
    // Extract video ID from URL if provided
    let finalVideoId = videoId;
    if (!finalVideoId && videoUrl) {
      const match = videoUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([^&\s?]+)/);
      if (match) finalVideoId = match[1];
    }
    
    const entry = {
      id: `pub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: title.trim(),
      videoId: finalVideoId || null,
      predictedScore: predictedScore || null,
      predictedCTR: predictedCTR || null,
      publishedAt: publishedAt || new Date().toISOString(),
      trackedAt: new Date().toISOString(),
      notes: notes || '',
      actualStats: null,
      lastFetched: null
    };
    
    res.json({ success: true, entry });
    
  } catch (error) {
    console.error('Published title add error:', error);
    res.status(500).json({ error: 'Failed to add published title' });
  }
});

// Fetch actual YouTube stats for a published title
app.get('/api/published/:videoId/stats', async (req, res) => {
  try {
    const { videoId } = req.params;
    
    if (!videoId) {
      return res.status(400).json({ error: 'Video ID is required' });
    }
    
    if (!YOUTUBE_API_KEY) {
      return res.status(503).json({ error: 'YouTube API key not configured' });
    }
    
    // Fetch video stats from YouTube
    const statsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${YOUTUBE_API_KEY}`;
    trackQuota(1);
    
    const response = await fetch(statsUrl);
    const data = await response.json();
    
    if (!data.items || data.items.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    const video = data.items[0];
    const stats = video.statistics || {};
    const snippet = video.snippet || {};
    
    // Calculate engagement rate
    const views = parseInt(stats.viewCount || 0);
    const likes = parseInt(stats.likeCount || 0);
    const comments = parseInt(stats.commentCount || 0);
    const engagementRate = views > 0 ? ((likes + comments) / views * 100).toFixed(2) : 0;
    
    // Calculate video age in days
    const publishedAt = new Date(snippet.publishedAt);
    const ageInDays = Math.floor((Date.now() - publishedAt.getTime()) / (1000 * 60 * 60 * 24));
    
    // Calculate views per day
    const viewsPerDay = ageInDays > 0 ? Math.round(views / ageInDays) : views;
    
    const actualStats = {
      views,
      likes,
      comments,
      engagementRate: parseFloat(engagementRate),
      viewsPerDay,
      ageInDays,
      currentTitle: snippet.title,
      thumbnailUrl: snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url,
      channelTitle: snippet.channelTitle,
      publishedAt: snippet.publishedAt,
      fetchedAt: new Date().toISOString()
    };
    
    res.json({ success: true, videoId, actualStats });
    
  } catch (error) {
    console.error('Published stats fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video stats' });
  }
});

// Analyze prediction accuracy across all published titles
app.post('/api/published/analyze', express.json(), (req, res) => {
  try {
    const { entries } = req.body;
    
    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Entries array is required' });
    }
    
    // Filter entries that have both predicted and actual data
    const withData = entries.filter(e => 
      e.predictedScore !== null && 
      e.actualStats && 
      e.actualStats.views !== undefined
    );
    
    if (withData.length === 0) {
      return res.json({
        totalTracked: entries.length,
        withActualData: 0,
        accuracy: null,
        insights: ['Add video IDs and fetch actual stats to see accuracy analysis.'],
        recommendations: []
      });
    }
    
    // Calculate performance tiers based on views per day
    const performanceTiers = withData.map(e => {
      const vpd = e.actualStats.viewsPerDay || 0;
      let tier = 'low';
      if (vpd >= 10000) tier = 'viral';
      else if (vpd >= 1000) tier = 'excellent';
      else if (vpd >= 100) tier = 'good';
      else if (vpd >= 10) tier = 'average';
      return { ...e, performanceTier: tier };
    });
    
    // Correlate predicted scores with actual performance
    const highScorers = performanceTiers.filter(e => e.predictedScore >= 80);
    const lowScorers = performanceTiers.filter(e => e.predictedScore < 60);
    
    const highPerforming = performanceTiers.filter(e => ['viral', 'excellent', 'good'].includes(e.performanceTier));
    const lowPerforming = performanceTiers.filter(e => ['low', 'average'].includes(e.performanceTier));
    
    // Calculate accuracy metrics
    const highScoreHighPerf = highScorers.filter(e => ['viral', 'excellent', 'good'].includes(e.performanceTier)).length;
    const lowScoreLowPerf = lowScorers.filter(e => ['low', 'average'].includes(e.performanceTier)).length;
    
    const correctPredictions = highScoreHighPerf + lowScoreLowPerf;
    const accuracyRate = withData.length > 0 ? Math.round((correctPredictions / withData.length) * 100) : 0;
    
    // Calculate average score by performance tier
    const avgScoreByTier = {};
    ['viral', 'excellent', 'good', 'average', 'low'].forEach(tier => {
      const tierEntries = performanceTiers.filter(e => e.performanceTier === tier);
      if (tierEntries.length > 0) {
        avgScoreByTier[tier] = Math.round(tierEntries.reduce((sum, e) => sum + e.predictedScore, 0) / tierEntries.length);
      }
    });
    
    // Generate insights
    const insights = [];
    
    if (accuracyRate >= 70) {
      insights.push(`✅ Strong prediction accuracy (${accuracyRate}%) — the scoring system aligns well with your audience.`);
    } else if (accuracyRate >= 50) {
      insights.push(`⚠️ Moderate prediction accuracy (${accuracyRate}%) — scoring provides a useful signal but isn't definitive.`);
    } else {
      insights.push(`🔄 Lower prediction accuracy (${accuracyRate}%) — your niche may respond differently to typical patterns.`);
    }
    
    if (highScorers.length > 0) {
      const highScoreSuccessRate = Math.round((highScoreHighPerf / highScorers.length) * 100);
      insights.push(`📊 High-scoring titles (80+) performed well ${highScoreSuccessRate}% of the time.`);
    }
    
    // Find best and worst performers
    const sortedByViews = [...withData].sort((a, b) => (b.actualStats.viewsPerDay || 0) - (a.actualStats.viewsPerDay || 0));
    if (sortedByViews.length > 0) {
      const best = sortedByViews[0];
      insights.push(`🏆 Best performer: "${best.title.substring(0, 40)}..." (${best.actualStats.viewsPerDay.toLocaleString()} views/day, score: ${best.predictedScore})`);
    }
    
    // Recommendations
    const recommendations = [];
    
    if (avgScoreByTier.viral && avgScoreByTier.low) {
      const diff = avgScoreByTier.viral - avgScoreByTier.low;
      if (diff > 10) {
        recommendations.push(`Titles scoring ${avgScoreByTier.viral}+ tend to go viral for your channel — aim for that threshold.`);
      }
    }
    
    if (highScorers.length > 0 && highScoreHighPerf / highScorers.length < 0.5) {
      recommendations.push('High scores aren\'t guaranteeing success — consider factors beyond the title (thumbnail, timing, topic).');
    }
    
    if (lowScorers.length > 0) {
      const lowScoreSuccesses = lowScorers.filter(e => ['viral', 'excellent', 'good'].includes(e.performanceTier));
      if (lowScoreSuccesses.length > 0) {
        recommendations.push('Some lower-scoring titles performed well — your audience may prefer unconventional approaches.');
      }
    }
    
    res.json({
      totalTracked: entries.length,
      withActualData: withData.length,
      accuracyRate,
      avgScoreByTier,
      performanceBreakdown: {
        viral: performanceTiers.filter(e => e.performanceTier === 'viral').length,
        excellent: performanceTiers.filter(e => e.performanceTier === 'excellent').length,
        good: performanceTiers.filter(e => e.performanceTier === 'good').length,
        average: performanceTiers.filter(e => e.performanceTier === 'average').length,
        low: performanceTiers.filter(e => e.performanceTier === 'low').length
      },
      insights,
      recommendations,
      analyzedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Published analyze error:', error);
    res.status(500).json({ error: 'Failed to analyze published titles' });
  }
});

// ============================================
// SCORE STORY - Narrative Score Explanation
// ============================================
// Generates a plain-English paragraph explaining WHY a title got its score

app.post('/api/score-story', express.json(), (req, res) => {
  try {
    const { title, scoreData } = req.body;
    
    if (!title || !scoreData) {
      return res.status(400).json({ error: 'title and scoreData are required' });
    }
    
    const story = generateScoreStory(title, scoreData);
    res.json({ story });
    
  } catch (error) {
    console.error('Score story error:', error);
    res.status(500).json({ error: 'Failed to generate score story' });
  }
});

function generateScoreStory(title, data) {
  const { score, grade, scores, breakdown, suggestions, warnings, matchedPatterns, meta } = data;
  const cleanTitle = title.trim();
  
  // Build story parts
  const parts = [];
  
  // Opening - overall assessment
  const openings = {
    'A+': [`This is an excellent title!`, `Outstanding work!`, `This title hits all the right notes!`],
    'A': [`This is a strong title with great potential.`, `You've crafted a solid, effective title.`, `This title has strong fundamentals.`],
    'B+': [`This is a good title with room for improvement.`, `You're on the right track with this title.`, `This title shows promise.`],
    'B': [`This title is decent but could be stronger.`, `There's potential here, but some tweaks would help.`, `A solid foundation, but let's optimize it.`],
    'C+': [`This title needs some work to perform well.`, `Let's strengthen this title together.`, `There's room for significant improvement here.`],
    'C': [`This title could use a major overhaul.`, `Consider rethinking your approach here.`, `Let's work on making this more compelling.`],
    'D': [`This title needs substantial revision.`, `Let's rebuild this title from the ground up.`, `There's significant room for improvement.`]
  };
  
  const gradeKey = grade.replace(/[+-]/, '');
  const opening = openings[gradeKey] || openings['C'];
  parts.push(opening[Math.floor(Math.random() * opening.length)]);
  
  // Length commentary
  const len = meta?.charCount || cleanTitle.length;
  if (len >= 40 && len <= 60) {
    parts.push(`At ${len} characters, you've nailed the ideal length for search visibility and click-through.`);
  } else if (len < 30) {
    parts.push(`At just ${len} characters, your title is quite short — consider expanding it to 40-60 characters for better discoverability.`);
  } else if (len > 70) {
    parts.push(`At ${len} characters, your title may get truncated on mobile and in search results — aim for under 60 characters.`);
  } else if (len >= 30 && len < 40) {
    parts.push(`At ${len} characters, your title is a bit short — adding 5-15 more characters could improve engagement.`);
  } else {
    parts.push(`At ${len} characters, your title is slightly long but should still display well on most platforms.`);
  }
  
  // Positive elements
  const positives = [];
  
  if (meta?.hasNumber) {
    positives.push('the specific number catches attention');
  }
  if (meta?.hasQuestion) {
    positives.push('the question format creates curiosity');
  }
  if (meta?.hasEmoji) {
    positives.push('the emoji adds visual interest');
  }
  if (meta?.hasBrackets) {
    positives.push('the brackets provide helpful context');
  }
  
  // Check breakdown for positive factors
  const goodFactors = breakdown?.filter(b => b.score >= 5) || [];
  goodFactors.forEach(f => {
    if (f.factor === 'Power Words' && f.note) {
      const words = f.note.replace('Found: ', '').split(', ');
      if (words.length > 0) {
        positives.push(`"${words[0]}" is a strong power word that triggers emotion`);
      }
    }
    if (f.factor === 'Curiosity Hook') {
      positives.push('the opening creates a strong curiosity hook');
    }
    if (f.factor === 'Viral Pattern' && f.note) {
      positives.push(`it uses a proven viral pattern (${f.note.replace('Matches: ', '')})`);
    }
    if (f.factor === 'Year') {
      positives.push('the year reference signals fresh content');
    }
    if (f.factor === 'Time Reference') {
      positives.push('the time reference sets clear expectations');
    }
  });
  
  // Add matched patterns
  if (matchedPatterns?.length > 0) {
    positives.push(`it follows the "${matchedPatterns[0]}" format that tends to perform well`);
  }
  
  if (positives.length > 0) {
    const uniquePositives = [...new Set(positives)].slice(0, 4);
    if (uniquePositives.length === 1) {
      parts.push(`A key strength is that ${uniquePositives[0]}.`);
    } else {
      const lastPositive = uniquePositives.pop();
      parts.push(`Key strengths: ${uniquePositives.join(', ')}, and ${lastPositive}.`);
    }
  }
  
  // Areas for improvement
  const improvements = [];
  
  if (!meta?.hasNumber) {
    improvements.push('adding a specific number (like "5 Ways" or "in 2024") could boost engagement by 10-20%');
  }
  if (!meta?.hasQuestion && !meta?.hasNumber && scores?.curiosity < 10) {
    improvements.push('consider making it a question or adding a curiosity hook');
  }
  if (scores?.emotion < 8) {
    improvements.push('adding a power word (amazing, secret, ultimate) could trigger stronger emotional response');
  }
  if (!meta?.hasBrackets && len < 55) {
    improvements.push('a bracketed tag like [Guide] or [2026] could add helpful context');
  }
  
  // Check warnings
  if (warnings?.length > 0) {
    warnings.forEach(w => {
      if (w.toLowerCase().includes('lowercase')) {
        improvements.push('proper capitalization would look more professional');
      }
      if (w.toLowerCase().includes('caps')) {
        improvements.push('reducing ALL CAPS would appear less spammy');
      }
      if (w.toLowerCase().includes('truncate')) {
        improvements.push('shortening the title would prevent truncation');
      }
    });
  }
  
  // Add suggestions if we don't have enough improvements
  if (improvements.length < 2 && suggestions?.length > 0) {
    suggestions.slice(0, 2).forEach(s => {
      if (!improvements.some(i => i.includes(s.split(' ')[0]))) {
        improvements.push(s.toLowerCase());
      }
    });
  }
  
  if (improvements.length > 0 && score < 90) {
    const uniqueImprovements = [...new Set(improvements)].slice(0, 3);
    if (uniqueImprovements.length === 1) {
      parts.push(`The main opportunity: ${uniqueImprovements[0]}.`);
    } else {
      parts.push(`To improve: ${uniqueImprovements.join('; ')}.`);
    }
  }
  
  // Closing motivation based on score
  if (score >= 85) {
    parts.push(`You're in the top tier — this title is ready to compete with the best!`);
  } else if (score >= 70) {
    const gain = 90 - score;
    parts.push(`A few small tweaks could push you into the ${90}+ range — that's just ${gain} points away!`);
  } else if (score >= 55) {
    parts.push(`With some optimization, this title could score 20+ points higher.`);
  } else {
    parts.push(`Don't worry — great titles are built through iteration. Try the suggestions above!`);
  }
  
  return parts.join(' ');
}

// ============================================
// CONTENT SAFETY SCANNER
// ============================================

// Words/phrases that may trigger YouTube's content moderation
const SAFETY_CATEGORIES = {
  demonetization: {
    high: [
      'kill', 'murder', 'dead body', 'suicide', 'self harm', 'massacre', 'terrorist', 'terrorism',
      'cocaine', 'heroin', 'meth', 'crack', 'overdose', 'drug deal',
      'porn', 'xxx', 'nude', 'naked', 'sex tape', 'onlyfans',
      'school shooting', 'bomb threat', 'mass shooting'
    ],
    medium: [
      'gun', 'weapon', 'shooting', 'shot', 'blood', 'gore', 'violent', 'violence',
      'weed', 'marijuana', 'cannabis', 'stoned', 'high', 'drunk', 'alcohol',
      'sexy', 'hot girl', 'hot guy', 'strip', 'bikini', 'thirst trap',
      'scam', 'pyramid scheme', 'get rich quick', 'make money fast',
      'hate', 'racist', 'slur', 'offensive'
    ],
    low: [
      'die', 'death', 'dying', 'killed', 'destroy', 'destroyed', 'war', 'fight', 'fighting',
      'beer', 'wine', 'vodka', 'whiskey', 'cocktail',
      'controversial', 'banned', 'illegal', 'arrested', 'jail', 'prison',
      'angry', 'rage', 'furious', 'pissed'
    ]
  },
  ageRestriction: {
    high: [
      'nsfw', '18+', 'adult only', 'explicit', 'uncensored', 'graphic',
      'gore', 'mutilation', 'torture', 'abuse'
    ],
    medium: [
      'mature', 'warning', 'viewer discretion', 'not for kids', 'inappropriate',
      'scary', 'horror', 'terrifying', 'nightmare', 'disturbing'
    ],
    low: [
      'creepy', 'dark', 'twisted', 'messed up', 'crazy', 'insane',
      'wtf', 'omg'
    ]
  },
  limitedAds: {
    high: [
      'prank gone wrong', 'exposed', 'scandal', 'leaked', 'cheating',
      'drama', 'beef', 'cancelled', 'canceled'
    ],
    medium: [
      'controversy', 'truth about', 'dark side', 'secrets', 'lies',
      'clickbait', 'fake', 'fraud', 'con artist'
    ],
    low: [
      'roast', 'diss', 'call out', 'rant', 'complaint', 'worst'
    ]
  }
};

// Safe alternative suggestions
const SAFE_ALTERNATIVES = {
  'kill': ['defeat', 'eliminate', 'overcome', 'beat'],
  'dead': ['eliminated', 'game over', 'finished'],
  'die': ['fail', 'lose', 'end'],
  'death': ['end', 'finale', 'conclusion'],
  'murder': ['mystery', 'crime', 'thriller'],
  'gun': ['weapon', 'gear', 'tool'],
  'shot': ['captured', 'filmed', 'recorded'],
  'blood': ['intense', 'dramatic', 'epic'],
  'violent': ['intense', 'action-packed', 'extreme'],
  'weed': ['herbs', 'plants', 'greens'],
  'drunk': ['tipsy', 'buzzed', 'celebrating'],
  'beer': ['drinks', 'beverages', 'refreshments'],
  'sexy': ['attractive', 'stylish', 'stunning'],
  'hot': ['trending', 'popular', 'fire'],
  'scam': ['scheme', 'trick', 'deception'],
  'hate': ['dislike', 'criticism', 'issues with'],
  'exposed': ['revealed', 'uncovered', 'discovered'],
  'drama': ['situation', 'story', 'news'],
  'beef': ['disagreement', 'conflict', 'feud'],
  'cancelled': ['called out', 'criticized', 'discussed'],
  'controversial': ['debated', 'discussed', 'polarizing'],
  'prank': ['surprise', 'joke', 'experiment'],
  'scary': ['spooky', 'thrilling', 'suspenseful'],
  'horror': ['thriller', 'suspense', 'chilling'],
  'crazy': ['wild', 'unbelievable', 'incredible'],
  'insane': ['amazing', 'mind-blowing', 'incredible'],
  'worst': ['biggest mistakes', 'things to avoid', 'what not to do']
};

app.post('/api/content-safety', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || title.trim().length < 3) {
      return res.status(400).json({ error: 'Title required (min 3 characters)' });
    }
    
    const titleLower = title.toLowerCase();
    const issues = [];
    let safetyScore = 100;
    
    // Check each category
    const categoryResults = {};
    
    for (const [category, levels] of Object.entries(SAFETY_CATEGORIES)) {
      categoryResults[category] = { score: 100, issues: [] };
      
      for (const [severity, words] of Object.entries(levels)) {
        for (const word of words) {
          // Use word boundary check for better accuracy
          const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
          if (regex.test(titleLower)) {
            const penalty = severity === 'high' ? 30 : severity === 'medium' ? 15 : 5;
            categoryResults[category].score -= penalty;
            
            // Find safe alternatives
            const wordKey = word.split(' ')[0]; // Get first word for alternatives lookup
            const alternatives = SAFE_ALTERNATIVES[wordKey] || [];
            
            const issue = {
              word,
              severity,
              category,
              penalty,
              explanation: getSafetyExplanation(word, category, severity),
              alternatives: alternatives.length > 0 ? alternatives : getSuggestedAlternatives(word)
            };
            
            categoryResults[category].issues.push(issue);
            issues.push(issue);
          }
        }
      }
      
      // Clamp score to 0-100
      categoryResults[category].score = Math.max(0, categoryResults[category].score);
    }
    
    // Calculate overall safety score (weighted average)
    safetyScore = Math.round(
      (categoryResults.demonetization.score * 0.5) +
      (categoryResults.ageRestriction.score * 0.3) +
      (categoryResults.limitedAds.score * 0.2)
    );
    
    // Determine overall status
    let status, statusEmoji, statusColor;
    if (safetyScore >= 90) {
      status = 'Safe';
      statusEmoji = '✅';
      statusColor = 'green';
    } else if (safetyScore >= 70) {
      status = 'Caution';
      statusEmoji = '⚠️';
      statusColor = 'yellow';
    } else if (safetyScore >= 50) {
      status = 'Risk';
      statusEmoji = '🟠';
      statusColor = 'orange';
    } else {
      status = 'High Risk';
      statusEmoji = '🔴';
      statusColor = 'red';
    }
    
    // Generate recommendations
    const recommendations = [];
    
    if (issues.length === 0) {
      recommendations.push({
        type: 'success',
        text: 'Your title appears safe for monetization and all audiences.'
      });
    } else {
      // Group by severity
      const highSeverity = issues.filter(i => i.severity === 'high');
      const mediumSeverity = issues.filter(i => i.severity === 'medium');
      
      if (highSeverity.length > 0) {
        recommendations.push({
          type: 'critical',
          text: `High-risk words detected: "${highSeverity.map(i => i.word).join('", "')}". Consider replacing to avoid demonetization.`
        });
      }
      
      if (mediumSeverity.length > 0) {
        recommendations.push({
          type: 'warning',
          text: `Moderate-risk words: "${mediumSeverity.map(i => i.word).join('", "')}". These may limit ad revenue.`
        });
      }
      
      // Add context-specific advice
      if (categoryResults.demonetization.score < 70) {
        recommendations.push({
          type: 'tip',
          text: 'Consider focusing on the positive outcome rather than negative aspects to improve monetization chances.'
        });
      }
      
      if (categoryResults.ageRestriction.score < 70) {
        recommendations.push({
          type: 'tip',
          text: 'Softer language could help reach younger audiences and avoid age-restrictions.'
        });
      }
    }
    
    // Generate a safe version of the title
    let safeVersion = title;
    for (const issue of issues.filter(i => i.severity === 'high' || i.severity === 'medium')) {
      if (issue.alternatives.length > 0) {
        const regex = new RegExp(`\\b${issue.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        safeVersion = safeVersion.replace(regex, issue.alternatives[0]);
      }
    }
    
    res.json({
      safetyScore,
      status,
      statusEmoji,
      statusColor,
      categories: {
        demonetization: {
          score: categoryResults.demonetization.score,
          label: 'Monetization',
          description: 'Risk of limited or no ads',
          issues: categoryResults.demonetization.issues
        },
        ageRestriction: {
          score: categoryResults.ageRestriction.score,
          label: 'Age Restriction',
          description: 'Risk of 18+ age-gating',
          issues: categoryResults.ageRestriction.issues
        },
        limitedAds: {
          score: categoryResults.limitedAds.score,
          label: 'Ad Suitability',
          description: 'Risk of limited advertiser interest',
          issues: categoryResults.limitedAds.issues
        }
      },
      issues,
      recommendations,
      safeVersion: safeVersion !== title ? safeVersion : null,
      issueCount: issues.length
    });
    
  } catch (error) {
    console.error('Content safety scan error:', error);
    res.status(500).json({ error: 'Safety scan failed' });
  }
});

function getSafetyExplanation(word, category, severity) {
  const explanations = {
    demonetization: {
      high: `"${word}" is likely to trigger YouTube's automated content moderation and result in no ads being shown.`,
      medium: `"${word}" may cause YouTube to show limited ads or mark content as not suitable for all advertisers.`,
      low: `"${word}" might flag content for review but typically doesn't cause major issues.`
    },
    ageRestriction: {
      high: `"${word}" will likely trigger age-restriction, hiding your video from viewers under 18.`,
      medium: `"${word}" may result in your video being marked for mature audiences.`,
      low: `"${word}" could potentially flag content but usually doesn't restrict access.`
    },
    limitedAds: {
      high: `"${word}" makes brands hesitant to advertise, significantly reducing ad revenue potential.`,
      medium: `"${word}" may limit which brands are willing to advertise on your content.`,
      low: `"${word}" might slightly reduce advertiser interest but impact is usually minimal.`
    }
  };
  
  return explanations[category]?.[severity] || `"${word}" may affect your content's visibility or monetization.`;
}

function getSuggestedAlternatives(word) {
  // Generate generic alternatives based on word type
  const genericAlternatives = {
    negative: ['challenging', 'difficult', 'tough'],
    violent: ['intense', 'action-packed', 'extreme'],
    controversial: ['discussed', 'debated', 'trending'],
    explicit: ['uncensored', 'real', 'honest']
  };
  
  // Try to match word to a category
  const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'worst'];
  const violentWords = ['fight', 'attack', 'destroy', 'smash', 'crush'];
  const controversialWords = ['drama', 'beef', 'exposed', 'cancelled'];
  
  if (negativeWords.some(w => word.includes(w))) return genericAlternatives.negative;
  if (violentWords.some(w => word.includes(w))) return genericAlternatives.violent;
  if (controversialWords.some(w => word.includes(w))) return genericAlternatives.controversial;
  
  return [];
}

// ============================================
// WEEKLY PROGRESS REPORT
// ============================================

app.post('/api/weekly-report', express.json(), (req, res) => {
  try {
    const { scoreHistory = [], achievements = {}, previousWeekData = null } = req.body;
    
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    
    // Filter entries by week
    const thisWeek = scoreHistory.filter(h => {
      const ts = h.at || h.timestamp;
      if (!ts) return false;
      const date = new Date(ts);
      return date >= oneWeekAgo && date <= now;
    });
    
    const lastWeek = scoreHistory.filter(h => {
      const ts = h.at || h.timestamp;
      if (!ts) return false;
      const date = new Date(ts);
      return date >= twoWeeksAgo && date < oneWeekAgo;
    });
    
    // Calculate stats for this week
    const titlesScoredThisWeek = thisWeek.length;
    const titlesScoredLastWeek = lastWeek.length;
    
    const avgScoreThisWeek = thisWeek.length > 0 
      ? Math.round(thisWeek.reduce((sum, h) => sum + (h.score || 0), 0) / thisWeek.length)
      : 0;
    const avgScoreLastWeek = lastWeek.length > 0 
      ? Math.round(lastWeek.reduce((sum, h) => sum + (h.score || 0), 0) / lastWeek.length)
      : 0;
    
    // Score trend
    let scoreTrend = 'stable';
    let scoreTrendDelta = 0;
    if (avgScoreLastWeek > 0 && avgScoreThisWeek > 0) {
      scoreTrendDelta = avgScoreThisWeek - avgScoreLastWeek;
      if (scoreTrendDelta >= 5) scoreTrend = 'improving';
      else if (scoreTrendDelta <= -5) scoreTrend = 'declining';
    }
    
    // Find best title of the week
    let bestTitle = null;
    if (thisWeek.length > 0) {
      const best = thisWeek.reduce((best, h) => (!best || h.score > best.score) ? h : best, null);
      if (best) {
        bestTitle = {
          title: best.title,
          score: best.score,
          scoredAt: best.at || best.timestamp
        };
      }
    }
    
    // Pattern analysis
    const patternCounts = {
      numbers: 0,
      questions: 0,
      emojis: 0,
      howTo: 0,
      listicle: 0,
      brackets: 0,
      caps: 0
    };
    
    thisWeek.forEach(h => {
      const title = h.title || '';
      if (/\d/.test(title)) patternCounts.numbers++;
      if (/\?/.test(title)) patternCounts.questions++;
      if (/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title)) patternCounts.emojis++;
      if (/how\s+to/i.test(title)) patternCounts.howTo++;
      if (/^\d+\s+(things?|ways?|tips?|tricks?|reasons?)/i.test(title)) patternCounts.listicle++;
      if (/[\[\(].*[\]\)]/.test(title)) patternCounts.brackets++;
      if (/[A-Z]{3,}/.test(title)) patternCounts.caps++;
    });
    
    // Most used patterns
    const mostUsedPatterns = Object.entries(patternCounts)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([pattern, count]) => ({
        pattern,
        count,
        percentage: thisWeek.length > 0 ? Math.round(count / thisWeek.length * 100) : 0
      }));
    
    // Least used patterns (blind spots)
    const blindSpots = Object.entries(patternCounts)
      .filter(([_, count]) => count === 0 || (thisWeek.length > 0 && count / thisWeek.length < 0.2))
      .slice(0, 3)
      .map(([pattern]) => pattern);
    
    // Score distribution
    const gradeDistribution = {
      'A+': thisWeek.filter(h => h.score >= 90).length,
      'A': thisWeek.filter(h => h.score >= 80 && h.score < 90).length,
      'B': thisWeek.filter(h => h.score >= 70 && h.score < 80).length,
      'C': thisWeek.filter(h => h.score >= 60 && h.score < 70).length,
      'D': thisWeek.filter(h => h.score >= 50 && h.score < 60).length,
      'F': thisWeek.filter(h => h.score < 50).length
    };
    
    // Achievement progress
    const unlockCount = achievements.unlocked?.length || 0;
    const totalPoints = achievements.totalPoints || 0;
    const rank = achievements.rank || 'Novice';
    
    // Generate personalized recommendations
    const recommendations = [];
    
    if (titlesScoredThisWeek < 5) {
      recommendations.push({
        icon: '🎯',
        text: 'Try to score at least 5 titles this week to build your skills and unlock more achievements.'
      });
    }
    
    if (avgScoreThisWeek > 0 && avgScoreThisWeek < 70) {
      recommendations.push({
        icon: '📈',
        text: 'Focus on adding numbers and questions to boost your average score above 70.'
      });
    }
    
    if (blindSpots.includes('numbers') && thisWeek.length >= 3) {
      recommendations.push({
        icon: '🔢',
        text: 'Try including specific numbers in your titles — they\'re proven to increase CTR.'
      });
    }
    
    if (blindSpots.includes('questions') && thisWeek.length >= 3) {
      recommendations.push({
        icon: '❓',
        text: 'Experiment with question-based titles to create curiosity and drive more clicks.'
      });
    }
    
    if (scoreTrend === 'declining') {
      recommendations.push({
        icon: '💪',
        text: 'Your scores dipped this week. Try using the Title Brainstormer or Templates for inspiration.'
      });
    }
    
    if (scoreTrend === 'improving') {
      recommendations.push({
        icon: '🚀',
        text: 'Great momentum! Keep experimenting with patterns that work and try the Daily Challenge.'
      });
    }
    
    if (gradeDistribution['A+'] === 0 && thisWeek.length >= 5) {
      recommendations.push({
        icon: '🏆',
        text: 'Challenge yourself to hit 90+ on at least one title — use the What If Simulator to optimize.'
      });
    }
    
    // Generate insights
    const insights = [];
    
    if (titlesScoredThisWeek > titlesScoredLastWeek && titlesScoredLastWeek > 0) {
      const increase = Math.round((titlesScoredThisWeek - titlesScoredLastWeek) / titlesScoredLastWeek * 100);
      insights.push(`📈 You scored ${increase}% more titles this week — great consistency!`);
    }
    
    if (bestTitle && bestTitle.score >= 85) {
      insights.push(`🌟 Your best title scored ${bestTitle.score}/100 — that's in the top tier!`);
    }
    
    if (gradeDistribution['A+'] + gradeDistribution['A'] > thisWeek.length / 2 && thisWeek.length >= 3) {
      insights.push(`💎 Over half your titles scored A or higher — you're mastering the craft!`);
    }
    
    if (mostUsedPatterns.length > 0 && mostUsedPatterns[0].percentage >= 60) {
      insights.push(`🎨 You favor the "${mostUsedPatterns[0].pattern}" pattern — consider diversifying!`);
    }
    
    // Summary stats
    const summary = {
      week: {
        start: oneWeekAgo.toISOString().split('T')[0],
        end: now.toISOString().split('T')[0]
      },
      titlesScored: {
        thisWeek: titlesScoredThisWeek,
        lastWeek: titlesScoredLastWeek,
        change: titlesScoredThisWeek - titlesScoredLastWeek
      },
      avgScore: {
        thisWeek: avgScoreThisWeek,
        lastWeek: avgScoreLastWeek,
        trend: scoreTrend,
        change: scoreTrendDelta
      },
      bestTitle,
      mostUsedPatterns,
      blindSpots,
      gradeDistribution,
      achievements: {
        unlocked: unlockCount,
        points: totalPoints,
        rank
      },
      recommendations: recommendations.slice(0, 4),
      insights: insights.slice(0, 3),
      generatedAt: new Date().toISOString()
    };
    
    res.json({ success: true, report: summary });
    
  } catch (error) {
    console.error('Weekly report error:', error);
    res.status(500).json({ error: 'Failed to generate weekly report' });
  }
});

// ============================================
// WHY TRENDING? EXPLAINER
// ============================================

app.post('/api/why-trending', express.json(), (req, res) => {
  try {
    const { video, channelStats, trendingContext } = req.body;
    
    if (!video || !video.title) {
      return res.status(400).json({ error: 'video data is required' });
    }
    
    const analysis = analyzeWhyTrending(video, channelStats, trendingContext);
    res.json(analysis);
    
  } catch (error) {
    console.error('Why trending error:', error);
    res.status(500).json({ error: 'Failed to analyze trending factors' });
  }
});

function analyzeWhyTrending(video, channelStats = null, trendingContext = null) {
  const factors = [];
  const title = video.title || '';
  const views = video.viewCount || 0;
  const likes = video.likeCount || 0;
  const publishedAt = video.publishedAt ? new Date(video.publishedAt) : null;
  
  // Calculate video age in hours
  const now = new Date();
  const ageHours = publishedAt ? Math.round((now - publishedAt) / (1000 * 60 * 60)) : null;
  const ageDays = ageHours ? Math.round(ageHours / 24 * 10) / 10 : null;
  
  // Calculate velocity (views per hour)
  const velocity = ageHours && ageHours > 0 ? Math.round(views / ageHours) : null;
  
  // Factor 1: Title Quality Score
  const titleScoreData = scoreTitleInternal(title);
  const titleScore = titleScoreData.score;
  const titleGrade = getGrade(titleScore);
  
  if (titleScore >= 85) {
    factors.push({
      category: 'title',
      icon: '✨',
      title: 'Exceptional Title Quality',
      score: titleScore,
      impact: 'high',
      explanation: `This title scores ${titleScore}/100 (${titleGrade}) — in the top tier. Strong titles drive higher click-through rates, which signals YouTube's algorithm to recommend the video more.`,
      details: getTitleStrengths(title, titleScoreData)
    });
  } else if (titleScore >= 70) {
    factors.push({
      category: 'title',
      icon: '👍',
      title: 'Solid Title Quality',
      score: titleScore,
      impact: 'medium',
      explanation: `This title scores ${titleScore}/100 (${titleGrade}) — above average. Good titles help with initial clicks, though there's room for improvement.`,
      details: getTitleStrengths(title, titleScoreData)
    });
  } else {
    factors.push({
      category: 'title',
      icon: '📝',
      title: 'Title Quality',
      score: titleScore,
      impact: 'low',
      explanation: `This title scores ${titleScore}/100 (${titleGrade}). The video is trending despite a modest title score — other factors are likely driving its success.`,
      details: getTitleStrengths(title, titleScoreData)
    });
  }
  
  // Factor 2: Freshness / Recency
  if (ageHours !== null) {
    if (ageHours <= 24) {
      factors.push({
        category: 'freshness',
        icon: '🔥',
        title: 'Just Published',
        age: `${ageHours}h ago`,
        impact: 'high',
        explanation: `Published only ${ageHours} hours ago! YouTube heavily favors fresh content in trending. New videos get a significant algorithmic boost in the first 24-48 hours.`
      });
    } else if (ageHours <= 72) {
      factors.push({
        category: 'freshness',
        icon: '⚡',
        title: 'Recently Published',
        age: `${ageDays} days ago`,
        impact: 'medium',
        explanation: `Published ${ageDays} days ago — still in the "new video" window. YouTube continues to test and promote videos that show early engagement.`
      });
    } else if (ageHours <= 168) {
      factors.push({
        category: 'freshness',
        icon: '📅',
        title: 'Published This Week',
        age: `${ageDays} days ago`,
        impact: 'low',
        explanation: `Published ${ageDays} days ago. Older than typical trending videos, which means it likely has strong engagement metrics keeping it relevant.`
      });
    }
  }
  
  // Factor 3: Velocity (views per hour)
  if (velocity !== null) {
    if (velocity >= 100000) {
      factors.push({
        category: 'velocity',
        icon: '🚀',
        title: 'Rocket Growth',
        velocity: `${formatNumber(velocity)}/hr`,
        impact: 'high',
        explanation: `Growing at ${formatNumber(velocity)} views per hour — explosive viral growth! This velocity signals extremely high interest, pushing it up the trending rankings.`
      });
    } else if (velocity >= 50000) {
      factors.push({
        category: 'velocity',
        icon: '🔥',
        title: 'Fast Growth',
        velocity: `${formatNumber(velocity)}/hr`,
        impact: 'high',
        explanation: `Growing at ${formatNumber(velocity)} views per hour — rapid growth that YouTube's algorithm rewards with more recommendations.`
      });
    } else if (velocity >= 10000) {
      factors.push({
        category: 'velocity',
        icon: '📈',
        title: 'Steady Growth',
        velocity: `${formatNumber(velocity)}/hr`,
        impact: 'medium',
        explanation: `Growing at ${formatNumber(velocity)} views per hour — healthy sustained growth keeping it in trending.`
      });
    } else if (velocity > 0) {
      factors.push({
        category: 'velocity',
        icon: '📊',
        title: 'Moderate Growth',
        velocity: `${formatNumber(velocity)}/hr`,
        impact: 'low',
        explanation: `Growing at ${formatNumber(velocity)} views per hour. Slower growth suggests other factors (large channel, topic interest) are maintaining its position.`
      });
    }
  }
  
  // Factor 4: Engagement Rate
  const engagement = views > 0 ? (likes / views * 100) : 0;
  if (engagement >= 5) {
    factors.push({
      category: 'engagement',
      icon: '❤️',
      title: 'Exceptional Engagement',
      rate: `${engagement.toFixed(1)}%`,
      impact: 'high',
      explanation: `${engagement.toFixed(1)}% like ratio is excellent! High engagement tells YouTube viewers love this content, triggering more recommendations.`
    });
  } else if (engagement >= 3) {
    factors.push({
      category: 'engagement',
      icon: '👍',
      title: 'Strong Engagement',
      rate: `${engagement.toFixed(1)}%`,
      impact: 'medium',
      explanation: `${engagement.toFixed(1)}% like ratio is above average. Good engagement helps maintain trending position.`
    });
  }
  
  // Factor 5: Channel Size (if we have stats)
  if (channelStats && channelStats.subscriberCount) {
    const subs = channelStats.subscriberCount;
    if (subs >= 10000000) {
      factors.push({
        category: 'channel',
        icon: '👑',
        title: 'Mega Channel',
        subscribers: formatNumber(subs),
        impact: 'high',
        explanation: `${formatNumber(subs)} subscribers! Large channels have built-in audiences that generate instant views, making it easier to trend.`
      });
    } else if (subs >= 1000000) {
      factors.push({
        category: 'channel',
        icon: '🌟',
        title: 'Major Channel',
        subscribers: formatNumber(subs),
        impact: 'medium',
        explanation: `${formatNumber(subs)} subscribers provides a strong initial audience. Channel size definitely contributes to trending potential.`
      });
    } else if (subs < 500000 && views >= 1000000) {
      factors.push({
        category: 'channel',
        icon: '🎯',
        title: 'Breakout Success',
        subscribers: formatNumber(subs),
        impact: 'high',
        explanation: `Only ${formatNumber(subs)} subscribers but ${formatNumber(views)} views! This video is significantly outperforming the channel — a true breakout hit driven by content quality or timeliness.`
      });
    }
  }
  
  // Factor 6: Title Patterns
  const patterns = detectTitlePatterns(title);
  if (patterns.length > 0) {
    const patternNames = patterns.slice(0, 3).join(', ');
    factors.push({
      category: 'patterns',
      icon: '🧬',
      title: 'Proven Title Patterns',
      patterns: patterns,
      impact: patterns.length >= 2 ? 'medium' : 'low',
      explanation: `Uses ${patterns.length} proven pattern${patterns.length > 1 ? 's' : ''}: ${patternNames}. These formats have historically higher click-through rates.`
    });
  }
  
  // Factor 7: Topic/Timing Detection
  const topicFactors = detectTopicTiming(title, publishedAt);
  if (topicFactors.length > 0) {
    factors.push(...topicFactors);
  }
  
  // Generate summary insight
  const highImpactFactors = factors.filter(f => f.impact === 'high');
  const mediumImpactFactors = factors.filter(f => f.impact === 'medium');
  
  let summary = '';
  if (highImpactFactors.length >= 3) {
    summary = `This video has multiple powerful factors driving its success: ${highImpactFactors.slice(0, 3).map(f => f.title.toLowerCase()).join(', ')}. It's a strong candidate for extended trending.`;
  } else if (highImpactFactors.length >= 1) {
    summary = `The main driver is ${highImpactFactors[0].title.toLowerCase()}. ${mediumImpactFactors.length > 0 ? `Supporting factors include ${mediumImpactFactors.map(f => f.title.toLowerCase()).join(' and ')}.` : ''}`;
  } else if (mediumImpactFactors.length >= 1) {
    summary = `Multiple moderate factors are combining to keep this video trending: ${mediumImpactFactors.map(f => f.title.toLowerCase()).join(', ')}.`;
  } else {
    summary = `This video's trending position may be driven by factors we can't measure directly (thumbnail appeal, watch time, external traffic).`;
  }
  
  // Generate learning takeaways
  const takeaways = generateTakeaways(factors, title, video);
  
  return {
    success: true,
    video: {
      id: video.id,
      title: video.title,
      views: views,
      likes: likes,
      engagement: engagement.toFixed(1) + '%',
      age: ageDays ? `${ageDays} days` : 'Unknown',
      velocity: velocity ? formatNumber(velocity) + '/hr' : 'Unknown'
    },
    factors: factors,
    summary: summary,
    takeaways: takeaways,
    titleScore: titleScore,
    titleGrade: titleGrade
  };
}

function getTitleStrengths(title, scoreData) {
  const strengths = [];
  const lower = title.toLowerCase();
  
  if (/\d+/.test(title)) strengths.push('Contains specific numbers');
  if (/\?$/.test(title.trim())) strengths.push('Question format creates curiosity');
  if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) strengths.push('Emojis add visual interest');
  if (/[\[\(].*[\]\)]/.test(title)) strengths.push('Brackets provide context');
  if (title.length >= 40 && title.length <= 60) strengths.push('Optimal length (40-60 chars)');
  
  // Check for power words
  const powerWords = ['secret', 'ultimate', 'amazing', 'shocking', 'revealed', 'truth', 'hack', 'mistake', 'never', 'always', 'best', 'worst', 'insane', 'unbelievable'];
  const foundPower = powerWords.filter(w => lower.includes(w));
  if (foundPower.length > 0) strengths.push(`Power word: "${foundPower[0]}"`);
  
  // Check for hooks
  if (/^(how to|why|what|when|who|which)/i.test(title)) strengths.push('Strong opening hook');
  if (/^(i |my |we )/i.test(title)) strengths.push('Personal/story angle');
  if (/\d+\s*(ways|tips|tricks|reasons|things|steps|hacks|mistakes)/i.test(title)) strengths.push('Listicle format');
  
  return strengths.length > 0 ? strengths : ['No major structural issues detected'];
}

function detectTitlePatterns(title) {
  const patterns = [];
  const lower = title.toLowerCase();
  
  if (/^how to /i.test(title) || /how to /i.test(title)) patterns.push('How-To');
  if (/\d+\s*(ways|tips|things|reasons|steps|hacks|tricks|mistakes|facts|rules)/i.test(title)) patterns.push('Listicle');
  if (/\?$/.test(title.trim())) patterns.push('Question');
  if (/\bvs\.?\b|\bversus\b|\bor\b/i.test(title) && title.includes(' ')) patterns.push('Versus/Comparison');
  if (/\b(review|unboxing|first look)\b/i.test(title)) patterns.push('Review');
  if (/\b(challenge|tried|tested|attempting)\b/i.test(title)) patterns.push('Challenge');
  if (/\b(secret|revealed|truth|expose|real reason)\b/i.test(title)) patterns.push('Reveal/Secret');
  if (/\b(reacts?|reaction|watching|responds?)\b/i.test(title)) patterns.push('Reaction');
  if (/\b(story|happened|experience|journey)\b/i.test(title)) patterns.push('Story');
  if (/\b(tutorial|guide|explained|for beginners)\b/i.test(title)) patterns.push('Tutorial');
  if (/\b(warning|don't|stop|never|avoid)\b/i.test(title)) patterns.push('Warning');
  if (/\b(breaking|just in|update|news)\b/i.test(title)) patterns.push('News/Current');
  
  return patterns;
}

function detectTopicTiming(title, publishedAt) {
  const factors = [];
  const lower = title.toLowerCase();
  const now = new Date();
  const month = now.getMonth(); // 0-11
  
  // Current events / trending topics (generic detection)
  const currentYearPatterns = [
    new RegExp(`\\b${now.getFullYear()}\\b`),
    new RegExp(`\\b${now.getFullYear() + 1}\\b`)
  ];
  
  if (currentYearPatterns.some(p => p.test(title))) {
    factors.push({
      category: 'timing',
      icon: '📆',
      title: 'Current Year Reference',
      impact: 'low',
      explanation: `References the current year, signaling fresh/relevant content. Viewers prefer up-to-date information.`
    });
  }
  
  // Seasonal detection
  const seasonalKeywords = {
    winter: ['christmas', 'holiday', 'new year', 'winter', 'snow', 'gift'],
    spring: ['spring', 'easter', 'april', 'tax'],
    summer: ['summer', 'vacation', 'beach', 'hot', 'travel'],
    fall: ['fall', 'autumn', 'halloween', 'thanksgiving', 'back to school']
  };
  
  const currentSeason = month <= 1 || month === 11 ? 'winter' : 
                        month <= 4 ? 'spring' : 
                        month <= 7 ? 'summer' : 'fall';
  
  const seasonKeywords = seasonalKeywords[currentSeason] || [];
  const matchedSeasonal = seasonKeywords.filter(kw => lower.includes(kw));
  
  if (matchedSeasonal.length > 0) {
    factors.push({
      category: 'timing',
      icon: '🎯',
      title: 'Seasonal Relevance',
      keywords: matchedSeasonal,
      impact: 'medium',
      explanation: `Topic aligns with current season (${currentSeason}). Seasonally relevant content gets more searches and interest.`
    });
  }
  
  // Trending topic indicators (general)
  if (/\b(new|latest|just released|first|exclusive|breaking|announced)\b/i.test(title)) {
    factors.push({
      category: 'timing',
      icon: '🆕',
      title: 'Newsworthiness',
      impact: 'medium',
      explanation: `Title suggests new/breaking content. Timely videos often surge in trending when they capture current interest.`
    });
  }
  
  return factors;
}

function generateTakeaways(factors, title, video) {
  const takeaways = [];
  
  // Based on high-impact factors
  const highImpact = factors.filter(f => f.impact === 'high');
  
  if (highImpact.some(f => f.category === 'freshness')) {
    takeaways.push({
      icon: '⏰',
      text: 'Timing matters: Publishing when your audience is active and promoting quickly can help catch the algorithm\'s attention early.'
    });
  }
  
  if (highImpact.some(f => f.category === 'velocity')) {
    takeaways.push({
      icon: '🚀',
      text: 'Velocity is key: Drive early views through notifications, social shares, and community posts to build momentum.'
    });
  }
  
  if (highImpact.some(f => f.category === 'channel')) {
    if (video.viewCount > (video.channelSubscribers || 0) * 2) {
      takeaways.push({
        icon: '💡',
        text: 'Even large channels need viral content: This video outperformed the channel\'s typical reach — study the title and topic.'
      });
    } else {
      takeaways.push({
        icon: '📊',
        text: 'Channel size helps but isn\'t everything: Focus on building your audience while creating viral-worthy content.'
      });
    }
  }
  
  if (highImpact.some(f => f.category === 'engagement')) {
    takeaways.push({
      icon: '❤️',
      text: 'Engagement drives recommendations: Ask for likes, create discussion-worthy content, and respond to comments early.'
    });
  }
  
  // Title-based takeaways
  const titleFactor = factors.find(f => f.category === 'title');
  if (titleFactor && titleFactor.score >= 80) {
    takeaways.push({
      icon: '✍️',
      text: 'Strong titles convert: This title uses proven elements. Study and adapt its structure for your own content.'
    });
  } else if (titleFactor && titleFactor.score < 70) {
    takeaways.push({
      icon: '🤔',
      text: 'Title isn\'t everything: This video trends despite a modest title score — thumbnail, topic, and creator reputation matter too.'
    });
  }
  
  // Pattern takeaways
  const patternFactor = factors.find(f => f.category === 'patterns');
  if (patternFactor && patternFactor.patterns && patternFactor.patterns.length > 0) {
    takeaways.push({
      icon: '🧬',
      text: `Try the "${patternFactor.patterns[0]}" format: This proven pattern can be adapted to almost any niche.`
    });
  }
  
  // Default takeaway if we don't have many
  if (takeaways.length < 2) {
    takeaways.push({
      icon: '📚',
      text: 'Study trending titles daily: Patterns emerge over time. Save titles that inspire you to your Swipe File.'
    });
  }
  
  return takeaways.slice(0, 4);
}

// ============================================
// COPY WITH ANALYSIS - RICH CLIPBOARD FORMAT
// ============================================

app.post('/api/copy-analysis', express.json(), (req, res) => {
  try {
    const { title, format = 'detailed' } = req.body;
    
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({ error: 'Valid title is required (min 3 characters)' });
    }
    
    const cleanTitle = title.trim();
    
    // Score the title
    const scoreData = scoreTitleInternal(cleanTitle);
    const score = scoreData.score;
    const grade = getGrade(score);
    
    // Detect patterns
    const patterns = detectTitlePatterns(cleanTitle);
    
    // Detect meta features
    const meta = {
      charCount: cleanTitle.length,
      hasNumber: /\d/.test(cleanTitle),
      hasQuestion: /\?/.test(cleanTitle),
      hasEmoji: /[\u{1F300}-\u{1F9FF}]/u.test(cleanTitle),
      hasBrackets: /[\[\(].*[\]\)]/.test(cleanTitle),
      hasCAPS: /[A-Z]{3,}/.test(cleanTitle)
    };
    
    // Get strengths
    const strengths = [];
    if (meta.hasNumber) strengths.push('Specific numbers');
    if (meta.hasQuestion) strengths.push('Question hook');
    if (meta.hasEmoji) strengths.push('Visual emoji');
    if (meta.hasBrackets) strengths.push('Bracket context');
    if (cleanTitle.length >= 40 && cleanTitle.length <= 60) strengths.push('Optimal length');
    
    // Check for power words
    const powerWords = ['secret', 'ultimate', 'amazing', 'shocking', 'revealed', 'truth', 'hack', 'mistake', 'never', 'always', 'best', 'worst', 'insane', 'unbelievable', 'free', 'easy', 'fast', 'proven', 'simple', 'complete', 'essential'];
    const lower = cleanTitle.toLowerCase();
    const foundPower = powerWords.filter(w => lower.includes(w));
    if (foundPower.length > 0) strengths.push(`Power words: ${foundPower.join(', ')}`);
    
    // Check for hooks
    if (/^(how to|why|what|when|who|which)/i.test(cleanTitle)) strengths.push('Strong opener');
    if (/^(i |my |we )/i.test(cleanTitle)) strengths.push('Personal angle');
    if (/^\d+\s/i.test(cleanTitle)) strengths.push('Number-first format');
    
    // Generate improvement suggestions
    const improvements = [];
    if (!meta.hasNumber) improvements.push('Add a specific number');
    if (!meta.hasQuestion && score < 80) improvements.push('Try question format');
    if (cleanTitle.length > 65) improvements.push('Shorten to avoid truncation');
    if (cleanTitle.length < 35) improvements.push('Expand for better SEO');
    if (!meta.hasBrackets && cleanTitle.length < 55) improvements.push('Add [bracketed context]');
    
    // Generate formatted output based on format type
    let analysisText = '';
    
    if (format === 'compact') {
      // Compact single-line format
      const patternStr = patterns.length > 0 ? patterns.slice(0, 3).join('/') : 'None';
      analysisText = `"${cleanTitle}" — Score: ${score}/100 (${grade}) | ${meta.charCount} chars | Patterns: ${patternStr}`;
    } else if (format === 'markdown') {
      // Markdown format for notes/docs
      analysisText = `## Title Analysis\n\n`;
      analysisText += `**"${cleanTitle}"**\n\n`;
      analysisText += `- **Score:** ${score}/100 (${grade})\n`;
      analysisText += `- **Length:** ${meta.charCount} characters\n`;
      analysisText += `- **Patterns:** ${patterns.length > 0 ? patterns.join(', ') : 'None detected'}\n`;
      if (strengths.length > 0) {
        analysisText += `\n### Strengths\n${strengths.map(s => `- ${s}`).join('\n')}\n`;
      }
      if (improvements.length > 0 && score < 90) {
        analysisText += `\n### Could Improve\n${improvements.map(i => `- ${i}`).join('\n')}\n`;
      }
      analysisText += `\n---\n*Analyzed with YouTube Title Analyzer*`;
    } else {
      // Detailed text format (default)
      analysisText = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      analysisText += `TITLE: ${cleanTitle}\n`;
      analysisText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      analysisText += `Score: ${score}/100 (Grade ${grade})\n`;
      analysisText += `Length: ${meta.charCount} characters\n`;
      analysisText += `Patterns: ${patterns.length > 0 ? patterns.join(', ') : 'None detected'}\n`;
      if (strengths.length > 0) {
        analysisText += `\n✓ STRENGTHS:\n`;
        strengths.forEach(s => { analysisText += `  • ${s}\n`; });
      }
      if (improvements.length > 0 && score < 90) {
        analysisText += `\n↑ COULD IMPROVE:\n`;
        improvements.forEach(i => { analysisText += `  • ${i}\n`; });
      }
      analysisText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    }
    
    res.json({
      success: true,
      title: cleanTitle,
      score: score,
      grade: grade,
      patterns: patterns,
      meta: meta,
      strengths: strengths,
      improvements: improvements,
      formattedText: analysisText,
      format: format
    });
    
  } catch (error) {
    console.error('Copy analysis error:', error);
    res.status(500).json({ error: 'Failed to generate analysis' });
  }
});

// ============================================
// TITLE CHEAT SHEET GENERATOR
// ============================================
app.post('/api/cheat-sheet', express.json(), (req, res) => {
  try {
    const { scoreHistory = [], trendingData = [] } = req.body;
    
    // Pattern definitions
    const patternDefs = {
      numbers: { name: 'Numbers', icon: '🔢', test: (t) => /\d/.test(t) },
      questions: { name: 'Questions', icon: '❓', test: (t) => /\?/.test(t) },
      emojis: { name: 'Emojis', icon: '😊', test: (t) => /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]/u.test(t) },
      howTo: { name: 'How-To', icon: '📖', test: (t) => /how\s+to/i.test(t) },
      listicle: { name: 'Listicles', icon: '📋', test: (t) => /^\d+\s+(things?|ways?|tips?|tricks?|reasons?)/i.test(t) },
      brackets: { name: 'Brackets', icon: '📌', test: (t) => /[\[\(].*[\]\)]/.test(t) },
      caps: { name: 'ALL CAPS', icon: '🔠', test: (t) => /[A-Z]{4,}/.test(t) },
      personal: { name: 'Personal (I/My)', icon: '👤', test: (t) => /\b(i|my|me)\b/i.test(t) },
      urgency: { name: 'Urgency', icon: '⏰', test: (t) => /\b(now|today|must|need|don't miss|hurry)\b/i.test(t) },
      secrets: { name: 'Secrets/Reveal', icon: '🔮', test: (t) => /\b(secret|reveal|truth|hidden|exposed)\b/i.test(t) }
    };
    
    // Analyze user's best patterns from history
    const patternScores = {};
    Object.keys(patternDefs).forEach(p => {
      patternScores[p] = { scores: [], count: 0 };
    });
    
    scoreHistory.forEach(h => {
      const title = h.title || '';
      const score = h.score || 0;
      Object.entries(patternDefs).forEach(([key, def]) => {
        if (def.test(title)) {
          patternScores[key].scores.push(score);
          patternScores[key].count++;
        }
      });
    });
    
    // Calculate average scores per pattern
    const yourPatterns = Object.entries(patternScores)
      .filter(([_, data]) => data.count >= 2) // Need at least 2 uses
      .map(([key, data]) => ({
        key,
        name: patternDefs[key].name,
        icon: patternDefs[key].icon,
        avgScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
        count: data.count
      }))
      .sort((a, b) => b.avgScore - a.avgScore)
      .slice(0, 5);
    
    // Analyze trending patterns
    const trendingPatternCounts = {};
    Object.keys(patternDefs).forEach(p => {
      trendingPatternCounts[p] = 0;
    });
    
    trendingData.forEach(v => {
      const title = v.title || '';
      Object.entries(patternDefs).forEach(([key, def]) => {
        if (def.test(title)) {
          trendingPatternCounts[key]++;
        }
      });
    });
    
    const totalTrending = trendingData.length || 1;
    const hotNow = Object.entries(trendingPatternCounts)
      .map(([key, count]) => ({
        key,
        name: patternDefs[key].name,
        icon: patternDefs[key].icon,
        percentage: Math.round(count / totalTrending * 100),
        count
      }))
      .filter(p => p.percentage >= 10)
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5);
    
    // Find blind spots (patterns in trending but not used by user)
    const userPatternKeys = new Set(yourPatterns.map(p => p.key));
    const blindSpots = hotNow
      .filter(p => !userPatternKeys.has(p.key) && p.percentage >= 15)
      .slice(0, 4)
      .map(p => ({
        name: p.name,
        icon: p.icon,
        reason: `${p.percentage}% of trending use this`
      }));
    
    // If no trending-based blind spots, use pattern scoring
    if (blindSpots.length < 2 && scoreHistory.length >= 5) {
      const unusedPatterns = Object.entries(patternScores)
        .filter(([key, data]) => data.count < 2)
        .slice(0, 4 - blindSpots.length)
        .map(([key]) => ({
          name: patternDefs[key].name,
          icon: patternDefs[key].icon,
          reason: 'You rarely use this'
        }));
      blindSpots.push(...unusedPatterns);
    }
    
    // Power words that work
    const powerWords = [
      'FREE', 'NEW', 'NOW', 'HOW', 'WHY',
      'SECRET', 'BEST', 'EASY', 'FAST', 'ULTIMATE',
      'PROVEN', 'SIMPLE', 'AMAZING', 'SHOCKING', 'FINALLY',
      'TRUTH', 'HACK', 'MISTAKE', 'NEVER', 'ALWAYS'
    ];
    
    // Quick templates based on what works
    const templates = [
      'How To [TOPIC] in [TIME] (Without [OBSTACLE])',
      '[NUMBER] [TOPIC] Tips That Will [BENEFIT]',
      'I [ACTION] for [TIME] — Here\'s What Happened',
      'Why [COMMON BELIEF] Is Wrong (And What To Do Instead)',
      'The [ADJECTIVE] [TOPIC] Guide for [AUDIENCE]',
      '[TOPIC] vs [TOPIC]: Which Is Actually Better?'
    ];
    
    // Quick tips based on analysis
    const tips = [];
    
    // Personalized tips based on history
    if (yourPatterns.length > 0 && yourPatterns[0].avgScore >= 75) {
      tips.push({
        icon: '⭐',
        text: `Your ${yourPatterns[0].name.toLowerCase()} titles average ${yourPatterns[0].avgScore} — keep using them!`
      });
    }
    
    if (hotNow.length > 0 && hotNow[0].percentage >= 30) {
      tips.push({
        icon: '🔥',
        text: `${hotNow[0].name} appear in ${hotNow[0].percentage}% of trending titles right now.`
      });
    }
    
    if (blindSpots.length > 0) {
      tips.push({
        icon: '💡',
        text: `Try adding ${blindSpots[0].name.toLowerCase()} — ${blindSpots[0].reason}.`
      });
    }
    
    // Standard best practices
    tips.push(
      { icon: '📏', text: 'Keep titles 40-60 characters for optimal display across all surfaces.' },
      { icon: '🎯', text: 'Front-load important keywords in the first 40 characters.' },
      { icon: '🔢', text: 'Specific numbers (like 7 or 23) perform better than round numbers.' },
      { icon: '❓', text: 'Questions create curiosity gaps that drive clicks.' }
    );
    
    // Limit tips
    const finalTips = tips.slice(0, 6);
    
    res.json({
      yourPatterns,
      hotNow,
      blindSpots,
      powerWords,
      templates,
      tips: finalTips,
      generatedAt: new Date().toISOString()
    });
    
  } catch (e) {
    console.error('Cheat sheet error:', e);
    res.status(500).json({ error: 'Failed to generate cheat sheet' });
  }
});

// ============================================
// TITLE TEST AUDIENCE - Persona-based feedback
// ============================================
app.post('/api/test-audience', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || title.trim().length < 5) {
      return res.status(400).json({ error: 'Title too short' });
    }
    
    const cleanTitle = title.trim();
    const lowerTitle = cleanTitle.toLowerCase();
    const words = lowerTitle.split(/\s+/);
    const charCount = cleanTitle.length;
    
    // Detect title characteristics for persona reactions
    const hasNumber = /\d/.test(cleanTitle);
    const hasQuestion = /\?/.test(cleanTitle);
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle);
    const hasCaps = /[A-Z]{3,}/.test(cleanTitle);
    const hasBrackets = /[\[\(\{]/.test(cleanTitle);
    const hasExclamation = /!/.test(cleanTitle);
    const isHowTo = /^how\s+to\b/i.test(cleanTitle);
    const isList = /^\d+\s+(ways?|tips?|tricks?|reasons?|things?|steps?|secrets?)/i.test(cleanTitle);
    const hasSecret = /\b(secret|hidden|truth|revealed|exposed|actually)\b/i.test(cleanTitle);
    const hasUrgency = /\b(now|today|urgent|hurry|limited|fast|quick|instant)\b/i.test(cleanTitle);
    const hasProof = /\b(proof|proven|results?|worked|study|data|research|science)\b/i.test(cleanTitle);
    const hasExaggeration = /\b(insane|crazy|unbelievable|incredible|amazing|shocking|mind.?blow)/i.test(cleanTitle);
    const hasPersonal = /^(i|my|we|our)\b/i.test(cleanTitle);
    const hasChallenge = /\b(tried|tested|challenge|experiment|day|hours?|week)\b/i.test(cleanTitle);
    const hasContrast = /\b(vs|versus|or|compared)\b/i.test(cleanTitle);
    const hasNegative = /\b(never|don't|stop|wrong|mistake|fail|worst|bad|avoid)\b/i.test(cleanTitle);
    const hasYear = /\b20\d{2}\b/.test(cleanTitle);
    const isConcise = charCount >= 35 && charCount <= 55;
    const isTooLong = charCount > 70;
    const isTooShort = charCount < 25;
    
    // Power words detection
    const powerWords = ['ultimate', 'essential', 'complete', 'best', 'top', 'perfect', 'exactly', 'finally', 'game-changer', 'breakthrough'];
    const hasPowerWord = powerWords.some(w => lowerTitle.includes(w));
    
    // Define 5 distinct personas with their evaluation logic
    const personas = [
      {
        id: 'skeptic',
        name: 'The Skeptic',
        emoji: '🧐',
        description: 'Questions everything, looks for proof',
        avatar: '🤨',
        evaluate: () => {
          let score = 50;
          let feedback = [];
          let emotion = 'neutral';
          
          // Skeptics love proof and specifics
          if (hasProof) { score += 20; feedback.push('Claims backed by evidence'); }
          if (hasNumber) { score += 15; feedback.push('Specific numbers add credibility'); }
          if (hasYear) { score += 10; feedback.push('Current year suggests up-to-date info'); }
          if (isHowTo) { score += 10; feedback.push('Practical, actionable content'); }
          
          // Skeptics hate exaggeration
          if (hasExaggeration) { score -= 25; feedback.push('Exaggerated claims raise red flags'); }
          if (hasCaps) { score -= 15; feedback.push('ALL CAPS feels spammy'); }
          if (hasSecret) { score -= 10; feedback.push('"Secrets" often means clickbait'); }
          if (hasEmoji && !hasProof) { score -= 10; feedback.push('Emojis without substance feel cheap'); }
          
          // Neutral adjustments
          if (hasPersonal && hasChallenge) { score += 5; feedback.push('Personal experiments can be informative'); }
          if (hasContrast) { score += 10; feedback.push('Comparisons help make informed decisions'); }
          
          score = Math.max(5, Math.min(95, score));
          
          if (score >= 70) emotion = 'interested';
          else if (score >= 50) emotion = 'neutral';
          else emotion = 'skeptical';
          
          return {
            score,
            emotion,
            feedback: feedback.slice(0, 3),
            quote: score >= 70 ? "Hmm, this might actually be worth watching." :
                   score >= 50 ? "I'd need to see more before clicking." :
                   "Another clickbait video? I'll pass."
          };
        }
      },
      {
        id: 'browser',
        name: 'The Casual Browser',
        emoji: '📱',
        description: 'Scrolling the feed, easily distracted',
        avatar: '😐',
        evaluate: () => {
          let score = 50;
          let feedback = [];
          let emotion = 'neutral';
          
          // Browsers need instant hook
          if (hasEmoji) { score += 15; feedback.push('Emoji catches the eye while scrolling'); }
          if (hasQuestion) { score += 15; feedback.push('Question makes me curious'); }
          if (isConcise) { score += 15; feedback.push('Easy to read at a glance'); }
          if (hasNumber) { score += 10; feedback.push('Numbers tell me what to expect'); }
          if (isList) { score += 10; feedback.push('Listicles are easy to digest'); }
          
          // Browsers skip long/boring titles
          if (isTooLong) { score -= 20; feedback.push('Too long to read while scrolling'); }
          if (isTooShort) { score -= 10; feedback.push('Too vague to spark interest'); }
          if (!hasEmoji && !hasNumber && !hasQuestion) { score -= 15; feedback.push('Nothing stands out visually'); }
          
          // Moderate hooks
          if (hasExclamation) { score += 5; feedback.push('Excitement is engaging'); }
          if (hasUrgency) { score += 10; feedback.push('Creates FOMO'); }
          if (hasBrackets) { score += 5; feedback.push('Brackets add useful context'); }
          
          score = Math.max(5, Math.min(95, score));
          
          if (score >= 70) emotion = 'interested';
          else if (score >= 50) emotion = 'neutral';
          else emotion = 'bored';
          
          return {
            score,
            emotion,
            feedback: feedback.slice(0, 3),
            quote: score >= 70 ? "Ooh, this looks interesting! *clicks*" :
                   score >= 50 ? "Hmm, maybe... *keeps scrolling*" :
                   "*scrolls right past*"
          };
        }
      },
      {
        id: 'superfan',
        name: 'The Superfan',
        emoji: '❤️',
        description: 'Already interested in the topic',
        avatar: '🤩',
        evaluate: () => {
          let score = 65; // Start higher - they're already interested
          let feedback = [];
          let emotion = 'excited';
          
          // Superfans love enthusiasm and depth
          if (hasExclamation) { score += 10; feedback.push('Love the enthusiasm!'); }
          if (hasEmoji) { score += 10; feedback.push('Emojis add personality'); }
          if (hasPowerWord) { score += 10; feedback.push('This sounds epic!'); }
          if (hasPersonal) { score += 10; feedback.push('Personal touch is relatable'); }
          if (isHowTo || isList) { score += 5; feedback.push('Will definitely learn something'); }
          
          // Even superfans have limits
          if (hasExaggeration && hasCaps) { score -= 10; feedback.push('A bit over the top, even for me'); }
          if (isTooShort) { score -= 10; feedback.push('Wish there was more detail'); }
          
          // Bonus for specific content
          if (hasChallenge) { score += 10; feedback.push('Love challenge content!'); }
          if (hasContrast) { score += 5; feedback.push('Comparisons are always fun'); }
          if (hasYear) { score += 5; feedback.push('Updated content, nice!'); }
          
          score = Math.max(5, Math.min(95, score));
          
          if (score >= 80) emotion = 'excited';
          else if (score >= 60) emotion = 'happy';
          else emotion = 'neutral';
          
          return {
            score,
            emotion,
            feedback: feedback.slice(0, 3),
            quote: score >= 80 ? "OMG yes! Watching immediately! 🔥" :
                   score >= 60 ? "Definitely adding this to my list!" :
                   "I'll check it out when I have time."
          };
        }
      },
      {
        id: 'expert',
        name: 'The Expert',
        emoji: '🎓',
        description: 'Knowledgeable, spots BS quickly',
        avatar: '🧑‍🎓',
        evaluate: () => {
          let score = 45; // Experts are hard to impress
          let feedback = [];
          let emotion = 'neutral';
          
          // Experts value substance
          if (hasProof) { score += 20; feedback.push('Data-backed claims are credible'); }
          if (hasNumber && !isList) { score += 15; feedback.push('Specific metrics show expertise'); }
          if (isHowTo) { score += 10; feedback.push('Practical knowledge is valuable'); }
          if (hasYear) { score += 10; feedback.push('Current information is important'); }
          if (hasBrackets) { score += 5; feedback.push('Proper categorization'); }
          
          // Experts dislike hype
          if (hasExaggeration) { score -= 30; feedback.push('Hyperbolic language screams amateur'); }
          if (hasCaps) { score -= 20; feedback.push('ALL CAPS is unprofessional'); }
          if (hasSecret) { score -= 15; feedback.push('"Secrets" rarely contain new information'); }
          if (hasEmoji && hasExaggeration) { score -= 10; feedback.push('Too much fluff, not enough substance'); }
          
          // Neutral factors
          if (hasContrast) { score += 10; feedback.push('Comparisons can be informative'); }
          if (hasNegative && !hasExaggeration) { score += 5; feedback.push('Addressing mistakes shows depth'); }
          
          score = Math.max(5, Math.min(95, score));
          
          if (score >= 65) emotion = 'interested';
          else if (score >= 45) emotion = 'neutral';
          else emotion = 'dismissive';
          
          return {
            score,
            emotion,
            feedback: feedback.slice(0, 3),
            quote: score >= 65 ? "This person might actually know what they're talking about." :
                   score >= 45 ? "I've seen this covered better elsewhere." :
                   "Another amateur regurgitating basics."
          };
        }
      },
      {
        id: 'busy',
        name: 'The Busy Person',
        emoji: '⏰',
        description: 'Limited time, needs clear value',
        avatar: '😤',
        evaluate: () => {
          let score = 50;
          let feedback = [];
          let emotion = 'neutral';
          
          // Busy people need clear value proposition
          if (hasNumber) { score += 20; feedback.push('I know exactly what I\'m getting'); }
          if (isConcise) { score += 15; feedback.push('Quick to understand'); }
          if (isHowTo) { score += 15; feedback.push('Clear practical value'); }
          if (isList) { score += 10; feedback.push('Can skim if needed'); }
          if (hasUrgency && !hasExaggeration) { score += 5; feedback.push('Time-sensitive could be important'); }
          
          // Busy people hate wasting time
          if (isTooLong) { score -= 20; feedback.push('No time to read all that'); }
          if (hasExaggeration) { score -= 15; feedback.push('Probably wastes 10 minutes on fluff'); }
          if (!hasNumber && !isHowTo && !isList) { score -= 15; feedback.push('Unclear what I\'ll actually learn'); }
          if (hasSecret) { score -= 10; feedback.push('Clickbait wastes my time'); }
          
          // Time indicators
          if (/\b(\d+\s*min(ute)?s?|\d+\s*sec(ond)?s?)\b/i.test(cleanTitle)) {
            score += 15;
            feedback.push('Duration specified - I can plan');
          }
          if (hasBrackets) { score += 5; feedback.push('Extra context is helpful'); }
          
          score = Math.max(5, Math.min(95, score));
          
          if (score >= 70) emotion = 'efficient';
          else if (score >= 50) emotion = 'neutral';
          else emotion = 'impatient';
          
          return {
            score,
            emotion,
            feedback: feedback.slice(0, 3),
            quote: score >= 70 ? "This looks efficient. Saving for my commute." :
                   score >= 50 ? "Maybe, if it's really quick." :
                   "No time for vague promises."
          };
        }
      }
    ];
    
    // Evaluate with all personas
    const results = personas.map(persona => {
      const evaluation = persona.evaluate();
      return {
        id: persona.id,
        name: persona.name,
        emoji: persona.emoji,
        description: persona.description,
        avatar: persona.avatar,
        clickProbability: evaluation.score,
        emotion: evaluation.emotion,
        feedback: evaluation.feedback,
        quote: evaluation.quote
      };
    });
    
    // Calculate overall score
    const overallScore = Math.round(results.reduce((sum, r) => sum + r.clickProbability, 0) / results.length);
    
    // Find best and worst personas
    const sortedResults = [...results].sort((a, b) => b.clickProbability - a.clickProbability);
    const bestPersona = sortedResults[0];
    const worstPersona = sortedResults[sortedResults.length - 1];
    
    // Generate suggestions based on weak personas
    const suggestions = [];
    results.forEach(r => {
      if (r.clickProbability < 50) {
        if (r.id === 'skeptic') {
          if (!hasNumber) suggestions.push('Add specific numbers to build credibility');
          if (!hasProof) suggestions.push('Include data or results to convince skeptics');
          if (hasExaggeration) suggestions.push('Tone down exaggerated claims');
        }
        if (r.id === 'browser') {
          if (!hasEmoji) suggestions.push('Add an emoji to catch scrollers\' attention');
          if (isTooLong) suggestions.push('Shorten title for quick scanning');
          if (!hasQuestion && !hasNumber) suggestions.push('Add a hook (question or number)');
        }
        if (r.id === 'expert') {
          if (hasExaggeration) suggestions.push('Remove hyperbolic language for credibility');
          if (hasCaps) suggestions.push('Remove ALL CAPS for professional appearance');
          if (!hasProof && !hasNumber) suggestions.push('Add specific data points');
        }
        if (r.id === 'busy') {
          if (!hasNumber) suggestions.push('Add a number to set clear expectations');
          if (isTooLong) suggestions.push('Make title more concise');
          if (!isHowTo && !isList) suggestions.push('Clarify the specific value proposition');
        }
      }
    });
    
    // Determine overall verdict
    let verdict;
    if (overallScore >= 75) {
      verdict = { text: 'Strong Appeal', emoji: '🎯', description: 'Your title resonates across different viewer types!' };
    } else if (overallScore >= 60) {
      verdict = { text: 'Good Potential', emoji: '👍', description: 'Solid title with room for broader appeal.' };
    } else if (overallScore >= 45) {
      verdict = { text: 'Narrow Appeal', emoji: '🎪', description: 'Works for some viewers but alienates others.' };
    } else {
      verdict = { text: 'Needs Work', emoji: '🔧', description: 'Consider adjustments to reach more viewers.' };
    }
    
    res.json({
      title: cleanTitle,
      overallScore,
      verdict,
      personas: results,
      bestFor: bestPersona,
      worstFor: worstPersona,
      suggestions: [...new Set(suggestions)].slice(0, 4) // Dedupe and limit
    });
    
  } catch (error) {
    console.error('Test audience error:', error);
    res.status(500).json({ error: 'Failed to analyze audience' });
  }
});

// Swipe File Health Check - analyze titles for staleness
app.post('/api/swipe-health', express.json(), (req, res) => {
  try {
    const { titles, patternTrends } = req.body;
    
    if (!titles || !Array.isArray(titles)) {
      return res.status(400).json({ error: 'titles array required' });
    }
    
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth(); // 0-11
    
    // Seasonal content mapping (month ranges when content is relevant)
    const seasonalContent = {
      // Winter holidays (Nov-Jan)
      christmas: { months: [10, 11, 0], keywords: ['christmas', 'xmas', 'holiday', 'santa', 'gift guide'] },
      newyear: { months: [11, 0], keywords: ['new year', 'nye', 'resolution', '2026 goals'] },
      // Valentine's (Jan-Feb)
      valentine: { months: [0, 1], keywords: ['valentine', 'romantic', 'date night', 'love'] },
      // Spring (Mar-May)
      easter: { months: [2, 3], keywords: ['easter', 'spring', 'bunny'] },
      mothersday: { months: [3, 4], keywords: ['mother\'s day', 'mom', 'mothers day'] },
      // Summer (May-Aug)
      summer: { months: [4, 5, 6, 7], keywords: ['summer', 'beach', 'vacation', 'pool'] },
      fathersday: { months: [5], keywords: ['father\'s day', 'dad', 'fathers day'] },
      backtoschool: { months: [6, 7, 8], keywords: ['back to school', 'school supplies', 'college'] },
      // Fall (Sep-Nov)
      halloween: { months: [8, 9], keywords: ['halloween', 'spooky', 'costume', 'scary'] },
      thanksgiving: { months: [10], keywords: ['thanksgiving', 'turkey', 'grateful'] },
      blackfriday: { months: [10], keywords: ['black friday', 'deals', 'cyber monday'] },
    };
    
    // Fading patterns from trend data (if available)
    const fadingPatterns = [];
    if (patternTrends && typeof patternTrends === 'object') {
      Object.entries(patternTrends).forEach(([pattern, data]) => {
        if (data && data.trend === 'fading') {
          fadingPatterns.push(pattern.toLowerCase());
        }
      });
    }
    
    const results = [];
    let healthyCount = 0;
    let staleCount = 0;
    const issueBreakdown = {
      outdatedYear: 0,
      offSeason: 0,
      fadingPattern: 0
    };
    
    titles.forEach(item => {
      const title = item.title || '';
      const titleLower = title.toLowerCase();
      const issues = [];
      const suggestions = [];
      
      // 1. Check for outdated year references
      const yearMatches = title.match(/\b(20\d{2})\b/g);
      if (yearMatches) {
        yearMatches.forEach(year => {
          const yearNum = parseInt(year);
          if (yearNum < currentYear) {
            issues.push({
              type: 'outdatedYear',
              message: `Contains "${year}" (it's now ${currentYear})`,
              severity: currentYear - yearNum > 1 ? 'high' : 'medium'
            });
            suggestions.push(`Update "${year}" → "${currentYear}"`);
            issueBreakdown.outdatedYear++;
          }
        });
      }
      
      // 2. Check for seasonal content outside its season
      Object.entries(seasonalContent).forEach(([season, config]) => {
        const hasSeasonalKeyword = config.keywords.some(kw => titleLower.includes(kw));
        if (hasSeasonalKeyword && !config.months.includes(currentMonth)) {
          // Find when this content IS relevant
          const relevantMonths = config.months.map(m => {
            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                              'July', 'August', 'September', 'October', 'November', 'December'];
            return monthNames[m];
          });
          issues.push({
            type: 'offSeason',
            message: `Seasonal content (${season}) - best for ${relevantMonths.join('/')}`,
            severity: 'medium'
          });
          suggestions.push(`Save for ${relevantMonths[0]} or update for current season`);
          issueBreakdown.offSeason++;
        }
      });
      
      // 3. Check for fading patterns (if trend data available)
      if (fadingPatterns.length > 0) {
        // Simple pattern detection
        const hasEmoji = /[\u{1F300}-\u{1F9FF}]/u.test(title);
        const hasNumber = /\d/.test(title);
        const hasQuestion = /\?/.test(title);
        const hasCaps = title === title.toUpperCase() && title.length > 3;
        const hasBrackets = /[\[\(\{]/.test(title);
        
        if (hasEmoji && fadingPatterns.includes('emoji')) {
          issues.push({ type: 'fadingPattern', message: 'Emoji usage is declining in trending', severity: 'low' });
          suggestions.push('Consider removing emoji - this pattern is fading');
          issueBreakdown.fadingPattern++;
        }
        if (hasNumber && fadingPatterns.includes('numbers')) {
          issues.push({ type: 'fadingPattern', message: 'Number usage is declining in trending', severity: 'low' });
          issueBreakdown.fadingPattern++;
        }
        if (hasQuestion && fadingPatterns.includes('questions')) {
          issues.push({ type: 'fadingPattern', message: 'Question format is declining in trending', severity: 'low' });
          issueBreakdown.fadingPattern++;
        }
        if (hasCaps && fadingPatterns.includes('caps')) {
          issues.push({ type: 'fadingPattern', message: 'ALL CAPS is declining in trending', severity: 'low' });
          suggestions.push('Consider mixed case instead of ALL CAPS');
          issueBreakdown.fadingPattern++;
        }
        if (hasBrackets && fadingPatterns.includes('brackets')) {
          issues.push({ type: 'fadingPattern', message: 'Bracket usage is declining in trending', severity: 'low' });
          issueBreakdown.fadingPattern++;
        }
      }
      
      // Determine overall health
      const hasHighSeverity = issues.some(i => i.severity === 'high');
      const hasMediumSeverity = issues.some(i => i.severity === 'medium');
      
      let health = 'healthy';
      if (hasHighSeverity) {
        health = 'stale';
        staleCount++;
      } else if (hasMediumSeverity) {
        health = 'attention';
        staleCount++;
      } else if (issues.length > 0) {
        health = 'minor';
      } else {
        healthyCount++;
      }
      
      results.push({
        id: item.id,
        title: item.title,
        health,
        issues: issues.slice(0, 3), // Max 3 issues per title
        suggestions: [...new Set(suggestions)].slice(0, 2), // Dedupe, max 2 suggestions
        savedAt: item.savedAt
      });
    });
    
    // Sort by severity (stale first, then attention, then minor, then healthy)
    const severityOrder = { stale: 0, attention: 1, minor: 2, healthy: 3 };
    results.sort((a, b) => severityOrder[a.health] - severityOrder[b.health]);
    
    res.json({
      totalScanned: titles.length,
      healthyCount,
      needsAttention: staleCount,
      breakdown: issueBreakdown,
      results,
      scanTime: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Swipe health check error:', error);
    res.status(500).json({ error: 'Failed to check swipe file health' });
  }
});

// YouTube Context Optimizer - analyze title performance in different YouTube contexts
app.post('/api/context-optimizer', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string required' });
    }
    
    const cleanTitle = title.trim();
    const lowerTitle = cleanTitle.toLowerCase();
    const len = cleanTitle.length;
    
    // Helper functions
    const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle);
    const hasNumber = /\d/.test(cleanTitle);
    const hasQuestion = cleanTitle.includes('?');
    const hasBrackets = /[\[\(]/.test(cleanTitle);
    const hasCaps = /[A-Z]{3,}/.test(cleanTitle);
    const hasYear = /20\d{2}/.test(cleanTitle);
    const hasColon = cleanTitle.includes(':') || cleanTitle.includes('|');
    const hasHowTo = lowerTitle.startsWith('how to') || lowerTitle.includes('how to ');
    
    const curiosityWords = ['secret', 'revealed', 'truth', 'actually', 'really', 'why', 'shocking', 'never', 'finally', 'hidden'];
    const hasCuriosity = curiosityWords.some(w => lowerTitle.includes(w));
    
    const urgencyWords = ['now', 'today', 'must', 'before', 'don\'t miss', 'hurry', 'limited', 'last chance', 'urgent'];
    const hasUrgency = urgencyWords.some(w => lowerTitle.includes(w));
    
    const powerWords = ['ultimate', 'best', 'amazing', 'incredible', 'insane', 'epic', 'perfect', 'complete', 'essential', 'game-changer'];
    const hasPowerWords = powerWords.some(w => lowerTitle.includes(w));
    
    const firstWord = cleanTitle.split(' ')[0].toLowerCase();
    const strongOpeners = ['how', 'why', 'what', 'i', 'the', 'this', 'my', 'stop', 'don\'t', 'watch'];
    const hasStrongOpener = strongOpeners.includes(firstWord) || /^\d/.test(cleanTitle);
    
    // Truncation points for different contexts
    const truncationPoints = {
      mobile: 40,
      search: 48,
      suggested: 55,
      notification: 35
    };
    
    // Calculate words and syllables for scanability
    const words = cleanTitle.split(/\s+/).filter(w => w.length > 0);
    const avgWordLength = cleanTitle.replace(/\s/g, '').length / words.length;
    const isScannable = avgWordLength < 6 && words.length <= 10;
    
    // Check front-loading (key info in first 40 chars)
    const first40 = cleanTitle.substring(0, 40);
    const frontLoaded = hasNumber || hasHowTo || /^\d/.test(cleanTitle) || 
                       ['why', 'how', 'what', 'i ', 'my '].some(w => lowerTitle.startsWith(w));
    
    // ==================
    // CONTEXT ANALYSIS
    // ==================
    
    const contexts = [];
    
    // 1. 🔍 SEARCH RESULTS
    const searchFactors = [];
    let searchScore = 50;
    
    // Front-loading is crucial for search (most important)
    if (frontLoaded) { searchScore += 15; searchFactors.push({ good: true, text: 'Key terms front-loaded' }); }
    else { searchFactors.push({ good: false, text: 'Front-load important keywords' }); }
    
    // Length: 48-60 chars ideal for search
    if (len >= 45 && len <= 60) { searchScore += 10; searchFactors.push({ good: true, text: 'Optimal length for search visibility' }); }
    else if (len > 70) { searchScore -= 10; searchFactors.push({ good: false, text: `Truncated after ~60 chars in search` }); }
    else if (len < 35) { searchFactors.push({ good: false, text: 'Longer titles rank better in search' }); }
    
    // How-to format is search-friendly
    if (hasHowTo) { searchScore += 10; searchFactors.push({ good: true, text: '"How to" matches search intent' }); }
    
    // Year adds freshness signal
    if (hasYear) { searchScore += 8; searchFactors.push({ good: true, text: 'Year signals fresh content' }); }
    
    // Numbers improve search CTR
    if (hasNumber) { searchScore += 5; searchFactors.push({ good: true, text: 'Numbers increase search CTR' }); }
    
    // Brackets add context
    if (hasBrackets) { searchScore += 5; searchFactors.push({ good: true, text: 'Brackets add context cues' }); }
    
    // Question format can match queries
    if (hasQuestion) { searchScore += 5; searchFactors.push({ good: true, text: 'Questions match natural queries' }); }
    
    // Colon structure helps SEO
    if (hasColon) { searchScore += 5; searchFactors.push({ good: true, text: 'Structured format aids SEO' }); }
    
    // Emoji can help or hurt search
    if (hasEmoji) { searchFactors.push({ good: null, text: 'Emoji: good for CTR, neutral for ranking' }); }
    
    // Generate search-optimized version
    let searchOptimized = cleanTitle;
    if (!frontLoaded && words.length > 3) {
      // Try moving important info forward
      const keyTerms = words.filter(w => w.length > 4 && !['with', 'that', 'this', 'from', 'what', 'your'].includes(w.toLowerCase()));
      if (keyTerms.length > 0 && !cleanTitle.toLowerCase().startsWith(keyTerms[0].toLowerCase())) {
        searchOptimized = cleanTitle; // Keep as-is, suggest manually
      }
    }
    if (!hasYear && len < 60) {
      searchOptimized = cleanTitle.includes(')') ? cleanTitle.replace(/\)([^)]*)$/, ` ${new Date().getFullYear()})$1`) : `${cleanTitle} (${new Date().getFullYear()})`;
    }
    if (!hasHowTo && !hasNumber && !frontLoaded && searchScore < 65) {
      searchOptimized = `How to ${cleanTitle.charAt(0).toLowerCase() + cleanTitle.slice(1)}`;
    }
    
    contexts.push({
      id: 'search',
      name: '🔍 Search Results',
      description: 'When viewers search for your topic',
      score: Math.min(100, Math.max(0, searchScore)),
      factors: searchFactors.slice(0, 5),
      optimized: searchOptimized !== cleanTitle ? searchOptimized : null,
      truncatesAt: truncationPoints.search,
      truncated: len > truncationPoints.search
    });
    
    // 2. 📺 SUGGESTED VIDEOS
    const suggestedFactors = [];
    let suggestedScore = 50;
    
    // Curiosity is KING for suggested
    if (hasCuriosity) { suggestedScore += 15; suggestedFactors.push({ good: true, text: 'Curiosity hook increases click rate' }); }
    else { suggestedFactors.push({ good: false, text: 'Add curiosity (why, secret, truth)' }); }
    
    // Strong opener catches attention
    if (hasStrongOpener) { suggestedScore += 10; suggestedFactors.push({ good: true, text: 'Strong opening word' }); }
    else { suggestedFactors.push({ good: false, text: 'Start with attention-grabbing word' }); }
    
    // Emoji helps stand out in suggested
    if (hasEmoji) { suggestedScore += 8; suggestedFactors.push({ good: true, text: 'Emoji helps stand out visually' }); }
    
    // Power words drive clicks
    if (hasPowerWords) { suggestedScore += 10; suggestedFactors.push({ good: true, text: 'Power words boost CTR' }); }
    
    // Question creates open loop
    if (hasQuestion) { suggestedScore += 8; suggestedFactors.push({ good: true, text: 'Question creates curiosity gap' }); }
    
    // Numbers promise clear value
    if (hasNumber) { suggestedScore += 5; suggestedFactors.push({ good: true, text: 'Numbers signal clear value' }); }
    
    // CAPS for emphasis
    if (hasCaps && cleanTitle !== cleanTitle.toUpperCase()) { suggestedScore += 3; suggestedFactors.push({ good: true, text: 'Strategic CAPS adds emphasis' }); }
    
    // Length: 40-55 chars sweet spot for suggested
    if (len >= 40 && len <= 55) { suggestedScore += 5; }
    else if (len > 65) { suggestedScore -= 5; suggestedFactors.push({ good: false, text: 'May be truncated in suggested sidebar' }); }
    
    let suggestedOptimized = cleanTitle;
    if (!hasCuriosity && !hasQuestion && suggestedScore < 70) {
      if (cleanTitle.endsWith('?')) {
        suggestedOptimized = cleanTitle;
      } else {
        suggestedOptimized = `Why ${cleanTitle.charAt(0).toLowerCase() + cleanTitle.slice(1)}...`;
      }
    }
    if (!hasEmoji && len < 55) {
      suggestedOptimized = suggestedOptimized + ' 🔥';
    }
    
    contexts.push({
      id: 'suggested',
      name: '📺 Suggested Videos',
      description: 'Sidebar recommendations while watching',
      score: Math.min(100, Math.max(0, suggestedScore)),
      factors: suggestedFactors.slice(0, 5),
      optimized: suggestedOptimized !== cleanTitle ? suggestedOptimized : null,
      truncatesAt: truncationPoints.suggested,
      truncated: len > truncationPoints.suggested
    });
    
    // 3. 📱 MOBILE FEED
    const mobileFactors = [];
    let mobileScore = 50;
    
    // Truncation is the biggest issue on mobile
    if (len <= 40) { 
      mobileScore += 15; 
      mobileFactors.push({ good: true, text: 'Fully visible on mobile' }); 
    } else if (len <= 50) {
      mobileScore += 5;
      mobileFactors.push({ good: null, text: 'Slightly truncated on mobile' });
    } else {
      mobileScore -= 10;
      mobileFactors.push({ good: false, text: `Truncated at ~40 chars on mobile (showing: "${first40}...")` });
    }
    
    // First 40 chars must hook
    const first40HasHook = hasStrongOpener || hasCuriosity || hasNumber || hasEmoji;
    if (first40HasHook) { 
      mobileScore += 10; 
      mobileFactors.push({ good: true, text: 'Hook appears before truncation' }); 
    } else {
      mobileFactors.push({ good: false, text: 'Put hooks in first 40 chars' });
    }
    
    // Scanability for quick browsing
    if (isScannable) { 
      mobileScore += 10; 
      mobileFactors.push({ good: true, text: 'Easy to scan while scrolling' }); 
    } else if (avgWordLength > 7) {
      mobileFactors.push({ good: false, text: 'Use shorter, punchier words' });
    }
    
    // Emoji works great on mobile
    if (hasEmoji) { mobileScore += 8; mobileFactors.push({ good: true, text: 'Emoji catches eye while scrolling' }); }
    
    // Numbers are quick to process
    if (hasNumber) { mobileScore += 5; mobileFactors.push({ good: true, text: 'Numbers are easy to scan' }); }
    
    // Power words for thumb-stopping
    if (hasPowerWords) { mobileScore += 5; mobileFactors.push({ good: true, text: 'Power words stop the scroll' }); }
    
    let mobileOptimized = cleanTitle;
    if (len > 45) {
      // Shorten for mobile while keeping hooks
      const shortened = words.slice(0, Math.min(7, words.length)).join(' ');
      if (shortened.length >= 30 && shortened.length <= 45) {
        mobileOptimized = shortened;
      }
    }
    if (!hasEmoji && mobileOptimized.length < 45) {
      mobileOptimized = '🔥 ' + mobileOptimized;
    }
    
    contexts.push({
      id: 'mobile',
      name: '📱 Mobile Feed',
      description: 'YouTube app home feed on phones',
      score: Math.min(100, Math.max(0, mobileScore)),
      factors: mobileFactors.slice(0, 5),
      optimized: mobileOptimized !== cleanTitle ? mobileOptimized : null,
      truncatesAt: truncationPoints.mobile,
      truncated: len > truncationPoints.mobile
    });
    
    // 4. 🔔 NOTIFICATIONS
    const notificationFactors = [];
    let notificationScore = 50;
    
    // Super short matters most (35 chars)
    if (len <= 35) { 
      notificationScore += 15; 
      notificationFactors.push({ good: true, text: 'Fits in notification preview' }); 
    } else if (len <= 45) {
      notificationScore += 5;
      notificationFactors.push({ good: null, text: 'Slightly truncated in notifications' });
    } else {
      notificationScore -= 10;
      const first35 = cleanTitle.substring(0, 35);
      notificationFactors.push({ good: false, text: `Truncated: "${first35}..."` });
    }
    
    // Urgency drives immediate action
    if (hasUrgency) { 
      notificationScore += 15; 
      notificationFactors.push({ good: true, text: 'Urgency drives immediate clicks' }); 
    } else {
      notificationFactors.push({ good: false, text: 'Add urgency (now, today, must watch)' });
    }
    
    // FOMO works great for notifications
    const fomoWords = ['miss', 'before', 'gone', 'limited', 'only', 'exclusive', 'first'];
    const hasFomo = fomoWords.some(w => lowerTitle.includes(w));
    if (hasFomo) { notificationScore += 10; notificationFactors.push({ good: true, text: 'FOMO trigger for quick action' }); }
    
    // Emoji catches attention in notification shade
    if (hasEmoji) { notificationScore += 8; notificationFactors.push({ good: true, text: 'Emoji stands out in notifications' }); }
    
    // Exclamation for urgency tone
    if (cleanTitle.includes('!')) { notificationScore += 5; notificationFactors.push({ good: true, text: 'Exclamation adds urgency' }); }
    
    // Personal tone works in notifications
    if (lowerTitle.startsWith('i ') || lowerTitle.includes(' i ') || lowerTitle.includes('my ')) {
      notificationScore += 5;
      notificationFactors.push({ good: true, text: 'Personal tone feels like a message' });
    }
    
    let notificationOptimized = cleanTitle;
    if (!hasUrgency && !hasFomo) {
      notificationOptimized = cleanTitle.length > 30 
        ? `🚨 ${words.slice(0, 5).join(' ')}!` 
        : `🚨 ${cleanTitle}!`;
    }
    if (notificationOptimized.length > 40) {
      notificationOptimized = notificationOptimized.substring(0, 37) + '...';
    }
    
    contexts.push({
      id: 'notifications',
      name: '🔔 Notifications',
      description: 'Push notifications to subscribers',
      score: Math.min(100, Math.max(0, notificationScore)),
      factors: notificationFactors.slice(0, 5),
      optimized: notificationOptimized !== cleanTitle ? notificationOptimized : null,
      truncatesAt: truncationPoints.notification,
      truncated: len > truncationPoints.notification
    });
    
    // 5. 🏠 HOMEPAGE BROWSE
    const homepageFactors = [];
    let homepageScore = 50;
    
    // Clear topic signal
    const topicWords = ['how', 'what', 'why', 'review', 'vs', 'guide', 'tutorial', 'tips', 'best'];
    const hasClearTopic = topicWords.some(w => lowerTitle.includes(w)) || hasNumber;
    if (hasClearTopic) { 
      homepageScore += 12; 
      homepageFactors.push({ good: true, text: 'Topic is immediately clear' }); 
    } else {
      homepageFactors.push({ good: false, text: 'Make topic obvious at a glance' });
    }
    
    // Length: 45-60 is sweet spot for homepage
    if (len >= 40 && len <= 60) { 
      homepageScore += 10; 
      homepageFactors.push({ good: true, text: 'Good length for homepage cards' }); 
    } else if (len > 70) {
      homepageFactors.push({ good: false, text: 'May wrap awkwardly on homepage' });
    } else if (len < 30) {
      homepageFactors.push({ good: false, text: 'Too short - add more context' });
    }
    
    // Broad appeal for browse
    const nicheWords = ['explained', 'for beginners', 'step by step', 'complete', 'full'];
    const hasBroadAppeal = nicheWords.some(w => lowerTitle.includes(w));
    if (hasBroadAppeal) { homepageScore += 8; homepageFactors.push({ good: true, text: 'Signals accessibility to new viewers' }); }
    
    // Brackets add context
    if (hasBrackets) { homepageScore += 5; homepageFactors.push({ good: true, text: 'Brackets clarify content type' }); }
    
    // Numbers promise concrete value
    if (hasNumber) { homepageScore += 5; homepageFactors.push({ good: true, text: 'Numbers signal clear takeaways' }); }
    
    // Power words help stand out
    if (hasPowerWords) { homepageScore += 5; homepageFactors.push({ good: true, text: 'Power words catch browsing attention' }); }
    
    // Emoji helps in browse mode
    if (hasEmoji) { homepageScore += 5; homepageFactors.push({ good: true, text: 'Emoji adds visual interest' }); }
    
    // Year shows freshness
    if (hasYear) { homepageScore += 5; homepageFactors.push({ good: true, text: 'Year signals fresh content' }); }
    
    let homepageOptimized = cleanTitle;
    if (!hasClearTopic && !hasBrackets && !hasHowTo) {
      if (cleanTitle.length < 55) {
        homepageOptimized = `${cleanTitle} [Complete Guide]`;
      }
    }
    
    contexts.push({
      id: 'homepage',
      name: '🏠 Homepage Browse',
      description: 'YouTube homepage recommendations',
      score: Math.min(100, Math.max(0, homepageScore)),
      factors: homepageFactors.slice(0, 5),
      optimized: homepageOptimized !== cleanTitle ? homepageOptimized : null,
      truncatesAt: 70, // Homepage shows more
      truncated: len > 70
    });
    
    // Calculate overall context score (weighted average)
    const weights = { search: 0.25, suggested: 0.25, mobile: 0.20, notifications: 0.15, homepage: 0.15 };
    const overallScore = Math.round(
      contexts.reduce((sum, ctx) => sum + (ctx.score * weights[ctx.id]), 0)
    );
    
    // Find best and worst contexts
    const sortedContexts = [...contexts].sort((a, b) => b.score - a.score);
    const bestContext = sortedContexts[0];
    const worstContext = sortedContexts[sortedContexts.length - 1];
    
    // Generate overall insights
    const insights = [];
    if (overallScore >= 75) {
      insights.push('✨ This title works well across all YouTube contexts!');
    } else if (overallScore >= 60) {
      insights.push(`📈 Good overall, but optimize for ${worstContext.name} to improve reach.`);
    } else {
      insights.push(`⚠️ Consider the ${bestContext.name}-optimized version for better performance.`);
    }
    
    // Context-specific advice
    if (searchScore < 60 && suggestedScore >= 70) {
      insights.push('💡 Great for suggested videos, but add keywords for search discovery.');
    }
    if (mobileScore < 60) {
      insights.push('📱 Mobile viewers see truncated titles — put hooks in first 40 chars.');
    }
    if (notificationScore < 60 && len > 45) {
      insights.push('🔔 Subscribers will see a cut-off notification — consider a shorter version for uploads.');
    }
    
    res.json({
      title: cleanTitle,
      overallScore,
      bestContext: { id: bestContext.id, name: bestContext.name, score: bestContext.score },
      worstContext: { id: worstContext.id, name: worstContext.name, score: worstContext.score },
      contexts,
      insights,
      characterCount: len,
      analyzedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Context optimizer error:', error);
    res.status(500).json({ error: 'Failed to analyze title contexts' });
  }
});

// Quick Title Cleanup - detect and fix common title issues
app.post('/api/title-cleanup', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string required' });
    }
    
    const issues = [];
    let cleanedTitle = title;
    
    // Issue 1: Leading/trailing whitespace
    if (title !== title.trim()) {
      issues.push({
        id: 'whitespace-trim',
        type: 'whitespace',
        severity: 'low',
        icon: '✂️',
        description: 'Extra whitespace at start or end',
        fix: 'Trim whitespace',
        original: title,
        fixed: title.trim()
      });
      cleanedTitle = cleanedTitle.trim();
    }
    
    // Issue 2: Multiple consecutive spaces
    if (/  +/.test(cleanedTitle)) {
      const fixed = cleanedTitle.replace(/  +/g, ' ');
      issues.push({
        id: 'multiple-spaces',
        type: 'whitespace',
        severity: 'low',
        icon: '📐',
        description: 'Multiple consecutive spaces',
        fix: 'Reduce to single spaces',
        original: cleanedTitle,
        fixed
      });
      cleanedTitle = fixed;
    }
    
    // Issue 3: Smart quotes → straight quotes
    if (/[""'']/u.test(cleanedTitle)) {
      const fixed = cleanedTitle
        .replace(/[""]/g, '"')
        .replace(/['']/g, "'");
      issues.push({
        id: 'smart-quotes',
        type: 'formatting',
        severity: 'low',
        icon: '📝',
        description: 'Smart quotes detected',
        fix: 'Convert to standard quotes',
        original: cleanedTitle,
        fixed
      });
      cleanedTitle = fixed;
    }
    
    // Issue 4: Unbalanced brackets/parentheses
    const openParen = (cleanedTitle.match(/\(/g) || []).length;
    const closeParen = (cleanedTitle.match(/\)/g) || []).length;
    const openBracket = (cleanedTitle.match(/\[/g) || []).length;
    const closeBracket = (cleanedTitle.match(/\]/g) || []).length;
    
    if (openParen !== closeParen) {
      issues.push({
        id: 'unbalanced-parens',
        type: 'structure',
        severity: 'medium',
        icon: '⚠️',
        description: `Unbalanced parentheses (${openParen} open, ${closeParen} close)`,
        fix: openParen > closeParen ? 'Add missing )' : 'Add missing (',
        original: cleanedTitle,
        fixed: openParen > closeParen 
          ? cleanedTitle + ')'.repeat(openParen - closeParen)
          : '(' + cleanedTitle
      });
    }
    
    if (openBracket !== closeBracket) {
      issues.push({
        id: 'unbalanced-brackets',
        type: 'structure',
        severity: 'medium',
        icon: '⚠️',
        description: `Unbalanced brackets (${openBracket} open, ${closeBracket} close)`,
        fix: openBracket > closeBracket ? 'Add missing ]' : 'Add missing [',
        original: cleanedTitle,
        fixed: openBracket > closeBracket 
          ? cleanedTitle + ']'.repeat(openBracket - closeBracket)
          : '[' + cleanedTitle
      });
    }
    
    // Issue 5: Multiple consecutive punctuation (except ... which is valid)
    if (/([!?])\1+|([!?]){2,}/.test(cleanedTitle) && !/\.{3}/.test(cleanedTitle.replace(/[!?]+/g, ''))) {
      const fixed = cleanedTitle
        .replace(/!{2,}/g, '!')
        .replace(/\?{2,}/g, '?')
        .replace(/[!?]{2,}/g, match => match[0]); // Keep first punctuation
      if (fixed !== cleanedTitle) {
        issues.push({
          id: 'multiple-punctuation',
          type: 'punctuation',
          severity: 'low',
          icon: '❗',
          description: 'Multiple consecutive punctuation marks',
          fix: 'Reduce to single punctuation',
          original: cleanedTitle,
          fixed
        });
        cleanedTitle = fixed;
      }
    }
    
    // Issue 6: Question without question mark
    // Be smart about this - "How I..." is a story, not a question
    const questionPatterns = /^(what|why|when|where|who|which|can|do|does|is|are|will|would|should|could|have|has|did)\s/i;
    const howToPattern = /^how\s+to\s/i; // "How to" is instructional, not a question
    const howIPattern = /^how\s+i\s/i;   // "How I" is a story, not a question
    const isLikelyQuestion = questionPatterns.test(cleanedTitle) || 
      (/^how\s/i.test(cleanedTitle) && !howToPattern.test(cleanedTitle) && !howIPattern.test(cleanedTitle));
    
    if (isLikelyQuestion && !cleanedTitle.endsWith('?')) {
      issues.push({
        id: 'missing-question-mark',
        type: 'punctuation',
        severity: 'low',
        icon: '❓',
        description: 'Looks like a question but no question mark',
        fix: 'Add question mark',
        original: cleanedTitle,
        fixed: cleanedTitle.replace(/[.!]*$/, '') + '?'
      });
    }
    
    // Issue 7: Excessive ALL CAPS (more than 40% of letters)
    const letters = cleanedTitle.replace(/[^a-zA-Z]/g, '');
    const upperLetters = cleanedTitle.replace(/[^A-Z]/g, '');
    const capsRatio = letters.length > 0 ? upperLetters.length / letters.length : 0;
    
    if (capsRatio > 0.4 && letters.length > 10) {
      // Convert to title case
      const titleCased = cleanedTitle
        .toLowerCase()
        .replace(/(?:^|\s|[-])\S/g, char => char.toUpperCase());
      issues.push({
        id: 'excessive-caps',
        type: 'formatting',
        severity: 'medium',
        icon: '🔠',
        description: `${Math.round(capsRatio * 100)}% ALL CAPS detected`,
        fix: 'Convert to title case',
        original: cleanedTitle,
        fixed: titleCased
      });
    }
    
    // Issue 8: Lowercase start (title should start with capital)
    if (/^[a-z]/.test(cleanedTitle)) {
      const fixed = cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1);
      issues.push({
        id: 'lowercase-start',
        type: 'formatting',
        severity: 'low',
        icon: '🔤',
        description: 'Title starts with lowercase',
        fix: 'Capitalize first letter',
        original: cleanedTitle,
        fixed
      });
    }
    
    // Issue 9: Trailing punctuation before brackets (weird pattern like "Title. (2024)")
    if (/[.!?,]\s*[\[\(]/.test(cleanedTitle)) {
      const fixed = cleanedTitle.replace(/([.!?,])\s*([\[\(])/g, ' $2');
      issues.push({
        id: 'punctuation-before-bracket',
        type: 'structure',
        severity: 'low',
        icon: '🔧',
        description: 'Punctuation before bracket/parenthesis',
        fix: 'Remove punctuation before bracket',
        original: cleanedTitle,
        fixed
      });
    }
    
    // Issue 10: Non-breaking spaces or other invisible characters
    if (/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/.test(cleanedTitle)) {
      const fixed = cleanedTitle.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ');
      issues.push({
        id: 'invisible-chars',
        type: 'whitespace',
        severity: 'medium',
        icon: '👻',
        description: 'Invisible/non-standard space characters',
        fix: 'Replace with regular spaces',
        original: cleanedTitle,
        fixed
      });
    }
    
    // Generate fully cleaned version applying all fixes in order
    let fullyCleanedTitle = title;
    
    // Apply fixes in a specific order
    fullyCleanedTitle = fullyCleanedTitle.trim(); // 1. Trim
    fullyCleanedTitle = fullyCleanedTitle.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' '); // 2. Invisible chars
    fullyCleanedTitle = fullyCleanedTitle.replace(/  +/g, ' '); // 3. Multiple spaces
    fullyCleanedTitle = fullyCleanedTitle.replace(/[""]/g, '"').replace(/['']/g, "'"); // 4. Smart quotes
    fullyCleanedTitle = fullyCleanedTitle.replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?'); // 5. Multiple punctuation
    
    // Capitalize first letter if needed
    if (/^[a-z]/.test(fullyCleanedTitle)) {
      fullyCleanedTitle = fullyCleanedTitle.charAt(0).toUpperCase() + fullyCleanedTitle.slice(1);
    }
    
    // Summary
    const hasIssues = issues.length > 0;
    const severityCounts = {
      low: issues.filter(i => i.severity === 'low').length,
      medium: issues.filter(i => i.severity === 'medium').length,
      high: issues.filter(i => i.severity === 'high').length
    };
    
    res.json({
      original: title,
      cleaned: fullyCleanedTitle,
      hasIssues,
      issueCount: issues.length,
      issues,
      severityCounts,
      summary: hasIssues 
        ? `Found ${issues.length} issue${issues.length > 1 ? 's' : ''} to fix`
        : '✨ Title looks clean!',
      analyzedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Title cleanup error:', error);
    res.status(500).json({ error: 'Failed to analyze title' });
  }
});

// ============================================
// TITLE BURNOUT DETECTOR
// ============================================
// Detect pattern overuse in user's own titles and trending fatigue

app.post('/api/burnout-check', express.json(), (req, res) => {
  try {
    const { title, scoreHistory = [], trendingData = [] } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string required' });
    }
    
    const cleanTitle = title.trim();
    const lowerTitle = cleanTitle.toLowerCase();
    
    // Helper to detect patterns in a title
    function detectPatterns(t) {
      const lower = t.toLowerCase();
      return {
        question: /\?/.test(t),
        number: /\d+/.test(t),
        emoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(t),
        howTo: /\bhow\s+(to|i)\b/i.test(t),
        brackets: /[\[\(]/.test(t),
        caps: /[A-Z]{3,}/.test(t),
        listicle: /^\d+\s|\b\d+\s+(ways|tips|tricks|reasons|things|steps|secrets|mistakes|hacks|facts|signs)/i.test(t),
        colon: /:/.test(t),
        urgency: /\b(now|today|must|stop|warning|alert|urgent|breaking)\b/i.test(t),
        powerWords: /\b(secret|shocking|amazing|insane|incredible|unbelievable|crazy|mind-blowing|epic|ultimate|life-changing|game-changing)\b/i.test(t),
        personal: /\bi\s|\bmy\b|\bme\b/i.test(t),
        versus: /\bvs\.?\b|\bversus\b/i.test(t),
        story: /\bstory\b|\bi\s+(tried|tested|spent|did|made|bought|lost|found|quit|started)/i.test(t),
        challenge: /\bchallenge\b|\bhours?\b|\bdays?\b/i.test(t),
        reveal: /\brevealed?\b|\bsecret\b|\btruth\b/i.test(t)
      };
    }
    
    // Analyze current title patterns
    const currentPatterns = detectPatterns(cleanTitle);
    const currentPatternList = Object.entries(currentPatterns).filter(([k, v]) => v).map(([k]) => k);
    
    // Extract words from current title (for word overuse check)
    const currentWords = cleanTitle.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 3);
    
    // Analyze user's history for pattern usage
    const historyPatternCounts = {};
    const historyWordCounts = {};
    const recentHistory = scoreHistory.slice(0, 20); // Last 20 titles
    
    recentHistory.forEach(h => {
      const patterns = detectPatterns(h.title || '');
      Object.entries(patterns).forEach(([pattern, used]) => {
        if (used) {
          historyPatternCounts[pattern] = (historyPatternCounts[pattern] || 0) + 1;
        }
      });
      
      // Count words
      const words = (h.title || '').toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 3);
      words.forEach(w => {
        historyWordCounts[w] = (historyWordCounts[w] || 0) + 1;
      });
    });
    
    // Calculate burnout metrics
    const historySize = recentHistory.length;
    const burnoutAlerts = [];
    const personalBurnout = [];
    const trendingFatigue = [];
    const freshSuggestions = [];
    
    // Check for personal pattern overuse
    if (historySize >= 5) {
      const patternLabels = {
        question: 'Question format (?)',
        number: 'Numbers',
        emoji: 'Emojis',
        howTo: 'How-To format',
        brackets: 'Brackets/Parentheses',
        caps: 'ALL CAPS words',
        listicle: 'Listicle format',
        colon: 'Colons (:)',
        urgency: 'Urgency words',
        powerWords: 'Power words',
        personal: 'Personal angle (I/my)',
        versus: 'Versus/comparison',
        story: 'Story format',
        challenge: 'Challenge/time constraint',
        reveal: 'Reveal/secret'
      };
      
      Object.entries(historyPatternCounts).forEach(([pattern, count]) => {
        const usageRate = count / historySize;
        const isCurrentlyUsing = currentPatterns[pattern];
        
        // Alert if pattern is used in 50%+ of recent titles AND current title uses it
        if (usageRate >= 0.5 && isCurrentlyUsing) {
          const percent = Math.round(usageRate * 100);
          personalBurnout.push({
            pattern,
            label: patternLabels[pattern] || pattern,
            count,
            total: historySize,
            percent,
            severity: usageRate >= 0.7 ? 'high' : 'medium',
            message: `You've used "${patternLabels[pattern]}" in ${count} of your last ${historySize} titles (${percent}%)`
          });
        }
      });
      
      // Sort by severity and percent
      personalBurnout.sort((a, b) => {
        if (a.severity !== b.severity) return a.severity === 'high' ? -1 : 1;
        return b.percent - a.percent;
      });
      
      // Find underused patterns (for suggestions)
      const underusedPatterns = Object.entries(patternLabels)
        .filter(([pattern]) => {
          const rate = (historyPatternCounts[pattern] || 0) / historySize;
          return rate < 0.2 && !currentPatterns[pattern];
        })
        .map(([pattern, label]) => ({ pattern, label }));
      
      if (underusedPatterns.length > 0) {
        freshSuggestions.push(...underusedPatterns.slice(0, 3).map(p => ({
          type: 'pattern',
          label: p.label,
          message: `Try "${p.label}" — you rarely use this pattern`
        })));
      }
    }
    
    // Check for word repetition
    currentWords.forEach(word => {
      const count = historyWordCounts[word] || 0;
      if (count >= 3 && historySize >= 5) {
        burnoutAlerts.push({
          type: 'word',
          word,
          count,
          total: historySize,
          message: `"${word}" appears in ${count} of your last ${historySize} titles`
        });
      }
    });
    
    // Analyze trending for pattern fatigue
    if (trendingData.length >= 10) {
      const trendingPatternCounts = {};
      const trendingWords = {};
      
      trendingData.forEach(v => {
        const title = v.title || v.snippet?.title || '';
        const patterns = detectPatterns(title);
        Object.entries(patterns).forEach(([pattern, used]) => {
          if (used) {
            trendingPatternCounts[pattern] = (trendingPatternCounts[pattern] || 0) + 1;
          }
        });
        
        // Extract capitalized/power words
        const powerWordMatches = title.match(/\b(SECRET|SHOCKING|INSANE|CRAZY|AMAZING|TRUTH|REVEALED|WARNING|FINALLY|ACTUALLY|LITERALLY)\b/gi);
        if (powerWordMatches) {
          powerWordMatches.forEach(w => {
            const key = w.toUpperCase();
            trendingWords[key] = (trendingWords[key] || 0) + 1;
          });
        }
      });
      
      const trendingSize = trendingData.length;
      const fatigueThreshold = 0.35; // 35%+ = fatigue risk
      
      // Check for trending pattern fatigue
      const patternLabels = {
        question: 'Questions',
        emoji: 'Emojis',
        caps: 'ALL CAPS',
        powerWords: 'Power/hype words',
        urgency: 'Urgency words',
        brackets: 'Brackets'
      };
      
      Object.entries(trendingPatternCounts).forEach(([pattern, count]) => {
        const rate = count / trendingSize;
        if (rate >= fatigueThreshold && currentPatterns[pattern]) {
          const percent = Math.round(rate * 100);
          trendingFatigue.push({
            pattern,
            label: patternLabels[pattern] || pattern,
            percent,
            count,
            total: trendingSize,
            severity: rate >= 0.5 ? 'high' : 'medium',
            message: `"${patternLabels[pattern] || pattern}" appears in ${percent}% of trending — viewer fatigue risk`
          });
        }
      });
      
      // Check for specific word fatigue
      Object.entries(trendingWords).forEach(([word, count]) => {
        const rate = count / trendingSize;
        if (rate >= 0.1 && lowerTitle.includes(word.toLowerCase())) {
          const percent = Math.round(rate * 100);
          trendingFatigue.push({
            pattern: 'word',
            label: word,
            percent,
            count,
            total: trendingSize,
            severity: rate >= 0.15 ? 'high' : 'medium',
            message: `"${word}" appears in ${percent}% of trending titles — consider alternatives`
          });
        }
      });
      
      trendingFatigue.sort((a, b) => b.percent - a.percent);
    }
    
    // Calculate overall freshness score
    let freshnessScore = 100;
    
    // Deduct for personal burnout
    personalBurnout.forEach(p => {
      freshnessScore -= p.severity === 'high' ? 15 : 10;
    });
    
    // Deduct for word repetition
    burnoutAlerts.forEach(a => {
      freshnessScore -= 5;
    });
    
    // Deduct for trending fatigue
    trendingFatigue.forEach(f => {
      freshnessScore -= f.severity === 'high' ? 10 : 5;
    });
    
    freshnessScore = Math.max(0, Math.min(100, freshnessScore));
    
    // Determine status
    let status, statusEmoji, statusMessage;
    if (freshnessScore >= 80) {
      status = 'fresh';
      statusEmoji = '🌿';
      statusMessage = 'Your title is fresh! Good variety in your patterns.';
    } else if (freshnessScore >= 60) {
      status = 'moderate';
      statusEmoji = '🍂';
      statusMessage = 'Some repetition detected. Consider mixing up your patterns.';
    } else {
      status = 'burnout';
      statusEmoji = '🔥💨';
      statusMessage = 'Burnout risk! You\'re overusing certain patterns. Time to try something new.';
    }
    
    // Generate tips
    const tips = [];
    if (personalBurnout.length > 0) {
      const topBurnout = personalBurnout[0];
      tips.push(`🔄 You've used ${topBurnout.label} in ${topBurnout.percent}% of recent titles — try a different format`);
    }
    if (trendingFatigue.length > 0) {
      const topFatigue = trendingFatigue[0];
      tips.push(`📉 "${topFatigue.label}" is overused in trending (${topFatigue.percent}%) — stand out by avoiding it`);
    }
    if (freshSuggestions.length > 0) {
      tips.push(`✨ Fresh idea: Try "${freshSuggestions[0].label}" — you rarely use this pattern!`);
    }
    if (tips.length === 0 && freshnessScore >= 80) {
      tips.push('✅ Keep up the variety! Your title patterns are well-diversified.');
    }
    
    res.json({
      title: cleanTitle,
      freshnessScore,
      status,
      statusEmoji,
      statusMessage,
      currentPatterns: currentPatternList,
      personalBurnout: personalBurnout.slice(0, 5),
      trendingFatigue: trendingFatigue.slice(0, 5),
      wordRepetition: burnoutAlerts.slice(0, 3),
      freshSuggestions: freshSuggestions.slice(0, 3),
      tips: tips.slice(0, 3),
      historyAnalyzed: historySize,
      trendingAnalyzed: trendingData.length,
      analyzedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Burnout check error:', error);
    res.status(500).json({ error: 'Failed to analyze title burnout' });
  }
});

// ============================================
// TRENDING ARCHIVE / WAYBACK MACHINE
// ============================================
const ARCHIVE_DIR = path.join(__dirname, 'data', 'archive');

// Ensure archive directory exists
function ensureArchiveDir() {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  }
}

// Get archive filename for a date and region
function getArchiveFilename(date, region) {
  return path.join(ARCHIVE_DIR, `${date}-${region}.json`);
}

// Save trending snapshot to archive
app.post('/api/archive/save', express.json(), async (req, res) => {
  try {
    ensureArchiveDir();
    
    const { videos, region = 'US', date } = req.body;
    
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'No videos to archive' });
    }
    
    // Use provided date or today
    const archiveDate = date || new Date().toISOString().split('T')[0];
    const filename = getArchiveFilename(archiveDate, region);
    
    // Check if archive already exists for this date
    const exists = fs.existsSync(filename);
    
    const archiveData = {
      date: archiveDate,
      region,
      savedAt: new Date().toISOString(),
      videoCount: videos.length,
      videos: videos.map(v => ({
        id: v.id,
        title: v.title,
        channelTitle: v.channelTitle,
        channelId: v.channelId,
        publishedAt: v.publishedAt,
        viewCount: v.viewCount,
        likeCount: v.likeCount,
        commentCount: v.commentCount,
        thumbnail: v.thumbnail
      }))
    };
    
    fs.writeFileSync(filename, JSON.stringify(archiveData, null, 2));
    
    res.json({
      success: true,
      message: exists ? 'Archive updated' : 'Archive saved',
      date: archiveDate,
      region,
      videoCount: videos.length,
      filename: path.basename(filename)
    });
  } catch (error) {
    console.error('Archive save error:', error);
    res.status(500).json({ error: 'Failed to save archive' });
  }
});

// Get list of available archive dates
app.get('/api/archive/dates', (req, res) => {
  try {
    ensureArchiveDir();
    
    const region = req.query.region || 'US';
    const files = fs.readdirSync(ARCHIVE_DIR);
    
    // Filter files for requested region and extract dates
    const dates = files
      .filter(f => f.endsWith(`-${region}.json`))
      .map(f => f.replace(`-${region}.json`, ''))
      .sort((a, b) => b.localeCompare(a)); // Newest first
    
    // Get stats for each date
    const archives = dates.map(date => {
      const filename = getArchiveFilename(date, region);
      try {
        const data = JSON.parse(fs.readFileSync(filename, 'utf8'));
        return {
          date,
          videoCount: data.videoCount || data.videos?.length || 0,
          savedAt: data.savedAt
        };
      } catch {
        return { date, videoCount: 0 };
      }
    });
    
    res.json({
      region,
      count: dates.length,
      archives,
      oldestDate: dates[dates.length - 1] || null,
      newestDate: dates[0] || null
    });
  } catch (error) {
    console.error('Archive dates error:', error);
    res.status(500).json({ error: 'Failed to list archives' });
  }
});

// Get archive for a specific date
app.get('/api/archive/:date', (req, res) => {
  try {
    const { date } = req.params;
    const region = req.query.region || 'US';
    
    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }
    
    const filename = getArchiveFilename(date, region);
    
    if (!fs.existsSync(filename)) {
      return res.status(404).json({ 
        error: 'Archive not found',
        date,
        region,
        suggestion: 'Try /api/archive/dates to see available archives'
      });
    }
    
    const data = JSON.parse(fs.readFileSync(filename, 'utf8'));
    res.json(data);
  } catch (error) {
    console.error('Archive fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch archive' });
  }
});

// Compare two archive dates
app.get('/api/archive/compare', (req, res) => {
  try {
    const { date1, date2, region = 'US' } = req.query;
    
    if (!date1 || !date2) {
      return res.status(400).json({ error: 'Both date1 and date2 are required' });
    }
    
    const file1 = getArchiveFilename(date1, region);
    const file2 = getArchiveFilename(date2, region);
    
    if (!fs.existsSync(file1)) {
      return res.status(404).json({ error: `Archive not found for ${date1}` });
    }
    if (!fs.existsSync(file2)) {
      return res.status(404).json({ error: `Archive not found for ${date2}` });
    }
    
    const data1 = JSON.parse(fs.readFileSync(file1, 'utf8'));
    const data2 = JSON.parse(fs.readFileSync(file2, 'utf8'));
    
    const titles1 = new Set(data1.videos.map(v => v.title));
    const titles2 = new Set(data2.videos.map(v => v.title));
    const channels1 = new Set(data1.videos.map(v => v.channelId));
    const channels2 = new Set(data2.videos.map(v => v.channelId));
    
    // Find persistent titles (appear in both)
    const persistentTitles = data1.videos.filter(v => titles2.has(v.title));
    
    // Find new in date2 (not in date1)
    const newTitles = data2.videos.filter(v => !titles1.has(v.title));
    
    // Find dropped from date1 (not in date2)
    const droppedTitles = data1.videos.filter(v => !titles2.has(v.title));
    
    // Analyze patterns for each date
    const analyzePatterns = (videos) => {
      const total = videos.length || 1;
      return {
        emoji: Math.round((videos.filter(v => /[\u{1F300}-\u{1F9FF}]/u.test(v.title)).length / total) * 100),
        numbers: Math.round((videos.filter(v => /\d/.test(v.title)).length / total) * 100),
        questions: Math.round((videos.filter(v => v.title.includes('?')).length / total) * 100),
        howTo: Math.round((videos.filter(v => /how to/i.test(v.title)).length / total) * 100),
        brackets: Math.round((videos.filter(v => /[\[\(]/.test(v.title)).length / total) * 100),
        caps: Math.round((videos.filter(v => /[A-Z]{3,}/.test(v.title)).length / total) * 100),
        avgLength: Math.round(videos.reduce((sum, v) => sum + v.title.length, 0) / total)
      };
    };
    
    const patterns1 = analyzePatterns(data1.videos);
    const patterns2 = analyzePatterns(data2.videos);
    
    // Calculate pattern changes
    const patternChanges = {};
    Object.keys(patterns1).forEach(key => {
      const diff = patterns2[key] - patterns1[key];
      patternChanges[key] = {
        from: patterns1[key],
        to: patterns2[key],
        change: diff,
        trend: diff > 5 ? 'rising' : diff < -5 ? 'falling' : 'stable'
      };
    });
    
    res.json({
      date1,
      date2,
      region,
      comparison: {
        date1Videos: data1.videoCount,
        date2Videos: data2.videoCount,
        persistentCount: persistentTitles.length,
        newCount: newTitles.length,
        droppedCount: droppedTitles.length,
        channelOverlap: [...channels1].filter(c => channels2.has(c)).length
      },
      persistentTitles: persistentTitles.slice(0, 10),
      newTitles: newTitles.slice(0, 10),
      droppedTitles: droppedTitles.slice(0, 10),
      patterns: {
        date1: patterns1,
        date2: patterns2,
        changes: patternChanges
      }
    });
  } catch (error) {
    console.error('Archive compare error:', error);
    res.status(500).json({ error: 'Failed to compare archives' });
  }
});

// Delete an archive
app.delete('/api/archive/:date', (req, res) => {
  try {
    const { date } = req.params;
    const region = req.query.region || 'US';
    
    const filename = getArchiveFilename(date, region);
    
    if (!fs.existsSync(filename)) {
      return res.status(404).json({ error: 'Archive not found' });
    }
    
    fs.unlinkSync(filename);
    
    res.json({
      success: true,
      message: 'Archive deleted',
      date,
      region
    });
  } catch (error) {
    console.error('Archive delete error:', error);
    res.status(500).json({ error: 'Failed to delete archive' });
  }
});

// Auto-save today's trending (called by frontend on load)
app.post('/api/archive/auto-save', express.json(), async (req, res) => {
  try {
    ensureArchiveDir();
    
    const { videos, region = 'US' } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const filename = getArchiveFilename(today, region);
    
    // Only auto-save if we don't already have today's archive
    if (fs.existsSync(filename)) {
      return res.json({
        success: true,
        message: 'Archive already exists for today',
        alreadySaved: true,
        date: today
      });
    }
    
    if (!videos || videos.length === 0) {
      return res.status(400).json({ error: 'No videos to archive' });
    }
    
    const archiveData = {
      date: today,
      region,
      savedAt: new Date().toISOString(),
      videoCount: videos.length,
      videos: videos.map(v => ({
        id: v.id,
        title: v.title,
        channelTitle: v.channelTitle,
        channelId: v.channelId,
        publishedAt: v.publishedAt,
        viewCount: v.viewCount,
        likeCount: v.likeCount,
        commentCount: v.commentCount,
        thumbnail: v.thumbnail
      }))
    };
    
    fs.writeFileSync(filename, JSON.stringify(archiveData, null, 2));
    
    res.json({
      success: true,
      message: 'Today\'s trending archived',
      date: today,
      region,
      videoCount: videos.length
    });
  } catch (error) {
    console.error('Auto-save error:', error);
    res.status(500).json({ error: 'Failed to auto-save archive' });
  }
});

// ============================================
// TRENDING LONGEVITY INDICATOR
// ============================================
// Analyze how long trending videos have maintained their position

app.post('/api/trending/longevity', express.json(), (req, res) => {
  try {
    const { videoIds, region = 'US' } = req.body;
    
    if (!videoIds || !Array.isArray(videoIds) || videoIds.length === 0) {
      return res.json({ longevity: {}, archiveDays: 0 });
    }
    
    ensureArchiveDir();
    
    // Get all archive files for this region
    const files = fs.readdirSync(ARCHIVE_DIR)
      .filter(f => f.endsWith(`-${region}.json`))
      .sort()
      .reverse(); // Most recent first
    
    if (files.length === 0) {
      return res.json({ longevity: {}, archiveDays: 0 });
    }
    
    // Load all archives (limit to last 30 days for performance)
    const archiveData = [];
    const maxDays = Math.min(files.length, 30);
    
    for (let i = 0; i < maxDays; i++) {
      try {
        const data = JSON.parse(fs.readFileSync(path.join(ARCHIVE_DIR, files[i]), 'utf8'));
        archiveData.push({
          date: data.date,
          videoIds: new Set(data.videos.map(v => v.id))
        });
      } catch (e) {
        // Skip corrupt files
      }
    }
    
    // Calculate longevity for each requested video
    const longevity = {};
    const today = new Date().toISOString().split('T')[0];
    
    for (const videoId of videoIds) {
      let streak = 0; // Consecutive days from today backward
      let totalDays = 0; // Total days seen in archives
      let firstSeen = null;
      let lastSeen = null;
      
      // Check each archive day
      for (let i = 0; i < archiveData.length; i++) {
        const archive = archiveData[i];
        
        if (archive.videoIds.has(videoId)) {
          totalDays++;
          
          if (!lastSeen) {
            lastSeen = archive.date;
          }
          firstSeen = archive.date;
          
          // Count streak (consecutive days from most recent)
          if (i === streak) {
            streak++;
          }
        }
      }
      
      // Only include videos that appear in at least one archive
      if (totalDays > 0) {
        longevity[videoId] = {
          streak,
          totalDays,
          firstSeen,
          lastSeen,
          // Classify the video
          tier: streak >= 7 ? 'evergreen' :
                streak >= 3 ? 'sticky' :
                streak >= 2 ? 'rising' : 'new'
        };
      }
    }
    
    // Stats summary
    const stats = {
      archiveDays: archiveData.length,
      videosWithHistory: Object.keys(longevity).length,
      longRunning: Object.values(longevity).filter(v => v.streak >= 3).length,
      evergreen: Object.values(longevity).filter(v => v.streak >= 7).length
    };
    
    res.json({ longevity, stats });
  } catch (error) {
    console.error('Longevity analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze longevity' });
  }
});

// ============================================
// TITLE DNA EXTRACTOR
// ============================================
// Reverse-engineer any successful title into a reusable template formula

app.post('/api/extract-dna', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string' || title.trim().length < 5) {
      return res.status(400).json({ error: 'Title string (min 5 chars) required' });
    }
    
    const cleanTitle = title.trim();
    
    // Word classification dictionaries
    const emotionWords = ['secret', 'shocking', 'amazing', 'insane', 'incredible', 'unbelievable', 'crazy', 'mind-blowing', 'epic', 'ultimate', 'life-changing', 'game-changing', 'powerful', 'dangerous', 'scary', 'terrifying', 'beautiful', 'stunning', 'perfect', 'worst', 'best', 'simple', 'easy', 'hard', 'impossible', 'free', 'cheap', 'expensive', 'hidden', 'unknown', 'forgotten', 'controversial', 'banned', 'illegal', 'weird', 'strange', 'bizarre', 'genius', 'stupid', 'smart', 'dumb', 'honest', 'brutal', 'real', 'fake', 'toxic', 'healthy', 'rich', 'broke', 'poor', 'luxury'];
    const actionWords = ['tried', 'tested', 'made', 'built', 'created', 'bought', 'sold', 'started', 'quit', 'stopped', 'survived', 'lived', 'spent', 'invested', 'lost', 'found', 'discovered', 'learned', 'taught', 'showed', 'revealed', 'exposed', 'explained', 'compared', 'reviewed', 'ranked', 'rated', 'transformed', 'changed', 'fixed', 'broke', 'destroyed', 'saved', 'ruined', 'won', 'failed', 'succeeded'];
    const outcomeWords = ['changed', 'transformed', 'discovered', 'learned', 'happened', 'worked', 'failed', 'succeeded', 'improved', 'ruined', 'saved', 'destroyed', 'won', 'lost', 'achieved', 'unlocked', 'revealed', 'became', 'turned', 'went'];
    const qualifierWords = ['easy', 'simple', 'quick', 'fast', 'slow', 'hard', 'difficult', 'ultimate', 'complete', 'full', 'total', 'entire', 'whole', 'real', 'actual', 'honest', 'brutal', 'raw', 'unfiltered', 'detailed', 'step-by-step', 'beginner', 'advanced', 'pro', 'expert', 'basic', 'essential', 'important', 'critical', 'massive', 'huge', 'tiny', 'small', 'big', 'little', 'new', 'old', 'modern', 'ancient', 'latest', 'current', 'updated', 'fresh'];
    const contrastWords = ['vs', 'versus', 'or', 'better', 'worse', 'than', 'without', 'instead', 'not', 'but', 'however', 'actually', 'really'];
    const timePatterns = [
      { regex: /(\d+)\s*(hours?|hrs?)/i, type: 'HOURS' },
      { regex: /(\d+)\s*(days?)/i, type: 'DAYS' },
      { regex: /(\d+)\s*(weeks?|wks?)/i, type: 'WEEKS' },
      { regex: /(\d+)\s*(months?|mos?)/i, type: 'MONTHS' },
      { regex: /(\d+)\s*(years?|yrs?)/i, type: 'YEARS' },
      { regex: /(\d+)\s*(minutes?|mins?)/i, type: 'MINUTES' },
      { regex: /(\d+)\s*(seconds?|secs?)/i, type: 'SECONDS' }
    ];
    
    // Analyze title structure
    const words = cleanTitle.split(/\s+/);
    const templateParts = [];
    const detectedSlots = [];
    let structure = '';
    
    // Classify each word/phrase
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const lowerWord = word.toLowerCase().replace(/[^\w]/g, '');
      const originalWord = word;
      
      // Check for numbers
      const numberMatch = word.match(/^[\$€£]?(\d+(?:,\d{3})*(?:\.\d+)?)[KkMmBb%]?$/);
      if (numberMatch) {
        templateParts.push({ type: 'NUMBER', original: word, placeholder: '[NUMBER]' });
        detectedSlots.push({ type: 'NUMBER', value: word, position: i });
        structure += '[N]';
        continue;
      }
      
      // Check for timeframe patterns
      let isTimeframe = false;
      for (const tp of timePatterns) {
        const combined = words.slice(i, i + 2).join(' ');
        if (tp.regex.test(combined)) {
          const match = combined.match(tp.regex);
          templateParts.push({ type: 'TIMEFRAME', original: match[0], placeholder: `[TIMEFRAME]` });
          detectedSlots.push({ type: 'TIMEFRAME', subtype: tp.type, value: match[0], position: i });
          structure += '[T]';
          isTimeframe = true;
          if (words[i + 1] && tp.regex.test(combined)) i++; // Skip next word if it's part of timeframe
          break;
        }
      }
      if (isTimeframe) continue;
      
      // Check for emotion/power words
      if (emotionWords.includes(lowerWord)) {
        templateParts.push({ type: 'EMOTION', original: word, placeholder: '[EMOTION]' });
        detectedSlots.push({ type: 'EMOTION', value: word, position: i });
        structure += '[E]';
        continue;
      }
      
      // Check for action words
      if (actionWords.includes(lowerWord)) {
        templateParts.push({ type: 'ACTION', original: word, placeholder: '[ACTION]' });
        detectedSlots.push({ type: 'ACTION', value: word, position: i });
        structure += '[A]';
        continue;
      }
      
      // Check for outcome words
      if (outcomeWords.includes(lowerWord)) {
        templateParts.push({ type: 'OUTCOME', original: word, placeholder: '[OUTCOME]' });
        detectedSlots.push({ type: 'OUTCOME', value: word, position: i });
        structure += '[O]';
        continue;
      }
      
      // Check for qualifier words
      if (qualifierWords.includes(lowerWord)) {
        templateParts.push({ type: 'QUALIFIER', original: word, placeholder: '[QUALIFIER]' });
        detectedSlots.push({ type: 'QUALIFIER', value: word, position: i });
        structure += '[Q]';
        continue;
      }
      
      // Check for contrast words
      if (contrastWords.includes(lowerWord)) {
        templateParts.push({ type: 'CONTRAST', original: word, placeholder: '[CONTRAST]' });
        detectedSlots.push({ type: 'CONTRAST', value: word, position: i });
        structure += '[C]';
        continue;
      }
      
      // Check for pronouns (keep as-is for structure)
      if (['i', 'my', 'me', 'we', 'our', 'you', 'your', 'he', 'she', 'they', 'it', 'this', 'that', 'these', 'those'].includes(lowerWord)) {
        templateParts.push({ type: 'FIXED', original: word, placeholder: word });
        structure += word.toLowerCase();
        continue;
      }
      
      // Check for common connectors (keep as-is)
      if (['the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'from', 'by', 'and', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'can', 'may', 'might', 'must', 'so', 'if', 'then', 'when', 'where', 'what', 'why', 'how', 'who', 'which'].includes(lowerWord)) {
        templateParts.push({ type: 'CONNECTOR', original: word, placeholder: word });
        structure += word.toLowerCase() + ' ';
        continue;
      }
      
      // Check for punctuation-only
      if (/^[^\w]+$/.test(word)) {
        templateParts.push({ type: 'PUNCTUATION', original: word, placeholder: word });
        structure += word;
        continue;
      }
      
      // Otherwise it's likely a topic word
      templateParts.push({ type: 'TOPIC', original: word, placeholder: '[TOPIC]' });
      detectedSlots.push({ type: 'TOPIC', value: word, position: i });
      structure += '[TOPIC]';
    }
    
    // Build the template string
    let template = '';
    let lastType = null;
    let topicCount = 0;
    
    for (const part of templateParts) {
      if (part.type === 'TOPIC') {
        topicCount++;
        if (topicCount === 1) {
          template += '[TOPIC] ';
        } else if (lastType !== 'TOPIC') {
          template += '[TOPIC] ';
        }
      } else {
        template += part.placeholder + ' ';
      }
      lastType = part.type;
    }
    template = template.trim().replace(/\s+/g, ' ');
    
    // Determine structure type
    let structureType = 'Statement';
    const lowerTitle = cleanTitle.toLowerCase();
    if (/\?$/.test(cleanTitle)) structureType = 'Question';
    else if (/^how\s+(to|i)/i.test(cleanTitle)) structureType = 'How-To';
    else if (/^\d+\s/.test(cleanTitle) || /\b\d+\s+(ways|tips|tricks|reasons|things|steps|secrets|mistakes)/i.test(cleanTitle)) structureType = 'Listicle';
    else if (/^(i|my)\s/i.test(cleanTitle) || /\bi\s+(tried|tested|spent|bought|made|built)/i.test(cleanTitle)) structureType = 'Story';
    else if (/\bvs\.?\b|\bversus\b/i.test(cleanTitle)) structureType = 'Comparison';
    else if (/\b(revealed?|secret|truth|exposed?)\b/i.test(cleanTitle)) structureType = 'Reveal';
    else if (/\bchallenge\b/i.test(cleanTitle)) structureType = 'Challenge';
    else if (/\breview\b/i.test(cleanTitle)) structureType = 'Review';
    else if (/\breaction\b/i.test(cleanTitle)) structureType = 'Reaction';
    else if (/^why\b/i.test(cleanTitle)) structureType = 'Why';
    else if (/^what\b/i.test(cleanTitle)) structureType = 'What';
    
    // Detect psychological triggers
    const triggers = [];
    if (/\bsecret\b|\brevealed?\b|\btruth\b|\bhidden\b/i.test(cleanTitle)) triggers.push({ name: 'Curiosity', icon: '🔍', desc: 'Creates desire to know hidden information' });
    if (/\bnow\b|\btoday\b|\bstop\b|\burgent\b|\blimited\b|\bonly\b/i.test(cleanTitle)) triggers.push({ name: 'Urgency/FOMO', icon: '⏰', desc: 'Fear of missing out on time-sensitive info' });
    if (/\bmillion\b|\bviews\b|\beveryone\b|\bviral\b|\bfamous\b/i.test(cleanTitle)) triggers.push({ name: 'Social Proof', icon: '👥', desc: 'Others validate the content value' });
    if (/\d+/.test(cleanTitle)) triggers.push({ name: 'Specificity', icon: '🎯', desc: 'Concrete numbers build credibility' });
    if (/\?$/.test(cleanTitle)) triggers.push({ name: 'Open Loop', icon: '❓', desc: 'Question creates need for closure' });
    if (/\bfree\b|\bwithout\b|\bno\s+(cost|money|paying)/i.test(cleanTitle)) triggers.push({ name: 'Value Promise', icon: '💰', desc: 'Promises benefit without cost' });
    if (/\bshocking\b|\bunbelievable\b|\bcrazy\b|\binsane\b/i.test(cleanTitle)) triggers.push({ name: 'Surprise', icon: '😮', desc: 'Unexpected content hooks attention' });
    if (/\bwarning\b|\bdanger\b|\bmistake\b|\bwrong\b|\bstop\b/i.test(cleanTitle)) triggers.push({ name: 'Fear/Avoidance', icon: '⚠️', desc: 'Avoid negative outcomes' });
    if (/\bi\s|\bmy\b/i.test(cleanTitle)) triggers.push({ name: 'Personal Story', icon: '📖', desc: 'Personal narrative builds connection' });
    if (/\bhow\s+to\b/i.test(cleanTitle)) triggers.push({ name: 'Utility', icon: '🛠️', desc: 'Promises practical value' });
    if (/\bbest\b|\bultimate\b|\btop\b|\b#1\b/i.test(cleanTitle)) triggers.push({ name: 'Authority', icon: '👑', desc: 'Claims definitive expertise' });
    if (/\bvs\.?\b|\bversus\b|\bbetter\s+than\b/i.test(cleanTitle)) triggers.push({ name: 'Comparison', icon: '⚖️', desc: 'Helps decision-making' });
    
    // Determine emotional tone
    let emotionalTone = 'Neutral';
    let toneIcon = '😐';
    if (/\bexcited?\b|\bamazing\b|\bincredible\b|\bawesome\b|\bepic\b/i.test(cleanTitle)) { emotionalTone = 'Excitement'; toneIcon = '🤩'; }
    else if (/\bshock\b|\bsurpris\b|\bunbelievable\b|\bcrazy\b/i.test(cleanTitle)) { emotionalTone = 'Surprise'; toneIcon = '😲'; }
    else if (/\bcontrover\b|\bwrong\b|\blie\b|\btruth\b|\bexpos/i.test(cleanTitle)) { emotionalTone = 'Controversy'; toneIcon = '🔥'; }
    else if (/\bsad\b|\bheart\b|\bemotional\b|\bcrying\b/i.test(cleanTitle)) { emotionalTone = 'Emotional'; toneIcon = '😢'; }
    else if (/\bfunny\b|\bhilarious\b|\blol\b|\bcomedy\b/i.test(cleanTitle)) { emotionalTone = 'Humor'; toneIcon = '😂'; }
    else if (/\bscar\b|\bterr\b|\bdanger\b|\bwarning\b/i.test(cleanTitle)) { emotionalTone = 'Fear'; toneIcon = '😨'; }
    else if (/\bhow\s+to\b|\btutorial\b|\bguide\b|\blearn\b/i.test(cleanTitle)) { emotionalTone = 'Educational'; toneIcon = '🎓'; }
    else if (/\brelax\b|\bcalm\b|\bpeace\b|\bsatisf/i.test(cleanTitle)) { emotionalTone = 'Calm'; toneIcon = '😌'; }
    
    // Length profile
    const charCount = cleanTitle.length;
    let lengthProfile = 'Medium';
    if (charCount < 40) lengthProfile = 'Short';
    else if (charCount > 70) lengthProfile = 'Long';
    
    // Opening pattern
    let openingPattern = 'Standard';
    const firstWord = words[0]?.toLowerCase() || '';
    const firstTwo = words.slice(0, 2).join(' ').toLowerCase();
    if (/^how\s+(to|i)/i.test(firstTwo)) openingPattern = 'How-To Hook';
    else if (/^why\b/i.test(firstWord)) openingPattern = 'Why Hook';
    else if (/^what\b/i.test(firstWord)) openingPattern = 'What Hook';
    else if (/^i\b/i.test(firstWord)) openingPattern = 'Personal Hook';
    else if (/^\d+/.test(firstWord)) openingPattern = 'Number Hook';
    else if (/^the\b/i.test(firstWord)) openingPattern = 'Definitive Article';
    else if (/^this\b/i.test(firstWord)) openingPattern = 'This Hook';
    else if (/^stop\b|^don't\b|^never\b|^warning\b/i.test(firstWord)) openingPattern = 'Warning Hook';
    else if (/^you\b/i.test(firstWord)) openingPattern = 'Direct Address';
    
    // Generate example variations using the template
    const variations = generateDNAVariations(template, structureType, detectedSlots);
    
    // DNA Profile
    const dnaProfile = {
      structureType,
      triggers,
      emotionalTone: { name: emotionalTone, icon: toneIcon },
      lengthProfile,
      openingPattern,
      hasEmoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle),
      hasBrackets: /[\[\(]/.test(cleanTitle),
      hasQuestion: /\?/.test(cleanTitle),
      hasNumber: /\d/.test(cleanTitle),
      wordCount: words.length,
      charCount
    };
    
    res.json({
      original: cleanTitle,
      template,
      templateParts,
      detectedSlots,
      dnaProfile,
      variations,
      slotSummary: summarizeSlots(detectedSlots)
    });
    
  } catch (error) {
    console.error('DNA extraction error:', error);
    res.status(500).json({ error: 'Failed to extract title DNA' });
  }
});

// Helper: Generate variations using extracted template
function generateDNAVariations(template, structureType, slots) {
  const variations = [];
  
  // Topic replacements based on structure type
  const topicSets = {
    'How-To': [
      { topic: 'Edit Videos', extras: { number: '5', timeframe: '10 Minutes' } },
      { topic: 'Start a Business', extras: { number: '7', timeframe: '30 Days' } },
      { topic: 'Learn Any Skill', extras: { number: '3', timeframe: '1 Week' } }
    ],
    'Listicle': [
      { topic: 'Productivity Hacks', extras: { number: '10', emotion: 'Simple' } },
      { topic: 'Money Mistakes', extras: { number: '7', emotion: 'Costly' } },
      { topic: 'Life Lessons', extras: { number: '5', emotion: 'Brutal' } }
    ],
    'Story': [
      { topic: 'Starting a YouTube Channel', extras: { timeframe: '30 Days', action: 'Tried', outcome: 'Happened' } },
      { topic: 'Living Without Social Media', extras: { timeframe: '1 Year', action: 'Quit', outcome: 'Changed' } },
      { topic: 'a New Diet', extras: { timeframe: '90 Days', action: 'Tested', outcome: 'Learned' } }
    ],
    'Question': [
      { topic: 'This Strategy', extras: { emotion: 'Actually' } },
      { topic: 'AI', extras: { emotion: 'Really' } },
      { topic: 'This Trend', extras: { emotion: 'Worth It' } }
    ],
    'default': [
      { topic: 'YouTube Growth', extras: { number: '5', emotion: 'Secret' } },
      { topic: 'Side Hustle Ideas', extras: { number: '7', emotion: 'Easy' } },
      { topic: 'Daily Habits', extras: { number: '3', emotion: 'Powerful' } }
    ]
  };
  
  const topics = topicSets[structureType] || topicSets['default'];
  
  topics.forEach(({ topic, extras }) => {
    let variation = template;
    variation = variation.replace(/\[TOPIC\]/gi, topic);
    if (extras.number) variation = variation.replace(/\[NUMBER\]/gi, extras.number);
    if (extras.timeframe) variation = variation.replace(/\[TIMEFRAME\]/gi, extras.timeframe);
    if (extras.emotion) variation = variation.replace(/\[EMOTION\]/gi, extras.emotion);
    if (extras.action) variation = variation.replace(/\[ACTION\]/gi, extras.action);
    if (extras.outcome) variation = variation.replace(/\[OUTCOME\]/gi, extras.outcome);
    if (extras.qualifier) variation = variation.replace(/\[QUALIFIER\]/gi, extras.qualifier);
    
    // Clean up any remaining placeholders
    variation = variation.replace(/\[(NUMBER|TOPIC|EMOTION|ACTION|OUTCOME|TIMEFRAME|QUALIFIER|CONTRAST)\]/gi, '___');
    
    if (variation !== template && !variation.includes('___')) {
      variations.push(variation.trim());
    }
  });
  
  return variations.slice(0, 3);
}

// Helper: Summarize detected slots
function summarizeSlots(slots) {
  const summary = {};
  slots.forEach(slot => {
    if (!summary[slot.type]) {
      summary[slot.type] = { count: 0, examples: [] };
    }
    summary[slot.type].count++;
    if (!summary[slot.type].examples.includes(slot.value)) {
      summary[slot.type].examples.push(slot.value);
    }
  });
  return summary;
}

// ============================================
// PERSONAL VOCABULARY DASHBOARD
// ============================================

// Common/stop words to exclude
const VOCABULARY_STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
  'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these',
  'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his', 'her', 'its',
  'our', 'their', 'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how', 'all', 'each',
  'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
  'own', 'same', 'so', 'than', 'too', 'very', 'just', 'about', 'into', 'through', 'during',
  'before', 'after', 'above', 'below', 'up', 'down', 'out', 'off', 'over', 'under', 'again',
  'then', 'once', 'here', 'there', 'any', 'if', 'because', 'until', 'while', 'get', 'got',
  'getting', 'make', 'made', 'making', 'let', 'still', 'even', 'also', 'new', 'like', 'now',
  'way', 'thing', 'things', 'video', 'videos', 'watch', 'watching', 'time', 'day', 'days',
  'one', 'two', 'three', 'four', 'five', 'first', 'last', 'next', 'year', 'years', 'month',
  've', 'll', 're', 's', 't', 'm', 'd', 'don', 'doesn', 'didn', 'won', 'isn', 'aren', 'wasn'
]);

// Curated power words list with categories
const POWER_WORD_CATEGORIES = {
  urgency: ['now', 'today', 'immediately', 'instant', 'hurry', 'limited', 'deadline', 'last', 'final', 'quick', 'fast'],
  curiosity: ['secret', 'hidden', 'revealed', 'discover', 'mystery', 'truth', 'unknown', 'shocking', 'surprising', 'unexpected', 'strange'],
  value: ['free', 'save', 'bonus', 'exclusive', 'premium', 'best', 'ultimate', 'complete', 'essential', 'proven', 'guaranteed'],
  emotion: ['amazing', 'incredible', 'insane', 'crazy', 'unbelievable', 'mind-blowing', 'epic', 'awesome', 'terrible', 'horrible', 'worst'],
  authority: ['expert', 'pro', 'master', 'official', 'certified', 'professional', 'advanced', 'insider', 'exclusive'],
  action: ['try', 'learn', 'discover', 'build', 'create', 'start', 'stop', 'avoid', 'never', 'always', 'must', 'need'],
  results: ['results', 'transform', 'change', 'improve', 'boost', 'increase', 'double', 'triple', 'guarantee', 'success', 'win', 'hack']
};

// Flatten power words for quick lookup
const ALL_POWER_WORDS = new Set(Object.values(POWER_WORD_CATEGORIES).flat());

// Hook words/patterns
const HOOK_WORDS = new Set([
  'how', 'why', 'what', 'when', 'who', 'which', 'where',
  'stop', 'never', 'always', 'must', 'need', 'should',
  'warning', 'mistake', 'wrong', 'truth', 'lie', 'myth',
  'finally', 'actually', 'really', 'honestly', 'seriously'
]);

app.post('/api/vocabulary-dashboard', (req, res) => {
  try {
    const { titles = [] } = req.body;
    
    if (!titles || titles.length === 0) {
      return res.json({
        totalTitles: 0,
        uniqueWords: 0,
        diversityScore: 0,
        wordFrequency: [],
        overusedWords: [],
        underusedPowerWords: [],
        categoryBreakdown: {},
        suggestions: [],
        insights: []
      });
    }
    
    // Extract all words from titles
    const wordCounts = {};
    const powerWordCounts = {};
    const hookWordCounts = {};
    const titleWordSets = []; // Track unique words per title
    
    titles.forEach(title => {
      const words = title.toLowerCase()
        .replace(/[^\w\s'-]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 1 && !VOCABULARY_STOP_WORDS.has(w) && !/^\d+$/.test(w));
      
      const uniqueInTitle = new Set(words);
      titleWordSets.push(uniqueInTitle);
      
      words.forEach(word => {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
        
        if (ALL_POWER_WORDS.has(word)) {
          powerWordCounts[word] = (powerWordCounts[word] || 0) + 1;
        }
        
        if (HOOK_WORDS.has(word)) {
          hookWordCounts[word] = (hookWordCounts[word] || 0) + 1;
        }
      });
    });
    
    // Calculate vocabulary metrics
    const uniqueWordCount = Object.keys(wordCounts).length;
    const totalWordOccurrences = Object.values(wordCounts).reduce((a, b) => a + b, 0);
    
    // Diversity score: unique words / total words * 100, capped at 100
    // Higher is better - more variety
    const diversityScore = Math.min(100, Math.round((uniqueWordCount / Math.max(1, totalWordOccurrences)) * 300));
    
    // Sort words by frequency
    const wordFrequency = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 50)
      .map(([word, count]) => ({
        word,
        count,
        percentage: Math.round((count / titles.length) * 100),
        isPowerWord: ALL_POWER_WORDS.has(word),
        isHook: HOOK_WORDS.has(word),
        category: Object.entries(POWER_WORD_CATEGORIES).find(([_, words]) => words.includes(word))?.[0] || null
      }));
    
    // Find overused words (appearing in >30% of titles)
    const overusedThreshold = Math.max(3, Math.ceil(titles.length * 0.3));
    const overusedWords = wordFrequency
      .filter(w => w.count >= overusedThreshold && !w.isPowerWord)
      .slice(0, 10)
      .map(w => ({
        ...w,
        suggestion: getSynonymSuggestion(w.word)
      }));
    
    // Find underused power words (not used or used rarely)
    const usedPowerWords = new Set(Object.keys(powerWordCounts));
    const underusedPowerWords = [];
    
    Object.entries(POWER_WORD_CATEGORIES).forEach(([category, words]) => {
      const unused = words.filter(w => !usedPowerWords.has(w));
      const rarely = words.filter(w => usedPowerWords.has(w) && powerWordCounts[w] <= 1);
      
      [...unused.slice(0, 3), ...rarely.slice(0, 2)].forEach(word => {
        if (!underusedPowerWords.find(w => w.word === word)) {
          underusedPowerWords.push({
            word,
            category,
            used: powerWordCounts[word] || 0,
            example: getExampleUsage(word)
          });
        }
      });
    });
    
    // Category breakdown
    const categoryBreakdown = {};
    Object.entries(POWER_WORD_CATEGORIES).forEach(([category, words]) => {
      const used = words.filter(w => powerWordCounts[w]);
      const totalUsage = used.reduce((sum, w) => sum + (powerWordCounts[w] || 0), 0);
      categoryBreakdown[category] = {
        wordsUsed: used.length,
        totalWords: words.length,
        totalUsage,
        percentage: Math.round((used.length / words.length) * 100),
        topWords: used.sort((a, b) => (powerWordCounts[b] || 0) - (powerWordCounts[a] || 0)).slice(0, 3)
      };
    });
    
    // Generate insights
    const insights = [];
    
    // Most used word insight
    if (wordFrequency.length > 0) {
      const topWord = wordFrequency[0];
      insights.push({
        type: topWord.percentage > 40 ? 'warning' : 'info',
        icon: '📝',
        text: `Your most used word is "${topWord.word}" (${topWord.percentage}% of titles)${topWord.percentage > 40 ? ' — consider varying your vocabulary' : ''}`
      });
    }
    
    // Diversity insight
    if (diversityScore < 40) {
      insights.push({
        type: 'warning',
        icon: '🔄',
        text: `Low vocabulary diversity (${diversityScore}/100). Try using more unique words in your titles.`
      });
    } else if (diversityScore > 70) {
      insights.push({
        type: 'success',
        icon: '✨',
        text: `Excellent vocabulary diversity (${diversityScore}/100)! Your titles have great word variety.`
      });
    }
    
    // Power word usage insight
    const powerWordPercentage = Math.round((Object.keys(powerWordCounts).length / uniqueWordCount) * 100);
    if (powerWordPercentage < 10) {
      insights.push({
        type: 'tip',
        icon: '💪',
        text: `Only ${powerWordPercentage}% power word usage. Adding more power words can boost CTR.`
      });
    }
    
    // Category balance insight
    const usedCategories = Object.entries(categoryBreakdown).filter(([_, v]) => v.wordsUsed > 0);
    if (usedCategories.length < 3) {
      const unusedCategories = Object.keys(categoryBreakdown).filter(
        c => !categoryBreakdown[c].wordsUsed
      ).slice(0, 2);
      insights.push({
        type: 'tip',
        icon: '🎯',
        text: `Expand your word palette: try ${unusedCategories.map(c => c.charAt(0).toUpperCase() + c.slice(1)).join(' or ')} words.`
      });
    }
    
    // Generate suggestions
    const suggestions = underusedPowerWords.slice(0, 8).map(w => ({
      word: w.word,
      category: w.category,
      reason: `${w.category.charAt(0).toUpperCase() + w.category.slice(1)} word — great for ${getCategoryBenefit(w.category)}`,
      example: w.example
    }));
    
    res.json({
      totalTitles: titles.length,
      uniqueWords: uniqueWordCount,
      diversityScore,
      wordFrequency,
      overusedWords,
      underusedPowerWords: suggestions,
      categoryBreakdown,
      hookWordUsage: hookWordCounts,
      insights
    });
    
  } catch (error) {
    console.error('Vocabulary dashboard error:', error);
    res.status(500).json({ error: 'Failed to analyze vocabulary' });
  }
});

// Helper: Get synonym suggestions for overused words
function getSynonymSuggestion(word) {
  const synonyms = {
    'best': ['top', 'ultimate', 'greatest', 'finest'],
    'good': ['excellent', 'fantastic', 'solid', 'quality'],
    'bad': ['terrible', 'awful', 'poor', 'disappointing'],
    'big': ['massive', 'huge', 'enormous', 'major'],
    'small': ['tiny', 'mini', 'compact', 'little'],
    'easy': ['simple', 'effortless', 'beginner-friendly', 'straightforward'],
    'hard': ['challenging', 'difficult', 'tough', 'advanced'],
    'important': ['crucial', 'essential', 'vital', 'key'],
    'interesting': ['fascinating', 'intriguing', 'compelling', 'captivating'],
    'different': ['unique', 'unusual', 'alternative', 'distinct'],
    'really': ['genuinely', 'truly', 'honestly', 'actually'],
    'very': ['extremely', 'incredibly', 'remarkably', 'exceptionally'],
    'great': ['amazing', 'outstanding', 'incredible', 'superb'],
    'perfect': ['flawless', 'ideal', 'optimal', 'spot-on'],
    'simple': ['easy', 'basic', 'straightforward', 'no-fuss'],
    'fast': ['quick', 'rapid', 'speedy', 'instant'],
    'slow': ['gradual', 'steady', 'methodical', 'unhurried'],
    'many': ['numerous', 'countless', 'multiple', 'tons of'],
    'some': ['several', 'a few', 'certain', 'select'],
    'every': ['each', 'all', 'any', 'every single']
  };
  
  return synonyms[word] ? synonyms[word].slice(0, 3) : null;
}

// Helper: Get example usage for power words
function getExampleUsage(word) {
  const examples = {
    'secret': 'The SECRET Trick That...',
    'hidden': '5 HIDDEN Features You...',
    'revealed': 'Finally REVEALED: How...',
    'instant': 'INSTANT Results With...',
    'free': 'FREE Method to...',
    'proven': 'The PROVEN Strategy For...',
    'ultimate': 'The ULTIMATE Guide to...',
    'shocking': 'SHOCKING Truth About...',
    'insane': 'This INSANE Hack...',
    'must': 'You MUST Try This...',
    'never': 'NEVER Do This...',
    'always': 'I ALWAYS Use This...',
    'stop': 'STOP Making This Mistake...',
    'warning': 'WARNING: Don\'t Do This...',
    'truth': 'The TRUTH About...',
    'finally': 'I FINALLY Found...',
    'actually': 'What ACTUALLY Works...',
    'guaranteed': 'GUARANTEED to Work...',
    'exclusive': 'EXCLUSIVE Look At...',
    'epic': 'EPIC Transformation...'
  };
  
  return examples[word] || `Try using "${word.toUpperCase()}" in your title`;
}

// Helper: Get category benefit description
function getCategoryBenefit(category) {
  const benefits = {
    urgency: 'creating FOMO and driving immediate clicks',
    curiosity: 'sparking interest and open loops',
    value: 'promising clear benefits to viewers',
    emotion: 'triggering strong emotional responses',
    authority: 'establishing credibility and trust',
    action: 'prompting viewer engagement',
    results: 'promising transformation and outcomes'
  };
  
  return benefits[category] || 'improving title impact';
}

// ===========================================
// Controlled Title Lab - Systematic A/B Testing
// ===========================================
app.post('/api/title-lab', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || title.length < 5) {
      return res.status(400).json({ error: 'Title must be at least 5 characters' });
    }
    
    const experiments = generateControlledExperiments(title);
    const originalScore = scoreTitle(title);
    
    // Score all variations
    experiments.forEach(exp => {
      exp.variations = exp.variations.map(v => {
        const score = scoreTitle(v.title);
        return {
          ...v,
          score: score.score,
          grade: score.grade,
          scoreDelta: score.score - originalScore.score
        };
      });
      
      // Calculate impact range for this experiment category
      const scores = exp.variations.map(v => v.score);
      exp.impactRange = Math.max(...scores) - Math.min(...scores);
      exp.bestVariation = exp.variations.reduce((best, v) => 
        v.score > best.score ? v : best, exp.variations[0]);
      exp.avgScoreDelta = Math.round(
        exp.variations.reduce((sum, v) => sum + v.scoreDelta, 0) / exp.variations.length
      );
    });
    
    // Sort experiments by impact range (highest potential first)
    experiments.sort((a, b) => b.impactRange - a.impactRange);
    
    // Determine which experiment to prioritize
    const priorityExperiment = experiments[0];
    
    // Generate insights
    const insights = generateLabInsights(experiments, originalScore);
    
    res.json({
      originalTitle: title,
      originalScore: originalScore.score,
      originalGrade: originalScore.grade,
      experiments,
      priorityExperiment: priorityExperiment?.category,
      insights,
      summary: {
        totalVariations: experiments.reduce((sum, e) => sum + e.variations.length, 0),
        highestImpact: priorityExperiment?.category,
        maxPotentialGain: Math.max(...experiments.flatMap(e => e.variations.map(v => v.scoreDelta))),
        recommendedTests: experiments.slice(0, 3).map(e => e.category)
      }
    });
    
  } catch (error) {
    console.error('Title lab error:', error);
    res.status(500).json({ error: 'Failed to generate experiments' });
  }
});

function generateControlledExperiments(title) {
  const experiments = [];
  
  // Analyze what's in the current title
  const hasNumber = /\d+/.test(title);
  const currentNumber = title.match(/\d+/)?.[0];
  const hasQuestion = /\?/.test(title);
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]/u.test(title);
  const hasBrackets = /[\[\(]/.test(title);
  const hasColon = /:/.test(title);
  const hasYear = /20\d{2}/.test(title);
  const startsWithHow = /^how\s/i.test(title);
  const startsWithWhy = /^why\s/i.test(title);
  const startsWithWhat = /^what\s/i.test(title);
  const hasAllCaps = /[A-Z]{3,}/.test(title);
  
  const powerWords = ['SECRET', 'HIDDEN', 'REVEALED', 'ULTIMATE', 'SHOCKING', 'INSANE', 'PROVEN', 'GUARANTEED'];
  const hasPowerWord = powerWords.some(w => title.toUpperCase().includes(w));
  const currentPowerWord = powerWords.find(w => title.toUpperCase().includes(w));
  
  // 1. NUMBER EXPERIMENTS
  const numberVariations = [];
  if (hasNumber) {
    // Test different numbers
    const num = parseInt(currentNumber);
    const alternatives = [3, 5, 7, 10, 15].filter(n => n !== num);
    alternatives.slice(0, 3).forEach(altNum => {
      numberVariations.push({
        title: title.replace(/\d+/, String(altNum)),
        change: `Changed number from ${num} to ${altNum}`,
        hypothesis: altNum < num ? 
          'Smaller numbers feel more achievable and focused' : 
          'Larger numbers suggest more comprehensive content',
        variableChanged: 'number'
      });
    });
    // Test removing number
    numberVariations.push({
      title: title.replace(/\s*\d+\s*/g, ' ').replace(/\s+/g, ' ').trim(),
      change: 'Removed number entirely',
      hypothesis: 'Sometimes simplicity wins - test if the number is essential',
      variableChanged: 'number'
    });
  } else {
    // Test adding numbers
    [3, 7, 10].forEach(num => {
      const words = title.split(' ');
      if (words.length > 2) {
        numberVariations.push({
          title: `${num} ${title}`,
          change: `Added number ${num} at start`,
          hypothesis: 'Numbers create specificity and set clear expectations',
          variableChanged: 'number'
        });
      }
    });
  }
  
  if (numberVariations.length > 0) {
    experiments.push({
      category: 'Numbers',
      icon: '🔢',
      description: 'Test how different numbers affect performance',
      currentState: hasNumber ? `Currently uses: ${currentNumber}` : 'No number',
      variations: numberVariations
    });
  }
  
  // 2. FORMAT EXPERIMENTS (How-to vs Question vs Statement)
  const formatVariations = [];
  const coreTopic = extractCoreTopic(title);
  
  if (startsWithHow) {
    // Convert to other formats
    formatVariations.push({
      title: `Why ${coreTopic} Actually Works`,
      change: 'Changed from "How" to "Why" format',
      hypothesis: '"Why" creates curiosity about the reason behind things',
      variableChanged: 'format'
    });
    formatVariations.push({
      title: `${coreTopic} - The Complete Guide`,
      change: 'Changed to statement/guide format',
      hypothesis: 'Direct statements can feel more authoritative',
      variableChanged: 'format'
    });
    formatVariations.push({
      title: `Is ${coreTopic} Worth It?`,
      change: 'Changed to question format',
      hypothesis: 'Questions directly engage viewer\'s own curiosity',
      variableChanged: 'format'
    });
  } else if (hasQuestion) {
    formatVariations.push({
      title: `How to ${coreTopic}`,
      change: 'Changed to "How to" format',
      hypothesis: '"How to" signals clear instructional value',
      variableChanged: 'format'
    });
    formatVariations.push({
      title: `${coreTopic}: Everything You Need to Know`,
      change: 'Changed to statement format',
      hypothesis: 'Statements can feel more definitive',
      variableChanged: 'format'
    });
  } else {
    formatVariations.push({
      title: `How to ${coreTopic}`,
      change: 'Added "How to" format',
      hypothesis: '"How to" is the most searched format on YouTube',
      variableChanged: 'format'
    });
    formatVariations.push({
      title: `${coreTopic}?`,
      change: 'Converted to question',
      hypothesis: 'Questions create an open loop viewers want closed',
      variableChanged: 'format'
    });
    formatVariations.push({
      title: `Why ${coreTopic} Changes Everything`,
      change: 'Added "Why" format',
      hypothesis: '"Why" triggers curiosity about underlying reasons',
      variableChanged: 'format'
    });
  }
  
  experiments.push({
    category: 'Format',
    icon: '📝',
    description: 'Test different title structures and approaches',
    currentState: startsWithHow ? 'How-to format' : startsWithWhy ? 'Why format' : hasQuestion ? 'Question' : 'Statement',
    variations: formatVariations
  });
  
  // 3. EMOTION/POWER WORD EXPERIMENTS
  const emotionVariations = [];
  const emotionWords = {
    'SECRET': { alt: ['HIDDEN', 'UNKNOWN', 'FORBIDDEN'], hypothesis: 'Different exclusivity triggers' },
    'HIDDEN': { alt: ['SECRET', 'BURIED', 'OVERLOOKED'], hypothesis: 'Different discovery framings' },
    'ULTIMATE': { alt: ['DEFINITIVE', 'COMPLETE', 'ONLY'], hypothesis: 'Different authority signals' },
    'SHOCKING': { alt: ['SURPRISING', 'UNEXPECTED', 'CRAZY'], hypothesis: 'Different surprise intensities' },
    'INSANE': { alt: ['CRAZY', 'WILD', 'UNBELIEVABLE'], hypothesis: 'Different intensity levels' },
    'AMAZING': { alt: ['INCREDIBLE', 'UNREAL', 'GAME-CHANGING'], hypothesis: 'Different amazement words' }
  };
  
  if (hasPowerWord && currentPowerWord && emotionWords[currentPowerWord]) {
    emotionWords[currentPowerWord].alt.forEach(altWord => {
      emotionVariations.push({
        title: title.replace(new RegExp(currentPowerWord, 'i'), altWord),
        change: `Swapped "${currentPowerWord}" → "${altWord}"`,
        hypothesis: emotionWords[currentPowerWord].hypothesis,
        variableChanged: 'emotion'
      });
    });
    // Test removing power word
    emotionVariations.push({
      title: title.replace(new RegExp(`\\s*${currentPowerWord}\\s*`, 'i'), ' ').replace(/\s+/g, ' ').trim(),
      change: `Removed power word "${currentPowerWord}"`,
      hypothesis: 'Test if the emotion word is helping or feels clickbaity',
      variableChanged: 'emotion'
    });
  } else {
    // Test adding power words
    ['SECRET', 'HIDDEN', 'SURPRISING'].forEach(pw => {
      const words = title.split(' ');
      if (words.length > 2) {
        const insertPoint = Math.min(2, words.length - 1);
        words.splice(insertPoint, 0, pw);
        emotionVariations.push({
          title: words.join(' '),
          change: `Added power word "${pw}"`,
          hypothesis: 'Power words can increase emotional engagement',
          variableChanged: 'emotion'
        });
      }
    });
  }
  
  if (emotionVariations.length > 0) {
    experiments.push({
      category: 'Emotion',
      icon: '💥',
      description: 'Test different power/emotion words',
      currentState: hasPowerWord ? `Uses: ${currentPowerWord}` : 'No power words',
      variations: emotionVariations
    });
  }
  
  // 4. STRUCTURE EXPERIMENTS (brackets, colons, year)
  const structureVariations = [];
  
  if (hasBrackets) {
    // Test removing brackets
    structureVariations.push({
      title: title.replace(/\s*[\[\(][^\]\)]*[\]\)]\s*/g, ' ').replace(/\s+/g, ' ').trim(),
      change: 'Removed bracketed content',
      hypothesis: 'Cleaner titles can improve readability',
      variableChanged: 'structure'
    });
    // Test converting brackets to different format
    structureVariations.push({
      title: title.replace(/[\[\(]/g, '- ').replace(/[\]\)]/g, ''),
      change: 'Converted brackets to dash separator',
      hypothesis: 'Different separators have different visual weight',
      variableChanged: 'structure'
    });
  } else {
    // Test adding brackets
    const year = new Date().getFullYear();
    structureVariations.push({
      title: `${title} [${year}]`,
      change: `Added year bracket [${year}]`,
      hypothesis: 'Year tags signal freshness and relevance',
      variableChanged: 'structure'
    });
    structureVariations.push({
      title: `${title} (Step-by-Step)`,
      change: 'Added method bracket',
      hypothesis: 'Method tags set clear expectations',
      variableChanged: 'structure'
    });
    structureVariations.push({
      title: `${title} (You Won't Believe #3)`,
      change: 'Added curiosity bracket',
      hypothesis: 'Curiosity brackets create open loops',
      variableChanged: 'structure'
    });
  }
  
  if (hasColon) {
    structureVariations.push({
      title: title.replace(/:/g, ' -'),
      change: 'Replaced colon with dash',
      hypothesis: 'Dashes can feel more casual and readable',
      variableChanged: 'structure'
    });
  } else if (!hasBrackets) {
    const words = title.split(' ');
    if (words.length > 3) {
      const midPoint = Math.floor(words.length / 2);
      structureVariations.push({
        title: words.slice(0, midPoint).join(' ') + ': ' + words.slice(midPoint).join(' '),
        change: 'Added colon structure',
        hypothesis: 'Colons create clear two-part hooks',
        variableChanged: 'structure'
      });
    }
  }
  
  if (structureVariations.length > 0) {
    experiments.push({
      category: 'Structure',
      icon: '🏗️',
      description: 'Test brackets, colons, and formatting',
      currentState: [
        hasBrackets ? 'Has brackets' : null,
        hasColon ? 'Has colon' : null,
        hasYear ? 'Has year' : null
      ].filter(Boolean).join(', ') || 'Plain structure',
      variations: structureVariations
    });
  }
  
  // 5. LENGTH EXPERIMENTS
  const lengthVariations = [];
  const words = title.split(' ');
  
  if (words.length > 6) {
    // Test shorter version
    const shorterTitle = words.slice(0, Math.ceil(words.length * 0.6)).join(' ');
    lengthVariations.push({
      title: shorterTitle,
      change: `Shortened from ${title.length} to ${shorterTitle.length} chars`,
      hypothesis: 'Shorter titles prevent truncation and are easier to scan',
      variableChanged: 'length'
    });
  }
  
  if (title.length < 50) {
    // Test longer version
    lengthVariations.push({
      title: `${title} - Complete Guide`,
      change: 'Added subtitle for context',
      hypothesis: 'More context can improve click-through for certain audiences',
      variableChanged: 'length'
    });
    lengthVariations.push({
      title: `${title} (That Actually Works)`,
      change: 'Added credibility suffix',
      hypothesis: 'Credibility markers can increase trust',
      variableChanged: 'length'
    });
  }
  
  // Always test truncation-safe version
  if (title.length > 50) {
    const truncSafe = title.substring(0, 47) + '...';
    lengthVariations.push({
      title: title.substring(0, 50).trim(),
      change: `Trimmed to 50 chars (mobile-safe)`,
      hypothesis: 'Preventing truncation ensures your full message shows',
      variableChanged: 'length'
    });
  }
  
  if (lengthVariations.length > 0) {
    experiments.push({
      category: 'Length',
      icon: '📏',
      description: 'Test title length variations',
      currentState: `${title.length} characters, ${words.length} words`,
      variations: lengthVariations
    });
  }
  
  // 6. EMOJI EXPERIMENTS
  const emojiVariations = [];
  
  if (hasEmoji) {
    // Test removing emoji
    emojiVariations.push({
      title: title.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').replace(/\s+/g, ' ').trim(),
      change: 'Removed emoji',
      hypothesis: 'Cleaner titles may perform better in search',
      variableChanged: 'emoji'
    });
    // Test different emoji
    const currentEmoji = title.match(/[\u{1F300}-\u{1F9FF}]/gu)?.[0];
    const altEmojis = ['🔥', '🚀', '💡', '⚡', '🎯'].filter(e => e !== currentEmoji);
    if (currentEmoji) {
      emojiVariations.push({
        title: title.replace(currentEmoji, altEmojis[0]),
        change: `Swapped ${currentEmoji} → ${altEmojis[0]}`,
        hypothesis: 'Different emojis convey different energy',
        variableChanged: 'emoji'
      });
    }
  } else {
    // Test adding emoji
    ['🔥', '🚀', '💡'].forEach(emoji => {
      emojiVariations.push({
        title: `${title} ${emoji}`,
        change: `Added ${emoji} at end`,
        hypothesis: 'Emojis can increase visual appeal in feeds',
        variableChanged: 'emoji'
      });
    });
    emojiVariations.push({
      title: `🎯 ${title}`,
      change: 'Added 🎯 at start',
      hypothesis: 'Leading emojis draw the eye in browse contexts',
      variableChanged: 'emoji'
    });
  }
  
  if (emojiVariations.length > 0) {
    experiments.push({
      category: 'Emoji',
      icon: '😀',
      description: 'Test emoji presence and positioning',
      currentState: hasEmoji ? 'Has emoji' : 'No emoji',
      variations: emojiVariations
    });
  }
  
  return experiments;
}

function extractCoreTopic(title) {
  // Remove common patterns to get core topic
  return title
    .replace(/^(how\s+to\s+|why\s+|what\s+is\s+|what\s+are\s+)/i, '')
    .replace(/\s*[\[\(][^\]\)]*[\]\)]\s*/g, '')
    .replace(/\?+$/, '')
    .replace(/\s*[-:]\s*.*$/, '')
    .replace(/\d+\s*/g, '')
    .replace(/[!.,]+$/, '')
    .trim()
    .substring(0, 60);
}

function generateLabInsights(experiments, originalScore) {
  const insights = [];
  
  // Find highest impact experiment
  const highestImpact = experiments[0];
  if (highestImpact && highestImpact.impactRange > 5) {
    insights.push({
      type: 'priority',
      icon: '🎯',
      text: `Focus on ${highestImpact.category}: ${highestImpact.impactRange} point spread means this element has the biggest impact on your score.`
    });
  }
  
  // Find best single improvement
  let bestVariation = null;
  let bestDelta = 0;
  experiments.forEach(exp => {
    exp.variations.forEach(v => {
      if (v.scoreDelta > bestDelta) {
        bestDelta = v.scoreDelta;
        bestVariation = { ...v, category: exp.category };
      }
    });
  });
  
  if (bestVariation && bestDelta > 0) {
    insights.push({
      type: 'improvement',
      icon: '📈',
      text: `Best single change: "${bestVariation.change}" could add +${bestDelta} points.`
    });
  }
  
  // Warn about potential decreases
  let worstDelta = 0;
  experiments.forEach(exp => {
    exp.variations.forEach(v => {
      if (v.scoreDelta < worstDelta) {
        worstDelta = v.scoreDelta;
      }
    });
  });
  
  if (worstDelta < -5) {
    insights.push({
      type: 'warning',
      icon: '⚠️',
      text: `Some changes could hurt: worst variation is ${worstDelta} points. Test carefully before committing.`
    });
  }
  
  // Score-specific advice
  if (originalScore.score >= 80) {
    insights.push({
      type: 'info',
      icon: '✨',
      text: 'Your title is already strong (80+). Small tweaks may help — look for marginal gains.'
    });
  } else if (originalScore.score < 60) {
    insights.push({
      type: 'info',
      icon: '💡',
      text: 'Score is below 60 — multiple elements need work. Prioritize the highest-impact experiments.'
    });
  }
  
  // Number of viable improvements
  const positiveVariations = experiments.flatMap(e => e.variations).filter(v => v.scoreDelta > 0);
  if (positiveVariations.length > 0) {
    insights.push({
      type: 'summary',
      icon: '📊',
      text: `${positiveVariations.length} variations could improve your score. Run A/B tests to find what works for your audience.`
    });
  }
  
  return insights;
}

// ============================================
// TITLE CONTINUATION SUGGESTIONS API
// ============================================
// Suggests how to complete a title as you type based on proven patterns

const TITLE_OPENERS = {
  // How to patterns
  'how to': [
    { completion: ' [TOPIC] in [NUMBER] Minutes', pattern: 'Quick Tutorial', tip: 'Time constraints add urgency' },
    { completion: ' [TOPIC] (Step-by-Step Guide)', pattern: 'Structured Tutorial', tip: 'Parenthetical adds clarity' },
    { completion: ' [TOPIC] Without [OBSTACLE]', pattern: 'Pain Removal', tip: 'Addresses common fears' },
    { completion: ' [TOPIC] for Beginners (2026)', pattern: 'Beginner-Friendly', tip: 'Year adds freshness' },
    { completion: ' [TOPIC] - The COMPLETE Guide', pattern: 'Comprehensive', tip: 'Promises completeness' },
    { completion: ' [TOPIC] Like a Pro', pattern: 'Authority', tip: 'Appeals to aspirations' },
    { completion: ' [TOPIC] (Even If You\'re [LIMITATION])', pattern: 'Inclusive', tip: 'Overcomes objections' },
    { completion: ' [TOPIC] That Actually Works', pattern: 'Proof', tip: 'Differentiates from bad advice' }
  ],
  
  // Why patterns
  'why': [
    { completion: ' [TOPIC] Is WRONG About [SUBJECT]', pattern: 'Controversy', tip: 'Challenges assumptions' },
    { completion: ' Nobody Talks About [TOPIC]', pattern: 'Hidden Truth', tip: 'Creates curiosity gap' },
    { completion: ' [TOPIC] Will Change Everything in 2026', pattern: 'Prediction', tip: 'Forward-looking hook' },
    { completion: ' I Stopped [ACTION] (And You Should Too)', pattern: 'Personal Revelation', tip: 'Personal story + advice' },
    { completion: ' Most People Get [TOPIC] Wrong', pattern: 'Correction', tip: 'Positions you as expert' },
    { completion: ' [TOPIC] Is the Biggest Mistake You Can Make', pattern: 'Warning', tip: 'Fear of missing out' },
    { completion: ' You Should NEVER [ACTION]', pattern: 'Prohibition', tip: 'Negative framing works' },
    { completion: ' [TOPIC] Failed (And What To Do Instead)', pattern: 'Analysis', tip: 'Learn from failures' }
  ],
  
  // I tried/tested patterns
  'i tried': [
    { completion: ' [TOPIC] for 30 Days - Here\'s What Happened', pattern: 'Challenge', tip: '30 days is popular timeframe' },
    { completion: ' [TOPIC] So You Don\'t Have To', pattern: 'Service', tip: 'Saves viewer effort' },
    { completion: ' [TOPIC] and It Changed Everything', pattern: 'Transformation', tip: 'Promise of change' },
    { completion: ' the [SUPERLATIVE] [TOPIC] in the World', pattern: 'Extreme', tip: 'Superlatives grab attention' },
    { completion: ' Every [TOPIC] and Ranked Them', pattern: 'Definitive Test', tip: 'Comprehensive comparison' },
    { completion: ' [TOPIC] for a Week (Honest Review)', pattern: 'Review', tip: 'Honesty builds trust' }
  ],
  
  'i tested': [
    { completion: ' [NUMBER] [TOPICS] - Here\'s the BEST One', pattern: 'Comparison', tip: 'Viewers want the answer' },
    { completion: ' [TOPIC] for [TIME] - Was It Worth It?', pattern: 'Value Question', tip: 'Engages curiosity' },
    { completion: ' Every [TOPIC] So You Don\'t Have To', pattern: 'Research Done', tip: 'Saves viewer time' },
    { completion: ' the Viral [TOPIC] Hack - Does It Work?', pattern: 'Myth Bust', tip: 'Tests popular claims' }
  ],
  
  // The patterns
  'the': [
    { completion: ' [NUMBER] [TOPICS] You NEED To Know', pattern: 'Listicle', tip: 'Urgency + structure' },
    { completion: ' REAL Reason [TOPIC] Happened', pattern: 'Investigation', tip: 'Promises insider knowledge' },
    { completion: ' Truth About [TOPIC] No One Tells You', pattern: 'Exposé', tip: 'Hidden knowledge appeal' },
    { completion: ' Ultimate Guide to [TOPIC] (2026)', pattern: 'Comprehensive', tip: 'Definitive resource' },
    { completion: ' Secret to [ACHIEVEMENT] That [EXPERTS] Don\'t Share', pattern: 'Secret', tip: 'Exclusive knowledge' },
    { completion: ' [NUMBER] Biggest Mistakes in [TOPIC] (And How to Fix Them)', pattern: 'Problem-Solution', tip: 'Negative framing + value' },
    { completion: ' Only [TOPIC] Guide You\'ll Ever Need', pattern: 'One-Stop', tip: 'Promises completeness' }
  ],
  
  // Number patterns
  'number': [
    { completion: ' [TOPICS] That Will [BENEFIT] in 2026', pattern: 'Future Value', tip: 'Year adds relevance' },
    { completion: ' [TOPICS] You\'re Doing WRONG', pattern: 'Correction', tip: 'Challenges viewer' },
    { completion: ' [TOPICS] I Wish I Knew Sooner', pattern: 'Regret', tip: 'Personal + valuable' },
    { completion: ' [TOPICS] to [ACHIEVE GOAL] Fast', pattern: 'Quick Win', tip: 'Speed appeals' },
    { completion: ' [TOPICS] That Actually Work (Tested)', pattern: 'Verified', tip: 'Builds credibility' },
    { completion: ' INSANE [TOPICS] You Won\'t Believe', pattern: 'Shock', tip: 'Curiosity driver' },
    { completion: ' [TOPICS] Every [AUDIENCE] Should Know', pattern: 'Targeted', tip: 'Specific audience' },
    { completion: ' [TOPICS] That Changed My Life', pattern: 'Transformation', tip: 'Personal impact' }
  ],
  
  // This patterns
  'this': [
    { completion: ' [TOPIC] Changed EVERYTHING', pattern: 'Game Changer', tip: 'Dramatic impact' },
    { completion: ' Is Why [TOPIC] Failed', pattern: 'Analysis', tip: 'Explains failure' },
    { completion: ' Simple Trick Will [BENEFIT]', pattern: 'Hack', tip: 'Easy solution promise' },
    { completion: ' Is the [SUPERLATIVE] [TOPIC] I\'ve Ever [ACTION]', pattern: 'Personal Best', tip: 'Personal superlative' },
    { completion: ' [TOPIC] Is Changing the Game', pattern: 'Trend', tip: 'Industry shift' },
    { completion: ' Is What [EXPERTS] Don\'t Want You To Know', pattern: 'Conspiracy', tip: 'Hidden truth appeal' }
  ],
  
  // What patterns
  'what': [
    { completion: ' Happens When You [ACTION] for [TIME]', pattern: 'Experiment', tip: 'Curiosity about outcome' },
    { completion: ' Nobody Tells You About [TOPIC]', pattern: 'Hidden Truth', tip: 'Insider knowledge' },
    { completion: ' [SUBJECT] REALLY Thinks About [TOPIC]', pattern: 'Reveal', tip: 'Behind the scenes' },
    { completion: ' I Learned After [EXPERIENCE]', pattern: 'Lessons', tip: 'Wisdom from experience' },
    { completion: ' $[AMOUNT] Gets You in [TOPIC] (Worth It?)', pattern: 'Value Test', tip: 'Money comparison' },
    { completion: ' If [SCENARIO]? (You Won\'t Believe This)', pattern: 'Hypothetical', tip: 'Imagination hook' }
  ],
  
  // Stop/Quit patterns
  'stop': [
    { completion: ' Doing THIS With Your [TOPIC]', pattern: 'Warning', tip: 'Identifies mistake' },
    { completion: ' Making These [NUMBER] Mistakes', pattern: 'Error List', tip: 'Specific problems' },
    { completion: ' [ACTION] - Do THIS Instead', pattern: 'Alternative', tip: 'Better solution' },
    { completion: ' Believing This [TOPIC] Myth', pattern: 'Myth Bust', tip: 'Corrects misconception' }
  ],
  
  // Don't patterns
  'don\'t': [
    { completion: ' Make This [TOPIC] Mistake (I Did)', pattern: 'Warning', tip: 'Personal failure lesson' },
    { completion: ' Buy [TOPIC] Until You Watch This', pattern: 'Pre-Purchase', tip: 'Decision helper' },
    { completion: ' [ACTION] Without Knowing This First', pattern: 'Prerequisite', tip: 'Essential knowledge' },
    { completion: ' Let [OBSTACLE] Stop You From [GOAL]', pattern: 'Motivation', tip: 'Overcomes objection' }
  ],
  
  // Watch patterns
  'watch': [
    { completion: ' This Before You [ACTION]', pattern: 'Pre-Decision', tip: 'Essential viewing' },
    { completion: ' Me [ACTION] for the First Time', pattern: 'First Time', tip: 'Fresh perspective' },
    { completion: ' What Happens When [SCENARIO]', pattern: 'Outcome', tip: 'Curiosity about result' }
  ],
  
  // Here's patterns
  'here\'s': [
    { completion: ' Why [TOPIC] Is [ADJECTIVE]', pattern: 'Explanation', tip: 'Direct promise' },
    { completion: ' What [EXPERTS] Won\'t Tell You', pattern: 'Insider', tip: 'Exclusive info' },
    { completion: ' How I [ACHIEVED RESULT]', pattern: 'Method', tip: 'Personal success story' },
    { completion: ' the [TOPIC] You\'ve Been Waiting For', pattern: 'Anticipation', tip: 'Fulfills desire' },
    { completion: ' Exactly How to [ACHIEVE GOAL]', pattern: 'Precise Guide', tip: 'Step-by-step promise' }
  ],
  
  // You patterns
  'you': [
    { completion: ' NEED to See This [TOPIC]', pattern: 'Urgency', tip: 'Creates FOMO' },
    { completion: ' Won\'t Believe What Happened', pattern: 'Shock', tip: 'Surprise promise' },
    { completion: '\'re Doing [TOPIC] Wrong - Here\'s How to Fix It', pattern: 'Correction', tip: 'Challenges + solves' },
    { completion: '\'ve Been Lied To About [TOPIC]', pattern: 'Truth', tip: 'Reveals deception' }
  ],
  
  // Finally patterns
  'finally': [
    { completion: ' - The [TOPIC] Everyone\'s Been Waiting For', pattern: 'Anticipation', tip: 'Fulfills demand' },
    { completion: ': How to [ACHIEVE GOAL] (It Actually Works)', pattern: 'Solution', tip: 'Verified method' },
    { completion: ' - I [ACHIEVED/TRIED] [TOPIC]', pattern: 'Personal Milestone', tip: 'Personal journey' }
  ],
  
  // Is patterns
  'is': [
    { completion: ' [TOPIC] Really Worth It? (Honest Review)', pattern: 'Review', tip: 'Value assessment' },
    { completion: ' [TOPIC] Dead? The Truth About [SUBJECT]', pattern: 'State Check', tip: 'Relevance question' },
    { completion: ' THIS the Best [TOPIC] in 2026?', pattern: 'Best Of', tip: 'Comparison promise' },
    { completion: ' [TOPIC] a Scam? (I Investigated)', pattern: 'Investigation', tip: 'Consumer protection' }
  ],
  
  // Can patterns
  'can': [
    { completion: ' You Really [ACHIEVE GOAL] With [METHOD]?', pattern: 'Verification', tip: 'Tests claim' },
    { completion: ' [SUBJECT] Actually [ACHIEVE]? I Tested It', pattern: 'Proof Test', tip: 'Real-world test' },
    { completion: ' This [TOPIC] Save Your [PROBLEM]?', pattern: 'Solution Test', tip: 'Problem solver' }
  ],
  
  // We patterns  
  'we': [
    { completion: ' Built [TOPIC] in [TIME] - Here\'s How', pattern: 'Build Log', tip: 'Process documentation' },
    { completion: ' Tested [NUMBER] [TOPICS] - The Results Are SHOCKING', pattern: 'Mass Test', tip: 'Comprehensive comparison' },
    { completion: ' Need to Talk About [TOPIC]', pattern: 'Discussion', tip: 'Important topic' }
  ],
  
  // I patterns
  'i': [
    { completion: ' [ACTION]ed [TOPIC] for [TIME] - Here\'s What I Learned', pattern: 'Journey', tip: 'Personal experience' },
    { completion: ' Made $[AMOUNT] With [METHOD] (Not What You Think)', pattern: 'Income Report', tip: 'Money + subversion' },
    { completion: ' Spent [TIME/MONEY] on [TOPIC] So You Don\'t Have To', pattern: 'Research', tip: 'Saves viewer resources' },
    { completion: ' Found the [SUPERLATIVE] [TOPIC] (After Testing [NUMBER])', pattern: 'Discovery', tip: 'Research-backed' },
    { completion: ' Ranked Every [TOPIC] From Worst to Best', pattern: 'Ranking', tip: 'Definitive list' }
  ],
  
  // My patterns
  'my': [
    { completion: ' [TOPIC] Routine That [ACHIEVED RESULT]', pattern: 'Routine Share', tip: 'Personal method' },
    { completion: ' Biggest Mistake With [TOPIC] (Don\'t Do This)', pattern: 'Failure Lesson', tip: 'Learning from errors' },
    { completion: ' Honest Review of [TOPIC] After [TIME]', pattern: 'Long-term Review', tip: 'Extended experience' },
    { completion: ' [NUMBER] Favorite [TOPICS] for [YEAR/PURPOSE]', pattern: 'Favorites List', tip: 'Personal recommendations' }
  ],
  
  // Everything patterns  
  'everything': [
    { completion: ' You Need to Know About [TOPIC]', pattern: 'Complete Guide', tip: 'Comprehensive promise' },
    { completion: ' Wrong With [TOPIC] (And How to Fix It)', pattern: 'Critique', tip: 'Problem identification' },
    { completion: ' Changed When I [DISCOVERED/TRIED] [TOPIC]', pattern: 'Turning Point', tip: 'Transformation story' }
  ],
  
  // Never patterns
  'never': [
    { completion: ' Do THIS With [TOPIC] (Here\'s Why)', pattern: 'Warning', tip: 'Mistake prevention' },
    { completion: ' [ACTION] Again After Watching This', pattern: 'Life Change', tip: 'Permanent impact' },
    { completion: ' Seen [TOPIC] Like This Before', pattern: 'Unique', tip: 'Novelty promise' }
  ],
  
  // Before patterns
  'before': [
    { completion: ' You [ACTION], Watch This', pattern: 'Pre-Decision', tip: 'Essential viewing' },
    { completion: ' and After: My [TOPIC] Transformation', pattern: 'Transformation', tip: 'Visual change' }
  ],
  
  // After patterns
  'after': [
    { completion: ' [TIME] of [TOPIC] - Was It Worth It?', pattern: 'Review', tip: 'Long-term assessment' },
    { completion: ' [NUMBER] Years, Here\'s What I\'ve Learned', pattern: 'Wisdom', tip: 'Experience-based advice' }
  ]
};

// Additional completion templates for any opener
const UNIVERSAL_ENDINGS = [
  { ending: ' (You Won\'t Believe #[NUMBER])', pattern: 'Listicle Tease', tip: 'Creates curiosity about specific item' },
  { ending: ' - The Results Were SHOCKING', pattern: 'Shock', tip: 'Dramatic outcome promise' },
  { ending: ' [TOPIC] in 2026 (Complete Guide)', pattern: 'Fresh Guide', tip: 'Year + comprehensiveness' },
  { ending: ' | [CHANNEL NAME] Explains', pattern: 'Authority', tip: 'Brand building with explanation' },
  { ending: ' 🔥', pattern: 'Emoji', tip: 'Visual attention grabber' },
  { ending: ' (NOT SPONSORED)', pattern: 'Authenticity', tip: 'Builds trust' },
  { ending: ' [EMOTION WORD]!', pattern: 'Emotion', tip: 'Ends with energy' },
  { ending: ' (MUST WATCH)', pattern: 'Urgency', tip: 'Creates FOMO' }
];

app.post('/api/title-continuations', express.json(), (req, res) => {
  const { partialTitle } = req.body;
  
  // Allow single digits (e.g., "7") but require at least 2 chars for text
  if (!partialTitle || partialTitle.trim().length < 1) {
    return res.json({ suggestions: [], opener: null });
  }
  
  // Early return for single non-digit characters
  const trimmed = partialTitle.trim();
  if (trimmed.length === 1 && !/\d/.test(trimmed)) {
    return res.json({ suggestions: [], opener: null });
  }
  
  const normalized = partialTitle.toLowerCase().trim();
  const suggestions = [];
  let matchedOpener = null;
  
  // Check if starts with a number (e.g., "7" or "10")
  const numberMatch = normalized.match(/^(\d+)\s*$/);
  if (numberMatch) {
    matchedOpener = 'number';
    const num = numberMatch[1];
    TITLE_OPENERS['number'].forEach(template => {
      // The templates use [TOPICS] - the number is the opener
      suggestions.push({
        completion: template.completion,
        fullTitle: num + template.completion,
        pattern: template.pattern,
        tip: template.tip,
        type: 'opener'
      });
    });
  }
  
  // Check for matching openers
  if (!matchedOpener) {
    for (const [opener, templates] of Object.entries(TITLE_OPENERS)) {
      if (opener === 'number') continue; // Already handled
      
      if (normalized === opener || normalized.startsWith(opener + ' ')) {
        matchedOpener = opener;
        
        // Get existing text after opener
        const afterOpener = normalized.slice(opener.length).trim();
        
        templates.forEach(template => {
          // If user has typed more, try to incorporate it
          let completion = template.completion;
          
          // Replace first placeholder with user's text if they've typed something
          if (afterOpener && afterOpener.length > 0) {
            // Check if they're filling in the first placeholder
            const firstPlaceholder = completion.match(/\[([^\]]+)\]/);
            if (firstPlaceholder) {
              // Capitalize first letter if needed
              const userText = afterOpener.charAt(0).toUpperCase() + afterOpener.slice(1);
              completion = completion.replace(firstPlaceholder[0], userText);
            }
          }
          
          // Build the full title
          const baseOpener = opener.charAt(0).toUpperCase() + opener.slice(1);
          let fullTitle;
          
          if (afterOpener) {
            fullTitle = baseOpener + ' ' + afterOpener + completion.replace(/^\s*\[([^\]]+)\]/, '');
          } else {
            fullTitle = baseOpener + completion;
          }
          
          suggestions.push({
            completion: completion,
            fullTitle: fullTitle.trim(),
            pattern: template.pattern,
            tip: template.tip,
            type: 'opener'
          });
        });
        break;
      }
    }
  }
  
  // If no opener match but title is substantial, suggest endings
  if (!matchedOpener && partialTitle.trim().length >= 10) {
    const base = partialTitle.trim();
    
    // Add universal endings
    UNIVERSAL_ENDINGS.slice(0, 5).forEach(template => {
      // Skip if title already has similar ending
      if (template.ending.includes('2026') && base.includes('202')) return;
      if (template.ending.includes('🔥') && /[\u{1F300}-\u{1F9FF}]/u.test(base)) return;
      
      let ending = template.ending;
      // Replace number placeholder if there's a number in title
      const numInTitle = base.match(/\d+/);
      if (numInTitle) {
        ending = ending.replace('[NUMBER]', numInTitle[0]);
      } else {
        ending = ending.replace('#[NUMBER]', '#3');
      }
      
      suggestions.push({
        completion: ending,
        fullTitle: base + ending,
        pattern: template.pattern,
        tip: template.tip,
        type: 'ending'
      });
    });
  }
  
  // Add some context-aware suggestions based on keywords
  const contextSuggestions = getContextSuggestions(normalized, partialTitle);
  suggestions.push(...contextSuggestions);
  
  // Remove duplicates and limit results
  const seen = new Set();
  const uniqueSuggestions = suggestions.filter(s => {
    const key = s.fullTitle.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
  
  res.json({
    suggestions: uniqueSuggestions,
    opener: matchedOpener,
    hasMore: suggestions.length > 8
  });
});

function getContextSuggestions(normalized, original) {
  const suggestions = [];
  
  // Topic-specific suggestions
  if (/\b(iphone|android|phone|samsung|pixel)\b/i.test(normalized)) {
    suggestions.push({
      completion: ' Settings You Need to Change NOW',
      fullTitle: original.trim() + ' Settings You Need to Change NOW',
      pattern: 'Tech Urgency',
      tip: 'Settings videos perform well',
      type: 'context'
    });
  }
  
  if (/\b(gaming|game|play|stream)\b/i.test(normalized)) {
    suggestions.push({
      completion: ' - Tips Pro Players Don\'t Share',
      fullTitle: original.trim() + ' - Tips Pro Players Don\'t Share',
      pattern: 'Pro Tips',
      tip: 'Insider knowledge appeal',
      type: 'context'
    });
  }
  
  if (/\b(money|income|earn|make|invest)\b/i.test(normalized)) {
    suggestions.push({
      completion: ' (Real Numbers Revealed)',
      fullTitle: original.trim() + ' (Real Numbers Revealed)',
      pattern: 'Transparency',
      tip: 'Real numbers build credibility',
      type: 'context'
    });
  }
  
  if (/\b(recipe|cook|food|meal)\b/i.test(normalized)) {
    suggestions.push({
      completion: ' in Under 15 Minutes',
      fullTitle: original.trim() + ' in Under 15 Minutes',
      pattern: 'Quick Recipe',
      tip: 'Time constraint appeals to busy viewers',
      type: 'context'
    });
  }
  
  if (/\b(workout|exercise|fitness|gym)\b/i.test(normalized)) {
    suggestions.push({
      completion: ' (No Equipment Needed)',
      fullTitle: original.trim() + ' (No Equipment Needed)',
      pattern: 'Accessible Fitness',
      tip: 'Removes barrier to entry',
      type: 'context'
    });
  }
  
  return suggestions;
}

// ============================================
// TITLE FORMULA LEADERBOARD
// ============================================
// Aggregated view of which title formulas are performing best in trending

app.post('/api/trending/formula-leaderboard', express.json(), (req, res) => {
  try {
    const { videos, patternHistory } = req.body;
    
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'Videos array required' });
    }
    
    // Formula definitions with detection patterns
    const formulaDefs = {
      'number-listicle': {
        label: 'Number Listicle',
        emoji: '📋',
        description: 'List format with specific number',
        template: '[NUMBER] [TOPIC] Tips That Actually Work',
        detect: (t) => /^\d+\s|\b\d+\s+(ways|tips|things|reasons|steps|tricks|secrets|facts|ideas|hacks|mistakes|signs|rules)\b/i.test(t)
      },
      'how-to': {
        label: 'How-To Tutorial',
        emoji: '📚',
        description: 'Step-by-step instructional format',
        template: 'How To [ACTION] [TOPIC] in [TIME]',
        detect: (t) => /^how\s+(to|i)\b/i.test(t)
      },
      'personal-challenge': {
        label: 'Personal Challenge',
        emoji: '⏱️',
        description: 'I Tried X for Y Days format',
        template: 'I Tried [TOPIC] for [TIME] - Here\'s What Happened',
        detect: (t) => /\b(i\s+(tried|tested|did|spent|lived)|for\s+\d+\s+(days?|hours?|weeks?|months?))\b/i.test(t)
      },
      'versus': {
        label: 'Versus/Comparison',
        emoji: '⚔️',
        description: 'A vs B direct comparison',
        template: '[OPTION A] vs [OPTION B] - Which Is Better?',
        detect: (t) => /\b(vs\.?|versus|better\s+than|compared\s+to)\b/i.test(t)
      },
      'question-hook': {
        label: 'Question Hook',
        emoji: '❓',
        description: 'Opens with curiosity question',
        template: 'Why [TOPIC]? The Answer Will Surprise You',
        detect: (t) => /^(why|what|who|when|where|how|is|are|can|does|do|will|should)\b.*\?/i.test(t) || t.endsWith('?')
      },
      'reveal-secret': {
        label: 'Reveal/Secret',
        emoji: '🔮',
        description: 'Hidden information reveal',
        template: 'The Secret [TOPIC] Nobody Tells You About',
        detect: (t) => /\b(secret|reveal|truth|exposed|hidden|nobody|no\s+one|finally)\b/i.test(t)
      },
      'personal-story': {
        label: 'Personal Story',
        emoji: '📖',
        description: 'First-person experience narrative',
        template: 'I [ACTION] and This Happened...',
        detect: (t) => /^(i|my)\s+(made|built|bought|sold|quit|started|went|got|found|discovered)\b/i.test(t) || /\b(story|storytime|what\s+happened)\b/i.test(t)
      },
      'warning-alert': {
        label: 'Warning/Alert',
        emoji: '⚠️',
        description: 'Corrective or cautionary format',
        template: 'Stop Doing [THING] Wrong - Here\'s Why',
        detect: (t) => /\b(stop|don\'?t|never|warning|avoid|mistake|wrong|careful|watch\s+out)\b/i.test(t)
      },
      'transformation': {
        label: 'Transformation',
        emoji: '✨',
        description: 'Before/after journey format',
        template: '[TIME] [TOPIC] Transformation - Before & After',
        detect: (t) => /\b(transform|before\s+(&|and)\s+after|changed\s+my|journey|progress|results)\b/i.test(t)
      },
      'reaction': {
        label: 'Reaction',
        emoji: '😱',
        description: 'React or response format',
        template: '[NAME] Reacts to [THING] for the First Time',
        detect: (t) => /\b(react|reacts|reacting|response|responds|first\s+time\s+(watching|seeing|hearing))\b/i.test(t)
      },
      'review': {
        label: 'Review',
        emoji: '⭐',
        description: 'Product or experience review',
        template: '[PRODUCT] Review - Honest Opinion After [TIME]',
        detect: (t) => /\b(review|worth\s+it|honest\s+(opinion|thoughts)|tested|rating)\b/i.test(t)
      },
      'news-update': {
        label: 'News/Update',
        emoji: '📰',
        description: 'Breaking news or timely update',
        template: 'BREAKING: [EVENT] Just Happened',
        detect: (t) => /\b(breaking|just\s+(happened|announced|released)|update|news|latest)\b/i.test(t) || /\b20(2[4-9]|[3-9]\d)\b/.test(t)
      },
      'tutorial-guide': {
        label: 'Tutorial/Guide',
        emoji: '🎓',
        description: 'Comprehensive educational guide',
        template: 'Complete [TOPIC] Guide for Beginners',
        detect: (t) => /\b(tutorial|guide|course|learn|beginner|complete|full|ultimate)\b/i.test(t) && !/^how\s+to\b/i.test(t)
      },
      'challenge-experiment': {
        label: 'Challenge',
        emoji: '🧪',
        description: 'Challenge or experiment content',
        template: 'The [ADJECTIVE] [TOPIC] Challenge',
        detect: (t) => /\b(challenge|experiment|can\s+i|can\s+you|attempting|impossible)\b/i.test(t)
      },
      'ranking-best': {
        label: 'Ranking/Best Of',
        emoji: '🏆',
        description: 'Best/worst ranking format',
        template: 'Best [TOPIC] of [YEAR] (Ranked)',
        detect: (t) => /\b(best|worst|top|ranking|ranked|tier\s+list)\b/i.test(t)
      }
    };
    
    // Analyze each video and assign to formulas
    const formulaStats = {};
    
    Object.keys(formulaDefs).forEach(id => {
      formulaStats[id] = {
        id,
        ...formulaDefs[id],
        count: 0,
        totalViews: 0,
        totalLikes: 0,
        titles: [],
        avgViews: 0,
        avgEngagement: 0
      };
    });
    
    // Track videos that don't match any formula
    const unmatchedVideos = [];
    
    videos.forEach(video => {
      const title = video.title || '';
      const views = parseInt(video.viewCount) || 0;
      const likes = parseInt(video.likeCount) || 0;
      let matched = false;
      
      // Check each formula pattern
      Object.keys(formulaDefs).forEach(id => {
        if (formulaDefs[id].detect(title)) {
          formulaStats[id].count++;
          formulaStats[id].totalViews += views;
          formulaStats[id].totalLikes += likes;
          if (formulaStats[id].titles.length < 5) {
            formulaStats[id].titles.push({
              title: video.title,
              views: views,
              channelTitle: video.channelTitle,
              videoId: video.id
            });
          }
          matched = true;
        }
      });
      
      if (!matched) {
        unmatchedVideos.push({
          title: video.title,
          views: views,
          channelTitle: video.channelTitle
        });
      }
    });
    
    // Calculate averages and build leaderboard
    const leaderboard = [];
    
    Object.keys(formulaStats).forEach(id => {
      const stats = formulaStats[id];
      if (stats.count > 0) {
        stats.avgViews = Math.round(stats.totalViews / stats.count);
        stats.avgEngagement = stats.totalLikes > 0 
          ? ((stats.totalLikes / stats.totalViews) * 100).toFixed(2)
          : 0;
        
        // Sort titles by views (best first)
        stats.titles.sort((a, b) => b.views - a.views);
        
        leaderboard.push(stats);
      }
    });
    
    // Sort leaderboard by average views (best performing first)
    leaderboard.sort((a, b) => b.avgViews - a.avgViews);
    
    // Add rank and performance indicator
    const totalAvgViews = leaderboard.length > 0 
      ? leaderboard.reduce((sum, f) => sum + f.avgViews, 0) / leaderboard.length 
      : 0;
    
    leaderboard.forEach((formula, index) => {
      formula.rank = index + 1;
      formula.prevalence = Math.round((formula.count / videos.length) * 100);
      
      // Performance indicator based on comparison to average
      const viewsRatio = formula.avgViews / totalAvgViews;
      if (viewsRatio >= 1.5) {
        formula.performance = { label: '🔥 Hot', tier: 'hot' };
      } else if (viewsRatio >= 1.1) {
        formula.performance = { label: '📈 Rising', tier: 'rising' };
      } else if (viewsRatio >= 0.9) {
        formula.performance = { label: '⚖️ Stable', tier: 'stable' };
      } else {
        formula.performance = { label: '📉 Fading', tier: 'fading' };
      }
    });
    
    // Build summary stats
    const topFormula = leaderboard[0];
    const mostUsed = [...leaderboard].sort((a, b) => b.count - a.count)[0];
    
    res.json({
      leaderboard: leaderboard.slice(0, 15), // Top 15 formulas
      summary: {
        formulasDetected: leaderboard.length,
        totalVideosAnalyzed: videos.length,
        topPerformer: topFormula ? {
          label: topFormula.label,
          avgViews: topFormula.avgViews,
          count: topFormula.count
        } : null,
        mostUsed: mostUsed ? {
          label: mostUsed.label,
          count: mostUsed.count,
          prevalence: mostUsed.prevalence
        } : null,
        avgViewsAcrossFormulas: Math.round(totalAvgViews),
        unmatchedCount: unmatchedVideos.length
      },
      unmatched: unmatchedVideos.slice(0, 5) // Show a few unmatched for curiosity
    });
    
  } catch (error) {
    console.error('Formula leaderboard error:', error);
    res.status(500).json({ error: 'Failed to analyze formulas' });
  }
});

// ============================================
// CHANNEL SIZE ANALYSIS 📊
// ============================================

// Analyze title patterns by channel subscriber brackets
app.post('/api/trending/channel-size-analysis', express.json(), async (req, res) => {
  try {
    const { videos } = req.body;
    
    if (!videos || !Array.isArray(videos) || videos.length === 0) {
      return res.status(400).json({ error: 'Videos array is required' });
    }
    
    // Size brackets definition
    const sizeBrackets = {
      small: { min: 0, max: 100000, label: 'Small', emoji: '🌱', description: 'Under 100K subs' },
      medium: { min: 100000, max: 1000000, label: 'Medium', emoji: '🌿', description: '100K - 1M subs' },
      large: { min: 1000000, max: 10000000, label: 'Large', emoji: '🌳', description: '1M - 10M subs' },
      mega: { min: 10000000, max: Infinity, label: 'Mega', emoji: '🏔️', description: '10M+ subs' }
    };
    
    // Pattern detection functions (reuse from elsewhere)
    const detectPatterns = (title) => {
      const patterns = {};
      const t = title || '';
      
      patterns.hasQuestion = t.includes('?') || /^(why|what|how|who|when|where|is|are|can|does|do|will|should)\b/i.test(t);
      patterns.hasNumber = /\d/.test(t);
      patterns.hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]/u.test(t);
      patterns.hasHowTo = /^how\s+(to|i)\b/i.test(t);
      patterns.hasBrackets = /[\[\](){}]/.test(t);
      patterns.hasCAPS = /[A-Z]{3,}/.test(t);
      patterns.hasListicle = /^\d+\s|\b\d+\s+(ways|tips|things|reasons|steps|tricks|secrets|facts|ideas|hacks)\b/i.test(t);
      patterns.hasChallenge = /\b(challenge|tried|tested|experiment|for\s+\d+\s+(days?|hours?))\b/i.test(t);
      patterns.hasVersus = /\bvs\.?\b|\bversus\b/i.test(t);
      patterns.hasColon = t.includes(':') || t.includes('|');
      patterns.hasUrgency = /\b(now|today|hurry|limited|must|need\s+to|have\s+to|immediately|urgent)\b/i.test(t);
      patterns.hasSecret = /\b(secret|hidden|truth|exposed|revealed|nobody|no\s+one)\b/i.test(t);
      patterns.hasPersonal = /^(i|my)\s/i.test(t);
      patterns.hasYear = /\b20(2[4-9]|[3-9]\d)\b/.test(t);
      patterns.length = t.length;
      
      return patterns;
    };
    
    if (!YOUTUBE_API_KEY) {
      // Demo mode - return simulated data
      const demoBrackets = {};
      Object.keys(sizeBrackets).forEach(key => {
        demoBrackets[key] = {
          ...sizeBrackets[key],
          key,
          videoCount: Math.floor(Math.random() * 15) + 5,
          avgViews: Math.floor(Math.random() * 5000000) + 100000,
          patterns: {
            questions: Math.floor(Math.random() * 40) + 10,
            numbers: Math.floor(Math.random() * 50) + 20,
            emojis: Math.floor(Math.random() * 30) + 5,
            howTo: Math.floor(Math.random() * 25) + 5,
            brackets: Math.floor(Math.random() * 35) + 10,
            caps: Math.floor(Math.random() * 20) + 5,
            listicle: Math.floor(Math.random() * 30) + 10,
            personal: Math.floor(Math.random() * 25) + 10,
            urgency: Math.floor(Math.random() * 15) + 2,
            secret: Math.floor(Math.random() * 15) + 2
          },
          avgLength: Math.floor(Math.random() * 20) + 40,
          topTitles: videos.slice(0, 3).map(v => ({ title: v.title, views: v.viewCount, channelTitle: v.channelTitle }))
        };
      });
      
      return res.json({
        brackets: demoBrackets,
        insights: [
          { type: 'tip', message: 'Small channels use more questions (40%) compared to mega channels (20%)' },
          { type: 'trend', message: 'Personal "I tried..." format is most common among small channels' },
          { type: 'insight', message: 'Large channels rely less on hooks - their brand does the work' }
        ],
        summary: {
          totalAnalyzed: videos.length,
          bracketsWithData: 4
        },
        demoMode: true
      });
    }
    
    // Get unique channel IDs
    const channelIds = [...new Set(videos.map(v => v.channelId).filter(Boolean))];
    
    if (channelIds.length === 0) {
      return res.json({ brackets: {}, insights: [], summary: { totalAnalyzed: 0, bracketsWithData: 0 } });
    }
    
    // Batch fetch channel subscriber counts (up to 50 per request)
    const channelStats = {};
    const batches = [];
    for (let i = 0; i < channelIds.length; i += 50) {
      batches.push(channelIds.slice(i, i + 50));
    }
    
    for (const batch of batches) {
      const url = `${YOUTUBE_API_BASE}/channels?part=statistics&id=${batch.join(',')}&key=${YOUTUBE_API_KEY}`;
      trackQuota('channels.list');
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.items) {
        data.items.forEach(ch => {
          channelStats[ch.id] = parseInt(ch.statistics.subscriberCount) || 0;
        });
      }
    }
    
    // Group videos by channel size bracket
    const bracketData = {};
    Object.keys(sizeBrackets).forEach(key => {
      bracketData[key] = {
        ...sizeBrackets[key],
        key,
        videos: [],
        patterns: {
          questions: 0, numbers: 0, emojis: 0, howTo: 0, brackets: 0,
          caps: 0, listicle: 0, personal: 0, urgency: 0, secret: 0, challenge: 0,
          versus: 0, colon: 0, year: 0
        },
        totalLength: 0,
        totalViews: 0
      };
    });
    
    // Categorize each video
    videos.forEach(video => {
      const subs = channelStats[video.channelId];
      if (subs === undefined) return; // Skip if no channel data
      
      let bracket = null;
      for (const [key, def] of Object.entries(sizeBrackets)) {
        if (subs >= def.min && subs < def.max) {
          bracket = key;
          break;
        }
      }
      
      if (!bracket) return;
      
      const patterns = detectPatterns(video.title);
      const bd = bracketData[bracket];
      
      bd.videos.push({
        title: video.title,
        views: parseInt(video.viewCount) || 0,
        channelTitle: video.channelTitle,
        subscriberCount: subs,
        videoId: video.id
      });
      
      // Accumulate pattern counts
      if (patterns.hasQuestion) bd.patterns.questions++;
      if (patterns.hasNumber) bd.patterns.numbers++;
      if (patterns.hasEmoji) bd.patterns.emojis++;
      if (patterns.hasHowTo) bd.patterns.howTo++;
      if (patterns.hasBrackets) bd.patterns.brackets++;
      if (patterns.hasCAPS) bd.patterns.caps++;
      if (patterns.hasListicle) bd.patterns.listicle++;
      if (patterns.hasPersonal) bd.patterns.personal++;
      if (patterns.hasUrgency) bd.patterns.urgency++;
      if (patterns.hasSecret) bd.patterns.secret++;
      if (patterns.hasChallenge) bd.patterns.challenge++;
      if (patterns.hasVersus) bd.patterns.versus++;
      if (patterns.hasColon) bd.patterns.colon++;
      if (patterns.hasYear) bd.patterns.year++;
      
      bd.totalLength += patterns.length;
      bd.totalViews += parseInt(video.viewCount) || 0;
    });
    
    // Calculate final stats for each bracket
    const result = {};
    Object.keys(bracketData).forEach(key => {
      const bd = bracketData[key];
      const count = bd.videos.length;
      
      if (count === 0) {
        result[key] = { ...bd, videoCount: 0, patterns: {}, avgViews: 0, avgLength: 0, topTitles: [] };
        return;
      }
      
      // Convert pattern counts to percentages
      const patternPcts = {};
      Object.keys(bd.patterns).forEach(p => {
        patternPcts[p] = Math.round((bd.patterns[p] / count) * 100);
      });
      
      // Sort videos by views and get top 5
      const topTitles = [...bd.videos]
        .sort((a, b) => b.views - a.views)
        .slice(0, 5)
        .map(v => ({ title: v.title, views: v.views, channelTitle: v.channelTitle, subscriberCount: v.subscriberCount }));
      
      result[key] = {
        key,
        label: bd.label,
        emoji: bd.emoji,
        description: bd.description,
        videoCount: count,
        avgViews: Math.round(bd.totalViews / count),
        avgLength: Math.round(bd.totalLength / count),
        patterns: patternPcts,
        topTitles
      };
    });
    
    // Generate insights by comparing brackets
    const insights = [];
    const bracketsWithData = Object.values(result).filter(b => b.videoCount > 0);
    
    if (bracketsWithData.length >= 2) {
      // Find pattern differences
      const patternKeys = ['questions', 'numbers', 'emojis', 'howTo', 'personal', 'brackets', 'caps', 'urgency', 'secret', 'challenge'];
      
      patternKeys.forEach(pattern => {
        const values = bracketsWithData.map(b => ({ bracket: b.label, value: b.patterns[pattern] || 0 }));
        const max = values.reduce((a, b) => a.value > b.value ? a : b);
        const min = values.reduce((a, b) => a.value < b.value ? a : b);
        const diff = max.value - min.value;
        
        if (diff >= 15) {
          const patternName = {
            questions: 'questions', numbers: 'numbers', emojis: 'emojis', 
            howTo: 'How-To format', personal: 'personal "I/My" format',
            brackets: 'brackets', caps: 'CAPS', urgency: 'urgency words',
            secret: 'secret/reveal hooks', challenge: 'challenge format'
          }[pattern] || pattern;
          
          insights.push({
            type: 'comparison',
            pattern,
            message: `${max.bracket} channels use ${patternName} ${diff}% more than ${min.bracket} channels (${max.value}% vs ${min.value}%)`
          });
        }
      });
      
      // Length insights
      const lengths = bracketsWithData.map(b => ({ bracket: b.label, value: b.avgLength }));
      const longestBracket = lengths.reduce((a, b) => a.value > b.value ? a : b);
      const shortestBracket = lengths.reduce((a, b) => a.value < b.value ? a : b);
      
      if (longestBracket.value - shortestBracket.value >= 5) {
        insights.push({
          type: 'length',
          message: `${longestBracket.bracket} channels use longer titles (avg ${longestBracket.value} chars) vs ${shortestBracket.bracket} (${shortestBracket.value} chars)`
        });
      }
      
      // Strategy insights based on small vs large differences
      const small = result.small;
      const mega = result.mega;
      
      if (small && mega && small.videoCount > 0 && mega.videoCount > 0) {
        if (small.patterns.personal > mega.patterns.personal + 10) {
          insights.push({
            type: 'strategy',
            message: 'Small channels lean on personal stories ("I tried...") more than mega channels - builds connection without brand recognition'
          });
        }
        if (mega.patterns.emojis < small.patterns.emojis - 5) {
          insights.push({
            type: 'strategy',
            message: 'Mega channels use fewer emojis - their brand/thumbnail does the work'
          });
        }
        if (small.patterns.urgency > mega.patterns.urgency + 5) {
          insights.push({
            type: 'strategy',
            message: 'Small channels use more urgency words to compete for attention'
          });
        }
      }
    }
    
    // Add general tips if few insights generated
    if (insights.length < 3) {
      insights.push({
        type: 'tip',
        message: 'Small channels often need stronger hooks - consider questions, numbers, or personal angles to compete'
      });
      insights.push({
        type: 'tip',
        message: 'As channels grow, they can rely more on brand recognition and less on aggressive hooks'
      });
    }
    
    res.json({
      brackets: result,
      insights: insights.slice(0, 6), // Cap at 6 insights
      summary: {
        totalAnalyzed: videos.length,
        channelsAnalyzed: channelIds.length,
        bracketsWithData: bracketsWithData.length
      }
    });
    
  } catch (error) {
    console.error('Channel size analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze channel sizes' });
  }
});

// ============================================
// RAPID FIRE MODE 🚀
// ============================================

// Topics for rapid fire mode - diverse set across niches
const rapidFireTopics = [
  // Tech
  { topic: 'smartphone comparison', niche: 'Tech', hint: 'Compare features, prices, or brands' },
  { topic: 'AI tools review', niche: 'Tech', hint: 'Focus on productivity or creativity benefits' },
  { topic: 'laptop buying guide', niche: 'Tech', hint: 'Budget or use-case angles work well' },
  { topic: 'gadget unboxing', niche: 'Tech', hint: 'First impressions and surprises' },
  { topic: 'coding tutorial', niche: 'Tech', hint: 'Specific language or beginner-friendly hooks' },
  // Gaming
  { topic: 'game review', niche: 'Gaming', hint: 'Hot takes get clicks' },
  { topic: 'gaming setup', niche: 'Gaming', hint: 'Budget or premium angle' },
  { topic: 'speedrun attempt', niche: 'Gaming', hint: 'Stakes and tension' },
  { topic: 'multiplayer challenge', niche: 'Gaming', hint: 'Competition and consequences' },
  { topic: 'game tips and tricks', niche: 'Gaming', hint: 'Secret or pro-level hooks' },
  // Finance
  { topic: 'saving money', niche: 'Finance', hint: 'Specific dollar amounts grab attention' },
  { topic: 'investing basics', niche: 'Finance', hint: 'Simplify complexity for beginners' },
  { topic: 'side hustle ideas', niche: 'Finance', hint: 'Income numbers and low effort' },
  { topic: 'budget tips', niche: 'Finance', hint: 'Relatable struggles work' },
  { topic: 'passive income', niche: 'Finance', hint: 'Be specific about amounts' },
  // Lifestyle
  { topic: 'morning routine', niche: 'Lifestyle', hint: 'Productivity angle or transformation' },
  { topic: 'room makeover', niche: 'Lifestyle', hint: 'Budget and before/after' },
  { topic: 'productivity tips', niche: 'Lifestyle', hint: 'Time-saving promises' },
  { topic: 'minimalist living', niche: 'Lifestyle', hint: 'Transformation stories' },
  { topic: 'self improvement', niche: 'Lifestyle', hint: 'Personal journey hooks' },
  // Food
  { topic: 'easy recipe', niche: 'Food', hint: 'Time and ingredients count' },
  { topic: 'food review', niche: 'Food', hint: 'Honest reactions sell' },
  { topic: 'meal prep', niche: 'Food', hint: 'Time-saving and budget angles' },
  { topic: 'cooking challenge', niche: 'Food', hint: 'Stakes and surprises' },
  { topic: 'restaurant review', niche: 'Food', hint: 'Worth it? angle works' },
  // Education
  { topic: 'study tips', niche: 'Education', hint: 'Results and time promises' },
  { topic: 'learning new skill', niche: 'Education', hint: 'Timeline and progress' },
  { topic: 'explaining concept', niche: 'Education', hint: 'Simple explanation hook' },
  { topic: 'career advice', niche: 'Education', hint: 'Specific salary or role' },
  { topic: 'college tips', niche: 'Education', hint: 'Relatable student struggles' },
  // Fitness
  { topic: 'workout routine', niche: 'Fitness', hint: 'Duration and results' },
  { topic: 'fitness transformation', niche: 'Fitness', hint: 'Time period and measurable results' },
  { topic: 'exercise tips', niche: 'Fitness', hint: 'Common mistakes angle' },
  { topic: 'home workout', niche: 'Fitness', hint: 'No equipment, quick results' },
  { topic: 'diet review', niche: 'Fitness', hint: 'Personal experience' },
  // Entertainment
  { topic: 'movie review', niche: 'Entertainment', hint: 'Hot takes and controversy' },
  { topic: 'reaction video', niche: 'Entertainment', hint: 'Genuine emotion' },
  { topic: 'ranking things', niche: 'Entertainment', hint: 'Controversial picks' },
  { topic: 'celebrity news', niche: 'Entertainment', hint: 'Timeliness matters' },
  { topic: 'story time', niche: 'Entertainment', hint: 'Dramatic hooks' },
  // DIY
  { topic: 'home project', niche: 'DIY', hint: 'Budget and transformation' },
  { topic: 'craft tutorial', niche: 'DIY', hint: 'Simple and results-focused' },
  { topic: 'organization tips', niche: 'DIY', hint: 'Before/after satisfaction' },
  { topic: 'upcycling project', niche: 'DIY', hint: 'Surprising transformations' },
  { topic: 'car maintenance', niche: 'DIY', hint: 'Money-saving angle' }
];

// Get random topics for rapid fire session
app.get('/api/rapid-fire/topics', (req, res) => {
  try {
    const count = parseInt(req.query.count) || 5;
    // Shuffle and pick random topics
    const shuffled = [...rapidFireTopics].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(count, 10));
    res.json({ topics: selected });
  } catch (error) {
    console.error('Rapid fire topics error:', error);
    res.status(500).json({ error: 'Failed to get topics' });
  }
});

// Submit rapid fire session results for analysis
app.post('/api/rapid-fire/analyze', express.json(), (req, res) => {
  try {
    const { titles, duration, topic } = req.body;
    
    if (!titles || !Array.isArray(titles) || titles.length === 0) {
      return res.status(400).json({ error: 'Titles array is required' });
    }
    
    const durationMinutes = duration || 3;
    
    // Analyze all submitted titles
    const results = titles.map((titleObj, index) => {
      const title = typeof titleObj === 'string' ? titleObj : titleObj.title;
      const score = typeof titleObj === 'object' && titleObj.score ? titleObj.score : null;
      
      return {
        title,
        score,
        index: index + 1
      };
    });
    
    // Calculate statistics
    const validScores = results.filter(r => r.score !== null).map(r => r.score);
    const avgScore = validScores.length > 0 
      ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
      : 0;
    const maxScore = validScores.length > 0 ? Math.max(...validScores) : 0;
    const minScore = validScores.length > 0 ? Math.min(...validScores) : 0;
    
    // Count titles by grade
    const gradeCount = { 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 };
    validScores.forEach(score => {
      if (score >= 90) gradeCount['A+']++;
      else if (score >= 80) gradeCount['A']++;
      else if (score >= 70) gradeCount['B']++;
      else if (score >= 60) gradeCount['C']++;
      else if (score >= 50) gradeCount['D']++;
      else gradeCount['F']++;
    });
    
    // Calculate titles per minute
    const titlesPerMinute = (titles.length / durationMinutes).toFixed(1);
    
    // Find best title
    const bestTitle = results.reduce((best, current) => 
      (current.score || 0) > (best.score || 0) ? current : best
    , results[0]);
    
    // Generate performance tier
    let performanceTier = 'Beginner';
    let performanceEmoji = '🌱';
    if (avgScore >= 80 && titles.length >= 8) {
      performanceTier = 'Master';
      performanceEmoji = '🏆';
    } else if (avgScore >= 75 && titles.length >= 6) {
      performanceTier = 'Expert';
      performanceEmoji = '⭐';
    } else if (avgScore >= 70 && titles.length >= 5) {
      performanceTier = 'Advanced';
      performanceEmoji = '🔥';
    } else if (avgScore >= 65 && titles.length >= 4) {
      performanceTier = 'Intermediate';
      performanceEmoji = '📈';
    } else if (titles.length >= 3) {
      performanceTier = 'Developing';
      performanceEmoji = '💪';
    }
    
    // Generate insights
    const insights = [];
    if (titles.length >= 10) {
      insights.push('🚀 Incredible output! You generated a lot of ideas quickly.');
    } else if (titles.length >= 7) {
      insights.push('⚡ Great pace! You\'re building good title-writing speed.');
    }
    
    if (avgScore >= 80) {
      insights.push('🎯 Outstanding quality! Your titles are consistently strong.');
    } else if (avgScore >= 70) {
      insights.push('✅ Solid quality. Room for improvement but good foundation.');
    } else if (avgScore < 60) {
      insights.push('💡 Focus on adding numbers, questions, or power words to boost scores.');
    }
    
    if (gradeCount['A+'] >= 3) {
      insights.push('⭐ Multiple A+ titles! You\'ve got a knack for viral hooks.');
    }
    
    if (maxScore - minScore > 30) {
      insights.push('📊 Wide score range. Analyze your top titles to see what worked.');
    }
    
    res.json({
      success: true,
      summary: {
        totalTitles: titles.length,
        durationMinutes,
        titlesPerMinute: parseFloat(titlesPerMinute),
        avgScore,
        maxScore,
        minScore,
        gradeDistribution: gradeCount,
        performanceTier,
        performanceEmoji,
        topic: topic || 'Mixed'
      },
      bestTitle,
      results,
      insights
    });
    
  } catch (error) {
    console.error('Rapid fire analyze error:', error);
    res.status(500).json({ error: 'Failed to analyze session' });
  }
});

// ============================================
// TRENDING OPPORTUNITY ALERTS
// ============================================
// Detects when patterns the user is good at are currently hot in trending

app.post('/api/trending-opportunities', express.json(), (req, res) => {
  try {
    const { scoreHistory, trendingPatterns, patternHistory, trackedCompetitors } = req.body;
    
    if (!scoreHistory || !Array.isArray(scoreHistory) || scoreHistory.length < 5) {
      return res.json({
        success: true,
        opportunities: [],
        message: 'Need at least 5 scored titles to analyze patterns'
      });
    }
    
    if (!trendingPatterns || typeof trendingPatterns !== 'object') {
      return res.json({
        success: true,
        opportunities: [],
        message: 'No trending pattern data available'
      });
    }
    
    // Pattern definitions with templates
    const patternDefs = {
      question: {
        label: 'Question Hook',
        emoji: '❓',
        templates: [
          'Why [TOPIC] Is More Important Than You Think?',
          'What Happens When You [ACTION] for [TIME]?',
          'Is [TOPIC] Actually Worth It in [YEAR]?'
        ],
        detect: (t) => /\?$/.test(t) || /^(why|what|how|when|where|who|is|are|can|does|will|should)\b/i.test(t)
      },
      number: {
        label: 'Number Hook',
        emoji: '🔢',
        templates: [
          '7 [TOPIC] Mistakes Everyone Makes',
          '5 [TOPIC] Tips That Actually Work',
          '10 Things I Wish I Knew About [TOPIC]'
        ],
        detect: (t) => /^\d+\s|\b\d+\s+(ways|tips|things|reasons|steps|tricks|secrets|facts|ideas|hacks|mistakes)\b/i.test(t)
      },
      emoji: {
        label: 'Emoji Enhanced',
        emoji: '😍',
        templates: [
          '[TOPIC] Guide 🔥 Everything You Need to Know',
          'The BEST [TOPIC] Strategy 💰 Step-by-Step',
          'I Found the PERFECT [TOPIC] ✨'
        ],
        detect: (t) => /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(t)
      },
      howto: {
        label: 'How-To Tutorial',
        emoji: '📚',
        templates: [
          'How to [ACTION] [TOPIC] (Step-by-Step)',
          'How I [VERB] [RESULT] in [TIME]',
          'How to [ACTION] [TOPIC] for Beginners'
        ],
        detect: (t) => /^how\s+(to|i)\b/i.test(t)
      },
      brackets: {
        label: 'Brackets/Context',
        emoji: '📦',
        templates: [
          '[TOPIC] Explained (Why It Matters)',
          'The Complete [TOPIC] Guide [2026]',
          '[TOPIC] Tutorial (From Zero to Pro)'
        ],
        detect: (t) => /[\[\(].*[\]\)]/.test(t)
      },
      listicle: {
        label: 'Listicle Format',
        emoji: '📋',
        templates: [
          'Top [NUMBER] [TOPIC] Tips for [AUDIENCE]',
          '[NUMBER] [TOPIC] Hacks Nobody Talks About',
          'Best [TOPIC] of [YEAR] (Ranked)'
        ],
        detect: (t) => /^(top|best|worst)\s+\d+|\d+\s+(best|top|worst)|things|ways|tips|reasons|secrets|mistakes/i.test(t)
      },
      story: {
        label: 'Personal Story',
        emoji: '📖',
        templates: [
          'I Tried [TOPIC] for [TIME] - Here\'s What Happened',
          'I [VERB] [AMOUNT] on [TOPIC] and...',
          'My [ADJECTIVE] [TOPIC] Journey (Honest Results)'
        ],
        detect: (t) => /^(i|my)\s+(tried|spent|tested|bought|made|built|quit|started|went|got|found|discovered)\b/i.test(t)
      },
      urgency: {
        label: 'Urgency/FOMO',
        emoji: '⚡',
        templates: [
          'Stop Making This [TOPIC] Mistake NOW',
          '[TOPIC] Is Changing - Here\'s What You Need to Know',
          'The [TOPIC] Secret They Don\'t Want You to Know'
        ],
        detect: (t) => /\b(stop|now|urgent|limited|last\s+chance|don\'?t\s+miss|hurry|act\s+fast|before\s+it\'?s?\s+too\s+late)\b/i.test(t)
      },
      caps: {
        label: 'CAPS Emphasis',
        emoji: '🔥',
        templates: [
          'This [TOPIC] Method is INSANE',
          'The REAL Reason [TOPIC] [VERB]',
          'Why NOBODY Talks About [TOPIC]'
        ],
        detect: (t) => {
          const words = t.split(/\s+/);
          const capsWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
          return capsWords.length >= 1;
        }
      }
    };
    
    // Calculate user's pattern strengths from score history
    const userPatternStats = {};
    Object.keys(patternDefs).forEach(pattern => {
      userPatternStats[pattern] = { scores: [], count: 0, avgScore: 0 };
    });
    
    scoreHistory.forEach(item => {
      const title = item.title || '';
      const score = item.score || 0;
      
      Object.keys(patternDefs).forEach(pattern => {
        if (patternDefs[pattern].detect(title)) {
          userPatternStats[pattern].scores.push(score);
          userPatternStats[pattern].count++;
        }
      });
    });
    
    // Calculate averages
    Object.keys(userPatternStats).forEach(pattern => {
      const stats = userPatternStats[pattern];
      if (stats.scores.length > 0) {
        stats.avgScore = Math.round(stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length);
      }
    });
    
    // Calculate historical baseline for trending patterns
    let historicalBaseline = {};
    if (patternHistory && Array.isArray(patternHistory) && patternHistory.length > 0) {
      Object.keys(patternDefs).forEach(pattern => {
        const values = patternHistory
          .filter(h => h[pattern] !== undefined)
          .map(h => h[pattern]);
        if (values.length > 0) {
          historicalBaseline[pattern] = values.reduce((a, b) => a + b, 0) / values.length;
        }
      });
    }
    
    // Find opportunities where:
    // 1. User scores 75+ on this pattern (they're good at it)
    // 2. Pattern is currently trending higher than historical baseline (or baseline of 10% if no history)
    const opportunities = [];
    
    Object.keys(patternDefs).forEach(pattern => {
      const userStats = userPatternStats[pattern];
      const currentTrending = trendingPatterns[pattern] || 0;
      const baseline = historicalBaseline[pattern] || 10; // Default 10% if no history
      const surge = currentTrending - baseline;
      const surgePercent = baseline > 0 ? Math.round((surge / baseline) * 100) : 0;
      
      // Check if user is good at this pattern (75+ avg) and has used it at least twice
      // AND pattern is surging (20%+ above baseline)
      if (userStats.avgScore >= 75 && userStats.count >= 2 && surge > 0 && surgePercent >= 20) {
        // Calculate opportunity score (higher is better)
        const opportunityScore = (userStats.avgScore - 75) * 2 + surgePercent / 2;
        
        opportunities.push({
          pattern,
          label: patternDefs[pattern].label,
          emoji: patternDefs[pattern].emoji,
          userAvgScore: userStats.avgScore,
          userTitleCount: userStats.count,
          currentTrending: Math.round(currentTrending * 10) / 10,
          baseline: Math.round(baseline * 10) / 10,
          surgePercent,
          opportunityScore: Math.round(opportunityScore),
          templates: patternDefs[pattern].templates,
          reason: `You average ${userStats.avgScore} on ${patternDefs[pattern].label} titles, and this pattern is up ${surgePercent}% in trending right now!`
        });
      }
    });
    
    // Sort by opportunity score (best opportunities first)
    opportunities.sort((a, b) => b.opportunityScore - a.opportunityScore);
    
    // Take top 3 opportunities
    const topOpportunities = opportunities.slice(0, 3);
    
    // Generate insights
    const insights = [];
    if (topOpportunities.length > 0) {
      insights.push({
        type: 'timing',
        text: `${topOpportunities.length} pattern${topOpportunities.length > 1 ? 's' : ''} you're strong in ${topOpportunities.length > 1 ? 'are' : 'is'} trending hot right now!`
      });
      
      if (topOpportunities[0].surgePercent >= 50) {
        insights.push({
          type: 'hot',
          text: `${topOpportunities[0].label} is surging ${topOpportunities[0].surgePercent}% — this could be a big moment!`
        });
      }
    } else {
      // No strong opportunities - provide alternative guidance
      const risingPatterns = Object.keys(patternDefs).filter(p => {
        const current = trendingPatterns[p] || 0;
        const base = historicalBaseline[p] || 10;
        return current > base * 1.2;
      });
      
      if (risingPatterns.length > 0) {
        insights.push({
          type: 'tip',
          text: `${risingPatterns.map(p => patternDefs[p].label).join(', ')} ${risingPatterns.length > 1 ? 'are' : 'is'} rising — try building your skills in ${risingPatterns.length > 1 ? 'these areas' : 'this area'}!`
        });
      }
    }
    
    res.json({
      success: true,
      opportunities: topOpportunities,
      totalAnalyzed: scoreHistory.length,
      insights,
      userStrengths: Object.keys(userPatternStats)
        .filter(p => userPatternStats[p].avgScore >= 75 && userPatternStats[p].count >= 2)
        .map(p => ({
          pattern: p,
          label: patternDefs[p].label,
          avgScore: userPatternStats[p].avgScore,
          count: userPatternStats[p].count
        }))
    });
    
  } catch (error) {
    console.error('Trending opportunities error:', error);
    res.status(500).json({ error: 'Failed to analyze opportunities' });
  }
});

// ============================================
// SMART NICHE TAGS - Granular Sub-Niche Detection
// ============================================

// Define sub-niche categories with keyword patterns
const NICHE_DEFINITIONS = {
  // Gaming sub-niches
  'Mobile Gaming': { keywords: ['mobile', 'ios', 'android', 'phone', 'iphone', 'pixel', 'clash', 'candy', 'pokemon go', 'pubg mobile', 'free fire', 'cod mobile'], category: 'Gaming' },
  'PC Gaming': { keywords: ['pc', 'steam', 'nvidia', 'amd', 'graphics card', 'fps', 'build', 'settings', 'benchmark', 'rtx', 'gtx'], category: 'Gaming' },
  'Console Gaming': { keywords: ['ps5', 'ps4', 'playstation', 'xbox', 'switch', 'nintendo', 'controller', 'console'], category: 'Gaming' },
  'Retro Gaming': { keywords: ['retro', 'classic', 'nes', 'snes', 'n64', '90s', '80s', 'nostalgia', 'old school', 'emulator'], category: 'Gaming' },
  'Esports': { keywords: ['esports', 'tournament', 'competitive', 'pro player', 'championship', 'league', 'ranked'], category: 'Gaming' },
  'Gaming News': { keywords: ['announced', 'leaked', 'rumor', 'release date', 'trailer', 'reveal', 'gaming news'], category: 'Gaming' },
  'Minecraft': { keywords: ['minecraft', 'creeper', 'steve', 'survival', 'creative mode', 'mods', 'shaders'], category: 'Gaming' },
  'Fortnite': { keywords: ['fortnite', 'battle royale', 'victory royale', 'season', 'battle pass', 'skin'], category: 'Gaming' },
  'Roblox': { keywords: ['roblox', 'robux', 'adopt me', 'brookhaven'], category: 'Gaming' },
  
  // Tech sub-niches
  'Apple Ecosystem': { keywords: ['apple', 'iphone', 'ipad', 'mac', 'macbook', 'airpods', 'ios', 'macos', 'wwdc', 'imac'], category: 'Tech' },
  'Android': { keywords: ['android', 'samsung', 'pixel', 'oneplus', 'xiaomi', 'galaxy', 'google phone'], category: 'Tech' },
  'Budget Tech': { keywords: ['budget', 'cheap', 'affordable', 'under $', 'best value', 'bang for buck', 'worth it'], category: 'Tech' },
  'Smart Home': { keywords: ['smart home', 'alexa', 'google home', 'homekit', 'automation', 'iot', 'smart speaker', 'nest'], category: 'Tech' },
  'PC Building': { keywords: ['pc build', 'build a pc', 'custom pc', 'gaming pc', 'workstation', 'cpu', 'gpu'], category: 'Tech' },
  'Tech Reviews': { keywords: ['review', 'unboxing', 'hands on', 'first look', 'vs', 'comparison'], category: 'Tech' },
  'AI & ML': { keywords: ['ai', 'chatgpt', 'artificial intelligence', 'machine learning', 'midjourney', 'stable diffusion', 'openai', 'claude', 'llm'], category: 'Tech' },
  'Productivity Apps': { keywords: ['notion', 'obsidian', 'productivity', 'workflow', 'organization', 'todo', 'second brain'], category: 'Tech' },
  'Cameras & Photo': { keywords: ['camera', 'lens', 'photography', 'sony a7', 'canon', 'nikon', 'fuji', 'dslr', 'mirrorless'], category: 'Tech' },
  
  // Finance sub-niches
  'Investing': { keywords: ['invest', 'stocks', 'portfolio', 'etf', 'index fund', 'dividend', 's&p', 'nasdaq'], category: 'Finance' },
  'Crypto': { keywords: ['crypto', 'bitcoin', 'ethereum', 'blockchain', 'nft', 'defi', 'web3', 'altcoin'], category: 'Finance' },
  'Side Hustles': { keywords: ['side hustle', 'passive income', 'make money', 'earn', 'extra income', 'freelance'], category: 'Finance' },
  'Budgeting': { keywords: ['budget', 'saving', 'frugal', 'debt free', 'emergency fund', 'ynab'], category: 'Finance' },
  'Real Estate': { keywords: ['real estate', 'property', 'rent', 'mortgage', 'house hack', 'airbnb', 'landlord'], category: 'Finance' },
  'Credit Cards': { keywords: ['credit card', 'points', 'miles', 'travel rewards', 'cashback', 'amex', 'chase'], category: 'Finance' },
  
  // Food sub-niches
  'Quick Meals': { keywords: ['quick', 'easy', 'minute', 'fast', 'simple', 'weeknight', 'lazy'], category: 'Food' },
  'Meal Prep': { keywords: ['meal prep', 'batch cook', 'weekly prep', 'food prep', 'freezer meals'], category: 'Food' },
  'Baking': { keywords: ['bake', 'baking', 'cake', 'cookies', 'bread', 'pastry', 'dessert', 'sourdough'], category: 'Food' },
  'Healthy Eating': { keywords: ['healthy', 'clean eating', 'nutrition', 'whole food', 'low carb', 'keto', 'vegan', 'plant based'], category: 'Food' },
  'Restaurant Reviews': { keywords: ['restaurant', 'food review', 'trying', 'taste test', 'mukbang', 'eating'], category: 'Food' },
  'International Cuisine': { keywords: ['korean', 'japanese', 'indian', 'mexican', 'italian', 'thai', 'chinese', 'authentic'], category: 'Food' },
  'Budget Cooking': { keywords: ['budget', 'cheap', 'dollar', 'affordable', 'broke', 'student'], category: 'Food' },
  
  // Fitness sub-niches
  'Home Workouts': { keywords: ['home workout', 'no equipment', 'bodyweight', 'apartment friendly', 'no gym'], category: 'Fitness' },
  'Gym Training': { keywords: ['gym', 'lift', 'bench', 'squat', 'deadlift', 'barbell', 'dumbbell', 'weights'], category: 'Fitness' },
  'Running': { keywords: ['running', 'marathon', 'jogging', '5k', '10k', 'run', 'treadmill', 'cardio'], category: 'Fitness' },
  'Yoga': { keywords: ['yoga', 'stretching', 'flexibility', 'meditation', 'mindfulness', 'flow'], category: 'Fitness' },
  'Weight Loss': { keywords: ['weight loss', 'lose weight', 'fat loss', 'transformation', 'pounds', 'before after'], category: 'Fitness' },
  'Bodybuilding': { keywords: ['bodybuilding', 'muscle', 'gains', 'bulk', 'shred', 'cut', 'competition'], category: 'Fitness' },
  
  // Education sub-niches
  'Study Tips': { keywords: ['study', 'exam', 'test', 'learn', 'student', 'note taking', 'memorize'], category: 'Education' },
  'Language Learning': { keywords: ['language', 'spanish', 'french', 'japanese', 'korean', 'polyglot', 'fluent'], category: 'Education' },
  'Career Advice': { keywords: ['career', 'job', 'interview', 'resume', 'linkedin', 'salary', 'negotiate', 'promotion'], category: 'Education' },
  'Science Explainers': { keywords: ['science', 'physics', 'chemistry', 'biology', 'experiment', 'explained', 'how does'], category: 'Education' },
  'History': { keywords: ['history', 'ancient', 'war', 'civilization', 'historical', 'century'], category: 'Education' },
  'Online Courses': { keywords: ['course', 'tutorial', 'bootcamp', 'certification', 'learn online', 'masterclass'], category: 'Education' },
  
  // Entertainment sub-niches
  'Movie Reviews': { keywords: ['movie', 'film', 'review', 'reaction', 'explained', 'ending', 'recap', 'cinema'], category: 'Entertainment' },
  'TV Shows': { keywords: ['tv show', 'series', 'netflix', 'hbo', 'disney+', 'episode', 'season'], category: 'Entertainment' },
  'Celebrity News': { keywords: ['celebrity', 'drama', 'scandal', 'relationship', 'broke up', 'interview'], category: 'Entertainment' },
  'Music': { keywords: ['music', 'song', 'album', 'concert', 'artist', 'official video', 'lyrics', 'cover'], category: 'Entertainment' },
  'Podcasts': { keywords: ['podcast', 'episode', 'interview', 'conversation', 'clips'], category: 'Entertainment' },
  'Comedy': { keywords: ['funny', 'comedy', 'laugh', 'hilarious', 'joke', 'prank', 'parody'], category: 'Entertainment' },
  'Drama/Storytime': { keywords: ['storytime', 'story', 'what happened', 'drama', 'tea', 'exposed'], category: 'Entertainment' },
  
  // Lifestyle sub-niches
  'Minimalism': { keywords: ['minimalist', 'declutter', 'less is more', 'simple living', 'capsule'], category: 'Lifestyle' },
  'Productivity': { keywords: ['productive', 'routine', 'morning', 'habit', 'time management', 'schedule'], category: 'Lifestyle' },
  'Home Organization': { keywords: ['organize', 'clean', 'tidy', 'storage', 'closet', 'declutter', 'home tour'], category: 'Lifestyle' },
  'Self Improvement': { keywords: ['self improvement', 'better', 'growth', 'mindset', 'discipline', 'motivation'], category: 'Lifestyle' },
  'Day in Life': { keywords: ['day in', 'vlog', 'daily', 'routine', 'week in', 'spend the day'], category: 'Lifestyle' },
  'Moving/Relocating': { keywords: ['moving', 'apartment', 'house tour', 'new place', 'relocating', 'city'], category: 'Lifestyle' },
  
  // Beauty sub-niches
  'Makeup Tutorials': { keywords: ['makeup', 'tutorial', 'look', 'glam', 'everyday', 'natural', 'contour'], category: 'Beauty' },
  'Skincare': { keywords: ['skincare', 'routine', 'acne', 'anti aging', 'serum', 'moisturizer', 'sunscreen'], category: 'Beauty' },
  'Haircare': { keywords: ['hair', 'haircare', 'curly', 'straight', 'color', 'dye', 'cut', 'style'], category: 'Beauty' },
  'Drugstore Beauty': { keywords: ['drugstore', 'affordable', 'dupe', 'under $', 'budget beauty'], category: 'Beauty' },
  
  // DIY/Crafts sub-niches
  'Home DIY': { keywords: ['diy', 'home improvement', 'renovation', 'fix', 'repair', 'build'], category: 'DIY' },
  'Woodworking': { keywords: ['woodworking', 'wood', 'furniture', 'carpentry', 'workshop'], category: 'DIY' },
  'Art & Drawing': { keywords: ['art', 'draw', 'drawing', 'painting', 'sketch', 'illustration', 'digital art'], category: 'DIY' },
  'Crafts': { keywords: ['craft', 'handmade', 'crochet', 'knit', 'sewing', 'creative'], category: 'DIY' },
  '3D Printing': { keywords: ['3d print', '3d printer', 'stl', 'filament', 'resin'], category: 'DIY' },
  
  // Automotive sub-niches
  'Car Reviews': { keywords: ['car review', 'test drive', 'new car', 'vehicle', 'suv', 'sedan', 'truck'], category: 'Auto' },
  'Electric Vehicles': { keywords: ['ev', 'electric', 'tesla', 'rivian', 'charging', 'range', 'battery'], category: 'Auto' },
  'Car Mods': { keywords: ['mod', 'upgrade', 'custom', 'tuning', 'performance', 'exhaust'], category: 'Auto' },
  'Motorcycles': { keywords: ['motorcycle', 'bike', 'riding', 'helmet', 'harley', 'sportbike'], category: 'Auto' },
  
  // Sports sub-niches
  'Basketball': { keywords: ['basketball', 'nba', 'dunk', 'lebron', 'curry', 'hoop'], category: 'Sports' },
  'Football/Soccer': { keywords: ['football', 'soccer', 'goal', 'premier league', 'messi', 'ronaldo', 'fifa'], category: 'Sports' },
  'American Football': { keywords: ['nfl', 'touchdown', 'super bowl', 'quarterback', 'football'], category: 'Sports' },
  'Combat Sports': { keywords: ['boxing', 'mma', 'ufc', 'fight', 'knockout', 'wrestling'], category: 'Sports' },
  
  // News/Politics sub-niches
  'Breaking News': { keywords: ['breaking', 'just in', 'developing', 'urgent', 'latest', 'happening now'], category: 'News' },
  'Political Commentary': { keywords: ['politics', 'election', 'congress', 'president', 'senate', 'debate'], category: 'News' },
  'World Events': { keywords: ['world', 'global', 'international', 'country', 'crisis', 'war'], category: 'News' },
};

// Detect niches from title
function detectNiches(title) {
  const lowerTitle = title.toLowerCase();
  const detectedNiches = [];
  
  for (const [niche, config] of Object.entries(NICHE_DEFINITIONS)) {
    const matches = config.keywords.filter(kw => lowerTitle.includes(kw));
    if (matches.length > 0) {
      detectedNiches.push({
        niche,
        category: config.category,
        confidence: Math.min(100, matches.length * 40), // Higher confidence with more keyword matches
        matchedKeywords: matches
      });
    }
  }
  
  // Sort by confidence (most matches first)
  detectedNiches.sort((a, b) => b.confidence - a.confidence);
  
  // Return top 3 most confident matches
  return detectedNiches.slice(0, 3);
}

// API endpoint: Detect niches for a batch of videos
app.post('/api/niche-detect', express.json(), (req, res) => {
  try {
    const { videos } = req.body;
    
    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({ error: 'Videos array required' });
    }
    
    const results = videos.map(video => ({
      videoId: video.id,
      title: video.title,
      niches: detectNiches(video.title)
    }));
    
    // Calculate niche distribution
    const nicheCounts = {};
    const categoryDistribution = {};
    
    results.forEach(r => {
      r.niches.forEach(n => {
        nicheCounts[n.niche] = (nicheCounts[n.niche] || 0) + 1;
        categoryDistribution[n.category] = (categoryDistribution[n.category] || 0) + 1;
      });
    });
    
    // Sort niches by count
    const sortedNiches = Object.entries(nicheCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([niche, count]) => {
        const config = NICHE_DEFINITIONS[niche];
        return {
          niche,
          category: config.category,
          count,
          percentage: Math.round((count / videos.length) * 100)
        };
      });
    
    // Sort categories by count
    const sortedCategories = Object.entries(categoryDistribution)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({
        category,
        count,
        percentage: Math.round((count / videos.length) * 100)
      }));
    
    // Get unique niche list for filtering
    const availableNiches = sortedNiches.map(n => n.niche);
    
    res.json({
      videos: results,
      distribution: sortedNiches,
      categoryBreakdown: sortedCategories,
      totalVideos: videos.length,
      videosWithNiches: results.filter(r => r.niches.length > 0).length,
      topNiches: sortedNiches.slice(0, 5),
      availableNiches
    });
    
  } catch (error) {
    console.error('Niche detection error:', error);
    res.status(500).json({ error: 'Failed to detect niches' });
  }
});

// API endpoint: Get all available niches and categories
app.get('/api/niches', (req, res) => {
  const niches = Object.entries(NICHE_DEFINITIONS).map(([niche, config]) => ({
    niche,
    category: config.category,
    keywordCount: config.keywords.length
  }));
  
  const categories = [...new Set(niches.map(n => n.category))];
  
  res.json({
    niches,
    categories,
    totalNiches: niches.length,
    totalCategories: categories.length
  });
});

// ============================================
// SESSION SUMMARY API
// ============================================

// Generate session summary based on user activity
app.post('/api/session-summary', express.json(), (req, res) => {
  try {
    const { 
      sessionTitles = [], // Titles scored this session
      sessionStart,       // When session started
      featuresUsed = [],  // Features/tools used
      tabsVisited = [],   // Tabs visited
      bestScore = null,   // Best score this session
      swipeFileSaves = 0, // Titles saved to swipe file this session
      totalScoreHistory = [] // Full score history for comparison
    } = req.body;
    
    const now = Date.now();
    const sessionDuration = sessionStart ? Math.round((now - sessionStart) / 1000 / 60) : 0; // minutes
    
    // Calculate session stats
    const titlesScored = sessionTitles.length;
    const avgScore = titlesScored > 0 
      ? Math.round(sessionTitles.reduce((sum, t) => sum + (t.score || 0), 0) / titlesScored)
      : 0;
    
    // Find best title this session
    let bestTitle = null;
    if (sessionTitles.length > 0) {
      bestTitle = sessionTitles.reduce((best, t) => 
        (t.score || 0) > (best?.score || 0) ? t : best, sessionTitles[0]);
    }
    
    // Detect patterns used this session
    const patternsUsed = {};
    sessionTitles.forEach(t => {
      const title = t.title || '';
      if (/^\d+\s/i.test(title) || /\s\d+\s/i.test(title)) patternsUsed['Numbers'] = (patternsUsed['Numbers'] || 0) + 1;
      if (/\?$/.test(title)) patternsUsed['Questions'] = (patternsUsed['Questions'] || 0) + 1;
      if (/how\s*to/i.test(title)) patternsUsed['How-To'] = (patternsUsed['How-To'] || 0) + 1;
      if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) patternsUsed['Emojis'] = (patternsUsed['Emojis'] || 0) + 1;
      if (/\[|\]/i.test(title)) patternsUsed['Brackets'] = (patternsUsed['Brackets'] || 0) + 1;
      if (/why\s/i.test(title)) patternsUsed['Why'] = (patternsUsed['Why'] || 0) + 1;
      if (/secret|reveal/i.test(title)) patternsUsed['Reveal'] = (patternsUsed['Reveal'] || 0) + 1;
      if (/\bI\b.*\b(tried|tested|did)\b/i.test(title)) patternsUsed['Personal'] = (patternsUsed['Personal'] || 0) + 1;
    });
    
    // Sort patterns by usage
    const topPatterns = Object.entries(patternsUsed)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([pattern, count]) => ({ pattern, count }));
    
    // Calculate productivity metrics
    const titlesPerMinute = sessionDuration > 0 ? (titlesScored / sessionDuration).toFixed(2) : 0;
    const productivity = sessionDuration >= 5 
      ? (titlesScored >= 10 ? 'high' : titlesScored >= 5 ? 'medium' : 'low')
      : 'warming-up';
    
    // Compare to historical average
    let comparisonToHistory = null;
    if (totalScoreHistory.length >= 5 && titlesScored > 0) {
      const historicalAvg = totalScoreHistory.reduce((sum, t) => sum + (t.score || 0), 0) / totalScoreHistory.length;
      const diff = avgScore - historicalAvg;
      comparisonToHistory = {
        historicalAvg: Math.round(historicalAvg),
        diff: Math.round(diff),
        trend: diff > 5 ? 'above' : diff < -5 ? 'below' : 'matching'
      };
    }
    
    // Generate insights
    const insights = [];
    
    if (titlesScored === 0) {
      insights.push({ type: 'encourage', text: "Ready to start? Score your first title!" });
    } else if (titlesScored >= 10) {
      insights.push({ type: 'celebrate', text: `Power session! You've analyzed ${titlesScored} titles.` });
    } else if (titlesScored >= 5) {
      insights.push({ type: 'good', text: "Solid progress! Keep experimenting." });
    } else {
      insights.push({ type: 'tip', text: "Try scoring a few more titles to find your best one." });
    }
    
    if (bestScore >= 90) {
      insights.push({ type: 'celebrate', text: `🎉 You hit ${bestScore}! That's an A+ title.` });
    } else if (bestScore >= 80) {
      insights.push({ type: 'good', text: `Great work! ${bestScore} is a strong score.` });
    } else if (bestScore >= 70 && titlesScored >= 3) {
      insights.push({ type: 'tip', text: "You're close to 80+! Try adding numbers or power words." });
    }
    
    if (topPatterns.length > 0) {
      const topPattern = topPatterns[0].pattern;
      insights.push({ type: 'pattern', text: `Your go-to pattern: ${topPattern}` });
    }
    
    if (swipeFileSaves > 0) {
      insights.push({ type: 'good', text: `Saved ${swipeFileSaves} title${swipeFileSaves > 1 ? 's' : ''} for later!` });
    }
    
    if (comparisonToHistory?.trend === 'above') {
      insights.push({ type: 'celebrate', text: `Scoring ${comparisonToHistory.diff}+ points above your average!` });
    }
    
    // Generate encouragement based on performance
    let encouragement = "";
    if (titlesScored === 0) {
      encouragement = "Your next great title is waiting to be discovered. Let's go! 🚀";
    } else if (avgScore >= 85) {
      encouragement = "You're on fire today! These titles are going to crush it. 🔥";
    } else if (avgScore >= 75) {
      encouragement = "Great session! Your title instincts are sharpening. Keep it up! 💪";
    } else if (avgScore >= 65) {
      encouragement = "Good progress! Each title you score teaches you something new. 📈";
    } else {
      encouragement = "Every expert was once a beginner. Keep experimenting! 🌱";
    }
    
    // Feature usage highlights
    const featureHighlights = [];
    if (featuresUsed.includes('wizard')) featureHighlights.push('Title Wizard');
    if (featuresUsed.includes('rapidfire')) featureHighlights.push('Rapid Fire Mode');
    if (featuresUsed.includes('tournament')) featureHighlights.push('Title Tournament');
    if (featuresUsed.includes('brainstorm')) featureHighlights.push('Brainstormer');
    if (featuresUsed.includes('dna')) featureHighlights.push('DNA Extractor');
    if (featuresUsed.includes('crossniche')) featureHighlights.push('Cross-Niche Mining');
    if (featuresUsed.includes('outliers')) featureHighlights.push('Outlier Scanner');
    
    res.json({
      sessionDuration,
      titlesScored,
      avgScore,
      bestScore,
      bestTitle: bestTitle ? { title: bestTitle.title, score: bestTitle.score } : null,
      swipeFileSaves,
      topPatterns,
      productivity,
      titlesPerMinute: parseFloat(titlesPerMinute),
      comparisonToHistory,
      insights,
      encouragement,
      featureHighlights,
      tabsVisited: [...new Set(tabsVisited)],
      featuresUsed: featureHighlights.length > 0 ? featureHighlights : ['Basic Scoring']
    });
    
  } catch (error) {
    console.error('Session summary error:', error);
    res.status(500).json({ error: 'Failed to generate session summary' });
  }
});

// ============================================
// KEYWORD SPOTLIGHT TRACKER API
// ============================================

// Analyze keywords against trending videos
app.post('/api/keyword-spotlight', express.json(), (req, res) => {
  try {
    const { keywords, videos, historicalCounts } = req.body;
    
    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ error: 'Keywords array required' });
    }
    
    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({ error: 'Videos array required' });
    }
    
    const results = keywords.map(keyword => {
      const keywordLower = keyword.toLowerCase();
      
      // Find matching videos
      const matchingVideos = videos.filter(v => 
        v.title.toLowerCase().includes(keywordLower)
      );
      
      const count = matchingVideos.length;
      const percentage = videos.length > 0 ? Math.round((count / videos.length) * 100) : 0;
      
      // Calculate historical average if provided
      let trend = 'stable';
      let changePercent = 0;
      let historicalAvg = null;
      
      if (historicalCounts && historicalCounts[keyword]) {
        const history = historicalCounts[keyword];
        if (history.length >= 2) {
          // Calculate average of historical counts (excluding today)
          const avgCount = history.reduce((sum, h) => sum + h.count, 0) / history.length;
          historicalAvg = Math.round(avgCount * 10) / 10;
          
          if (avgCount > 0) {
            changePercent = Math.round(((count - avgCount) / avgCount) * 100);
            
            if (changePercent >= 50) {
              trend = 'hot';
            } else if (changePercent >= 20) {
              trend = 'rising';
            } else if (changePercent <= -20) {
              trend = 'falling';
            } else {
              trend = 'stable';
            }
          }
        }
      }
      
      // Get top 3 matching videos
      const topMatches = matchingVideos
        .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
        .slice(0, 3)
        .map(v => ({
          id: v.id,
          title: v.title,
          channelTitle: v.channelTitle,
          viewCount: v.viewCount || 0
        }));
      
      return {
        keyword,
        count,
        percentage,
        trend,
        changePercent,
        historicalAvg,
        isHot: trend === 'hot',
        isSpiking: changePercent >= 50,
        topMatches
      };
    });
    
    // Sort by count (most matches first)
    results.sort((a, b) => b.count - a.count);
    
    // Calculate summary stats
    const hotKeywords = results.filter(r => r.isHot).length;
    const totalMatches = results.reduce((sum, r) => sum + r.count, 0);
    const avgChange = results.length > 0 
      ? Math.round(results.reduce((sum, r) => sum + r.changePercent, 0) / results.length)
      : 0;
    
    res.json({
      keywords: results,
      summary: {
        totalKeywords: keywords.length,
        hotKeywords,
        totalMatches,
        avgChange,
        totalVideos: videos.length
      }
    });
    
  } catch (error) {
    console.error('Keyword spotlight error:', error);
    res.status(500).json({ error: 'Failed to analyze keywords' });
  }
});

// ============================================
// TITLE MASHUP GENERATOR API
// ============================================

// Combine elements from multiple titles into new hybrid titles
app.post('/api/title-mashup', express.json(), (req, res) => {
  try {
    const { titles } = req.body;
    
    if (!titles || !Array.isArray(titles) || titles.length < 2) {
      return res.status(400).json({ error: 'At least 2 titles required' });
    }
    
    if (titles.length > 4) {
      return res.status(400).json({ error: 'Maximum 4 titles allowed' });
    }
    
    // Analyze each title
    const analyses = titles.map(title => analyzeForMashup(title));
    
    // Extract all unique elements
    const allHooks = [...new Set(analyses.flatMap(a => a.hooks))];
    const allPowerWords = [...new Set(analyses.flatMap(a => a.powerWords))];
    const allNumbers = [...new Set(analyses.flatMap(a => a.numbers))];
    const allTopics = [...new Set(analyses.flatMap(a => a.topics))];
    const allPatterns = [...new Set(analyses.flatMap(a => a.patterns))];
    const allBrackets = [...new Set(analyses.flatMap(a => a.brackets))];
    const allEmojis = [...new Set(analyses.flatMap(a => a.emojis))];
    const allFormats = [...new Set(analyses.map(a => a.format))];
    
    // Generate mashup titles
    const mashups = generateMashups({
      titles,
      analyses,
      hooks: allHooks,
      powerWords: allPowerWords,
      numbers: allNumbers,
      topics: allTopics,
      patterns: allPatterns,
      brackets: allBrackets,
      emojis: allEmojis,
      formats: allFormats
    });
    
    // Score each mashup
    const scoredMashups = mashups.map(mashup => {
      const scored = scoreTitle(mashup.title);
      return {
        ...mashup,
        score: scored.score,
        grade: scored.grade
      };
    });
    
    // Sort by score
    scoredMashups.sort((a, b) => b.score - a.score);
    
    // Mark the best one
    if (scoredMashups.length > 0) {
      scoredMashups[0].isBest = true;
    }
    
    // Generate insights about the combination
    const insights = generateMashupInsights(analyses, scoredMashups);
    
    res.json({
      sourceTitles: titles.map((t, i) => ({
        title: t,
        ...analyses[i]
      })),
      mashups: scoredMashups,
      elements: {
        hooks: allHooks,
        powerWords: allPowerWords,
        numbers: allNumbers,
        topics: allTopics.slice(0, 10),
        patterns: allPatterns,
        emojis: allEmojis
      },
      insights,
      summary: {
        totalGenerated: scoredMashups.length,
        bestScore: scoredMashups[0]?.score || 0,
        avgScore: scoredMashups.length > 0 
          ? Math.round(scoredMashups.reduce((s, m) => s + m.score, 0) / scoredMashups.length) 
          : 0,
        elementsExtracted: allHooks.length + allPowerWords.length + allNumbers.length + allBrackets.length
      }
    });
    
  } catch (error) {
    console.error('Title mashup error:', error);
    res.status(500).json({ error: 'Failed to generate mashups' });
  }
});

function analyzeForMashup(title) {
  const titleLower = title.toLowerCase();
  
  // Extract hooks (opening patterns)
  const hooks = [];
  if (/^how\s+(to|i)\s/i.test(title)) hooks.push(title.match(/^how\s+\w+/i)?.[0] || 'How to');
  if (/^why\s/i.test(title)) hooks.push(title.match(/^why\s+\w+/i)?.[0] || 'Why');
  if (/^what\s/i.test(title)) hooks.push(title.match(/^what\s+\w+/i)?.[0] || 'What');
  if (/^i\s+(tried|tested|made|built|spent)/i.test(title)) hooks.push(title.match(/^i\s+\w+/i)?.[0] || 'I tried');
  if (/^the\s+(truth|secret|reason)/i.test(title)) hooks.push(title.match(/^the\s+\w+/i)?.[0] || 'The truth');
  if (/^stop\s/i.test(title)) hooks.push('Stop');
  if (/^don't\s/i.test(title)) hooks.push("Don't");
  if (/^\d+\s/i.test(title)) hooks.push(title.match(/^\d+/)?.[0] || '');
  if (/^this\s/i.test(title)) hooks.push(title.match(/^this\s+\w+/i)?.[0] || 'This');
  
  // Extract power words
  const powerWordList = [
    'SECRET', 'HIDDEN', 'REVEALED', 'ULTIMATE', 'SHOCKING', 'INSANE', 'PROVEN', 
    'GUARANTEED', 'EASY', 'SIMPLE', 'FREE', 'BEST', 'WORST', 'AMAZING', 'INCREDIBLE',
    'FINALLY', 'NEW', 'POWERFUL', 'ESSENTIAL', 'COMPLETE', 'PERFECT', 'INSTANT',
    'MASSIVE', 'EPIC', 'CRAZY', 'GENIUS', 'HACK', 'TRICK', 'TIP', 'MISTAKE'
  ];
  const powerWords = powerWordList.filter(w => titleLower.includes(w.toLowerCase()));
  
  // Extract numbers
  const numbers = title.match(/\d+/g) || [];
  
  // Extract emojis
  const emojis = title.match(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu) || [];
  
  // Extract brackets content
  const brackets = [];
  const bracketMatch = title.match(/[\[\(]([^\]\)]+)[\]\)]/g) || [];
  brackets.push(...bracketMatch);
  
  // Extract topics (main nouns/subjects)
  const stopWords = new Set(['the', 'a', 'an', 'to', 'in', 'on', 'at', 'for', 'of', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'i', 'you', 'how', 'why', 'what', 'this', 'that', 'my', 'your']);
  const words = title.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => 
    w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w)
  );
  const topics = [...new Set(words)].slice(0, 5);
  
  // Detect format
  let format = 'statement';
  if (/\?$/.test(title.trim())) format = 'question';
  if (/^how\s+to/i.test(title)) format = 'how-to';
  if (/^\d+\s/.test(title)) format = 'listicle';
  if (/^i\s+(tried|tested|made)/i.test(title)) format = 'personal';
  if (/vs\.?|versus/i.test(title)) format = 'comparison';
  if (/^why\s/i.test(title)) format = 'why';
  
  // Detect patterns
  const patterns = [];
  if (/\d+/.test(title)) patterns.push('number');
  if (/\?$/.test(title.trim())) patterns.push('question');
  if (emojis.length > 0) patterns.push('emoji');
  if (/[\[\(]/.test(title)) patterns.push('brackets');
  if (/[A-Z]{3,}/.test(title)) patterns.push('caps');
  if (/:/.test(title)) patterns.push('colon');
  if (/20\d{2}/.test(title)) patterns.push('year');
  
  return {
    hooks,
    powerWords,
    numbers,
    emojis,
    brackets,
    topics,
    format,
    patterns,
    length: title.length
  };
}

function generateMashups({ titles, analyses, hooks, powerWords, numbers, topics, brackets, emojis, formats }) {
  const mashups = [];
  
  // Get the most interesting elements
  const primaryTopic = topics[0] || 'this';
  const secondaryTopic = topics[1] || topics[0] || 'it';
  const bestNumber = numbers.find(n => parseInt(n) >= 3 && parseInt(n) <= 10) || numbers[0] || '7';
  const bestPowerWord = powerWords[0] || '';
  const bestBracket = brackets[0] || '';
  const bestEmoji = emojis[0] || '';
  
  // Strategy 1: Combine hook from one + topic from another
  if (hooks.length > 0) {
    const hook = hooks[0];
    mashups.push({
      title: `${hook} ${primaryTopic} ${bestPowerWord ? `(${bestPowerWord})` : ''}`.trim(),
      strategy: 'Hook + Topic Fusion',
      elements: [`Hook: "${hook}"`, `Topic: "${primaryTopic}"`, bestPowerWord ? `Power: "${bestPowerWord}"` : ''].filter(Boolean),
      reasoning: 'Combines the opening hook from one title with the core topic from another'
    });
  }
  
  // Strategy 2: Number + Power word + Topic
  if (numbers.length > 0 || powerWords.length > 0) {
    const title = `${bestNumber} ${bestPowerWord || 'Amazing'} ${primaryTopic} Tips That Actually Work`;
    mashups.push({
      title,
      strategy: 'Number Listicle Remix',
      elements: [`Number: ${bestNumber}`, bestPowerWord ? `Power: "${bestPowerWord}"` : '', `Topic: "${primaryTopic}"`].filter(Boolean),
      reasoning: 'Creates a listicle format combining numbers and power words from sources'
    });
  }
  
  // Strategy 3: Question format with combined elements
  mashups.push({
    title: `Why ${primaryTopic} ${bestPowerWord ? `Is ${bestPowerWord}` : 'Changes Everything'}?`,
    strategy: 'Question Hook Remix',
    elements: [`Topic: "${primaryTopic}"`, bestPowerWord ? `Power: "${bestPowerWord}"` : ''].filter(Boolean),
    reasoning: 'Transforms elements into an engaging question format'
  });
  
  // Strategy 4: Personal story format
  mashups.push({
    title: `I Tried ${primaryTopic} For ${bestNumber || '30'} Days — Here's What Happened`,
    strategy: 'Personal Challenge Fusion',
    elements: [`Topic: "${primaryTopic}"`, `Timeframe: ${bestNumber || '30'} days`],
    reasoning: 'Combines topic with personal experiment format for authenticity'
  });
  
  // Strategy 5: Comparison/Contrast mashup
  if (topics.length >= 2) {
    mashups.push({
      title: `${topics[0]} vs ${topics[1]}: Which Is Actually Better?`,
      strategy: 'Topic Comparison',
      elements: [`Topic A: "${topics[0]}"`, `Topic B: "${topics[1]}"`],
      reasoning: 'Creates comparison content from two different topics found in source titles'
    });
  }
  
  // Strategy 6: Secret/Revelation format
  mashups.push({
    title: `The ${bestPowerWord || 'Hidden'} Truth About ${primaryTopic} Nobody Tells You`,
    strategy: 'Secret Revelation',
    elements: [bestPowerWord ? `Power: "${bestPowerWord}"` : 'Hidden', `Topic: "${primaryTopic}"`],
    reasoning: 'Creates curiosity by revealing "hidden" information about the topic'
  });
  
  // Strategy 7: Warning/Negative hook
  mashups.push({
    title: `Stop Making This ${primaryTopic} Mistake (${bestNumber || 'Most'} People Do)`,
    strategy: 'Warning Hook',
    elements: [`Topic: "${primaryTopic}"`, bestNumber ? `Number: ${bestNumber}` : 'Most'],
    reasoning: 'Creates urgency with a warning format, combining topic with fear of missing out'
  });
  
  // Strategy 8: Ultimate guide format
  if (bestBracket || brackets.length > 0) {
    mashups.push({
      title: `The Complete ${primaryTopic} Guide ${bestBracket || `[${new Date().getFullYear()}]`}`,
      strategy: 'Comprehensive Guide',
      elements: [`Topic: "${primaryTopic}"`, `Bracket: ${bestBracket || 'Year tag'}`],
      reasoning: 'Combines topic with bracket formatting for a comprehensive guide feel'
    });
  }
  
  // Strategy 9: Emoji enhanced version
  if (emojis.length > 0) {
    mashups.push({
      title: `${bestEmoji} ${bestNumber || '5'} ${primaryTopic} ${bestPowerWord || 'Secrets'} You Need to Know ${bestEmoji}`,
      strategy: 'Emoji Enhanced',
      elements: [`Emoji: ${bestEmoji}`, bestNumber ? `Number: ${bestNumber}` : '', `Topic: "${primaryTopic}"`].filter(Boolean),
      reasoning: 'Adds visual appeal with emojis from source titles'
    });
  }
  
  // Strategy 10: How-to transformation
  mashups.push({
    title: `How to Master ${primaryTopic} in ${bestNumber || '7'} ${bestPowerWord || 'Simple'} Steps`,
    strategy: 'Tutorial Transformation',
    elements: [`Topic: "${primaryTopic}"`, bestNumber ? `Number: ${bestNumber}` : '7', bestPowerWord ? `Power: "${bestPowerWord}"` : 'Simple'],
    reasoning: 'Transforms combined elements into actionable tutorial format'
  });
  
  // Clean up and deduplicate
  const cleanedMashups = mashups
    .map(m => ({
      ...m,
      title: m.title
        .replace(/\s+/g, ' ')
        .replace(/\s*\(\s*\)/g, '')
        .replace(/\s*\[\s*\]/g, '')
        .trim()
    }))
    .filter(m => m.title.length >= 20 && m.title.length <= 80)
    .filter((m, i, arr) => arr.findIndex(x => x.title.toLowerCase() === m.title.toLowerCase()) === i);
  
  return cleanedMashups;
}

function generateMashupInsights(analyses, mashups) {
  const insights = [];
  
  // Check what elements were most valuable
  const totalHooks = analyses.reduce((s, a) => s + a.hooks.length, 0);
  const totalPowerWords = analyses.reduce((s, a) => s + a.powerWords.length, 0);
  const totalNumbers = analyses.reduce((s, a) => s + a.numbers.length, 0);
  
  if (totalHooks > 0) {
    insights.push({
      type: 'hooks',
      icon: '🎣',
      text: `Found ${totalHooks} strong opening hooks across your titles — great for grabbing attention`
    });
  }
  
  if (totalPowerWords > 0) {
    insights.push({
      type: 'power',
      icon: '⚡',
      text: `Extracted ${totalPowerWords} power words that trigger emotional responses`
    });
  }
  
  if (totalNumbers > 0) {
    insights.push({
      type: 'numbers',
      icon: '🔢',
      text: `Numbers from your titles (${analyses.flatMap(a => a.numbers).join(', ')}) add specificity and credibility`
    });
  }
  
  // Best mashup insight
  if (mashups.length > 0 && mashups[0].score >= 75) {
    insights.push({
      type: 'best',
      icon: '🏆',
      text: `Top mashup scores ${mashups[0].score} — combines the best elements from your sources`
    });
  }
  
  // Format variety insight
  const formats = [...new Set(analyses.map(a => a.format))];
  if (formats.length > 1) {
    insights.push({
      type: 'variety',
      icon: '🎨',
      text: `Your titles span ${formats.length} different formats (${formats.join(', ')}) — mashups explore new combinations`
    });
  }
  
  return insights;
}

// ============================================
// TITLE GOAL OPTIMIZER 🎯
// ============================================
// Optimize titles for specific YouTube metrics: Views, Watch Time, Comments, Subscribers, Shares

app.post('/api/goal-optimizer', express.json(), (req, res) => {
  const { title } = req.body;
  
  if (!title || title.trim().length < 5) {
    return res.status(400).json({ error: 'Title too short' });
  }
  
  const cleanTitle = title.trim();
  const words = cleanTitle.split(/\s+/);
  const lowerTitle = cleanTitle.toLowerCase();
  
  // ========== DETECTION HELPERS ==========
  const hasNumber = /\d+/.test(cleanTitle);
  const hasQuestion = /\?/.test(cleanTitle) || /^(why|what|how|when|where|who|which|is|are|can|will|should|do|does|did)\b/i.test(cleanTitle);
  const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle);
  const hasBrackets = /[\[\(\{].*[\]\)\}]/.test(cleanTitle);
  const hasColons = /:/.test(cleanTitle);
  const hasCaps = /[A-Z]{2,}/.test(cleanTitle);
  const hasYear = /20\d{2}/.test(cleanTitle);
  
  // Emotional/power words
  const powerWords = ['secret', 'truth', 'shocking', 'insane', 'crazy', 'amazing', 'incredible', 'unbelievable', 'ultimate', 'best', 'worst', 'free', 'new', 'easy', 'fast', 'simple', 'proven', 'guaranteed', 'revealed', 'hidden', 'exclusive', 'urgent', 'limited', 'now', 'finally', 'must', 'need', 'never', 'always', 'stop', 'mistake', 'warning', 'danger', 'life-changing', 'game-changer', 'revolutionary', 'breakthrough'];
  const hasPowerWord = powerWords.some(w => lowerTitle.includes(w));
  const powerWordCount = powerWords.filter(w => lowerTitle.includes(w)).length;
  
  // Curiosity words
  const curiosityWords = ['why', 'how', 'what', 'secret', 'truth', 'revealed', 'hidden', 'unknown', 'mystery', 'discover', 'found', 'learn', 'behind', 'inside', 'real', 'actually', 'surprisingly', 'unexpected'];
  const hasCuriosity = curiosityWords.some(w => lowerTitle.includes(w));
  
  // Urgency/FOMO words
  const urgencyWords = ['now', 'today', 'immediately', 'urgent', 'limited', 'last chance', 'before', 'don\'t miss', 'hurry', 'fast', 'quick', 'soon', 'ending', 'only', 'exclusive'];
  const hasUrgency = urgencyWords.some(w => lowerTitle.includes(w));
  
  // Controversial/opinion words
  const controversyWords = ['wrong', 'mistake', 'lie', 'truth', 'actually', 'myth', 'overrated', 'underrated', 'unpopular', 'honest', 'real', 'vs', 'better', 'worse', 'stop', 'never', 'always', 'hate', 'love', 'controversial', 'debate'];
  const hasControversy = controversyWords.some(w => lowerTitle.includes(w));
  
  // Call to action
  const ctaWords = ['watch', 'see', 'check', 'try', 'do', 'make', 'learn', 'discover', 'find', 'get'];
  const hasCTA = ctaWords.some(w => lowerTitle.includes(w));
  
  // Series/expertise signals
  const seriesPatterns = /part\s*\d|ep\.?\s*\d|episode\s*\d|series|\#\d|day\s*\d|week\s*\d|vol\.?\s*\d/i.test(cleanTitle);
  const expertiseWords = ['guide', 'tutorial', 'masterclass', 'complete', 'ultimate', 'pro', 'expert', 'advanced', 'beginner', 'course', 'class', 'lesson', 'how to', 'learn'];
  const hasExpertise = expertiseWords.some(w => lowerTitle.includes(w));
  
  // Emotional impact
  const emotionalWords = ['crying', 'emotional', 'tears', 'heartbreaking', 'heartwarming', 'inspiring', 'motivating', 'touching', 'beautiful', 'amazing', 'incredible', 'unbelievable', 'shocked', 'stunned', 'mind-blowing', 'hilarious', 'funny', 'laughing', 'scary', 'terrifying', 'satisfying'];
  const hasEmotional = emotionalWords.some(w => lowerTitle.includes(w));
  
  // Quotable/shareable
  const isQuotable = cleanTitle.length <= 60 && (hasEmotional || hasPowerWord);
  const hasStatistic = /\d+%|\d+ (out of|in|per|every)/.test(cleanTitle);
  
  // Accurate expectations (anti-clickbait)
  const clickbaitSignals = ['you won\'t believe', 'shocking', 'insane', 'gone wrong', 'exposed', 'destroyed'];
  const hasClickbait = clickbaitSignals.some(w => lowerTitle.includes(w));
  const hasSpecificPromise = hasNumber && (lowerTitle.includes('how') || lowerTitle.includes('tip') || lowerTitle.includes('step') || lowerTitle.includes('way'));
  
  // ========== GOAL SCORING ==========
  
  // Goal 1: MAXIMIZE VIEWS
  let viewsScore = 40; // Base
  const viewsFactors = [];
  const viewsGaps = [];
  
  if (hasCuriosity) { viewsScore += 15; viewsFactors.push({ text: 'Curiosity hook present', impact: '+15' }); }
  else { viewsGaps.push({ text: 'Add curiosity elements (why, how, secret, revealed)', impact: '+15' }); }
  
  if (hasPowerWord) { viewsScore += 10 + Math.min(powerWordCount * 3, 6); viewsFactors.push({ text: `Power words detected (${powerWordCount})`, impact: `+${10 + Math.min(powerWordCount * 3, 6)}` }); }
  else { viewsGaps.push({ text: 'Add power words (amazing, secret, shocking, etc.)', impact: '+10' }); }
  
  if (hasEmoji) { viewsScore += 5; viewsFactors.push({ text: 'Emoji adds visual appeal', impact: '+5' }); }
  else { viewsGaps.push({ text: 'Consider adding an emoji for scroll-stopping appeal', impact: '+5' }); }
  
  if (hasNumber) { viewsScore += 8; viewsFactors.push({ text: 'Numbers add specificity', impact: '+8' }); }
  else { viewsGaps.push({ text: 'Add specific numbers (7 tips, 24 hours, 100K)', impact: '+8' }); }
  
  if (hasUrgency) { viewsScore += 8; viewsFactors.push({ text: 'Urgency/FOMO detected', impact: '+8' }); }
  else { viewsGaps.push({ text: 'Add urgency (now, today, don\'t miss)', impact: '+8' }); }
  
  if (cleanTitle.length >= 40 && cleanTitle.length <= 60) { viewsScore += 5; viewsFactors.push({ text: 'Optimal length for views', impact: '+5' }); }
  else if (cleanTitle.length < 40) { viewsGaps.push({ text: 'Slightly longer titles often get more clicks', impact: '+5' }); }
  
  if (hasClickbait) { viewsScore += 5; viewsFactors.push({ text: 'Sensational element present', impact: '+5' }); }
  
  viewsScore = Math.min(100, Math.max(0, viewsScore));
  
  // Goal 2: MAXIMIZE WATCH TIME
  let watchTimeScore = 50; // Base - starts higher since less optimization needed
  const watchTimeFactors = [];
  const watchTimeGaps = [];
  
  if (hasSpecificPromise) { watchTimeScore += 15; watchTimeFactors.push({ text: 'Clear, specific value promise', impact: '+15' }); }
  else { watchTimeGaps.push({ text: 'Make a specific promise (5 steps, 3 tips) so viewers know what to expect', impact: '+15' }); }
  
  if (!hasClickbait) { watchTimeScore += 10; watchTimeFactors.push({ text: 'No clickbait signals (reduces early drop-off)', impact: '+10' }); }
  else { watchTimeGaps.push({ text: 'Remove clickbait phrases — they cause viewer disappointment and early exits', impact: '+10' }); }
  
  if (hasExpertise) { watchTimeScore += 8; watchTimeFactors.push({ text: 'Educational/guide format sets clear expectations', impact: '+8' }); }
  else { watchTimeGaps.push({ text: 'Consider framing as guide/tutorial for clearer expectations', impact: '+8' }); }
  
  if (hasBrackets && hasYear) { watchTimeScore += 5; watchTimeFactors.push({ text: 'Year tag signals fresh, relevant content', impact: '+5' }); }
  else if (!hasYear) { watchTimeGaps.push({ text: 'Add [2026] to signal current, up-to-date content', impact: '+5' }); }
  
  if (cleanTitle.length <= 55) { watchTimeScore += 5; watchTimeFactors.push({ text: 'Concise title — no false promises from truncation', impact: '+5' }); }
  else { watchTimeGaps.push({ text: 'Shorten title to avoid truncation hiding key promises', impact: '+5' }); }
  
  if (!hasCaps || hasCaps && cleanTitle.match(/[A-Z]{2,}/g)?.length <= 1) { watchTimeScore += 5; watchTimeFactors.push({ text: 'Professional tone (not over-hyped)', impact: '+5' }); }
  else { watchTimeGaps.push({ text: 'Reduce ALL CAPS — can signal low-quality content', impact: '+5' }); }
  
  watchTimeScore = Math.min(100, Math.max(0, watchTimeScore));
  
  // Goal 3: MAXIMIZE COMMENTS
  let commentsScore = 35; // Base - harder to achieve
  const commentsFactors = [];
  const commentsGaps = [];
  
  if (hasQuestion) { commentsScore += 18; commentsFactors.push({ text: 'Question format invites responses', impact: '+18' }); }
  else { commentsGaps.push({ text: 'Use a question format to invite viewer opinions', impact: '+18' }); }
  
  if (hasControversy) { commentsScore += 15; commentsFactors.push({ text: 'Controversial/opinion element drives debate', impact: '+15' }); }
  else { commentsGaps.push({ text: 'Add opinion words (best, worst, overrated, underrated)', impact: '+15' }); }
  
  if (/vs\.?|versus|or|better/i.test(lowerTitle)) { commentsScore += 12; commentsFactors.push({ text: 'Comparison format creates "team" mentality', impact: '+12' }); }
  else { commentsGaps.push({ text: 'Try "X vs Y" or "X or Y?" to spark debate', impact: '+12' }); }
  
  if (/rank|tier|top|best|worst|rating|review/i.test(lowerTitle)) { commentsScore += 10; commentsFactors.push({ text: 'Ranking/rating invites agreement/disagreement', impact: '+10' }); }
  else { commentsGaps.push({ text: 'Rankings and ratings always generate "I disagree" comments', impact: '+10' }); }
  
  if (/you|your/i.test(lowerTitle)) { commentsScore += 5; commentsFactors.push({ text: 'Direct address engages viewer personally', impact: '+5' }); }
  else { commentsGaps.push({ text: 'Address viewer directly ("you", "your") for engagement', impact: '+5' }); }
  
  if (hasCTA) { commentsScore += 5; commentsFactors.push({ text: 'Call-to-action prompts engagement', impact: '+5' }); }
  
  commentsScore = Math.min(100, Math.max(0, commentsScore));
  
  // Goal 4: MAXIMIZE SUBSCRIBERS
  let subscribersScore = 40; // Base
  const subscribersFactors = [];
  const subscribersGaps = [];
  
  if (seriesPatterns) { subscribersScore += 20; subscribersFactors.push({ text: 'Series format encourages subscription for continuity', impact: '+20' }); }
  else { subscribersGaps.push({ text: 'Add "Part X" or series numbering to hint at more content', impact: '+20' }); }
  
  if (hasExpertise) { subscribersScore += 15; subscribersFactors.push({ text: 'Expertise signals build authority', impact: '+15' }); }
  else { subscribersGaps.push({ text: 'Position as guide/tutorial/masterclass to show expertise', impact: '+15' }); }
  
  if (/complete|ultimate|everything|all you need|full|comprehensive/i.test(lowerTitle)) { subscribersScore += 10; subscribersFactors.push({ text: 'Comprehensive framing shows channel value', impact: '+10' }); }
  else { subscribersGaps.push({ text: 'Use "Complete" or "Ultimate" to show channel depth', impact: '+10' }); }
  
  if (hasYear) { subscribersScore += 5; subscribersFactors.push({ text: 'Year tag suggests regularly updated content', impact: '+5' }); }
  else { subscribersGaps.push({ text: 'Add year to hint at regular content updates', impact: '+5' }); }
  
  if (/beginner|start|first|intro|basics|101|fundamental/i.test(lowerTitle)) { subscribersScore += 10; subscribersFactors.push({ text: 'Beginner content attracts new subscribers', impact: '+10' }); }
  else if (/advanced|pro|expert|master/i.test(lowerTitle)) { subscribersScore += 8; subscribersFactors.push({ text: 'Advanced content retains dedicated subscribers', impact: '+8' }); }
  
  subscribersScore = Math.min(100, Math.max(0, subscribersScore));
  
  // Goal 5: MAXIMIZE SHARES
  let sharesScore = 35; // Base - hardest to achieve
  const sharesFactors = [];
  const sharesGaps = [];
  
  if (hasEmotional) { sharesScore += 20; sharesFactors.push({ text: 'Emotional trigger encourages sharing', impact: '+20' }); }
  else { sharesGaps.push({ text: 'Add emotional words (amazing, inspiring, hilarious, shocking)', impact: '+20' }); }
  
  if (isQuotable) { sharesScore += 12; sharesFactors.push({ text: 'Quotable length and phrasing', impact: '+12' }); }
  else if (cleanTitle.length > 60) { sharesGaps.push({ text: 'Shorten for easier sharing on social media', impact: '+12' }); }
  
  if (hasStatistic) { sharesScore += 15; sharesFactors.push({ text: 'Statistics are highly shareable facts', impact: '+15' }); }
  else { sharesGaps.push({ text: 'Add a surprising statistic (70% of people...)', impact: '+15' }); }
  
  if (/everyone|nobody|people|we|us|they/i.test(lowerTitle)) { sharesScore += 8; sharesFactors.push({ text: 'Broad appeal language for wider sharing', impact: '+8' }); }
  else { sharesGaps.push({ text: 'Use inclusive language (everyone, people) for broader appeal', impact: '+8' }); }
  
  if (hasPowerWord) { sharesScore += 8; sharesFactors.push({ text: 'Power words make content sound share-worthy', impact: '+8' }); }
  
  if (cleanTitle.length <= 50) { sharesScore += 5; sharesFactors.push({ text: 'Short enough for Twitter/SMS sharing', impact: '+5' }); }
  else { sharesGaps.push({ text: 'Under 50 chars works best for Twitter sharing', impact: '+5' }); }
  
  sharesScore = Math.min(100, Math.max(0, sharesScore));
  
  // ========== GENERATE VARIATIONS ==========
  const variations = {
    views: [],
    watchTime: [],
    comments: [],
    subscribers: [],
    shares: []
  };
  
  // Extract topic from title (smarter extraction)
  const stopWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'and', 'or', 'but', 'not', 'so', 'if', 'when', 'how', 'what', 'why', 'where', 'who', 'which', 'tips', 'ways', 'things', 'reasons', 'hacks', 'tricks', 'secrets', 'ideas', 'steps', 'methods'];
  const excludeWords = [...powerWords, ...emotionalWords, 'amazing', 'incredible', 'shocking', 'insane', 'crazy', 'ultimate', 'best', 'worst'];
  const topicWords = words.filter(w => {
    const lower = w.toLowerCase().replace(/[^a-z]/g, '');
    return !stopWords.includes(lower) && !excludeWords.includes(lower) && lower.length > 2 && !/^\d+$/.test(w);
  });
  const topic = topicWords.slice(0, 4).join(' ') || cleanTitle.split(' ').slice(0, 3).join(' ') || 'this topic';
  
  // Views variations
  variations.views = [
    { title: `The SHOCKING Truth About ${topic} Nobody Tells You`, pattern: 'Curiosity + Power Words' },
    { title: `${topic}: Why Everyone Is Doing It Wrong`, pattern: 'Controversy Hook' },
    { title: `I Can't Believe What Happened With ${topic}! 🤯`, pattern: 'Emotional + Emoji' }
  ];
  
  // Watch Time variations  
  variations.watchTime = [
    { title: `${topic} Complete Guide: Everything You Need to Know [2026]`, pattern: 'Clear Value + Year' },
    { title: `How to Master ${topic} in 5 Simple Steps`, pattern: 'Specific Promise' },
    { title: `${topic} Tutorial for Beginners (Step-by-Step)`, pattern: 'Educational Format' }
  ];
  
  // Comments variations
  variations.comments = [
    { title: `Is ${topic} Overrated? (Honest Opinion)`, pattern: 'Opinion Question' },
    { title: `${topic} vs [Alternative]: Which Is Actually Better?`, pattern: 'Comparison Debate' },
    { title: `Ranking All ${topic} Types - Do You Agree?`, pattern: 'Ranking + Engagement' }
  ];
  
  // Subscribers variations
  variations.subscribers = [
    { title: `${topic} Series Part 1: The Fundamentals`, pattern: 'Series Format' },
    { title: `The Ultimate ${topic} Masterclass (Beginner to Pro)`, pattern: 'Expertise Signal' },
    { title: `Everything About ${topic} Explained (2026 Guide)`, pattern: 'Comprehensive + Year' }
  ];
  
  // Shares variations
  variations.shares = [
    { title: `This ${topic} Fact Will Blow Your Mind 🤯`, pattern: 'Emotional + Surprise' },
    { title: `Why 90% of People Get ${topic} Wrong`, pattern: 'Statistic Hook' },
    { title: `The Most Amazing ${topic} Story You'll Ever Hear`, pattern: 'Superlative + Emotion' }
  ];
  
  // ========== FIND BEST & WORST GOALS ==========
  const goals = [
    { id: 'views', name: 'Maximize Views', icon: '👁️', score: viewsScore, color: '#ff6b6b' },
    { id: 'watchTime', name: 'Watch Time', icon: '⏱️', score: watchTimeScore, color: '#4ecdc4' },
    { id: 'comments', name: 'Comments', icon: '💬', score: commentsScore, color: '#45b7d1' },
    { id: 'subscribers', name: 'Subscribers', icon: '🔔', score: subscribersScore, color: '#96ceb4' },
    { id: 'shares', name: 'Shares', icon: '🔗', score: sharesScore, color: '#dda0dd' }
  ];
  
  const sortedGoals = [...goals].sort((a, b) => b.score - a.score);
  const bestGoal = sortedGoals[0];
  const worstGoal = sortedGoals[sortedGoals.length - 1];
  
  // Sweet spot calculation (good at multiple things)
  const highScoreCount = goals.filter(g => g.score >= 70).length;
  const sweetSpot = highScoreCount >= 3;
  const avgScore = Math.round(goals.reduce((s, g) => s + g.score, 0) / goals.length);
  
  // ========== RESPONSE ==========
  res.json({
    title: cleanTitle,
    goals,
    bestGoal,
    worstGoal,
    sweetSpot,
    avgScore,
    analysis: {
      views: { score: viewsScore, factors: viewsFactors, gaps: viewsGaps },
      watchTime: { score: watchTimeScore, factors: watchTimeFactors, gaps: watchTimeGaps },
      comments: { score: commentsScore, factors: commentsFactors, gaps: commentsGaps },
      subscribers: { score: subscribersScore, factors: subscribersFactors, gaps: subscribersGaps },
      shares: { score: sharesScore, factors: sharesFactors, gaps: sharesGaps }
    },
    variations,
    insights: [
      highScoreCount >= 3 ? { type: 'success', icon: '🎯', text: `Sweet spot! This title scores well across ${highScoreCount} goals` } : null,
      bestGoal.score >= 80 ? { type: 'highlight', icon: bestGoal.icon, text: `Strongest for ${bestGoal.name} (${bestGoal.score}/100)` } : null,
      worstGoal.score < 50 ? { type: 'opportunity', icon: worstGoal.icon, text: `Biggest opportunity: ${worstGoal.name} (${worstGoal.score}/100)` } : null,
      avgScore >= 60 ? { type: 'balanced', icon: '⚖️', text: `Well-balanced title with ${avgScore} average across all goals` } : null
    ].filter(Boolean)
  });
});

// ========================================
// MARKET DIGEST - Weekly YouTube Title Trends Summary
// ========================================
app.post('/api/market-digest', express.json(), (req, res) => {
  try {
    const { 
      patternHistory = {},
      recentTrending = [],
      outlierData = [],
      competitorActivity = [],
      archivedDates = []
    } = req.body;
    
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    // ========== PATTERN EVOLUTION ==========
    const patternEvolution = [];
    const patterns = ['emoji', 'numbers', 'questions', 'caps', 'brackets', 'howTo', 'listicle', 'colons'];
    const patternLabels = {
      emoji: '😀 Emojis',
      numbers: '🔢 Numbers', 
      questions: '❓ Questions',
      caps: '🔠 ALL CAPS',
      brackets: '[ ] Brackets',
      howTo: '📚 How-To',
      listicle: '📋 Listicles',
      colons: '➡️ Colons'
    };
    
    // Get this week's pattern data vs last week
    const sortedDates = Object.keys(patternHistory).sort().reverse();
    const thisWeekData = sortedDates.length > 0 ? patternHistory[sortedDates[0]] : null;
    const lastWeekData = sortedDates.length > 6 ? patternHistory[sortedDates[6]] : null;
    
    if (thisWeekData) {
      patterns.forEach(p => {
        const current = thisWeekData[p] || 0;
        const previous = lastWeekData ? (lastWeekData[p] || 0) : current;
        const change = previous > 0 ? Math.round((current - previous) / previous * 100) : 0;
        
        let trend = 'stable';
        if (change >= 15) trend = 'rising';
        else if (change <= -15) trend = 'falling';
        
        patternEvolution.push({
          pattern: p,
          label: patternLabels[p],
          current: Math.round(current),
          previous: Math.round(previous),
          change,
          trend
        });
      });
    }
    
    // Sort by change magnitude
    const risingPatterns = patternEvolution.filter(p => p.trend === 'rising').sort((a, b) => b.change - a.change);
    const fallingPatterns = patternEvolution.filter(p => p.trend === 'falling').sort((a, b) => a.change - b.change);
    
    // ========== TOP PERFORMERS ==========
    const topPerformers = [];
    
    // Sort by views and get top 5
    const sortedByViews = [...recentTrending].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    sortedByViews.slice(0, 5).forEach((v, i) => {
      topPerformers.push({
        rank: i + 1,
        title: v.title,
        channel: v.channelTitle,
        views: v.viewCount || 0,
        videoId: v.id
      });
    });
    
    // ========== OUTLIER HIGHLIGHTS ==========
    const outlierHighlights = [];
    
    // Get top outliers (3x+ channel average)
    const significantOutliers = outlierData
      .filter(o => o.multiplier >= 3)
      .sort((a, b) => b.multiplier - a.multiplier)
      .slice(0, 5);
    
    significantOutliers.forEach(o => {
      outlierHighlights.push({
        title: o.title,
        channel: o.channelTitle,
        multiplier: o.multiplier,
        tier: o.tier,
        videoId: o.videoId
      });
    });
    
    // ========== COMPETITOR SUMMARY ==========
    const competitorSummary = {
      totalNewVideos: competitorActivity.length,
      channels: [],
      bestPerformer: null
    };
    
    // Group by channel
    const byChannel = {};
    competitorActivity.forEach(v => {
      if (!byChannel[v.channelTitle]) {
        byChannel[v.channelTitle] = { name: v.channelTitle, videos: [] };
      }
      byChannel[v.channelTitle].videos.push(v);
    });
    
    Object.values(byChannel).forEach(ch => {
      competitorSummary.channels.push({
        name: ch.name,
        videoCount: ch.videos.length,
        topVideo: ch.videos.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))[0]
      });
    });
    
    // Best performing competitor video
    if (competitorActivity.length > 0) {
      const best = competitorActivity.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))[0];
      competitorSummary.bestPerformer = {
        title: best.title,
        channel: best.channelTitle,
        views: best.viewCount || 0,
        videoId: best.videoId || best.id
      };
    }
    
    // ========== KEY INSIGHTS ==========
    const insights = [];
    
    // Pattern insights
    if (risingPatterns.length > 0) {
      insights.push({
        type: 'rising',
        icon: '📈',
        text: `${risingPatterns[0].label} is surging (+${risingPatterns[0].change}% this week) — consider using it more!`
      });
    }
    
    if (fallingPatterns.length > 0) {
      insights.push({
        type: 'falling',
        icon: '📉',
        text: `${fallingPatterns[0].label} is cooling off (${fallingPatterns[0].change}%) — might be getting oversaturated`
      });
    }
    
    // Outlier insight
    if (outlierHighlights.length > 0) {
      const topOutlier = outlierHighlights[0];
      insights.push({
        type: 'outlier',
        icon: '🚀',
        text: `"${topOutlier.title.slice(0, 40)}..." got ${topOutlier.multiplier.toFixed(1)}x its channel's average — study this title!`
      });
    }
    
    // Competitor insight
    if (competitorSummary.totalNewVideos > 0) {
      insights.push({
        type: 'competitor',
        icon: '👀',
        text: `Your tracked competitors posted ${competitorSummary.totalNewVideos} new video${competitorSummary.totalNewVideos > 1 ? 's' : ''} this week`
      });
    }
    
    // Archive insight
    if (archivedDates.length > 0) {
      insights.push({
        type: 'archive',
        icon: '📚',
        text: `You have ${archivedDates.length} days of trending data archived for historical analysis`
      });
    }
    
    // ========== RECOMMENDATIONS ==========
    const recommendations = [];
    
    if (risingPatterns.length > 0) {
      recommendations.push({
        icon: '🎯',
        text: `Ride the wave: Try incorporating ${risingPatterns[0].label.split(' ')[1]} into your next titles`,
        priority: 'high'
      });
    }
    
    if (outlierHighlights.length > 0) {
      recommendations.push({
        icon: '🔍',
        text: `Study the ${outlierHighlights.length} outlier title${outlierHighlights.length > 1 ? 's' : ''} — they cracked the code`,
        priority: 'high'
      });
    }
    
    if (fallingPatterns.length > 0) {
      recommendations.push({
        icon: '⚠️',
        text: `Be cautious with ${fallingPatterns[0].label.split(' ')[1]} — viewers may be experiencing fatigue`,
        priority: 'medium'
      });
    }
    
    recommendations.push({
      icon: '💡',
      text: 'Keep scoring titles daily to track your own patterns against market trends',
      priority: 'low'
    });
    
    // ========== SUMMARY STATS ==========
    const summary = {
      trendingAnalyzed: recentTrending.length,
      outliersFound: outlierHighlights.length,
      risingPatterns: risingPatterns.length,
      fallingPatterns: fallingPatterns.length,
      competitorVideos: competitorSummary.totalNewVideos,
      weekOf: now.toISOString().split('T')[0]
    };
    
    res.json({
      summary,
      patternEvolution,
      risingPatterns,
      fallingPatterns,
      topPerformers,
      outlierHighlights,
      competitorSummary,
      insights,
      recommendations
    });
    
  } catch (err) {
    console.error('Market digest error:', err);
    res.status(500).json({ error: 'Failed to generate market digest' });
  }
});

// ========================================
// NICHE SCORE BENCHMARKS API
// ========================================
// POST /api/niche-benchmarks
// Calculates score benchmarks for different YouTube categories
// Shows what scores are typical/excellent for each niche

const nicheBenchmarkCache = new Map();
const NICHE_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

app.post('/api/niche-benchmarks', async (req, res) => {
  try {
    const { userScore, userNiche } = req.body;
    
    if (typeof userScore !== 'number' || userScore < 0 || userScore > 100) {
      return res.status(400).json({ error: 'Valid userScore (0-100) required' });
    }
    
    // YouTube category IDs with names
    const categories = {
      '20': { name: 'Gaming', emoji: '🎮' },
      '27': { name: 'Education', emoji: '📚' },
      '28': { name: 'Science & Tech', emoji: '🔬' },
      '24': { name: 'Entertainment', emoji: '🎬' },
      '10': { name: 'Music', emoji: '🎵' },
      '22': { name: 'People & Blogs', emoji: '👥' },
      '17': { name: 'Sports', emoji: '⚽' },
      '26': { name: 'Howto & Style', emoji: '💄' },
      '23': { name: 'Comedy', emoji: '😂' },
      '25': { name: 'News & Politics', emoji: '📰' },
      '1': { name: 'Film & Animation', emoji: '🎥' },
      '19': { name: 'Travel & Events', emoji: '✈️' },
      '15': { name: 'Pets & Animals', emoji: '🐾' },
      '2': { name: 'Autos & Vehicles', emoji: '🚗' },
      '29': { name: 'Nonprofits', emoji: '❤️' }
    };
    
    // Check cache
    const cacheKey = 'niche_benchmarks_all';
    const cached = nicheBenchmarkCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < NICHE_CACHE_TTL) {
      // Use cached data
      return res.json(generateResponse(cached.data, userScore, userNiche, categories));
    }
    
    // Fetch and score trending for each category
    const benchmarks = {};
    const fetchPromises = [];
    
    // Demo mode check
    if (!YOUTUBE_API_KEY) {
      // Return demo benchmarks
      const demoBenchmarks = {};
      Object.entries(categories).forEach(([catId, catInfo]) => {
        // Generate realistic-looking demo data
        const baseMedian = 65 + Math.floor(Math.random() * 15);
        demoBenchmarks[catId] = {
          categoryId: catId,
          categoryName: catInfo.name,
          emoji: catInfo.emoji,
          sampleSize: 40 + Math.floor(Math.random() * 10),
          percentiles: {
            p25: baseMedian - 12 + Math.floor(Math.random() * 5),
            p50: baseMedian,
            p75: baseMedian + 10 + Math.floor(Math.random() * 5),
            p90: baseMedian + 18 + Math.floor(Math.random() * 5)
          },
          avgScore: baseMedian + Math.floor(Math.random() * 3),
          topPatterns: ['Numbers', 'Questions', 'How-To'].slice(0, 2 + Math.floor(Math.random() * 2))
        };
      });
      
      nicheBenchmarkCache.set(cacheKey, { data: demoBenchmarks, timestamp: Date.now() });
      return res.json(generateResponse(demoBenchmarks, userScore, userNiche, categories));
    }
    
    // Fetch trending for a subset of categories to avoid quota abuse
    // We'll sample 5-6 key categories
    const sampleCategories = ['20', '27', '28', '24', '22', '26'];
    
    for (const catId of sampleCategories) {
      fetchPromises.push(
        (async () => {
          try {
            // Fetch trending for this category
            const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&regionCode=US&videoCategoryId=${catId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
            const response = await fetch(url);
            if (!response.ok) return null;
            
            const data = await response.json();
            const videos = data.items || [];
            
            if (videos.length < 10) return null;
            
            // Score all titles
            const scores = [];
            const patterns = { questions: 0, numbers: 0, emoji: 0, howto: 0, brackets: 0, caps: 0 };
            
            for (const video of videos) {
              const title = video.snippet?.title || '';
              const scoreResult = scoreTitle(title);
              scores.push(scoreResult.score);
              
              // Track patterns
              if (/\?/.test(title)) patterns.questions++;
              if (/\d+/.test(title)) patterns.numbers++;
              if (/[\u{1F300}-\u{1F9FF}]/u.test(title)) patterns.emoji++;
              if (/how\s+to/i.test(title)) patterns.howto++;
              if (/[\[\(]/.test(title)) patterns.brackets++;
              if (/[A-Z]{3,}/.test(title)) patterns.caps++;
            }
            
            // Calculate percentiles
            scores.sort((a, b) => a - b);
            const getPercentile = (arr, p) => {
              const idx = Math.ceil((p / 100) * arr.length) - 1;
              return arr[Math.max(0, idx)];
            };
            
            // Find top patterns
            const patternCounts = Object.entries(patterns)
              .map(([name, count]) => ({ name, pct: Math.round((count / videos.length) * 100) }))
              .sort((a, b) => b.pct - a.pct);
            
            const topPatterns = patternCounts.slice(0, 3).map(p => {
              const labels = {
                questions: 'Questions',
                numbers: 'Numbers',
                emoji: 'Emojis',
                howto: 'How-To',
                brackets: 'Brackets',
                caps: 'ALL CAPS'
              };
              return labels[p.name] || p.name;
            });
            
            return {
              categoryId: catId,
              categoryName: categories[catId].name,
              emoji: categories[catId].emoji,
              sampleSize: videos.length,
              percentiles: {
                p25: Math.round(getPercentile(scores, 25)),
                p50: Math.round(getPercentile(scores, 50)),
                p75: Math.round(getPercentile(scores, 75)),
                p90: Math.round(getPercentile(scores, 90))
              },
              avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
              topPatterns
            };
          } catch (err) {
            console.error(`Benchmark fetch error for category ${catId}:`, err.message);
            return null;
          }
        })()
      );
    }
    
    // Wait for all fetches
    const results = await Promise.all(fetchPromises);
    
    // Build benchmarks object
    results.forEach(result => {
      if (result) {
        benchmarks[result.categoryId] = result;
      }
    });
    
    // Add placeholder data for unfetched categories (based on similar categories)
    Object.entries(categories).forEach(([catId, catInfo]) => {
      if (!benchmarks[catId]) {
        // Use Education as base for similar categories
        const base = benchmarks['27'] || benchmarks['28'] || Object.values(benchmarks)[0];
        if (base) {
          benchmarks[catId] = {
            categoryId: catId,
            categoryName: catInfo.name,
            emoji: catInfo.emoji,
            sampleSize: 0,
            percentiles: {
              p25: base.percentiles.p25 + Math.floor(Math.random() * 6) - 3,
              p50: base.percentiles.p50 + Math.floor(Math.random() * 6) - 3,
              p75: base.percentiles.p75 + Math.floor(Math.random() * 6) - 3,
              p90: base.percentiles.p90 + Math.floor(Math.random() * 6) - 3
            },
            avgScore: base.avgScore + Math.floor(Math.random() * 6) - 3,
            topPatterns: base.topPatterns,
            estimated: true
          };
        }
      }
    });
    
    // Cache the results
    nicheBenchmarkCache.set(cacheKey, { data: benchmarks, timestamp: Date.now() });
    
    res.json(generateResponse(benchmarks, userScore, userNiche, categories));
    
  } catch (err) {
    console.error('Niche benchmarks error:', err);
    res.status(500).json({ error: 'Failed to calculate niche benchmarks' });
  }
});

// Helper function to generate the response with user context
function generateResponse(benchmarks, userScore, userNiche, categories) {
  const response = {
    benchmarks: Object.values(benchmarks).sort((a, b) => a.categoryName.localeCompare(b.categoryName)),
    userScore,
    userContext: null,
    insights: []
  };
  
  // If user specified their niche, add context
  if (userNiche && benchmarks[userNiche]) {
    const niche = benchmarks[userNiche];
    const percentiles = niche.percentiles;
    
    // Determine user's percentile position
    let percentilePosition = 'below 25th';
    let contextClass = 'needs-work';
    let contextMessage = '';
    
    if (userScore >= percentiles.p90) {
      percentilePosition = 'top 10%';
      contextClass = 'excellent';
      contextMessage = `Outstanding! Your ${userScore} is in the top 10% of ${niche.categoryName} titles. This is elite-level title craft.`;
    } else if (userScore >= percentiles.p75) {
      percentilePosition = 'top 25%';
      contextClass = 'great';
      contextMessage = `Excellent! Your ${userScore} beats 75% of ${niche.categoryName} titles. You're doing better than most creators in this niche.`;
    } else if (userScore >= percentiles.p50) {
      percentilePosition = 'top 50%';
      contextClass = 'good';
      contextMessage = `Good! Your ${userScore} is above average for ${niche.categoryName}. You're on the right track — a few tweaks could push you into the top tier.`;
    } else if (userScore >= percentiles.p25) {
      percentilePosition = '25-50th';
      contextClass = 'average';
      contextMessage = `Your ${userScore} is in the middle range for ${niche.categoryName}. There's room to improve — focus on the patterns that work in this niche.`;
    } else {
      contextMessage = `Your ${userScore} is below average for ${niche.categoryName}. Don't worry — check what patterns top ${niche.categoryName} titles use and apply them!`;
    }
    
    // Calculate how far from each threshold
    const toTop50 = percentiles.p50 - userScore;
    const toTop25 = percentiles.p75 - userScore;
    const toTop10 = percentiles.p90 - userScore;
    
    response.userContext = {
      niche: {
        id: userNiche,
        name: niche.categoryName,
        emoji: niche.emoji
      },
      score: userScore,
      percentilePosition,
      contextClass,
      contextMessage,
      thresholds: {
        median: percentiles.p50,
        top25: percentiles.p75,
        top10: percentiles.p90
      },
      pointsNeeded: {
        toTop50: toTop50 > 0 ? toTop50 : 0,
        toTop25: toTop25 > 0 ? toTop25 : 0,
        toTop10: toTop10 > 0 ? toTop10 : 0
      },
      topPatterns: niche.topPatterns
    };
    
    // Add insights
    if (userScore < percentiles.p50) {
      response.insights.push({
        icon: '💡',
        text: `In ${niche.categoryName}, ${niche.topPatterns[0]} is very common. Try incorporating it!`
      });
    }
    
    if (userScore >= percentiles.p75) {
      response.insights.push({
        icon: '🎯',
        text: `Your score already beats most ${niche.categoryName} titles. Focus on other factors like timing and thumbnails.`
      });
    }
  }
  
  // Cross-niche insights
  const sortedByMedian = Object.values(benchmarks)
    .filter(b => b.sampleSize > 0)
    .sort((a, b) => b.percentiles.p50 - a.percentiles.p50);
  
  if (sortedByMedian.length >= 2) {
    const hardest = sortedByMedian[0];
    const easiest = sortedByMedian[sortedByMedian.length - 1];
    
    response.insights.push({
      icon: '📊',
      text: `${hardest.emoji} ${hardest.categoryName} has the highest standards (median ${hardest.percentiles.p50}), while ${easiest.emoji} ${easiest.categoryName} is more forgiving (median ${easiest.percentiles.p50}).`
    });
  }
  
  return response;
}

// ============================================
// CAPS OPTIMIZER API
// ============================================
app.post('/api/caps-optimizer', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    const words = title.split(/\s+/).filter(w => w.length > 0);
    if (words.length === 0) {
      return res.status(400).json({ error: 'Title must contain words' });
    }
    
    // Analyze each word's casing
    const wordAnalysis = words.map((word, index) => {
      const cleanWord = word.replace(/[^a-zA-Z]/g, '');
      if (cleanWord.length === 0) return { word, type: 'punctuation', isAllCaps: false };
      
      const isAllCaps = cleanWord === cleanWord.toUpperCase() && cleanWord.length > 1;
      const isAllLower = cleanWord === cleanWord.toLowerCase();
      const isCapitalized = cleanWord[0] === cleanWord[0].toUpperCase() && cleanWord.slice(1) === cleanWord.slice(1).toLowerCase();
      const isMixedCase = !isAllCaps && !isAllLower && !isCapitalized;
      
      return {
        word,
        cleanWord,
        index,
        isAllCaps,
        isAllLower,
        isCapitalized,
        isMixedCase,
        type: isAllCaps ? 'ALL_CAPS' : isCapitalized ? 'Capitalized' : isAllLower ? 'lowercase' : 'mixed'
      };
    });
    
    // Calculate metrics
    const capsWords = wordAnalysis.filter(w => w.isAllCaps);
    const capsIntensity = Math.round((capsWords.length / words.length) * 100);
    
    // Detect casing style
    let casingStyle = 'Mixed';
    const capsCount = capsWords.length;
    const capitalizedCount = wordAnalysis.filter(w => w.isCapitalized).length;
    const lowercaseCount = wordAnalysis.filter(w => w.isAllLower).length;
    
    if (capsCount === words.length) {
      casingStyle = 'ALL CAPS';
    } else if (capitalizedCount > words.length * 0.6) {
      casingStyle = 'Title Case';
    } else if (lowercaseCount > words.length * 0.7 && wordAnalysis[0]?.isCapitalized) {
      casingStyle = 'Sentence case';
    } else if (capsCount >= 1 && capsCount <= 3) {
      casingStyle = 'Selective CAPS';
    } else if (capsCount > 3) {
      casingStyle = 'Heavy CAPS';
    }
    
    // Identify emphasis words (CAPS words that are impactful)
    const powerWords = ['insane', 'crazy', 'shocking', 'secret', 'incredible', 'amazing', 'unbelievable', 
      'epic', 'massive', 'huge', 'wild', 'brutal', 'impossible', 'genius', 'perfect', 'ultimate',
      'never', 'always', 'finally', 'actually', 'literally', 'seriously', 'honestly', 'worst', 'best',
      'free', 'new', 'first', 'last', 'only', 'real', 'true', 'fake', 'broke', 'rich', 'dead', 'alive',
      'quit', 'fired', 'hired', 'failed', 'won', 'lost', 'found', 'hidden', 'exposed', 'revealed'];
    
    const weakWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
      'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall',
      'can', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'and',
      'but', 'or', 'nor', 'so', 'yet', 'it', 'its', 'this', 'that', 'these', 'those', 'my', 'your', 'i'];
    
    // Find problematic CAPS (weak words that are capitalized)
    const problematicCaps = capsWords.filter(w => 
      weakWords.includes(w.cleanWord.toLowerCase())
    );
    
    // Find good CAPS (power words that are capitalized)  
    const effectiveCaps = capsWords.filter(w =>
      powerWords.includes(w.cleanWord.toLowerCase())
    );
    
    // Find missed opportunities (power words that aren't capitalized)
    const missedOpportunities = wordAnalysis.filter(w =>
      !w.isAllCaps && powerWords.includes(w.cleanWord?.toLowerCase())
    );
    
    // Generate warnings
    const warnings = [];
    
    if (capsIntensity > 40) {
      warnings.push({
        type: 'over_caps',
        severity: 'high',
        message: 'Over-capitalization detected (>40%). This can look spammy and reduce trust.',
        suggestion: 'Limit CAPS to 1-2 impactful words for maximum effect.'
      });
    } else if (capsIntensity > 25) {
      warnings.push({
        type: 'heavy_caps',
        severity: 'medium',
        message: 'Heavy CAPS usage (>25%). Consider reducing for better readability.',
        suggestion: 'Focus CAPS on your most impactful word only.'
      });
    }
    
    if (problematicCaps.length > 0) {
      warnings.push({
        type: 'weak_caps',
        severity: 'medium',
        message: `CAPS on low-impact words: ${problematicCaps.map(w => w.word).join(', ')}`,
        suggestion: 'Save CAPS for words that create emphasis, not common words.'
      });
    }
    
    // Generate suggestions
    const suggestions = [];
    
    // Suggest capitalizing missed power words
    missedOpportunities.slice(0, 3).forEach(word => {
      suggestions.push({
        type: 'add_emphasis',
        original: word.word,
        suggested: word.cleanWord.toUpperCase(),
        reason: `"${word.cleanWord.toUpperCase()}" is a power word that could benefit from emphasis`,
        preview: title.replace(new RegExp(`\\b${word.word}\\b`, 'i'), word.cleanWord.toUpperCase())
      });
    });
    
    // Suggest removing weak CAPS
    problematicCaps.forEach(word => {
      const replacement = word.cleanWord.charAt(0).toUpperCase() + word.cleanWord.slice(1).toLowerCase();
      suggestions.push({
        type: 'remove_caps',
        original: word.word,
        suggested: replacement,
        reason: `"${word.word}" doesn't need CAPS - it's a common word`,
        preview: title.replace(word.word, replacement)
      });
    });
    
    // Generate transformations
    const transformations = [
      {
        name: 'Title Case',
        description: 'Professional and clean',
        result: words.map(w => {
          const clean = w.replace(/[^a-zA-Z]/g, '');
          if (clean.length === 0) return w;
          const prefix = w.match(/^[^a-zA-Z]*/)?.[0] || '';
          const suffix = w.match(/[^a-zA-Z]*$/)?.[0] || '';
          return prefix + clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() + suffix;
        }).join(' ')
      },
      {
        name: 'Sentence case',
        description: 'Casual and approachable',
        result: words.map((w, i) => {
          const clean = w.replace(/[^a-zA-Z]/g, '');
          if (clean.length === 0) return w;
          const prefix = w.match(/^[^a-zA-Z]*/)?.[0] || '';
          const suffix = w.match(/[^a-zA-Z]*$/)?.[0] || '';
          if (i === 0) {
            return prefix + clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() + suffix;
          }
          return prefix + clean.toLowerCase() + suffix;
        }).join(' ')
      },
      {
        name: 'Smart Emphasis',
        description: 'Auto-capitalize best power word',
        result: (() => {
          // Find the best word to emphasize
          const powerWordInTitle = wordAnalysis.find(w => 
            powerWords.includes(w.cleanWord?.toLowerCase())
          );
          if (powerWordInTitle) {
            return title.replace(
              new RegExp(`\\b${powerWordInTitle.word}\\b`, 'i'),
              powerWordInTitle.cleanWord.toUpperCase()
            );
          }
          return title;
        })()
      },
      {
        name: 'Remove All CAPS',
        description: 'Clean slate',
        result: words.map((w, i) => {
          const clean = w.replace(/[^a-zA-Z]/g, '');
          if (clean.length === 0) return w;
          const prefix = w.match(/^[^a-zA-Z]*/)?.[0] || '';
          const suffix = w.match(/[^a-zA-Z]*$/)?.[0] || '';
          if (i === 0) {
            return prefix + clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() + suffix;
          }
          return prefix + clean.toLowerCase() + suffix;
        }).join(' ')
      }
    ];
    
    // Calculate health score
    let healthScore = 100;
    if (capsIntensity > 40) healthScore -= 30;
    else if (capsIntensity > 25) healthScore -= 15;
    if (problematicCaps.length > 0) healthScore -= (problematicCaps.length * 10);
    if (effectiveCaps.length > 0) healthScore += 5; // Bonus for good usage
    if (capsCount === 0 && missedOpportunities.length > 0) healthScore -= 10; // Penalty for missed opportunities
    healthScore = Math.max(0, Math.min(100, healthScore));
    
    // Generate insights
    const insights = [];
    
    if (capsIntensity === 0 && missedOpportunities.length > 0) {
      insights.push({
        type: 'tip',
        text: `Consider adding emphasis! "${missedOpportunities[0].cleanWord.toUpperCase()}" could be a great CAPS word.`
      });
    }
    
    if (effectiveCaps.length > 0 && problematicCaps.length === 0) {
      insights.push({
        type: 'positive',
        text: `Great CAPS usage! "${effectiveCaps[0].word}" creates strong emphasis.`
      });
    }
    
    if (casingStyle === 'Selective CAPS' && capsCount <= 2 && problematicCaps.length === 0) {
      insights.push({
        type: 'positive',
        text: 'Optimal capitalization strategy! 1-2 strategic CAPS words is the sweet spot.'
      });
    }
    
    // Performance data (based on typical YouTube patterns)
    const performanceData = {
      optimalRange: '1-2 CAPS words',
      yourUsage: `${capsCount} CAPS word${capsCount !== 1 ? 's' : ''}`,
      insight: capsCount === 0 
        ? 'Titles with strategic CAPS get 15% more clicks on average'
        : capsCount <= 2 
          ? 'You\'re in the optimal range for CAPS usage'
          : 'Consider reducing CAPS - heavy capitalization can reduce trust'
    };
    
    res.json({
      title,
      wordCount: words.length,
      capsIntensity,
      casingStyle,
      healthScore,
      wordAnalysis,
      capsWords: capsWords.map(w => w.word),
      effectiveCaps: effectiveCaps.map(w => w.word),
      problematicCaps: problematicCaps.map(w => w.word),
      missedOpportunities: missedOpportunities.map(w => ({ word: w.word, suggested: w.cleanWord.toUpperCase() })),
      warnings,
      suggestions,
      transformations,
      insights,
      performanceData
    });
    
  } catch (error) {
    console.error('Caps optimizer error:', error);
    res.status(500).json({ error: 'Failed to analyze capitalization' });
  }
});

// ============================================
// TITLE FIRST IMPRESSION TEST API
// ============================================
app.post('/api/first-impression', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || title.trim().length < 5) {
      return res.status(400).json({ error: 'Title too short' });
    }
    
    const cleanTitle = title.trim();
    const words = cleanTitle.split(/\s+/);
    const firstWord = words[0];
    const lastWord = words[words.length - 1];
    
    // Analyze title elements
    const hasNumber = /\d+/.test(cleanTitle);
    const numbers = cleanTitle.match(/\d+/g) || [];
    const hasEmoji = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(cleanTitle);
    const emojis = cleanTitle.match(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu) || [];
    const hasQuestion = cleanTitle.includes('?');
    const hasBrackets = /[\[\(]/.test(cleanTitle);
    const bracketContent = cleanTitle.match(/[\[\(]([^\]\)]+)[\]\)]/)?.[1] || null;
    const hasAllCaps = words.some(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
    const capsWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
    const hasColon = cleanTitle.includes(':');
    const wordCount = words.length;
    
    // Detect power words
    const powerWords = ['secret', 'shocking', 'amazing', 'insane', 'crazy', 'ultimate', 'best', 'worst', 
      'never', 'always', 'free', 'easy', 'fast', 'simple', 'proven', 'revealed', 'hidden', 'truth',
      'hack', 'mistake', 'why', 'how', 'what', 'finally', 'stop', 'warning', 'urgent'];
    const foundPowerWords = words.filter(w => powerWords.includes(w.toLowerCase()));
    
    // Detect pattern
    let pattern = 'Statement';
    if (/^how\s+to/i.test(cleanTitle)) pattern = 'How-To';
    else if (/^\d+\s/.test(cleanTitle)) pattern = 'Listicle';
    else if (hasQuestion) pattern = 'Question';
    else if (/^why\s/i.test(cleanTitle)) pattern = 'Why Hook';
    else if (/^i\s+(tried|tested|spent|made)/i.test(cleanTitle)) pattern = 'Personal Story';
    else if (/vs\.?|versus/i.test(cleanTitle)) pattern = 'Comparison';
    
    // Generate questions for the recall test
    const questions = [];
    
    // Q1: First word recall (always include)
    questions.push({
      id: 'first_word',
      question: 'What was the FIRST word of the title?',
      type: 'text',
      answer: firstWord,
      hint: `Starts with "${firstWord.charAt(0).toUpperCase()}"`,
      points: 15,
      difficulty: 'medium'
    });
    
    // Q2: Was there a number?
    questions.push({
      id: 'has_number',
      question: 'Did the title contain a NUMBER?',
      type: 'boolean',
      answer: hasNumber,
      followUp: hasNumber ? {
        question: 'What was the number?',
        answer: numbers[0],
        points: 10
      } : null,
      points: 10,
      difficulty: 'easy'
    });
    
    // Q3: Was there an emoji?
    questions.push({
      id: 'has_emoji',
      question: 'Did the title contain an EMOJI?',
      type: 'boolean',
      answer: hasEmoji,
      followUp: hasEmoji ? {
        question: 'Which emoji was it?',
        answer: emojis[0],
        type: 'emoji',
        points: 10
      } : null,
      points: 10,
      difficulty: 'easy'
    });
    
    // Q4: Question mark?
    if (Math.random() > 0.3 || hasQuestion) {
      questions.push({
        id: 'has_question',
        question: 'Did the title end with a QUESTION MARK (?)',
        type: 'boolean',
        answer: hasQuestion,
        points: 10,
        difficulty: 'easy'
      });
    }
    
    // Q5: Word count estimation
    questions.push({
      id: 'word_count',
      question: 'Approximately how many WORDS were in the title?',
      type: 'range',
      answer: wordCount,
      options: [
        { label: '1-3 words', min: 1, max: 3 },
        { label: '4-6 words', min: 4, max: 6 },
        { label: '7-10 words', min: 7, max: 10 },
        { label: '11+ words', min: 11, max: 100 }
      ],
      points: 10,
      difficulty: 'medium'
    });
    
    // Q6: Pattern recognition
    questions.push({
      id: 'pattern',
      question: 'What TYPE of title was it?',
      type: 'choice',
      answer: pattern,
      options: ['How-To', 'Listicle', 'Question', 'Personal Story', 'Comparison', 'Statement', 'Why Hook'],
      points: 15,
      difficulty: 'medium'
    });
    
    // Q7: Brackets/parentheses
    if (hasBrackets || Math.random() > 0.5) {
      questions.push({
        id: 'has_brackets',
        question: 'Did the title contain BRACKETS or PARENTHESES like [this] or (this)?',
        type: 'boolean',
        answer: hasBrackets,
        followUp: hasBrackets && bracketContent ? {
          question: 'What was inside the brackets?',
          answer: bracketContent,
          points: 15
        } : null,
        points: 10,
        difficulty: 'medium'
      });
    }
    
    // Q8: ALL CAPS words
    if (hasAllCaps || Math.random() > 0.6) {
      questions.push({
        id: 'has_caps',
        question: 'Were there any words in ALL CAPS?',
        type: 'boolean',
        answer: hasAllCaps,
        followUp: hasAllCaps ? {
          question: 'What word was in ALL CAPS?',
          answer: capsWords[0],
          points: 15
        } : null,
        points: 10,
        difficulty: 'medium'
      });
    }
    
    // Q9: Last word (harder)
    questions.push({
      id: 'last_word',
      question: 'What was the LAST word of the title?',
      type: 'text',
      answer: lastWord.replace(/[?!.,]$/, ''),
      hint: `Ends with "${lastWord.slice(-2)}"`,
      points: 15,
      difficulty: 'hard'
    });
    
    // Q10: Power word detection
    if (foundPowerWords.length > 0) {
      questions.push({
        id: 'power_word',
        question: `Did the title contain the word "${foundPowerWords[0].toUpperCase()}"?`,
        type: 'boolean',
        answer: true,
        points: 10,
        difficulty: 'medium'
      });
    }
    
    // Shuffle questions but keep first_word first
    const firstQ = questions.find(q => q.id === 'first_word');
    const otherQs = questions.filter(q => q.id !== 'first_word').sort(() => Math.random() - 0.5);
    const shuffledQuestions = [firstQ, ...otherQs.slice(0, 6)]; // Max 7 questions
    
    // Calculate max possible score
    const maxScore = shuffledQuestions.reduce((sum, q) => {
      let pts = q.points;
      if (q.followUp) pts += q.followUp.points;
      return sum + pts;
    }, 0);
    
    // Memorable elements analysis
    const memorableElements = [];
    if (hasNumber) memorableElements.push({ element: 'Number', value: numbers[0], impact: 'high' });
    if (hasEmoji) memorableElements.push({ element: 'Emoji', value: emojis[0], impact: 'high' });
    if (hasAllCaps) memorableElements.push({ element: 'ALL CAPS', value: capsWords[0], impact: 'medium' });
    if (hasBrackets) memorableElements.push({ element: 'Brackets', value: bracketContent, impact: 'medium' });
    if (hasQuestion) memorableElements.push({ element: 'Question', value: '?', impact: 'medium' });
    if (foundPowerWords.length > 0) memorableElements.push({ element: 'Power Word', value: foundPowerWords[0], impact: 'high' });
    
    res.json({
      title: cleanTitle,
      displayDuration: 2500, // Show title for 2.5 seconds
      questions: shuffledQuestions,
      maxScore,
      memorableElements,
      analysis: {
        wordCount,
        hasNumber,
        hasEmoji,
        hasQuestion,
        hasBrackets,
        hasAllCaps,
        pattern,
        powerWords: foundPowerWords
      }
    });
    
  } catch (error) {
    console.error('First impression test error:', error);
    res.status(500).json({ error: 'Failed to generate test' });
  }
});

// Score the first impression test results
app.post('/api/first-impression/score', express.json(), (req, res) => {
  try {
    const { answers, questions } = req.body;
    
    if (!answers || !questions) {
      return res.status(400).json({ error: 'Missing answers or questions' });
    }
    
    let totalScore = 0;
    let maxPossible = 0;
    const results = [];
    
    for (const q of questions) {
      const userAnswer = answers[q.id];
      let questionScore = 0;
      let correct = false;
      let followUpCorrect = null;
      
      maxPossible += q.points;
      if (q.followUp) maxPossible += q.followUp.points;
      
      // Check main answer
      if (q.type === 'boolean') {
        correct = userAnswer === q.answer;
      } else if (q.type === 'text') {
        const expected = String(q.answer).toLowerCase().trim();
        const given = String(userAnswer || '').toLowerCase().trim();
        correct = expected === given || expected.includes(given) || given.includes(expected);
      } else if (q.type === 'range') {
        const opt = q.options.find(o => o.label === userAnswer);
        correct = opt && q.answer >= opt.min && q.answer <= opt.max;
      } else if (q.type === 'choice') {
        correct = userAnswer === q.answer;
      }
      
      if (correct) {
        questionScore += q.points;
      }
      
      // Check follow-up if applicable
      if (q.followUp && correct && answers[q.id + '_followup'] !== undefined) {
        const followUpAnswer = String(answers[q.id + '_followup'] || '').toLowerCase().trim();
        const expectedFollowUp = String(q.followUp.answer).toLowerCase().trim();
        followUpCorrect = followUpAnswer === expectedFollowUp || 
                          expectedFollowUp.includes(followUpAnswer) || 
                          followUpAnswer.includes(expectedFollowUp);
        if (followUpCorrect) {
          questionScore += q.followUp.points;
        }
      }
      
      totalScore += questionScore;
      
      results.push({
        id: q.id,
        question: q.question,
        userAnswer,
        correctAnswer: q.answer,
        correct,
        followUpCorrect,
        pointsEarned: questionScore,
        maxPoints: q.points + (q.followUp ? q.followUp.points : 0)
      });
    }
    
    const percentage = Math.round((totalScore / maxPossible) * 100);
    
    // Generate grade
    let grade, verdict, feedback;
    if (percentage >= 90) {
      grade = 'A+';
      verdict = 'Photographic Memory! 📸';
      feedback = 'Your title is incredibly memorable — every element stuck with you instantly.';
    } else if (percentage >= 80) {
      grade = 'A';
      verdict = 'Excellent Recall! 🌟';
      feedback = 'Most elements of this title are highly memorable. Great first impression!';
    } else if (percentage >= 70) {
      grade = 'B';
      verdict = 'Good Memory! 👍';
      feedback = 'The key elements stuck with you. Some details could be more distinctive.';
    } else if (percentage >= 60) {
      grade = 'C';
      verdict = 'Partial Recall 🤔';
      feedback = 'Some elements were memorable, but others faded quickly. Consider adding hooks.';
    } else if (percentage >= 50) {
      grade = 'D';
      verdict = 'Forgettable 😬';
      feedback = 'The title didn\'t leave a strong impression. Add numbers, emojis, or power words.';
    } else {
      grade = 'F';
      verdict = 'Needs Work 📝';
      feedback = 'This title slipped away quickly. Focus on memorable hooks and distinctive elements.';
    }
    
    // Generate improvement tips based on what was forgotten
    const tips = [];
    const forgotten = results.filter(r => !r.correct);
    
    if (forgotten.some(r => r.id === 'first_word')) {
      tips.push('Start with a stronger hook — the first word should grab attention.');
    }
    if (forgotten.some(r => r.id === 'has_number') && !results.find(r => r.id === 'has_number')?.correctAnswer) {
      tips.push('Adding a specific number makes titles more memorable (e.g., "7 Ways to...").');
    }
    if (forgotten.some(r => r.id === 'has_emoji') && !results.find(r => r.id === 'has_emoji')?.correctAnswer) {
      tips.push('A relevant emoji creates visual memory anchors.');
    }
    if (forgotten.some(r => r.id === 'last_word')) {
      tips.push('End with a strong, memorable word — it\'s what lingers.');
    }
    
    if (tips.length === 0 && percentage < 80) {
      tips.push('Try adding more distinctive elements like numbers, brackets, or power words.');
    }
    
    res.json({
      score: totalScore,
      maxScore: maxPossible,
      percentage,
      grade,
      verdict,
      feedback,
      results,
      tips,
      stats: {
        correctAnswers: results.filter(r => r.correct).length,
        totalQuestions: results.length
      }
    });
    
  } catch (error) {
    console.error('First impression scoring error:', error);
    res.status(500).json({ error: 'Failed to score test' });
  }
});

// ============================================
// TITLE REMIX 🔀
// Intelligently combine elements from multiple titles
// ============================================
app.post('/api/title-remix', express.json(), (req, res) => {
  try {
    const { titles } = req.body;
    
    if (!titles || !Array.isArray(titles) || titles.length < 2) {
      return res.status(400).json({ error: 'At least 2 titles are required for remixing' });
    }
    
    if (titles.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 titles allowed for remixing' });
    }
    
    // Clean and validate input titles
    const cleanTitles = titles
      .map(t => (typeof t === 'string' ? t.trim() : ''))
      .filter(t => t.length >= 3);
    
    if (cleanTitles.length < 2) {
      return res.status(400).json({ error: 'At least 2 valid titles are required (min 3 chars each)' });
    }
    
    // Extract elements from each title
    const extractedElements = cleanTitles.map(title => extractTitleElements(title));
    
    // Generate remixed titles
    const remixedTitles = generateRemixes(extractedElements, cleanTitles);
    
    // Score each remix
    const scoredRemixes = remixedTitles.map(remix => {
      const result = scoreTitle(remix.title);
      return {
        ...remix,
        score: result.score,
        grade: result.grade || getGrade(result.score),
        factors: result.factors?.slice(0, 3) || []
      };
    });
    
    // Sort by score
    scoredRemixes.sort((a, b) => b.score - a.score);
    
    // Get best remix
    const bestRemix = scoredRemixes[0];
    
    // Calculate statistics
    const avgScore = Math.round(scoredRemixes.reduce((sum, r) => sum + r.score, 0) / scoredRemixes.length);
    const originalScores = cleanTitles.map(t => scoreTitle(t).score);
    const avgOriginalScore = Math.round(originalScores.reduce((sum, s) => sum + s, 0) / originalScores.length);
    
    res.json({
      success: true,
      inputTitles: cleanTitles.map((t, i) => ({ title: t, score: originalScores[i] })),
      remixes: scoredRemixes.slice(0, 10), // Return top 10 remixes
      bestRemix,
      stats: {
        totalGenerated: remixedTitles.length,
        avgRemixScore: avgScore,
        avgOriginalScore,
        improvement: avgScore - avgOriginalScore,
        bestScore: bestRemix.score
      },
      elements: extractedElements // Return extracted elements for transparency
    });
    
  } catch (error) {
    console.error('Title remix error:', error);
    res.status(500).json({ error: 'Failed to remix titles' });
  }
});

// Helper: Extract elements from a title
function extractTitleElements(title) {
  const lower = title.toLowerCase();
  
  const elements = {
    original: title,
    hooks: [],
    numbers: [],
    powerWords: [],
    emojis: [],
    brackets: [],
    structure: null,
    keywords: [],
    punctuation: []
  };
  
  // Extract hooks (opening patterns) - capture complete opening phrases
  const hookPatterns = [
    { pattern: /^how\s+to\b/i, type: 'how-to' },
    { pattern: /^why\s+\w+/i, type: 'why' },
    { pattern: /^what\s+(happens|if|is|are)\b/i, type: 'what' },
    { pattern: /^i\s+(tried|tested|bought|made|built)\s+\S+/i, type: 'personal' }, // capture "I tried X"
    { pattern: /^i\s+spent\s+\$?\d+[\dkKmM]*\s*(on|for)?/i, type: 'personal-money' }, // capture "I spent $5000 on"
    { pattern: /^the\s+(truth|secret|real|hidden)\s+(about|of)?/i, type: 'reveal' },
    { pattern: /^stop\s+\w+/i, type: 'warning' },
    { pattern: /^don't\s+\w+/i, type: 'warning' },
    { pattern: /^\d+\s+(ways|tips|reasons|things|mistakes|secrets|hacks)\s+to/i, type: 'listicle' }, // capture "10 tips to"
    { pattern: /^\d+\s+\w+/i, type: 'number-lead' },
    { pattern: /^this\s+\w+/i, type: 'this' },
    { pattern: /^you\s+(won't|need|should|must)/i, type: 'you' }
  ];
  
  for (const { pattern, type } of hookPatterns) {
    const match = title.match(pattern);
    if (match) {
      elements.hooks.push({ text: match[0], type });
    }
  }
  
  // Extract numbers
  const numberMatches = title.match(/\d+(\.\d+)?(%|k|K|M|x|X)?/g) || [];
  elements.numbers = numberMatches.map(n => ({
    value: n,
    position: title.indexOf(n) < title.length / 2 ? 'start' : 'end'
  }));
  
  // Extract power words
  const powerWordList = [
    'ultimate', 'secret', 'amazing', 'incredible', 'proven', 'best', 'easy', 'simple',
    'fast', 'complete', 'essential', 'powerful', 'insane', 'crazy', 'shocking', 'truth',
    'real', 'hidden', 'free', 'new', 'finally', 'discover', 'revealed', 'exclusive',
    'urgent', 'limited', 'massive', 'epic', 'legendary', 'guaranteed', 'instant'
  ];
  
  for (const word of powerWordList) {
    if (lower.includes(word)) {
      elements.powerWords.push(word);
    }
  }
  
  // Extract emojis
  const emojiMatches = title.match(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu) || [];
  elements.emojis = emojiMatches;
  
  // Extract bracketed content
  const bracketMatches = title.match(/[\[\(][^\]\)]+[\]\)]/g) || [];
  elements.brackets = bracketMatches;
  
  // Detect structure
  if (/^how\s+to\b/i.test(title)) elements.structure = 'how-to';
  else if (/^\d+\s+(ways|tips|reasons|things|mistakes|secrets)/i.test(title)) elements.structure = 'listicle';
  else if (/\bvs\.?\b/i.test(title)) elements.structure = 'versus';
  else if (/\?$/.test(title)) elements.structure = 'question';
  else if (/^i\s+(tried|tested|bought)/i.test(title)) elements.structure = 'personal-story';
  else if (/^(the\s+)?secret/i.test(title)) elements.structure = 'reveal';
  else if (/^(stop|don't|never)/i.test(title)) elements.structure = 'warning';
  else elements.structure = 'statement';
  
  // Extract main keywords (nouns, significant words)
  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because', 'until', 'while', 'this', 'that', 'these', 'those', 'i', 'me', 'my', 'you', 'your', 'it', 'its', 'we', 'our', 'they', 'their', 'what', 'which', 'who', 'whom']);
  
  const words = lower.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));
  elements.keywords = [...new Set(words)].slice(0, 5);
  
  // Extract punctuation patterns
  if (title.includes('?')) elements.punctuation.push('?');
  if (title.includes('!')) elements.punctuation.push('!');
  if (title.includes(':')) elements.punctuation.push(':');
  if (title.includes('|')) elements.punctuation.push('|');
  if (title.includes('-')) elements.punctuation.push('-');
  
  return elements;
}

// Helper: Generate remixed titles from extracted elements
function generateRemixes(elementsList, originalTitles) {
  const remixes = [];
  
  // Collect all elements
  const allHooks = elementsList.flatMap(e => e.hooks);
  const allNumbers = elementsList.flatMap(e => e.numbers);
  const allPowerWords = [...new Set(elementsList.flatMap(e => e.powerWords))];
  const allEmojis = [...new Set(elementsList.flatMap(e => e.emojis))];
  const allBrackets = elementsList.flatMap(e => e.brackets);
  const allKeywords = [...new Set(elementsList.flatMap(e => e.keywords))];
  const allStructures = [...new Set(elementsList.map(e => e.structure).filter(Boolean))];
  
  // Strategy 1: Hook swap - Take hook from one, body from another
  // This is tricky - we need to ensure grammatical correctness
  if (allHooks.length > 0 && originalTitles.length >= 2) {
    for (let i = 0; i < Math.min(allHooks.length, 3); i++) {
      for (let j = 0; j < originalTitles.length; j++) {
        const hook = allHooks[i];
        const target = originalTitles[j];
        
        // Skip if this hook is from this title
        if (target.toLowerCase().startsWith(hook.text.toLowerCase())) continue;
        
        const targetHook = elementsList[j].hooks[0];
        
        // Only do hook swap when hooks are of compatible types
        const compatibleHookTypes = {
          'how-to': ['how-to', 'listicle'], // "How to" can swap with "How to" or "10 ways to"
          'personal': ['personal', 'personal-money'], // "I tried" can swap with "I spent"
          'personal-money': ['personal', 'personal-money'],
          'listicle': ['listicle', 'number-lead'], // "10 tips" can swap with "7 ways"
          'number-lead': ['listicle', 'number-lead'],
          'reveal': ['reveal', 'warning'], // "The secret" can swap with "Stop"
          'warning': ['reveal', 'warning']
        };
        
        // Check if hooks are compatible for swapping
        if (targetHook) {
          const compatible = compatibleHookTypes[hook.type]?.includes(targetHook.type) ||
                            compatibleHookTypes[targetHook.type]?.includes(hook.type);
          
          if (compatible) {
            // Find where the body content starts (after the target hook)
            const bodyStart = targetHook.text.length;
            let body = target.slice(bodyStart).trim();
            
            // Skip if body doesn't start with a verb or noun (grammatical check)
            if (/^[a-z]/i.test(body)) {
              const firstWord = body.split(/\s+/)[0].toLowerCase();
              // Skip grammatically incorrect combinations
              const badStarters = ['to', 'the', 'a', 'an', 'is', 'are', 'was', 'were', 'my', 'your'];
              
              // "How to" requires a verb after it
              if (hook.type === 'how-to' && badStarters.includes(firstWord) && firstWord !== 'the') {
                continue;
              }
              
              // Numbers need a noun after
              if ((hook.type === 'listicle' || hook.type === 'number-lead') && 
                  ['to', 'a', 'the', 'is', 'are'].includes(firstWord)) {
                continue;
              }
            }
            
            let newTitle = (hook.text + ' ' + body).replace(/\s+/g, ' ').trim();
            
            if (newTitle !== target && newTitle.length >= 25 && newTitle.length <= 80) {
              // Final validation
              const lowerNew = newTitle.toLowerCase();
              if (newTitle.split(' ').length >= 5 &&
                  !lowerNew.match(/how to\s+(my|the\s+\w+\s+-|is|are)/)) {
                remixes.push({
                  title: newTitle,
                  method: 'Hook Swap',
                  description: `Combined "${hook.text}" hook with content from another title`,
                  sources: [hook.text, target]
                });
              }
            }
          }
        }
      }
    }
  }
  
  // Strategy 2: Power word injection
  if (allPowerWords.length > 0) {
    for (const title of originalTitles) {
      const titleLower = title.toLowerCase();
      for (const powerWord of allPowerWords.slice(0, 3)) {
        if (titleLower.includes(powerWord)) continue;
        
        // Try inserting power word in grammatically correct positions
        let newTitle;
        
        // "How to Build X" -> "How to Build the ULTIMATE X" or add to end
        if (/^how\s+to\b/i.test(title)) {
          // Add power word at the end with brackets
          newTitle = `${title} (${powerWord.toUpperCase()} Results)`;
        }
        // "The X" -> "The ULTIMATE X"
        else if (/^the\s+/i.test(title)) {
          newTitle = title.replace(/^(the)\s+/i, `$1 ${powerWord.toUpperCase()} `);
        }
        // "I Tried/Spent X" -> "I Tried X - INSANE Results"
        else if (/^i\s+(tried|tested|bought|spent)/i.test(title)) {
          newTitle = `${title.replace(/\?$/, '')} - ${powerWord.toUpperCase()} Results`;
        }
        // "10 Tips" -> "10 INSANE Tips"  
        else if (/^\d+\s+/i.test(title)) {
          newTitle = title.replace(/^(\d+)\s+/, `$1 ${powerWord.toUpperCase()} `);
        }
        // Short titles: prepend "The ULTIMATE..."
        else if (title.length < 45 && !title.startsWith('The ')) {
          newTitle = `The ${powerWord.toUpperCase()} ${title}`;
        }
        else {
          continue;
        }
        
        // Clean up and validate
        newTitle = newTitle.replace(/\s+/g, ' ').trim();
        
        if (newTitle && newTitle !== title && newTitle.length >= 20 && newTitle.length <= 80) {
          remixes.push({
            title: newTitle,
            method: 'Power Word Injection',
            description: `Injected "${powerWord.toUpperCase()}" from another title`,
            sources: [powerWord, title]
          });
        }
      }
    }
  }
  
  // Strategy 3: Emoji transplant
  if (allEmojis.length > 0) {
    for (const title of originalTitles) {
      const hasEmoji = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(title);
      if (hasEmoji) continue;
      
      for (const emoji of allEmojis.slice(0, 2)) {
        const newTitle = `${title} ${emoji}`;
        if (newTitle.length <= 80) {
          remixes.push({
            title: newTitle,
            method: 'Emoji Transplant',
            description: `Added ${emoji} from another title`,
            sources: [emoji, title]
          });
        }
      }
    }
  }
  
  // Strategy 4: Number enhancement
  if (allNumbers.length > 0) {
    for (const title of originalTitles) {
      if (/\d/.test(title)) continue;
      
      for (const numObj of allNumbers.slice(0, 2)) {
        let newTitle;
        if (/^how\s+to\b/i.test(title)) {
          newTitle = `${title} in ${numObj.value} Steps`;
        } else if (title.length < 40) {
          newTitle = `${numObj.value} ${title}`;
        } else {
          newTitle = `${title} (${numObj.value}X Results)`;
        }
        
        if (newTitle && newTitle.length <= 80) {
          remixes.push({
            title: newTitle,
            method: 'Number Enhancement',
            description: `Added "${numObj.value}" from another title`,
            sources: [numObj.value, title]
          });
        }
      }
    }
  }
  
  // Strategy 5: Bracket transplant
  if (allBrackets.length > 0) {
    for (const title of originalTitles) {
      if (/[\[\(].*[\]\)]/.test(title)) continue;
      
      for (const bracket of allBrackets.slice(0, 2)) {
        const newTitle = `${title} ${bracket}`;
        if (newTitle.length <= 80) {
          remixes.push({
            title: newTitle,
            method: 'Bracket Transplant',
            description: `Added "${bracket}" from another title`,
            sources: [bracket, title]
          });
        }
      }
    }
  }
  
  // Strategy 6: Keyword fusion - combine keywords from different titles
  if (allKeywords.length >= 2) {
    // Helper to capitalize first letter
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    
    // Words that don't make good fusion keywords
    const skipWords = new Set([
      'insane', 'crazy', 'amazing', 'incredible', 'ultimate', 'secret', 'hidden',
      'best', 'worst', 'easy', 'simple', 'fast', 'quick', 'truth', 'real',
      'level', 'step', 'part', 'tips', 'ways', 'things', 'secrets', 'hacks',
      'results', 'free', 'new', 'old', 'big', 'small', 'good', 'bad'
    ]);
    
    // Filter to good content keywords (3+ chars, not numbers, not generic words)
    const goodKeywords = allKeywords.filter(k => 
      k.length >= 3 && 
      !/^\d+$/.test(k) && 
      !skipWords.has(k.toLowerCase())
    );
    
    if (goodKeywords.length >= 2) {
      const templates = [
        (kw) => `How to Master ${cap(kw[0])} for Better ${cap(kw[1])}`,
        (kw) => `${cap(kw[0])} vs ${cap(kw[1])}: Which One is BETTER?`,
        (kw) => `Why ${cap(kw[0])} is the Key to ${cap(kw[1])} Success`,
        (kw) => `I Combined ${cap(kw[0])} and ${cap(kw[1])} - Results Were INSANE`,
        (kw) => `The ${cap(kw[0])} ${cap(kw[1])} Guide Nobody Talks About`,
        (kw) => `7 ${cap(kw[0])} Tricks to Level Up Your ${cap(kw[1])}`,
        (kw) => `${cap(kw[0])} Changed My ${cap(kw[1])} Forever (Here's How)`,
        (kw) => `Stop Making These ${cap(kw[0])} Mistakes in ${cap(kw[1])}`
      ];
      
      // Shuffle keywords
      const shuffled = [...goodKeywords].sort(() => Math.random() - 0.5);
      
      for (const template of templates.slice(0, 5)) {
        try {
          const newTitle = template(shuffled);
          if (newTitle.length >= 25 && newTitle.length <= 75) {
            remixes.push({
              title: newTitle,
              method: 'Keyword Fusion',
              description: `Fused keywords "${shuffled[0]}" and "${shuffled[1]}" into proven structure`,
              sources: shuffled.slice(0, 2)
            });
          }
        } catch (e) {
          // Skip if template fails
        }
      }
    }
  }
  
  // Strategy 7: Structure swap with content
  if (allStructures.length >= 1) {
    // Helper to capitalize
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    
    // Words that don't make good structure swap keywords  
    const skipWordsStruct = new Set([
      'insane', 'crazy', 'amazing', 'incredible', 'ultimate', 'secret', 'hidden',
      'best', 'worst', 'easy', 'simple', 'fast', 'quick', 'truth', 'real',
      'level', 'step', 'part', 'tips', 'ways', 'things', 'secrets', 'hacks',
      'results', 'free', 'new', 'old', 'big', 'small', 'good', 'bad'
    ]);
    
    const goodKeywords = allKeywords.filter(k => 
      k.length >= 3 && 
      !/^\d+$/.test(k) &&
      !skipWordsStruct.has(k.toLowerCase())
    );
    
    if (goodKeywords.length >= 1) {
      const structureTemplates = {
        'how-to': (kw) => `How to Master ${cap(kw[0])} Step by Step`,
        'listicle': (kw) => `7 ${cap(kw[0])} Secrets That Will Blow Your Mind`,
        'question': (kw) => `What Happens When You Try ${cap(kw[0])}?`,
        'personal-story': (kw) => `I Tried ${cap(kw[0])} for 30 Days - Here's What Happened`,
        'reveal': (kw) => `The HIDDEN Truth About ${cap(kw[0])} Nobody Tells You`,
        'warning': (kw) => `STOP Making This ${cap(kw[0])} Mistake Right Now`,
        'versus': (kw) => `${cap(kw[0])} vs ${cap(kw[1] || 'Traditional')}: The Ultimate Comparison`
      };
      
      for (const structure of allStructures.slice(0, 3)) {
        if (structureTemplates[structure]) {
          try {
            const template = structureTemplates[structure];
            const newTitle = template(goodKeywords.slice(0, 2));
            if (newTitle.length >= 25 && newTitle.length <= 75) {
              remixes.push({
                title: newTitle,
                method: 'Structure Swap',
                description: `Applied "${structure}" format with keyword "${goodKeywords[0]}"`,
                sources: [structure, ...goodKeywords.slice(0, 2)]
              });
            }
          } catch (e) {
            // Skip if template fails
          }
        }
      }
    }
  }
  
  // Strategy 8: Full mashup - Take half from one, half from another
  if (originalTitles.length >= 2) {
    for (let i = 0; i < originalTitles.length; i++) {
      for (let j = i + 1; j < originalTitles.length; j++) {
        const title1 = originalTitles[i];
        const title2 = originalTitles[j];
        
        // Find natural break points
        const breakChars = [':', '-', '|', '–', '—'];
        let break1 = -1;
        let break2 = -1;
        
        for (const char of breakChars) {
          if (break1 === -1 && title1.includes(char)) {
            break1 = title1.indexOf(char);
          }
          if (break2 === -1 && title2.includes(char)) {
            break2 = title2.indexOf(char);
          }
        }
        
        if (break1 > 0 && break2 > 0) {
          // Swap the second halves
          const mashup1 = title1.slice(0, break1 + 1) + title2.slice(break2 + 1);
          const mashup2 = title2.slice(0, break2 + 1) + title1.slice(break1 + 1);
          
          if (mashup1.length >= 20 && mashup1.length <= 80 && mashup1 !== title1 && mashup1 !== title2) {
            remixes.push({
              title: mashup1.trim(),
              method: 'Full Mashup',
              description: 'Combined first half of one title with second half of another',
              sources: [title1, title2]
            });
          }
          
          if (mashup2.length >= 20 && mashup2.length <= 80 && mashup2 !== title1 && mashup2 !== title2) {
            remixes.push({
              title: mashup2.trim(),
              method: 'Full Mashup',
              description: 'Combined first half of one title with second half of another',
              sources: [title2, title1]
            });
          }
        }
      }
    }
  }
  
  // Deduplicate remixes
  const seen = new Set();
  const uniqueRemixes = [];
  
  for (const remix of remixes) {
    const key = remix.title.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueRemixes.push(remix);
    }
  }
  
  return uniqueRemixes;
}

// Serve the dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`YouTube Title Analyzer running at http://localhost:${PORT}`);
  if (!YOUTUBE_API_KEY) {
    console.warn('⚠️  YOUTUBE_API_KEY not set. Set it with: export YOUTUBE_API_KEY=your_key');
  }
});
