/**
 * Channel Ingestion Pipeline
 * 
 * Progressive 4-stage pipeline for channel processing:
 * 1. IMPORT - Create channel record, fetch basic info
 * 2. FETCH - Pull last 50 videos, filter shorts/non-English
 * 3. ANALYZE - Calculate trimmed median, detect outliers, assign tiers
 * 4. INDEX - Write outliers to database with pattern detection
 */

const Database = require('better-sqlite3');
const path = require('path');
const { detectLanguageSync } = require('./languageDetector');
const { canSpend, trackUsage, getRemainingBudget, getQuotaStatus } = require('./apiQuota');

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const SCANNER_DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');

// Processing state
let processingState = {
  currentChannel: null,
  currentStage: null,
};

// Database connection
let db;
try {
  db = new Database(SCANNER_DB_PATH);
  db.pragma('journal_mode = WAL');
} catch (e) {
  console.error('[pipeline] Cannot open outlier-scanner.db:', e.message);
}

/**
 * Extract detectPatterns function from server.js
 */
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

/**
 * Check if we're approaching API limit
 */
function isApproachingApiLimit() {
  return getRemainingBudget() < 1000; // Less than 1000 units remaining
}

/**
 * STAGE 1: IMPORT
 * Create channel record, fetch basic info from YouTube if needed
 */
