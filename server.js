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

// Check API key
app.get('/api/status', (req, res) => {
  res.json({
    apiKeyConfigured: !!YOUTUBE_API_KEY,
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
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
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

  return {
    totalTitles: total,
    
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
    openingPatterns: sortByValue(openingPatterns).filter(p => p.count > 1)
  };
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
