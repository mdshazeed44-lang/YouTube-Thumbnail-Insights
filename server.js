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

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Demo data for when no API key
const demoVideos = [
  { id: 'demo1', title: 'I Tried Living on $1 for 24 Hours - Here\'s What Happened', channelTitle: 'MrBeast', viewCount: 45000000, likeCount: 2100000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '24', tags: [], description: '' },
  { id: 'demo2', title: '7 iPhone Settings You Need To Turn Off NOW (2024)', channelTitle: 'Tech Tips', viewCount: 12000000, likeCount: 450000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '28', tags: [], description: '' },
  { id: 'demo3', title: 'Why This Changes EVERYTHING About Gaming 🎮', channelTitle: 'GameSpot', viewCount: 8500000, likeCount: 320000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '20', tags: [], description: '' },
  { id: 'demo4', title: 'The REAL Reason Nobody Talks About This Anymore', channelTitle: 'Veritasium', viewCount: 15000000, likeCount: 680000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '27', tags: [], description: '' },
  { id: 'demo5', title: 'How I Make $10,000/Month With This Simple Side Hustle', channelTitle: 'Ali Abdaal', viewCount: 3200000, likeCount: 145000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '22', tags: [], description: '' },
  { id: 'demo6', title: 'I Built a SECRET Underground Bunker! (Must See)', channelTitle: 'Colin Furze', viewCount: 22000000, likeCount: 890000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '24', tags: [], description: '' },
  { id: 'demo7', title: 'What Happens When You Mix ALL The Sodas Together?', channelTitle: 'Mark Rober', viewCount: 18000000, likeCount: 720000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '28', tags: [], description: '' },
  { id: 'demo8', title: '5 Cooking Mistakes You\'re Making (And How To Fix Them)', channelTitle: 'Joshua Weissman', viewCount: 4500000, likeCount: 210000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '26', tags: [], description: '' },
  { id: 'demo9', title: 'The Ultimate Guide To Building Your First PC [2024]', channelTitle: 'Linus Tech Tips', viewCount: 9800000, likeCount: 420000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '28', tags: [], description: '' },
  { id: 'demo10', title: 'Why Top Athletes Are Doing THIS Every Morning ☀️', channelTitle: 'Thomas DeLauer', viewCount: 2800000, likeCount: 130000, thumbnail: 'https://i.ytimg.com/vi/demo/mqdefault.jpg', publishedAt: new Date().toISOString(), categoryId: '17', tags: [], description: '' }
];

// Check API key
app.get('/api/status', (req, res) => {
  res.json({
    apiKeyConfigured: !!YOUTUBE_API_KEY,
    demoMode: !YOUTUBE_API_KEY,
    cacheStats: {
      trendingRegions: Object.keys(cache.trending).length,
      categoriesCached: !!cache.categories
    }
  });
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

// Analyze titles for patterns
app.post('/api/analyze', express.json(), (req, res) => {
  try {
    const { titles } = req.body;
    
    if (!titles || !Array.isArray(titles) || titles.length === 0) {
      return res.status(400).json({ error: 'titles array is required' });
    }

    const analysis = analyzePatterns(titles);
    res.json(analysis);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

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
      end: sortByValue(positionWords.end).slice(0, 10)
    }
  };
}

// Score a single title
app.post('/api/score', express.json(), (req, res) => {
  try {
    const { title } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title string is required' });
    }

    const result = scoreTitle(title);
    res.json(result);
  } catch (error) {
    console.error('Scoring error:', error);
    res.status(500).json({ error: 'Scoring failed' });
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

// Title scoring function
function scoreTitle(title) {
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
  
  // Calculate total
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  
  // Grade
  let grade;
  if (total >= 85) grade = 'A+';
  else if (total >= 75) grade = 'A';
  else if (total >= 65) grade = 'B+';
  else if (total >= 55) grade = 'B';
  else if (total >= 45) grade = 'C+';
  else if (total >= 35) grade = 'C';
  else grade = 'D';

  return {
    title: cleanTitle,
    score: total,
    maxScore: 100,
    grade,
    scores,
    breakdown,
    suggestions: suggestions.slice(0, 5),
    warnings: warnings.slice(0, 3),
    meta: {
      charCount: cleanTitle.length,
      wordCount,
      hasEmoji: /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(cleanTitle),
      hasNumber: /\d/.test(cleanTitle),
      hasQuestion: cleanTitle.includes('?'),
      hasBrackets: /[\[\(]/.test(cleanTitle)
    }
  };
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
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();

    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

    // Get videos from uploads playlist
    const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`;
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();

    if (videosData.error) {
      return res.status(400).json({ error: videosData.error.message });
    }

    // Get video statistics
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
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

    // Update tracked channel's videos
    const trackedIndex = trackedChannels.findIndex(c => c.id === channelId);
    if (trackedIndex !== -1) {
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
