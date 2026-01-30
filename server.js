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