async function importChannel(channelId, channelName, nicheId, source = 'manual') {
  if (!db) throw new Error('Database not initialized');
  
  console.log(`[pipeline] Stage 1: Importing ${channelId} (${channelName})`);
  
  // Check if channel already exists
  const existing = db.prepare('SELECT id, pipeline_status, subscriber_count FROM channels WHERE id = ?').get(channelId);
  
  if (existing) {
    console.log(`[pipeline] Channel ${channelId} already exists with status: ${existing.pipeline_status}`);
    return { channelId, status: 'exists', pipeline_status: existing.pipeline_status };
  }
  
  let subscriberCount = 0;
  
  // Fetch channel info from YouTube API if subscriber count is 0
  if (subscriberCount === 0 && YOUTUBE_API_KEY) {
    try {
      // Check quota before API call
      if (!canSpend(1)) {
        console.warn(`[pipeline] Cannot import ${channelId}: API quota exhausted`);
        throw new Error('API quota exhausted');
      }
      
      const url = `${YOUTUBE_API_BASE}/channels?part=statistics,snippet&id=${channelId}&key=${YOUTUBE_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      
      // Track usage after successful call
      trackUsage(1, 'pipeline-import');
      
      if (data.items && data.items.length > 0) {
        subscriberCount = parseInt(data.items[0].statistics?.subscriberCount || 0);
        // Update channel name if we got a better one
        if (!channelName || channelName === channelId) {
          channelName = data.items[0].snippet?.title || channelId;
        }
        console.log(`[pipeline] Fetched channel info: ${channelName} (${subscriberCount} subscribers)`);
      }
    } catch (err) {
      console.error(`[pipeline] Failed to fetch channel info for ${channelId}:`, err.message);
    }
  }
  
  // Insert channel record
  try {
    db.prepare(`
      INSERT INTO channels (id, name, niche_id, subscriber_count, pipeline_status, pipeline_source, added_at)
      VALUES (?, ?, ?, ?, 'pending', ?, datetime('now'))
    `).run(channelId, channelName || channelId, nicheId || 'unknown', subscriberCount, source);
    
    console.log(`[pipeline] Channel ${channelId} imported with status: pending`);
    return { channelId, status: 'imported', pipeline_status: 'pending' };
  } catch (err) {
    console.error(`[pipeline] Failed to insert channel ${channelId}:`, err.message);
    throw err;
  }
}

/**
 * STAGE 2: FETCH
 * Pull last 50 videos from YouTube, filter shorts and non-English
 */
async function fetchVideos(channelId) {
  if (!db) throw new Error('Database not initialized');
  if (!YOUTUBE_API_KEY) throw new Error('YouTube API key not configured');
  
  console.log(`[pipeline] Stage 2: Fetching videos for ${channelId}`);
  processingState.currentStage = 'fetch';
  
  const channel = db.prepare('SELECT id, name FROM channels WHERE id = ?').get(channelId);
  if (!channel) {
    throw new Error(`Channel ${channelId} not found`);
  }
  
  // Clear existing pipeline_videos for this channel
  db.prepare('DELETE FROM pipeline_videos WHERE channel_id = ?').run(channelId);
  
  let allVideos = [];
  
  try {
    // Step 1: Get uploads playlist ID via channels.list (1 unit)
    if (!canSpend(1)) {
      console.warn(`[pipeline] Cannot fetch videos for ${channelId}: API quota exhausted`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'api_quota_exhausted', channelId);
      return { channelId, status: 'failed', reason: 'api_quota_exhausted' };
    }
    
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    const channelResponse = await fetch(channelUrl);
    
    if (!channelResponse.ok) {
      throw new Error(`HTTP ${channelResponse.status} error from YouTube API`);
    }
    
    const channelData = await channelResponse.json();
    trackUsage(1, 'pipeline-fetch');
    
    if (channelData.error) {
      throw new Error(channelData.error.message);
    }
    
    const uploadsPlaylistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) {
      console.log(`[pipeline] No uploads playlist found for ${channelId}`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'no_videos_found', channelId);
      return { channelId, status: 'failed', reason: 'no_videos_found' };
    }
    
    // Step 2: Get video IDs via playlistItems.list (1 unit)
    if (!canSpend(1)) {
      console.warn(`[pipeline] Cannot fetch playlist for ${channelId}: API quota exhausted`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'api_quota_exhausted', channelId);
      return { channelId, status: 'failed', reason: 'api_quota_exhausted' };
    }
    
    const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    const playlistResponse = await fetch(playlistUrl);
    
    if (!playlistResponse.ok) {
      throw new Error(`HTTP ${playlistResponse.status} error from YouTube API`);
    }
    
    const playlistData = await playlistResponse.json();
    trackUsage(1, 'pipeline-fetch');
    
    if (playlistData.error) {
      throw new Error(playlistData.error.message);
    }
    
    if (!playlistData.items || playlistData.items.length === 0) {
      console.log(`[pipeline] No videos found for ${channelId}`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'no_videos_found', channelId);
      return { channelId, status: 'failed', reason: 'no_videos_found' };
    }
    
    // Get video IDs from playlist items
    const videoIds = playlistData.items.map(item => item.snippet?.resourceId?.videoId).filter(Boolean);
    
    if (videoIds.length === 0) {
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'no_videos_found', channelId);
      return { channelId, status: 'failed', reason: 'no_videos_found' };
    }
    
    // Step 3: Get video details via videos.list (1 unit per batch of 50)
    if (!canSpend(1)) {
      console.warn(`[pipeline] Cannot fetch video details for ${channelId}: API quota exhausted`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'api_quota_exhausted', channelId);
      return { channelId, status: 'failed', reason: 'api_quota_exhausted' };
    }
    
    const videoUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`;
    const videoResponse = await fetch(videoUrl);
    
    if (!videoResponse.ok) {
      throw new Error(`HTTP ${videoResponse.status} error from YouTube API`);
    }
    
    const videoData = await videoResponse.json();
    trackUsage(1, 'pipeline-fetch');
    
    if (videoData.error) {
      throw new Error(videoData.error.message);
    }
    
    // Process videos
    let shortsCount = 0;
    let nonEnglishCount = 0;
    
    for (const item of videoData.items || []) {
      const videoId = item.id;
      const title = item.snippet?.title || '';
      const views = parseInt(item.statistics?.viewCount || 0);
      const publishedAt = item.snippet?.publishedAt;
      const thumbnailUrl = item.snippet?.thumbnails?.high?.url || 
                          item.snippet?.thumbnails?.medium?.url ||
                          item.snippet?.thumbnails?.default?.url;
      
      // Parse duration (PT1M30S format)
      const duration = item.contentDetails?.duration || 'PT0S';
      const durationSeconds = parseDuration(duration);
      
      // Filter shorts (< 180s)
      const isShort = durationSeconds < 180;
      if (isShort) {
        shortsCount++;
        continue;
      }
      
      // Filter non-English titles
      const isEnglish = detectLanguageSync(title) === 'en';
      if (!isEnglish) {
        nonEnglishCount++;
        continue;
      }
      
      allVideos.push({
        videoId,
        title,
        views,
        publishedAt,
        durationSeconds,
        thumbnailUrl,
      });
    }
    
    console.log(`[pipeline] ${channelId}: Found ${videoIds.length} videos, removed ${shortsCount} shorts, ${nonEnglishCount} non-English`);
    console.log(`[pipeline] ${channelId}: ${allVideos.length} eligible videos remaining`);
    
    // Check if we have enough videos
    if (allVideos.length < 5) {
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', 'insufficient_videos', channelId);
      return { channelId, status: 'failed', reason: 'insufficient_videos', videoCount: allVideos.length };
    }
    
    // Store videos in pipeline_videos table
    const insertStmt = db.prepare(`
      INSERT INTO pipeline_videos (video_id, channel_id, title, views, published_at, duration_seconds, thumbnail_url, is_english, is_short)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)
    `);
    
    for (const video of allVideos) {
      insertStmt.run(
        video.videoId,
        channelId,
        video.title,
        video.views,
        video.publishedAt,
        video.durationSeconds,
        video.thumbnailUrl
      );
    }
    
    // Update channel status
    db.prepare('UPDATE channels SET pipeline_status = ? WHERE id = ?').run('fetched', channelId);
    
    console.log(`[pipeline] ${channelId}: Fetched ${allVideos.length} videos, status → fetched`);
    return { channelId, status: 'fetched', videoCount: allVideos.length };
    
  } catch (err) {
    console.error(`[pipeline] Failed to fetch videos for ${channelId}:`, err.message);
    
    // Get current retry count
    const channel = db.prepare('SELECT retry_count FROM channels WHERE id = ?').get(channelId);
    const retryCount = (channel?.retry_count || 0) + 1;
    
    // Check if this is a transient error that should be retried
    const isTransientError = err.message.includes('429') || 
                            err.message.includes('500') || 
                            err.message.includes('502') || 
                            err.message.includes('503') ||
                            err.message.includes('ETIMEDOUT') ||
                            err.message.includes('ECONNRESET') ||
                            err.message.includes('API quota exhausted');
    
    if (isTransientError && retryCount < 3) {
      // Retry after 15 minutes
      const retryAfter = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      console.log(`[pipeline] ${channelId}: Transient error, scheduling retry ${retryCount}/3 after ${retryAfter}`);
      
      db.prepare('UPDATE channels SET pipeline_status = ?, retry_count = ?, retry_after = ?, failure_reason = ? WHERE id = ?')
        .run('pending', retryCount, retryAfter, err.message.substring(0, 255), channelId);
      
      return { channelId, status: 'retry', reason: err.message, retryCount, retryAfter };
    } else if (isTransientError && retryCount >= 3) {
      // Permanently failed after 3 retries
      console.log(`[pipeline] ${channelId}: Failed after ${retryCount} retries`);
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ?, retry_count = ? WHERE id = ?')
        .run('failed', 'api_error_after_retries', retryCount, channelId);
      
      return { channelId, status: 'failed', reason: 'api_error_after_retries', retryCount };
    } else {
      // Non-transient error - fail immediately
      db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
        .run('failed', err.message.substring(0, 255), channelId);
      
      return { channelId, status: 'failed', reason: err.message };
    }
  }
}

/**
 * Parse ISO 8601 duration to seconds
 */
function parseDuration(duration) {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * STAGE 3: ANALYZE
 * Calculate trimmed median, detect outliers, assign tiers
 */
function analyzeChannel(channelId) {
  if (!db) throw new Error('Database not initialized');
  
  console.log(`[pipeline] Stage 3: Analyzing ${channelId}`);
  processingState.currentStage = 'analyze';
  
  // Get all videos for this channel
  const videos = db.prepare('SELECT * FROM pipeline_videos WHERE channel_id = ? ORDER BY views DESC')
    .all(channelId);
  
  if (videos.length === 0) {
    console.error(`[pipeline] No videos found in pipeline_videos for ${channelId}`);
    db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
      .run('failed', 'no_videos_in_cache', channelId);
    return { channelId, status: 'failed', reason: 'no_videos_in_cache' };
  }
  
  // Calculate trimmed median (drop top/bottom 10%)
  const viewCounts = videos.map(v => v.views).sort((a, b) => a - b);
  const trimAmount = Math.floor(viewCounts.length * 0.1);
  const trimmedViews = trimAmount > 0 ? viewCounts.slice(trimAmount, -trimAmount) : viewCounts;
  
  const median = trimmedViews.length > 0 
    ? (trimmedViews.length % 2 === 1 
        ? trimmedViews[Math.floor(trimmedViews.length / 2)]
        : Math.round((trimmedViews[Math.floor(trimmedViews.length / 2) - 1] + trimmedViews[Math.floor(trimmedViews.length / 2)]) / 2))
    : viewCounts[Math.floor(viewCounts.length / 2)];
  
  console.log(`[pipeline] ${channelId}: Trimmed median = ${median} views (from ${videos.length} videos)`);
  
  if (median === 0) {
    console.error(`[pipeline] Median is 0 for ${channelId}`);
    db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
      .run('failed', 'zero_median', channelId);
    return { channelId, status: 'failed', reason: 'zero_median' };
  }
  
  // Calculate multipliers and assign tiers
  const outliers = [];
  for (const video of videos) {
    const multiplier = video.views / median;
    const tier = getTier(multiplier, video.views);
    
    if (tier) {
      outliers.push({
        ...video,
        multiplier: Math.round(multiplier * 100) / 100,
        tier,
        channel_median: median,
      });
    }
  }
  
  console.log(`[pipeline] ${channelId}: Found ${outliers.length} outliers (3x+)`);
  
  // Update channel with median
  db.prepare('UPDATE channels SET median_views = ?, pipeline_status = ?, total_videos_scanned = ? WHERE id = ?')
    .run(median, 'analyzed', videos.length, channelId);
  
  return { channelId, status: 'analyzed', median, outlierCount: outliers.length, totalVideos: videos.length };
}

/**
 * Get tier based on multiplier and views
 */
function getTier(multiplier, views) {
  if (multiplier < 3) return null;
  
  // mega-viral: 10x+ AND 500K+ views
  if (multiplier >= 10 && views >= 500000) return 'mega-viral';
  
  // viral: 5x+ AND 100K+ views
  if (multiplier >= 5 && views >= 100000) return 'viral';
  
  // strong: 3x+ AND 50K+ views (or 3x+ AND 500K+ views)
  if (multiplier >= 3 && views >= 50000) return 'strong';
  
  // notable: 3x+ but under 50K views
  return 'notable';
}

/**
 * STAGE 4: INDEX
 * Write outliers to outliers table with pattern detection
 */
function indexOutliers(channelId) {
  if (!db) throw new Error('Database not initialized');
  
  console.log(`[pipeline] Stage 4: Indexing outliers for ${channelId}`);
  processingState.currentStage = 'index';
  
  // Get channel info
  const channel = db.prepare('SELECT id, name, niche_id, median_views FROM channels WHERE id = ?').get(channelId);
  if (!channel) {
    throw new Error(`Channel ${channelId} not found`);
  }
  
  // Get analyzed videos with tiers
  const videos = db.prepare('SELECT * FROM pipeline_videos WHERE channel_id = ?').all(channelId);
  
  if (videos.length === 0) {
    console.error(`[pipeline] No videos found for ${channelId}`);
    return { channelId, status: 'completed', outliersIndexed: 0 };
  }
  
  const median = channel.median_views;
  if (!median || median === 0) {
    console.error(`[pipeline] No median found for ${channelId}`);
    return { channelId, status: 'completed', outliersIndexed: 0 };
  }
  
  // Calculate outliers
  const outliers = [];
  for (const video of videos) {
    const multiplier = video.views / median;
    const tier = getTier(multiplier, video.views);
    
    if (tier) {
      const patterns = detectPatterns(video.title);
      outliers.push({
        video_id: video.video_id,
        channel_id: channelId,
        niche_id: channel.niche_id,
        title: video.title,
        views: video.views,
        channel_median: median,
        multiplier: Math.round(multiplier * 100) / 100,
        tier,
        published_at: video.published_at,
        duration_seconds: video.duration_seconds,
        thumbnail_url: video.thumbnail_url,
        detected_patterns: JSON.stringify(patterns),
      });
    }
  }
  
  if (outliers.length === 0) {
    console.log(`[pipeline] ${channelId}: No outliers to index`);
    db.prepare('UPDATE channels SET pipeline_status = ?, last_scanned_at = datetime(\'now\') WHERE id = ?')
      .run('ready', channelId);
    return { channelId, status: 'completed', outliersIndexed: 0 };
  }
  
  // UPSERT outliers
  const upsertStmt = db.prepare(`
    INSERT INTO outliers (
      video_id, channel_id, niche_id, title, views, channel_median, multiplier, tier,
      published_at, duration_seconds, thumbnail_url, detected_patterns, first_seen_at, last_seen_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(video_id) DO UPDATE SET
      views = excluded.views,
      channel_median = excluded.channel_median,
      multiplier = excluded.multiplier,
      tier = excluded.tier,
      detected_patterns = excluded.detected_patterns,
      last_seen_at = datetime('now')
  `);
  
  for (const outlier of outliers) {
    upsertStmt.run(
      outlier.video_id,
      outlier.channel_id,
      outlier.niche_id,
      outlier.title,
      outlier.views,
      outlier.channel_median,
      outlier.multiplier,
      outlier.tier,
      outlier.published_at,
      outlier.duration_seconds,
      outlier.thumbnail_url,
      outlier.detected_patterns
    );
  }
  
  // Update channel status
  db.prepare(`
    UPDATE channels 
    SET pipeline_status = ?, 
        last_scanned_at = datetime('now'),
        notes = ?
    WHERE id = ?
  `).run('ready', `${outliers.length} outliers`, channelId);
  
  console.log(`[pipeline] ${channelId}: Indexed ${outliers.length} outliers, status → ready`);
  return { channelId, status: 'completed', outliersIndexed: outliers.length };
}

/**
 * Process a single channel through all stages
 */
async function processChannel(channelId) {
  if (!db) throw new Error('Database not initialized');
  
  const channel = db.prepare('SELECT id, name, pipeline_status FROM channels WHERE id = ?').get(channelId);
  if (!channel) {
    throw new Error(`Channel ${channelId} not found`);
  }
  
  processingState.currentChannel = channel.name || channelId;
  
  console.log(`[pipeline] Processing ${channel.name}: ${channel.pipeline_status} → ...`);
  
  try {
    // Stage 2: FETCH (if pending)
    if (channel.pipeline_status === 'pending') {
      const fetchResult = await fetchVideos(channelId);
      if (fetchResult.status === 'failed') {
        return fetchResult;
      }
    }
    
    // Stage 3: ANALYZE (if fetched)
    const currentStatus = db.prepare('SELECT pipeline_status FROM channels WHERE id = ?').get(channelId).pipeline_status;
    if (currentStatus === 'fetched') {
      const analyzeResult = analyzeChannel(channelId);
      if (analyzeResult.status === 'failed') {
        return analyzeResult;
      }
    }
    
    // Stage 4: INDEX (if analyzed)
    const finalStatus = db.prepare('SELECT pipeline_status FROM channels WHERE id = ?').get(channelId).pipeline_status;
    if (finalStatus === 'analyzed') {
      return indexOutliers(channelId);
    }
    
    return { channelId, status: 'completed' };
    
  } catch (err) {
    console.error(`[pipeline] Error processing ${channelId}:`, err);
    db.prepare('UPDATE channels SET pipeline_status = ?, failure_reason = ? WHERE id = ?')
      .run('failed', err.message.substring(0, 255), channelId);
    return { channelId, status: 'failed', error: err.message };
  } finally {
    processingState.currentChannel = null;
    processingState.currentStage = null;
  }
}

/**
 * Background processor - runs every 5 minutes
 */
async function runPipelineProcessor() {
  if (!db) {
    console.error('[pipeline] Database not initialized');
    return;
  }
  
  if (isApproachingApiLimit()) {
    console.log('[pipeline] Approaching API limit, skipping this run');
    return;
  }
  
  console.log('[pipeline] Running pipeline processor...');
  
  try {
    // Get next batch of non-ready channels
    // Skip channels with retry_after in the future
    const channels = db.prepare(`
      SELECT id, name, pipeline_status, added_at, retry_count, retry_after
      FROM channels
      WHERE pipeline_status IN ('pending', 'fetched', 'analyzed')
        AND (retry_after IS NULL OR datetime(retry_after) <= datetime('now'))
      ORDER BY added_at ASC
      LIMIT 10
    `).all();
    
    if (channels.length === 0) {
      console.log('[pipeline] No channels to process');
      return;
    }
    
    console.log(`[pipeline] Processing ${channels.length} channels...`);
    
    for (const channel of channels) {
      if (isApproachingApiLimit()) {
        console.log('[pipeline] Approaching API limit, stopping batch');
        break;
      }
      
      try {
        const result = await processChannel(channel.id);
        console.log(`[pipeline] ${channel.name}: ${result.status}`);
      } catch (err) {
        console.error(`[pipeline] Error processing ${channel.id}:`, err.message);
      }
    }
    
  } catch (err) {
    console.error('[pipeline] Processor error:', err);
  }
}

/**
 * Get pipeline status for API endpoint
 */
function getPipelineStatus() {
  if (!db) {
    return { error: 'Database not initialized' };
  }
  
  try {
    // Count channels by status
    const counts = {};
    const countRows = db.prepare('SELECT pipeline_status, COUNT(*) as count FROM channels GROUP BY pipeline_status').all();
    
    for (const row of countRows) {
      counts[row.pipeline_status] = row.count;
    }
    
    // Get API quota
    const apiQuota = getQuotaStatus();
    
    // Estimate completion time
    const pendingCount = (counts.pending || 0) + (counts.fetched || 0) + (counts.analyzed || 0);
    const estimatedMinutes = pendingCount > 0 ? Math.ceil(pendingCount / 2) * 5 : 0; // ~2 channels per 5min run
    
    return {
      counts: {
        pending: counts.pending || 0,
        fetched: counts.fetched || 0,
        analyzed: counts.analyzed || 0,
        ready: counts.ready || 0,
        failed: counts.failed || 0,
      },
      processing: processingState.currentChannel ? {
        channel: processingState.currentChannel,
        stage: processingState.currentStage || 'unknown',
      } : null,
      dailyApiUnits: apiQuota.used,
      apiUnitLimit: apiQuota.limit,
      estimatedCompletionMinutes: estimatedMinutes,
    };
  } catch (err) {
    console.error('[pipeline] Error getting status:', err);
    return { error: err.message };
  }
}

/**
 * Reprocess existing channels (Stage 3-4 only, using cached videos)
 */
function reprocessExistingChannels() {
  if (!db) throw new Error('Database not initialized');
  
  console.log('[pipeline] Starting reprocessing of existing channels...');
  
  // Get all 'ready' channels (these were scanned before)
  const channels = db.prepare(`
    SELECT id, name, pipeline_status 
    FROM channels 
    WHERE pipeline_status = 'ready'
  `).all();
  
  console.log(`[pipeline] Found ${channels.length} ready channels to reprocess`);
  
  let reprocessed = 0;
  let failed = 0;
  
  for (const channel of channels) {
    try {
      // Check if we have cached videos in pipeline_videos
      const videoCount = db.prepare('SELECT COUNT(*) as count FROM pipeline_videos WHERE channel_id = ?')
        .get(channel.id).count;
      
      if (videoCount === 0) {
        console.log(`[pipeline] No cached videos for ${channel.name}, marking for re-fetch`);
        db.prepare('UPDATE channels SET pipeline_status = ? WHERE id = ?').run('pending', channel.id);
        continue;
      }
      
      // Re-run Stage 3 (analyze)
      const analyzeResult = analyzeChannel(channel.id);
      if (analyzeResult.status === 'failed') {
        console.error(`[pipeline] Failed to analyze ${channel.name}`);
        failed++;
        continue;
      }
      
      // Re-run Stage 4 (index)
      const indexResult = indexOutliers(channel.id);
      if (indexResult.status === 'completed') {
        console.log(`[pipeline] Reprocessed ${channel.name}: ${indexResult.outliersIndexed} outliers`);
        reprocessed++;
      } else {
        failed++;
      }
      
    } catch (err) {
      console.error(`[pipeline] Error reprocessing ${channel.name}:`, err.message);
      failed++;
    }
  }
  
  console.log(`[pipeline] Reprocessing complete: ${reprocessed} success, ${failed} failed`);
  return { reprocessed, failed };
}

/**
 * Backfill null published_at dates
 * One-time function to fetch missing publish dates from YouTube API
 */
async function backfillPublishDates() {
  if (!db) {
    console.error('[backfill] Database not initialized');
    return { success: false, error: 'Database not initialized' };
  }
  
  if (!YOUTUBE_API_KEY) {
    console.error('[backfill] YouTube API key not configured');
    return { success: false, error: 'YouTube API key not configured' };
  }
  
  console.log('[backfill] Starting backfill of null published_at dates...');
  
  try {
    // Get all video IDs with null published_at
    const nullVideos = db.prepare('SELECT video_id FROM outliers WHERE published_at IS NULL').all();
    
    if (nullVideos.length === 0) {
      console.log('[backfill] No videos with null published_at found');
      return { success: true, updated: 0, message: 'No videos to backfill' };
    }
    
    console.log(`[backfill] Found ${nullVideos.length} videos with null published_at`);
    
    // Batch into groups of 50 (YouTube API limit per request)
    const videoIds = nullVideos.map(v => v.video_id);
    const batches = [];
    for (let i = 0; i < videoIds.length; i += 50) {
      batches.push(videoIds.slice(i, i + 50));
    }
    
    let totalUpdated = 0;
    let errors = 0;
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      
      // Check quota before API call (1 unit per batch of 50)
      if (!canSpend(1)) {
        console.warn(`[backfill] API quota exhausted at batch ${i + 1}/${batches.length}. Updated ${totalUpdated} so far.`);
        return { 
          success: false, 
          updated: totalUpdated, 
          remaining: videoIds.length - totalUpdated,
          error: 'API quota exhausted' 
        };
      }
      
      try {
        const url = `${YOUTUBE_API_BASE}/videos?part=snippet&id=${batch.join(',')}&key=${YOUTUBE_API_KEY}`;
        const response = await fetch(url);
        
        if (!response.ok) {
          console.error(`[backfill] HTTP ${response.status} error from YouTube API`);
          errors++;
          continue;
        }
        
        const data = await response.json();
        trackUsage(1, 'backfill');
        
        if (data.error) {
          console.error(`[backfill] YouTube API error:`, data.error.message);
          errors++;
          continue;
        }
        
        // Update each video with its published_at date
        for (const item of data.items || []) {
          const videoId = item.id;
          const publishedAt = item.snippet?.publishedAt;
          
          if (publishedAt) {
            // Update outliers table
            db.prepare('UPDATE outliers SET published_at = ? WHERE video_id = ?')
              .run(publishedAt, videoId);
            
            // Also update pipeline_videos table if the video exists there
            const pipelineVideo = db.prepare('SELECT video_id FROM pipeline_videos WHERE video_id = ?').get(videoId);
            if (pipelineVideo) {
              db.prepare('UPDATE pipeline_videos SET published_at = ? WHERE video_id = ?')
                .run(publishedAt, videoId);
            }
            
            totalUpdated++;
          }
        }
        
        console.log(`[backfill] Batch ${i + 1}/${batches.length}: Updated ${data.items?.length || 0} videos`);
        
        // Small delay between batches to be nice to the API
        if (i < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
        
      } catch (err) {
        console.error(`[backfill] Error processing batch ${i + 1}:`, err.message);
        errors++;
      }
    }
    
    // Verify completion
    const stillNull = db.prepare('SELECT COUNT(*) as count FROM outliers WHERE published_at IS NULL').get();
    
    console.log(`[backfill] Complete! Updated ${totalUpdated} videos, ${errors} errors, ${stillNull.count} still null`);
    
    return {
      success: stillNull.count === 0,
      updated: totalUpdated,
      errors,
      stillNull: stillNull.count
    };
    
  } catch (err) {
    console.error('[backfill] Backfill failed:', err);
    return { success: false, error: err.message };
  }
}

// ─── BACKFILL ───────────────────────────────────────────────────────────────

// Backfill processing state (for status endpoint)
let backfillState = {
  running: false,
  startedAt: null,
  channelsTotal: 0,
  channelsDone: 0,
  currentChannel: null,
  results: [],
  stoppedReason: null,
};

/**
 * Backfill more videos for a single channel that currently only has ~50.
 * Uses INSERT OR IGNORE so existing videos are untouched.
 */
async function backfillChannelVideos(channelId, options = {}) {
  const maxPages = options.maxPages || 10;
  const cutoffDate = options.cutoffDate || '2024-02-16';
  const cutoff = new Date(cutoffDate);

  if (!db) throw new Error('Database not initialized');
  if (!YOUTUBE_API_KEY) throw new Error('YouTube API key not configured');

  console.log(`[backfill] Starting backfill for ${channelId} (maxPages=${maxPages}, cutoff=${cutoffDate})`);

  // Get existing video IDs so we can count genuinely new ones
  const existingIds = new Set(
    db.prepare('SELECT video_id FROM pipeline_videos WHERE channel_id = ?').all(channelId).map(r => r.video_id)
  );

  let newVideosAdded = 0;
  let totalPages = 0;
  let stoppedReason = 'complete';

  try {
    // Step 1: Get uploads playlist ID (1 unit)
    if (!canSpend(1)) return { channelId, newVideosAdded: 0, totalPages: 0, stoppedReason: 'quota_exhausted' };

    const chUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    const chResp = await fetch(chUrl);
    const chData = await chResp.json();
    trackUsage(1, 'backfill');

    const uploadsPlaylistId = chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) return { channelId, newVideosAdded: 0, totalPages: 0, stoppedReason: 'no_uploads_playlist' };

    // Step 2: Paginate through playlistItems
    let nextPageToken = null;

    do {
      if (!canSpend(2)) { stoppedReason = 'quota_exhausted'; break; } // 1 for playlist + 1 for details

      let plUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
      if (nextPageToken) plUrl += `&pageToken=${nextPageToken}`;

      const plResp = await fetch(plUrl);
      const plData = await plResp.json();
      trackUsage(1, 'backfill');
      totalPages++;

      if (!plData.items || plData.items.length === 0) { stoppedReason = 'no_more_items'; break; }

      // Check if oldest item on this page is before cutoff
      let oldestOnPage = null;
      const videoIds = [];
      for (const item of plData.items) {
        const vid = item.snippet?.resourceId?.videoId;
        if (!vid) continue;
        videoIds.push(vid);
        const pub = item.snippet?.publishedAt;
        if (pub) {
          const d = new Date(pub);
          if (!oldestOnPage || d < oldestOnPage) oldestOnPage = d;
        }
      }

      if (videoIds.length === 0) { stoppedReason = 'no_more_items'; break; }

      // Fetch video details (1 unit)
      if (!canSpend(1)) { stoppedReason = 'quota_exhausted'; break; }

      const vUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`;
      const vResp = await fetch(vUrl);
      const vData = await vResp.json();
      trackUsage(1, 'backfill');

      // Process and insert
      const insertStmt = db.prepare(`
        INSERT OR IGNORE INTO pipeline_videos (video_id, channel_id, title, views, published_at, duration_seconds, thumbnail_url, is_english, is_short)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)
      `);

      for (const item of vData.items || []) {
        const videoId = item.id;
        const title = item.snippet?.title || '';
        const views = parseInt(item.statistics?.viewCount || 0);
        const publishedAt = item.snippet?.publishedAt;
        const thumbnailUrl = item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url;
        const durationSeconds = parseDuration(item.contentDetails?.duration || 'PT0S');

        // Skip shorts
        if (durationSeconds < 180) continue;
        // Skip non-English
        if (detectLanguageSync(title) !== 'en') continue;

        insertStmt.run(videoId, channelId, title, views, publishedAt, durationSeconds, thumbnailUrl);
        if (!existingIds.has(videoId)) newVideosAdded++;
      }

      // Check cutoff
      if (oldestOnPage && oldestOnPage < cutoff) { stoppedReason = 'reached_cutoff'; break; }

      // Check max pages
      if (totalPages >= maxPages) { stoppedReason = 'max_pages'; break; }

      nextPageToken = plData.nextPageToken || null;
      if (!nextPageToken) stoppedReason = 'complete';

      // Small delay between pages
      await new Promise(r => setTimeout(r, 200));

    } while (nextPageToken);

    console.log(`[backfill] ${channelId}: Added ${newVideosAdded} new videos over ${totalPages} pages (${stoppedReason})`);

    // Re-analyze if we added videos
    if (newVideosAdded > 0) {
      analyzeChannel(channelId);
      indexOutliers(channelId);
      console.log(`[backfill] ${channelId}: Re-analyzed with expanded dataset`);
    }

    return { channelId, newVideosAdded, totalPages, stoppedReason };

  } catch (err) {
    console.error(`[backfill] Error for ${channelId}:`, err.message);
    return { channelId, newVideosAdded, totalPages, stoppedReason: 'error: ' + err.message };
  }
}

/**
 * Backfill all channels that have exactly 50 pipeline_videos.
 */
async function backfillAllChannels(options = {}) {
  const maxPages = options.maxPages || 10;
  const cutoffDate = options.cutoffDate || '2024-02-16';
  const minQuota = 500;

  if (!db) throw new Error('Database not initialized');

  // Find channels with exactly 50 videos
  const channels = db.prepare(`
    SELECT c.id, c.name, COUNT(pv.video_id) as video_count
    FROM channels c
    JOIN pipeline_videos pv ON pv.channel_id = c.id
    WHERE c.pipeline_status = 'ready'
    GROUP BY c.id
    HAVING video_count = 50
    ORDER BY c.name
  `).all();

  console.log(`[backfill] Found ${channels.length} channels with exactly 50 videos to backfill`);

  backfillState = {
    running: true,
    startedAt: new Date().toISOString(),
    channelsTotal: channels.length,
    channelsDone: 0,
    currentChannel: null,
    results: [],
    stoppedReason: null,
  };

  let totalNewVideos = 0;

  for (const channel of channels) {
    if (getRemainingBudget() < minQuota) {
      console.log(`[backfill] Quota below ${minQuota}, stopping`);
      backfillState.stoppedReason = 'quota_low';
      break;
    }

    backfillState.currentChannel = channel.name || channel.id;
    console.log(`[backfill] Processing ${channel.name} (${backfillState.channelsDone + 1}/${channels.length})`);

    const result = await backfillChannelVideos(channel.id, { maxPages, cutoffDate });
    backfillState.results.push(result);
    backfillState.channelsDone++;
    totalNewVideos += result.newVideosAdded;

    // Delay between channels
    await new Promise(r => setTimeout(r, 1000));
  }

  backfillState.running = false;
  backfillState.currentChannel = null;
  if (!backfillState.stoppedReason) backfillState.stoppedReason = 'complete';

  console.log(`[backfill] Done. ${backfillState.channelsDone}/${channels.length} channels, ${totalNewVideos} new videos total`);

  return {
    channelsProcessed: backfillState.channelsDone,
    channelsTotal: channels.length,
    totalNewVideos,
    stoppedReason: backfillState.stoppedReason,
    results: backfillState.results,
  };
}

function getBackfillStatus() {
  return { ...backfillState };
}

/**
 * Get API quota status (wrapper for backward compatibility)
 */
function getApiQuotaStatus() {
  return getQuotaStatus();
}

/**
 * Start the background processor
 */
function startPipelineProcessor() {
  console.log('[pipeline] Starting background processor (5 minute interval)');
  
  // Run immediately
  runPipelineProcessor().catch(err => {
    console.error('[pipeline] Initial processor run failed:', err);
  });
  
  // Then every 5 minutes
  setInterval(() => {
    runPipelineProcessor().catch(err => {
      console.error('[pipeline] Processor run failed:', err);
    });
  }, 5 * 60 * 1000);
}

module.exports = {
  importChannel,
  fetchVideos,
  analyzeChannel,
  indexOutliers,
  processChannel,
  getPipelineStatus,
  startPipelineProcessor,
  reprocessExistingChannels,
  getApiQuotaStatus,
  backfillPublishDates,
  backfillChannelVideos,
  backfillAllChannels,
  getBackfillStatus,
};
