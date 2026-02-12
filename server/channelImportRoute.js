/**
 * Channel Import Route — Manual single-channel import for Outlier Scanner
 * POST /api/channels/import
 */

const { Router } = require('express');
const router = Router();

// Import dependencies from server.js (shared utilities)
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Import outlierStore functions
const {
  seedChannel,
  updateChannelScan,
  storeOutlier,
  db,
} = require('./outlierStore');

// Unified quota system
const { canSpend, trackUsage } = require('./apiQuota');

const QUOTA_COSTS = {
  'search.list': 100,
  'channels.list': 1,
  'playlistItems.list': 1,
  'videos.list': 1,
};

// ============================================
// Helper Functions
// ============================================

/**
 * Parse ISO 8601 duration to seconds (e.g., PT4M13S -> 253)
 */
function parseIsoDuration(duration) {
  if (!duration || typeof duration !== 'string') return 0;
  
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  
  const hours = parseInt(match[1]) || 0;
  const minutes = parseInt(match[2]) || 0;
  const seconds = parseInt(match[3]) || 0;
  
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Check if video is a Short (< 180 seconds or has #shorts in title)
 */
function isVideoShort(video) {
  const title = video.title || '';
  const duration = video.durationSeconds || 0;
  
  // Hard filters
  if (duration > 0 && duration < 180) return true;
  if (/#shorts?/i.test(title)) return true;
  
  return false;
}

/**
 * Parse channel input to extract type and value
 * Handles: UC..., @handle, youtube.com/@handle, youtube.com/channel/UC..., etc.
 */
function parseChannelInput(input) {
  input = input.trim();
  
  // Direct channel ID (starts with UC)
  if (/^UC[\w-]{22}$/.test(input)) {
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

/**
 * Resolve handle/username/search to channel ID
 */
async function resolveToChannelId(parsed) {
  if (parsed.type === 'id') {
    return parsed.value;
  }
  
  // For handle, custom, user, or search - use YouTube search API
  let searchQuery = parsed.value;
  if (parsed.type === 'handle') {
    searchQuery = '@' + parsed.value;
  }
  
  if (!canSpend(QUOTA_COSTS['search.list'])) {
    throw new Error('Daily YouTube API quota limit reached');
  }
  
  const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(searchQuery)}&maxResults=1&key=${YOUTUBE_API_KEY}`;
  
  const res = await fetch(searchUrl);
  const data = await res.json();
  
  if (!data.error) {
    trackUsage(QUOTA_COSTS['search.list'], 'channel_import_search');
  }
  
  if (data.error) {
    throw new Error(data.error.message || 'YouTube API error');
  }
  
  if (!data.items || data.items.length === 0) {
    return null;
  }
  
  return data.items[0].id?.channelId || data.items[0].snippet?.channelId || null;
}

/**
 * Auto-detect niche from channel info
 * Matches against existing niches in the database based on category and description
 */
function autoDetectNiche(channelInfo) {
  const description = (channelInfo.snippet?.description || '').toLowerCase();
  const categoryId = channelInfo.snippet?.categoryId || '';
  
  // Get all niches from database
  const niches = db.prepare('SELECT id, label FROM niches').all();
  
  // Simple keyword matching (can be improved with ML later)
  const nicheKeywords = {
    'tech_ai': ['tech', 'ai', 'artificial intelligence', 'machine learning', 'programming', 'coding', 'software', 'developer'],
    'business_finance': ['business', 'entrepreneur', 'startup', 'finance', 'money', 'investing'],
    'self_improvement': ['self improvement', 'productivity', 'habits', 'mindset', 'motivation', 'personal development'],
    'gaming': ['gaming', 'gameplay', 'gamer', 'esports', 'game'],
    'fitness': ['fitness', 'workout', 'exercise', 'gym', 'training', 'health', 'bodybuilding'],
    'finance_investing': ['investing', 'stocks', 'trading', 'crypto', 'finance', 'wealth', 'passive income'],
    'marketing_creator': ['marketing', 'youtube', 'content creator', 'social media', 'growth', 'monetize'],
    'ai_programming': ['ai', 'programming', 'coding', 'developer', 'software engineering', 'python', 'javascript'],
  };
  
  // Score each niche based on keyword matches
  let bestNiche = null;
  let bestScore = 0;
  
  for (const niche of niches) {
    const keywords = nicheKeywords[niche.id] || [];
    let score = 0;
    
    for (const keyword of keywords) {
      if (description.includes(keyword)) {
        score += 1;
      }
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestNiche = niche.id;
    }
  }
  
  // Default to 'tech_ai' if no match found (most common category)
  return bestNiche || 'tech_ai';
}

/**
 * Calculate median from array of numbers
 */
function calculateMedian(numbers) {
  if (numbers.length === 0) return 0;
  
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  } else {
    return sorted[mid];
  }
}

/**
 * Classify outlier tier based on multiplier
 */
function classifyTier(multiplier) {
  if (multiplier >= 10) return 'viral';
  if (multiplier >= 5) return 'strong';
  if (multiplier >= 3) return 'notable';
  return null; // Below threshold
}

// ============================================
// Main Route Handler
// ============================================

router.post('/api/channels/import', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'YouTube API key not configured',
      });
    }
    
    const { input } = req.body;
    
    if (!input || typeof input !== 'string' || input.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Channel ID, URL, or @handle is required',
      });
    }
    
    // Step 1: Parse input and resolve to channel ID
    const parsed = parseChannelInput(input);
    const channelId = await resolveToChannelId(parsed);
    
    if (!channelId) {
      return res.status(404).json({
        success: false,
        error: 'Channel not found. Please check the input and try again.',
      });
    }
    
    // Step 2: Check if channel already exists in database
    const existing = db.prepare('SELECT * FROM channels WHERE id = ?').get(channelId);
    
    if (existing) {
      // Channel already exists - return existing data
      const outlierCount = db.prepare('SELECT COUNT(*) as count FROM outliers WHERE channel_id = ?').get(channelId);
      
      return res.json({
        success: true,
        already_existed: true,
        channel: {
          id: existing.id,
          name: existing.name,
          subscribers: existing.subscriber_count,
          niche: existing.niche_id,
        },
        outliers_found: outlierCount?.count || 0,
      });
    }
    
    // Step 3: Fetch channel info from YouTube API
    if (!canSpend(QUOTA_COSTS['channels.list'])) {
      return res.status(429).json({ success: false, error: 'Daily YouTube API quota limit reached. Try again tomorrow.' });
    }
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics,contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();
    if (!channelData.error) trackUsage(QUOTA_COSTS['channels.list'], 'channel_import_info');
    
    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Channel not found',
      });
    }
    
    const channelInfo = channelData.items[0];
    const subscriberCount = parseInt(channelInfo.statistics?.subscriberCount) || 0;
    const channelName = channelInfo.snippet?.title || 'Unknown';
    const uploadsPlaylistId = channelInfo.contentDetails?.relatedPlaylists?.uploads;
    
    // Step 4: Check subscriber threshold (must have at least 1K subscribers)
    if (subscriberCount < 1000) {
      return res.status(400).json({
        success: false,
        error: 'Channel doesn\'t meet criteria (less than 1K subscribers)',
        details: {
          channel_name: channelName,
          subscribers: subscriberCount,
        },
      });
    }
    
    // Step 5: Auto-detect niche
    const nicheId = autoDetectNiche(channelInfo);
    
    // Step 6: Fetch last 50 videos from uploads playlist
    if (!uploadsPlaylistId) {
      return res.status(400).json({
        success: false,
        error: 'Unable to access channel videos',
      });
    }
    
    if (!canSpend(QUOTA_COSTS['playlistItems.list'])) {
      return res.status(429).json({ success: false, error: 'Daily YouTube API quota limit reached. Try again tomorrow.' });
    }
    const videosUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();
    if (!videosData.error) trackUsage(QUOTA_COSTS['playlistItems.list'], 'channel_import_playlist');
    
    if (!videosData.items || videosData.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No videos found on channel',
      });
    }
    
    // Build title map for later use
    const titleMap = {};
    videosData.items.forEach(v => {
      titleMap[v.snippet.resourceId.videoId] = v.snippet.title;
    });
    
    // Step 7: Get video statistics and durations
    if (!canSpend(QUOTA_COSTS['videos.list'])) {
      return res.status(429).json({ success: false, error: 'Daily YouTube API quota limit reached. Try again tomorrow.' });
    }
    const videoIds = videosData.items.map(v => v.snippet.resourceId.videoId).join(',');
    const statsUrl = `${YOUTUBE_API_BASE}/videos?part=statistics,contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    
    const statsRes = await fetch(statsUrl);
    const statsData = await statsRes.json();
    if (!statsData.error) trackUsage(QUOTA_COSTS['videos.list'], 'channel_import_stats');
    
    if (!statsData.items || statsData.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Unable to fetch video statistics',
      });
    }
    
    // Step 8: Filter out Shorts (< 180 seconds or #shorts in title)
    const videos = statsData.items
      .map(v => {
        const title = titleMap[v.id] || '';
        const duration = parseIsoDuration(v.contentDetails?.duration);
        const views = parseInt(v.statistics?.viewCount) || 0;
        
        return {
          video_id: v.id,
          title,
          views,
          durationSeconds: duration,
          published_at: videosData.items.find(item => item.snippet.resourceId.videoId === v.id)?.snippet?.publishedAt || null,
          like_count: parseInt(v.statistics?.likeCount) || 0,
          comment_count: parseInt(v.statistics?.commentCount) || 0,
        };
      })
      .filter(v => !isVideoShort(v) && v.views > 0);
    
    if (videos.length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Not enough long-form videos found (need at least 5)',
      });
    }
    
    // Step 9: Calculate median views
    const viewCounts = videos.map(v => v.views);
    const medianViews = calculateMedian(viewCounts);
    
    // Step 10: Identify outliers (3x+ multiplier)
    const outliers = videos
      .map(v => ({
        ...v,
        multiplier: v.views / medianViews,
        tier: classifyTier(v.views / medianViews),
      }))
      .filter(v => v.tier !== null) // Only keep videos with 3x+ multiplier
      .sort((a, b) => b.multiplier - a.multiplier);
    
    // Step 11: Store channel in database
    seedChannel(channelId, channelName, nicheId, subscriberCount, `Imported via manual import on ${new Date().toISOString()}`);
    
    // Update scan timestamp and median
    updateChannelScan(channelId, medianViews, videos.length);
    
    // Step 12: Store outliers in database
    for (const outlier of outliers) {
      storeOutlier({
        video_id: outlier.video_id,
        channel_id: channelId,
        niche_id: nicheId,
        title: outlier.title,
        views: outlier.views,
        channel_median: medianViews,
        multiplier: outlier.multiplier,
        published_at: outlier.published_at,
        duration_seconds: outlier.durationSeconds,
        like_count: outlier.like_count,
        comment_count: outlier.comment_count,
        recency_weight: 1.0,
        weighted_multiplier: outlier.multiplier,
      });
    }
    
    // Step 13: Get niche label for response
    const nicheInfo = db.prepare('SELECT label FROM niches WHERE id = ?').get(nicheId);
    const nicheLabel = nicheInfo?.label || nicheId;
    
    // Step 14: Return success response
    const topOutlier = outliers.length > 0 ? outliers[0] : null;
    
    return res.json({
      success: true,
      already_existed: false,
      channel: {
        id: channelId,
        name: channelName,
        subscribers: subscriberCount,
        niche: nicheLabel,
      },
      outliers_found: outliers.length,
      median_views: medianViews,
      top_outlier: topOutlier ? {
        title: topOutlier.title,
        multiplier: Math.round(topOutlier.multiplier * 10) / 10,
        views: topOutlier.views,
        video_id: topOutlier.video_id,
      } : null,
    });
    
  } catch (error) {
    console.error('[channel-import] Error:', error);
    
    // Return user-friendly error messages
    if (error.message.includes('API')) {
      return res.status(500).json({
        success: false,
        error: 'YouTube API error. Please try again in a moment.',
      });
    }
    
    return res.status(500).json({
      success: false,
      error: 'An unexpected error occurred',
      details: error.message,
    });
  }
});

module.exports = router;
