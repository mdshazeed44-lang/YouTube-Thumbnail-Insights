/**
 * Channel Import Route — Single-channel import for Outlier Scanner
 * POST /api/channels/import
 * 
 * v2 improvements:
 * 1. Paginates up to 200 videos (was 50)
 * 2. Scrapes handles first (free) before falling back to search.list (100 units)
 * 3. Full niche keyword coverage for all 14 niches
 * 4. Language detection at import time
 * 5. Consistent re-scan: fetches all pages, recalculates median from full dataset
 */

const { Router } = require('express');
const router = Router();

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const {
  seedChannel,
  updateChannelScan,
  storeOutlier,
  db,
} = require('./outlierStore');

const { canSpend, trackUsage } = require('./apiQuota');

const QUOTA_COSTS = {
  'search.list': 100,
  'channels.list': 1,
  'playlistItems.list': 1,
  'videos.list': 1,
};

// Max pages to fetch (50 videos per page)
const MAX_PAGES = 4;  // 200 videos max
const VIDEOS_PER_PAGE = 50;

// ============================================
// Helper Functions
// ============================================

function parseIsoDuration(duration) {
  if (!duration || typeof duration !== 'string') return 0;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return (parseInt(match[1]) || 0) * 3600 + (parseInt(match[2]) || 0) * 60 + (parseInt(match[3]) || 0);
}

