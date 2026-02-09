/**
 * Video Cache — smart caching layer with refresh strategy and Shorts filtering.
 * 
 * Uses server/videoCache.db.js for storage and server/supadata.js for fetching.
 * 
 * Refresh strategy (based on video age):
 *   < 7 days old:   refresh if last_updated > 24h ago
 *   7-30 days old:  refresh if last_updated > 3 days ago
 *   30-90 days old: refresh if last_updated > 7 days ago
 *   90+ days old:   never refresh
 *   Not in cache:   always fetch
 */

const cacheDb = require('./videoCache.db.js');
const supadata = require('./supadata.js');

// ============================================
// Shorts Detection
// ============================================

const SHORTS_TITLE_REGEX = /#shorts?\b/i;
const MAX_DURATION_SHORT = 180; // seconds

/**
 * Determine if a video should be classified as a Short.
 * @param {{ title: string, duration: number }} video
 * @param {boolean} isKnownShort - true if Supadata classified it as a Short
 * @returns {boolean}
 */
function classifyAsShort(video, isKnownShort = false) {
  if (isKnownShort) return true;
  if (SHORTS_TITLE_REGEX.test(video.title || '')) return true;
  if (typeof video.duration === 'number' && video.duration > 0 && video.duration < MAX_DURATION_SHORT) return true;
  // All-caps single-word titles under 60 chars (common Shorts pattern)
  const t = (video.title || '').trim();
  if (t.length > 0 && t.length < 60 && t === t.toUpperCase() && !t.includes(' ')) return true;
  return false;
}

// ============================================
// Refresh Strategy
// ============================================

const ONE_HOUR = 3600 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

/**
 * Determine if a cached video needs refreshing based on its age and staleness.
 * @param {Object} cachedVideo - Row from video_cache table
 * @returns {boolean}
 */
function needsRefresh(cachedVideo) {
  if (!cachedVideo) return true;

  const publishedAt = new Date(cachedVideo.published_at).getTime();
  const lastUpdated = new Date(cachedVideo.last_updated).getTime();
  const now = Date.now();
  const videoAge = now - publishedAt;
  const staleness = now - lastUpdated;

  if (videoAge < 7 * ONE_DAY) return staleness > ONE_DAY;           // < 7d: refresh daily
  if (videoAge < 30 * ONE_DAY) return staleness > 3 * ONE_DAY;      // 7-30d: every 3 days
  if (videoAge < 90 * ONE_DAY) return staleness > 7 * ONE_DAY;      // 30-90d: weekly
  return false;                                                       // 90d+: never
}

// ============================================
// Core Functions
// ============================================

/**
 * Get cached videos for a channel (excluding Shorts).
 * @param {string} channelId
 * @returns {Object[]} Array of video objects
 */
function getCachedVideos(channelId) {
  return cacheDb.getVideosByChannel.all(channelId);
}

/**
 * Check if a channel has any cached data.
 * @param {string} channelId
 * @returns {boolean}
 */
function hasCachedData(channelId) {
  const videos = cacheDb.getAllVideosByChannel.all(channelId);
  return videos.length > 0;
}

/**
 * Check if a channel's cache is fresh enough to skip refetching.
 * Returns true if most videos don't need refresh.
 * @param {string} channelId
 * @returns {boolean}
 */
function isCacheFresh(channelId) {
  const videos = cacheDb.getAllVideosByChannel.all(channelId);
  if (videos.length === 0) return false;

  const staleCount = videos.filter(v => needsRefresh(v)).length;
  // Consider cache fresh if < 20% of videos need refresh
  return staleCount / videos.length < 0.2;
}

/**
 * Refresh a channel's videos from Supadata and store in cache.
 * @param {string} channelId
 * @param {number} maxResults - Max videos to fetch (default 50)
 * @returns {{ videos: Object[], shortsFiltered: number, source: string } | null}
 */
async function refreshChannel(channelId, maxResults = 50) {
  console.log(`[videoCache] Refreshing channel ${channelId} via Supadata...`);

  // Step 1: Get video IDs (and Short IDs) from Supadata
  const channelData = await supadata.getChannelVideos(channelId, maxResults);
  if (!channelData) {
    console.error(`[videoCache] Failed to get video list for ${channelId}`);
    return null;
  }

  const { videoIds, shortIds } = channelData;
  const shortIdSet = new Set(shortIds || []);

  console.log(`[videoCache] Channel ${channelId}: ${videoIds.length} videos, ${shortIds.length} shorts from Supadata`);

  if (videoIds.length === 0 && shortIds.length === 0) {
    return { videos: [], shortsFiltered: 0, source: 'supadata' };
  }

  // Step 2: Fetch metadata for long-form videos
  const details = await supadata.getVideoDetails(videoIds);

  // Step 3: Store in cache
  let shortsFiltered = shortIds.length; // Already excluded by Supadata
  const videoRows = [];

  for (const v of details) {
    if (!v) continue;
    const isShort = classifyAsShort(v, shortIdSet.has(v.id));
    if (isShort) shortsFiltered++;

    videoRows.push({
      video_id: v.id,
      channel_id: channelId,
      title: v.title,
      views: v.viewCount,
      duration_seconds: v.duration,
      published_at: v.publishedAt,
      is_short: isShort ? 1 : 0,
      thumbnail_url: v.thumbnail,
    });
  }

  // Also store Shorts (marked) so we know about them
  // We won't fetch their details to save API calls — just mark them
  for (const sid of shortIds) {
    videoRows.push({
      video_id: sid,
      channel_id: channelId,
      title: null,
      views: null,
      duration_seconds: null,
      published_at: null,
      is_short: 1,
      thumbnail_url: null,
    });
  }

  if (videoRows.length > 0) {
    cacheDb.upsertMany(videoRows);
  }

  // Return non-short videos only
  const cached = getCachedVideos(channelId);
  console.log(`[videoCache] Stored ${videoRows.length} videos, ${shortsFiltered} shorts filtered. Returning ${cached.length} long-form.`);

  return {
    videos: cached,
    shortsFiltered,
    source: 'supadata',
  };
}

/**
 * Get cache statistics.
 */
function getStats() {
  const total = cacheDb.getTotalVideos.get().count;
  const channels = cacheDb.getChannelCount.get().count;
  const shorts = cacheDb.getShortsCount.get().count;
  const dates = cacheDb.getDateRange.get();

  return {
    totalVideos: total,
    totalChannels: channels,
    totalShortsFiltered: shorts,
    oldestVideo: dates.oldest,
    newestVideo: dates.newest,
  };
}

/**
 * Update published_at for a single video in the cache.
 */
function updatePublishedAt(videoId, publishedAt) {
  try {
    cacheDb.db.prepare('UPDATE video_cache SET published_at = ? WHERE video_id = ?').run(publishedAt, videoId);
  } catch (err) {
    console.error(`[videoCache] Failed to update published_at for ${videoId}:`, err.message);
  }
}

module.exports = {
  getCachedVideos,
  hasCachedData,
  isCacheFresh,
  refreshChannel,
  needsRefresh,
  classifyAsShort,
  getStats,
  updatePublishedAt,
};
