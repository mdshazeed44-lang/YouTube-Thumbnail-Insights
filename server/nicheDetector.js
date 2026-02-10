/**
 * Niche Detector — Automated niche classification using keyword matching.
 * 
 * Analyzes channel descriptions, keywords, and recent titles to determine the best-fit niche.
 * Returns niche classification with confidence level.
 */

const NICHE_KEYWORDS = {
  'Fitness': [
    'workout', 'gym', 'fitness', 'muscle', 'body', 'exercise', 'training',
    'weight loss', 'cardio', 'bodybuilding', 'running', 'yoga', 'nutrition',
    'diet', 'strength', 'athlete', 'crossfit', 'marathon', 'wellness'
  ],
  'Finance': [
    'invest', 'stock', 'market', 'portfolio', 'dividend', 'money', 'wealth',
    'finance', 'financial', 'trading', 'crypto', 'bitcoin', 'real estate',
    'passive income', 'entrepreneur', 'business', 'profit', 'economy', 'savings'
  ],
  'Tech': [
    'code', 'programming', 'developer', 'software', 'react', 'python',
    'javascript', 'AI', 'artificial intelligence', 'machine learning', 'tech',
    'gadget', 'SaaS', 'startup', 'web dev', 'app', 'computer', 'linux', 'github'
  ],
  'Gaming': [
    'game', 'gaming', 'gameplay', 'playthrough', 'esports', 'xbox', 'playstation',
    'nintendo', 'steam', 'twitch', 'minecraft', 'fortnite', 'league', 'valorant',
    'fps', 'rpg', 'speedrun', 'gamer'
  ],
  'Self-Improvement': [
    'productivity', 'habits', 'mindset', 'motivation', 'self improvement',
    'personal development', 'discipline', 'stoic', 'success', 'goal', 'focus',
    'meditation', 'confidence', 'leadership', 'growth mindset'
  ],
  'Entertainment': [
    'comedy', 'funny', 'prank', 'challenge', 'vlog', 'reaction', 'entertainment',
    'lifestyle', 'meme', 'viral', 'trend', 'tiktok', 'instagram'
  ],
  'Education': [
    'science', 'history', 'learn', 'education', 'explained', 'documentary',
    'facts', 'university', 'course', 'tutorial', 'lesson', 'teacher', 'study',
    'research', 'academic', 'knowledge'
  ],
  'Food': [
    'recipe', 'cooking', 'food', 'chef', 'kitchen', 'baking', 'restaurant',
    'eat', 'meal', 'dish', 'cuisine', 'foodie', 'culinary', 'ingredients'
  ],
  'Beauty': [
    'makeup', 'beauty', 'skincare', 'hair', 'fashion', 'style', 'cosmetics',
    'nail', 'tutorial', 'routine', 'product review', 'glam', 'aesthetic'
  ],
  'Music': [
    'music', 'song', 'album', 'guitar', 'piano', 'producer', 'beat', 'rap',
    'hip hop', 'rock', 'pop', 'cover', 'melody', 'artist', 'band', 'concert'
  ],
  'Travel': [
    'travel', 'adventure', 'destination', 'explore', 'trip', 'vacation',
    'backpack', 'tourist', 'journey', 'world', 'country', 'culture'
  ],
  'DIY & Crafts': [
    'DIY', 'craft', 'handmade', 'project', 'build', 'create', 'maker',
    'woodworking', 'art', 'paint', 'design', 'creative'
  ],
};

/**
 * Detect the niche for a channel based on its content.
 * 
 * @param {string} channelDescription - Channel description text
 * @param {string} channelKeywords - Channel keywords/tags
 * @param {string[]} recentTitles - Array of recent video titles
 * @returns {Object} { niche: string, confidence: string, scores: object }
 */
function detectNiche(channelDescription = '', channelKeywords = '', recentTitles = []) {
  // Combine all text sources and normalize
  const text = [
    channelDescription,
    channelKeywords,
    ...recentTitles
  ].join(' ').toLowerCase();
  
  // Score each niche based on keyword matches
  const scores = {};
  for (const [niche, keywords] of Object.entries(NICHE_KEYWORDS)) {
    scores[niche] = 0;
    
    for (const keyword of keywords) {
      // Use word boundaries to avoid partial matches
      const regex = new RegExp('\\b' + keyword.replace(/\s+/g, '\\s+') + '\\b', 'gi');
      const matches = (text.match(regex) || []).length;
      scores[niche] += matches;
    }
  }
  
  // Sort niches by score
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const topScore = sorted[0][1];
  const secondScore = sorted[1] ? sorted[1][1] : 0;
  
  // No matches at all
  if (topScore === 0) {
    return {
      niche: 'Uncategorized',
      confidence: 'low',
      scores,
    };
  }
  
  // Determine confidence level
  let confidence;
  if (topScore > 10) {
    confidence = 'high';
  } else if (topScore > 5) {
    confidence = 'medium';
  } else {
    confidence = 'low';
  }
  
  // If top two scores are very close, lower confidence
  if (secondScore > topScore * 0.8) {
    confidence = 'low';
  }
  
  return {
    niche: sorted[0][0],
    confidence,
    scores,
    topScore,
    secondScore,
  };
}

/**
 * Batch detect niches for multiple channels.
 * Useful for migration scripts.
 */
function detectNicheBatch(channels) {
  return channels.map(channel => {
    const result = detectNiche(
      channel.description,
      channel.keywords,
      channel.recentTitles || []
    );
    
    return {
      channelId: channel.id,
      channelName: channel.name,
      currentNiche: channel.niche_id,
      detectedNiche: result.niche,
      confidence: result.confidence,
      topScore: result.topScore,
      secondScore: result.secondScore,
      scores: result.scores,
    };
  });
}

/**
 * Compare detected niche with manually assigned niche to calculate accuracy.
 */
function calculateAccuracy(detectionResults) {
  let correct = 0;
  let total = 0;
  const mismatches = [];
  
  for (const result of detectionResults) {
    if (!result.currentNiche || result.currentNiche === 'unknown') continue;
    
    total++;
    // Normalize niche IDs for comparison (case-insensitive, handle variations)
    const detected = result.detectedNiche.toLowerCase().replace(/[^a-z]/g, '');
    const current = result.currentNiche.toLowerCase().replace(/[^a-z]/g, '');
    
    if (detected === current) {
      correct++;
    } else {
      mismatches.push({
        channelId: result.channelId,
        channelName: result.channelName,
        expected: result.currentNiche,
        detected: result.detectedNiche,
        confidence: result.confidence,
        topScore: result.topScore,
      });
    }
  }
  
  return {
    accuracy: total > 0 ? (correct / total * 100).toFixed(1) : 0,
    correct,
    total,
    mismatches,
  };
}

module.exports = {
  detectNiche,
  detectNicheBatch,
  calculateAccuracy,
  NICHE_KEYWORDS,
};