function isVideoShort(video) {
  const duration = video.durationSeconds || 0;
  if (duration > 0 && duration < 180) return true;
  if (/#shorts?/i.test(video.title || '')) return true;
  return false;
}

/**
 * Check if a video title is music/compilation noise (not a real content title).
 * These inflate multipliers and pollute formula detection.
 */
function isMusicNoise(title) {
  if (!title) return false;
  const t = title.toLowerCase();
  
  // Music compilations and playlists
  const noisePatterns = [
    /music\s+mix/i,
    /workout\s+music/i,
    /motivation\s+music/i,
    /gym\s+motivation/i,
    /music\s+release/i,
    /best\s+songs/i,
    /\bedm\b/i,
    /bass\s+remix/i,
    /\bncs\b/i,
    /copyright\s+free/i,
    /royalty\s+free/i,
    /\blo-?fi\b/i,
    /hour\s+mix/i,
    /trap\s+music/i,
    /playlist\s+20\d\d/i,
    /motivation\s+20\d\d/i,
    /fitness\s+motivation\s+#/i,
    /remix\s+20\d\d/i,
    /workout\s+20\d\d/i,
    /\bbeat\s*boxing\s*fitness/i,
    /who\s+win\?/i,
    /music\s+20\d\d/i,
  ];
  
  for (const p of noisePatterns) {
    if (p.test(title)) return true;
  }
  
  // Too-short titles (likely song names, not content)
  if (title.replace(/[^\w\s]/g, '').trim().length <= 20) {
    // Allow short titles that have content patterns
    if (/^(how|why|what|the |i |top |best |stop |no |my |this|every|from)/i.test(title)) return false;
    return true;
  }
  
  return false;
}

function calculateMedian(numbers) {
  if (numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

function classifyTier(multiplier) {
  if (multiplier >= 10) return 'viral';
  if (multiplier >= 5) return 'strong';
  if (multiplier >= 3) return 'notable';
  return null;
}

/**
 * Detect language from title using simple heuristics.
 * Returns 'en' for English, 'other' for non-English.
 */
function detectLanguage(title) {
  if (!title) return 'other';
  
  // Count characters in different scripts
  const latin = title.match(/[a-zA-Z]/g)?.length || 0;
  const total = title.replace(/[\s\d\p{P}\p{S}]/gu, '').length || 1;
  
  // If less than 60% Latin characters, likely non-English
  if (latin / total < 0.6) return 'other';
  
  // Common non-English Latin indicators
  const nonEnglishPatterns = [
    /[àáâãäåæçèéêëìíîïðñòóôõöùúûüýÿ]{2,}/i,  // clusters of accented chars
    /\b(como|porque|cuando|donde|pero|para|este|esta|esto|qué|más|también)\b/i, // Spanish
    /\b(comment|pourquoi|quand|cette|avec|dans|mais|très|aussi|vous)\b/i, // French
    /\b(como|porque|quando|onde|para|este|esta|isto|mais|também)\b/i, // Portuguese
    /\b(wie|warum|wann|diese|dieser|aber|auch|nicht|sind|haben)\b/i, // German
  ];
  
  let nonEnglishHits = 0;
  for (const pattern of nonEnglishPatterns) {
    if (pattern.test(title)) nonEnglishHits++;
  }
  
  return nonEnglishHits >= 2 ? 'other' : 'en';
}

/**
 * Parse channel input to extract type and value
 */
function parseChannelInput(input) {
  input = input.trim();
  
  if (/^UC[\w-]{22}$/.test(input)) return { type: 'id', value: input };
  
  const channelIdMatch = input.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
  if (channelIdMatch) return { type: 'id', value: channelIdMatch[1] };
  
  const handleMatch = input.match(/@([a-zA-Z0-9_.-]+)/);
  if (handleMatch) return { type: 'handle', value: handleMatch[1] };
  
  const urlHandleMatch = input.match(/youtube\.com\/@([a-zA-Z0-9_-]+)/);
  if (urlHandleMatch) return { type: 'handle', value: urlHandleMatch[1] };
  
  const customMatch = input.match(/youtube\.com\/c\/([a-zA-Z0-9_-]+)/);
  if (customMatch) return { type: 'custom', value: customMatch[1] };
  
  const userMatch = input.match(/youtube\.com\/user\/([a-zA-Z0-9_-]+)/);
  if (userMatch) return { type: 'user', value: userMatch[1] };
  
  return { type: 'search', value: input };
}

/**
 * Scrape YouTube page to resolve @handle → channel ID (FREE, no API cost)
 */
async function scrapeChannelId(handle) {
  const cleanHandle = handle.replace(/^@/, '');
  const url = `https://www.youtube.com/@${cleanHandle}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    const html = await res.text();
    const match = html.match(/"channelId":"(UC[\w-]{22})"/)
                || html.match(/channel\/(UC[\w-]{22})/)
                || html.match(/"externalId":"(UC[\w-]{22})"/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Resolve input to channel ID.
 * For handles: try scraping first (free), fall back to search.list (100 units).
 */
async function resolveToChannelId(parsed) {
  if (parsed.type === 'id') return parsed.value;
  
  // For handles, try scraping first (FREE)
  if (parsed.type === 'handle') {
    const scraped = await scrapeChannelId(parsed.value);
    if (scraped) {
      console.log(`[channel-import] Resolved @${parsed.value} via scrape (free)`);
      return scraped;
    }
    console.log(`[channel-import] Scrape failed for @${parsed.value}, falling back to search.list`);
  }
  
  // Fallback: YouTube search API (100 units!)
  let searchQuery = parsed.value;
  if (parsed.type === 'handle') searchQuery = '@' + parsed.value;
  
  if (!canSpend(QUOTA_COSTS['search.list'])) {
    throw new Error('Daily YouTube API quota limit reached (search.list costs 100 units)');
  }
  
  const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(searchQuery)}&maxResults=1&key=${YOUTUBE_API_KEY}`;
  const res = await fetch(searchUrl);
  const data = await res.json();
  
  if (!data.error) trackUsage(QUOTA_COSTS['search.list'], 'channel_import_search');
  if (data.error) throw new Error(data.error.message || 'YouTube API error');
  if (!data.items || data.items.length === 0) return null;
  
  return data.items[0].id?.channelId || data.items[0].snippet?.channelId || null;
}

/**
 * Auto-detect niche — covers all 14 niches with keyword matching
 */
function autoDetectNiche(channelInfo) {
  const description = (channelInfo.snippet?.description || '').toLowerCase();
  const title = (channelInfo.snippet?.title || '').toLowerCase();
  const text = `${title} ${description}`;
  
  // Get all niches from database
  const niches = db.prepare('SELECT id, label FROM niches').all();
  
  // Comprehensive keyword mapping for ALL niches
  const nicheKeywords = {
    'tech_ai': ['tech', 'technology', 'ai', 'artificial intelligence', 'machine learning', 'gadget', 'smartphone', 'apple', 'google', 'microsoft', 'silicon valley', 'chip', 'semiconductor'],
    'ai_programming': ['programming', 'coding', 'developer', 'software engineering', 'python', 'javascript', 'typescript', 'react', 'tutorial code', 'web dev', 'full stack', 'backend', 'frontend', 'algorithm', 'data structure', 'leetcode', 'github'],
    'business_finance': ['business', 'entrepreneur', 'startup', 'company', 'ceo', 'corporate', 'revenue', 'profit', 'market', 'economy', 'economic'],
    'finance_investing': ['investing', 'stocks', 'stock market', 'trading', 'crypto', 'bitcoin', 'portfolio', 'dividend', 'etf', 'wealth', 'passive income', 'financial freedom', 'wall street', 'options', 'real estate invest'],
    'marketing_creator': ['marketing', 'youtube', 'content creator', 'social media', 'growth', 'monetize', 'brand', 'audience', 'thumbnail', 'viral', 'views', 'subscribers', 'creator economy', 'influencer', 'tiktok strategy'],
    'self_improvement': ['self improvement', 'productivity', 'habits', 'mindset', 'personal development', 'discipline', 'stoic', 'morning routine', 'journaling', 'goal setting', 'life advice', 'better life'],
    'motivation': ['motivation', 'motivational', 'inspirational', 'inspire', 'success story', 'never give up', 'grind', 'hustle', 'dream', 'believe', 'overcome', 'transformation story'],
    'fitness': ['fitness', 'workout', 'exercise', 'gym', 'training', 'health', 'bodybuilding', 'muscle', 'weight loss', 'diet', 'nutrition', 'crossfit', 'yoga', 'running', 'strength', 'physique', 'calories'],
    'gaming': ['gaming', 'gameplay', 'gamer', 'esports', 'game', 'playthrough', 'let\'s play', 'minecraft', 'fortnite', 'valorant', 'call of duty', 'speedrun', 'stream', 'twitch'],
    'cooking': ['cooking', 'recipe', 'food', 'kitchen', 'chef', 'baking', 'meal', 'cook', 'cuisine', 'restaurant', 'delicious', 'homemade', 'dinner', 'breakfast', 'lunch', 'ingredient'],
    'travel': ['travel', 'adventure', 'explore', 'destination', 'backpack', 'trip', 'country', 'flight', 'hotel', 'nomad', 'digital nomad', 'world tour', 'living abroad', 'van life'],
    'science': ['science', 'physics', 'chemistry', 'biology', 'experiment', 'research', 'scientific', 'discovery', 'space', 'nasa', 'quantum', 'evolution', 'lab', 'engineering', 'math'],
    'cars': ['car', 'cars', 'automotive', 'vehicle', 'driving', 'engine', 'horsepower', 'suv', 'sedan', 'truck', 'electric vehicle', 'ev', 'tesla', 'bmw', 'mercedes', 'toyota', 'supercar', 'motorsport', 'race', 'mechanic', 'repair', 'mod', 'tuning'],
    'entertainment': ['entertainment', 'comedy', 'funny', 'sketch', 'reaction', 'challenge', 'prank', 'vlog', 'storytelling', 'commentary', 'drama', 'movie', 'film', 'review movie', 'pop culture', 'celebrity', 'tier list'],
  };
  
  let bestNiche = null;
  let bestScore = 0;
  
  for (const niche of niches) {
    const keywords = nicheKeywords[niche.id] || [];
    let score = 0;
    
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        // Multi-word keywords score higher (more specific)
        score += keyword.includes(' ') ? 2 : 1;
      }
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestNiche = niche.id;
    }
  }
  
  // Only default to tech_ai if absolutely nothing matched
  const result = bestNiche || 'tech_ai';
  const confidence = bestScore >= 4 ? 'high' : bestScore >= 2 ? 'medium' : 'low';
  
  return { nicheId: result, confidence };
}

/**
 * Fetch videos from uploads playlist with pagination (up to MAX_PAGES)
 */
async function fetchAllVideos(uploadsPlaylistId) {
  const allItems = [];
  let nextPageToken = null;
  
  for (let page = 0; page < MAX_PAGES; page++) {
    if (!canSpend(QUOTA_COSTS['playlistItems.list'])) {
      console.log(`[channel-import] Quota limit reached at page ${page + 1}`);
      break;
    }
    
    let url = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${VIDEOS_PER_PAGE}&key=${YOUTUBE_API_KEY}`;
    if (nextPageToken) url += `&pageToken=${nextPageToken}`;
    
    const res = await fetch(url);
    const data = await res.json();
    
    if (!data.error) trackUsage(QUOTA_COSTS['playlistItems.list'], 'channel_import_playlist');
    
    if (data.error) {
      console.error(`[channel-import] playlistItems error: ${data.error.message}`);
      break;
    }
    
    if (data.items) allItems.push(...data.items);
    
    // Stop if no more pages
    if (!data.nextPageToken) break;
    nextPageToken = data.nextPageToken;
  }
  
  return allItems;
}

/**
 * Fetch video statistics in batches of 50
 */
async function fetchVideoStats(videoIds) {
  const allStats = [];
  
  // Process in chunks of 50 (API limit)
  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    
    if (!canSpend(QUOTA_COSTS['videos.list'])) {
      console.log(`[channel-import] Quota limit reached during stats fetch`);
      break;
    }
    
    const url = `${YOUTUBE_API_BASE}/videos?part=statistics,contentDetails&id=${batch.join(',')}&key=${YOUTUBE_API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    
    if (!data.error) trackUsage(QUOTA_COSTS['videos.list'], 'channel_import_stats');
    
    if (data.error) {
      console.error(`[channel-import] videos.list error: ${data.error.message}`);
      break;
    }
    
    if (data.items) allStats.push(...data.items);
  }
  
  return allStats;
}

// ============================================
// Main Route Handler
// ============================================

router.post('/api/channels/import', async (req, res) => {
  try {
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ success: false, error: 'YouTube API key not configured' });
    }
    
    const { input } = req.body;
    
    if (!input || typeof input !== 'string' || input.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Channel ID, URL, or @handle is required' });
    }
    
    // Step 1: Parse input and resolve to channel ID
    const parsed = parseChannelInput(input);
    const channelId = await resolveToChannelId(parsed);
    
    if (!channelId) {
      return res.status(404).json({ success: false, error: 'Channel not found. Please check the input and try again.' });
    }
    
    // Step 2: Check if channel already exists (for re-scan we continue, just note it)
    const existing = db.prepare('SELECT * FROM channels WHERE id = ?').get(channelId);
    const isRescan = !!existing;
    
    // Step 3: Fetch channel info from YouTube API
    if (!canSpend(QUOTA_COSTS['channels.list'])) {
      return res.status(429).json({ success: false, error: 'Daily YouTube API quota limit reached.' });
    }
    
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics,contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();
    if (!channelData.error) trackUsage(QUOTA_COSTS['channels.list'], 'channel_import_info');
    
    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ success: false, error: 'Channel not found' });
    }
    
    const channelInfo = channelData.items[0];
    const subscriberCount = parseInt(channelInfo.statistics?.subscriberCount) || 0;
    const channelName = channelInfo.snippet?.title || 'Unknown';
    const uploadsPlaylistId = channelInfo.contentDetails?.relatedPlaylists?.uploads;
    
    // Step 4: Subscriber threshold (1K minimum)
    if (subscriberCount < 1000) {
      return res.status(400).json({
        success: false,
        error: 'Channel doesn\'t meet criteria (less than 1K subscribers)',
        details: { channel_name: channelName, subscribers: subscriberCount },
      });
    }
    
    if (!uploadsPlaylistId) {
      return res.status(400).json({ success: false, error: 'Unable to access channel videos' });
    }
    
    // Step 5: Auto-detect niche (use existing niche for re-scans)
    const { nicheId, confidence } = isRescan
      ? { nicheId: existing.niche_id, confidence: existing.niche_confidence || 'low' }
      : autoDetectNiche(channelInfo);
    
    // Step 6: Fetch up to 200 videos with pagination
    const playlistItems = await fetchAllVideos(uploadsPlaylistId);
    
    if (!playlistItems || playlistItems.length === 0) {
      return res.status(400).json({ success: false, error: 'No videos found on channel' });
    }
    
    // Build title map and published_at map
    const titleMap = {};
    const publishedMap = {};
    for (const item of playlistItems) {
      const vid = item.snippet?.resourceId?.videoId;
      if (vid) {
        titleMap[vid] = item.snippet.title;
        publishedMap[vid] = item.snippet.publishedAt;
      }
    }
    
    // Step 7: Fetch video statistics in batches
    const videoIds = Object.keys(titleMap);
    const statsItems = await fetchVideoStats(videoIds);
    
    if (!statsItems || statsItems.length === 0) {
      return res.status(400).json({ success: false, error: 'Unable to fetch video statistics' });
    }
    
    // Step 8: Build video list, filter shorts, detect language
    const videos = statsItems
      .map(v => {
        const title = titleMap[v.id] || '';
        const duration = parseIsoDuration(v.contentDetails?.duration);
        const views = parseInt(v.statistics?.viewCount) || 0;
        
        return {
          video_id: v.id,
          title,
          views,
          durationSeconds: duration,
          published_at: publishedMap[v.id] || null,
          like_count: parseInt(v.statistics?.likeCount) || 0,
          comment_count: parseInt(v.statistics?.commentCount) || 0,
          lang: detectLanguage(title),
        };
      })
      .filter(v => !isVideoShort(v) && !isMusicNoise(v.title) && v.views > 0);
    
    if (videos.length < 5) {
      return res.status(400).json({
        success: false,
        error: `Not enough long-form videos found (${videos.length}/5 minimum)`,
      });
    }
    
    // Step 9: Calculate median views from ALL fetched videos (more stable)
    const viewCounts = videos.map(v => v.views);
    const medianViews = calculateMedian(viewCounts);
    
    // Step 10: Identify outliers (3x+ multiplier)
    const outliers = videos
      .map(v => ({
        ...v,
        multiplier: v.views / medianViews,
        tier: classifyTier(v.views / medianViews),
      }))
      .filter(v => v.tier !== null)
      .sort((a, b) => b.multiplier - a.multiplier);
    
    // Step 11: Store/update channel
    seedChannel(channelId, channelName, nicheId, subscriberCount,
      isRescan ? existing.notes : `Imported on ${new Date().toISOString()}`
    );
    
    // Update niche confidence if new
    if (!isRescan) {
      db.prepare('UPDATE channels SET niche_confidence = ?, detected_niche = ? WHERE id = ?')
        .run(confidence, nicheId, channelId);
    }
    
    // Update scan timestamp and median (from ALL videos, not just 50)
    updateChannelScan(channelId, medianViews, videos.length);
    
    // Also update last_scanned for nightly pipeline staleness tracking
    db.prepare('UPDATE channels SET last_scanned = datetime(?) WHERE id = ?')
      .run(new Date().toISOString(), channelId);
    
    // Step 12: Store outliers
    let newOutliers = 0;
    for (const outlier of outliers) {
      const isNew = storeOutlier({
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
      if (isNew) newOutliers++;
    }
    
    // Update lang on outliers
    for (const outlier of outliers) {
      db.prepare('UPDATE outliers SET lang = ? WHERE video_id = ?')
        .run(outlier.lang, outlier.video_id);
    }
    
    // Step 13: Response
    const nicheInfo = db.prepare('SELECT label FROM niches WHERE id = ?').get(nicheId);
    const topOutlier = outliers[0] || null;
    
    const totalOutliers = db.prepare('SELECT COUNT(*) as count FROM outliers WHERE channel_id = ?').get(channelId);
    
    return res.json({
      success: true,
      already_existed: isRescan,
      channel: {
        id: channelId,
        name: channelName,
        subscribers: subscriberCount,
        niche: nicheInfo?.label || nicheId,
        niche_confidence: confidence,
      },
      videos_scanned: videos.length,
      outliers_found: totalOutliers?.count || outliers.length,
      new_outliers: newOutliers,
      median_views: medianViews,
      language_breakdown: {
        en: outliers.filter(o => o.lang === 'en').length,
        other: outliers.filter(o => o.lang === 'other').length,
      },
      top_outlier: topOutlier ? {
        title: topOutlier.title,
        multiplier: Math.round(topOutlier.multiplier * 10) / 10,
        views: topOutlier.views,
        video_id: topOutlier.video_id,
      } : null,
    });
    
  } catch (error) {
    console.error('[channel-import] Error:', error);
    
    if (error.message.includes('quota')) {
      return res.status(429).json({ success: false, error: error.message });
    }
    
    return res.status(500).json({
      success: false,
      error: 'An unexpected error occurred',
      details: error.message,
    });
  }
});

module.exports = router;
