/**
 * Supadata API Client — alternative to YouTube Data API for video metadata.
 * 
 * Endpoints used:
 *   GET /youtube/channel/videos?id=CHANNEL_ID&type=video&limit=N
 *     → { videoIds: [...], shortIds: [...], liveIds: [...] }
 * 
 *   GET /youtube/video?id=VIDEO_ID
 *     → { id, title, duration, viewCount, likeCount, channel, thumbnail, uploadDate, ... }
 * 
 * Rate limit: max 2 requests/second (500ms between requests).
 */

const apiCache = require('./apiCache');
const API_BASE = 'https://api.supadata.ai/v1';
const API_KEY = process.env.SUPADATA_API_KEY;

const MIN_REQUEST_INTERVAL_MS = 500; // 2 req/s
let lastRequestTime = 0;

/**
 * Rate-limited fetch wrapper for Supadata API.
 */
async function supadataFetch(path, options = {}) {
  if (!API_KEY) {
    console.error('[supadata] No SUPADATA_API_KEY set in environment');
    return null;
  }

  // Enforce rate limit
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_INTERVAL_MS) {
    await new Promise(r => setTimeout(r, MIN_REQUEST_INTERVAL_MS - elapsed));
  }
  lastRequestTime = Date.now();

  const url = `${API_BASE}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout (was 30s)
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'x-api-key': API_KEY,
        ...options.headers,
      },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[supadata] ${res.status} ${res.statusText} — ${url}\n  ${body.slice(0, 300)}`);
      return null;
    }

    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error(`[supadata] Request timed out (10s): ${url}`);
    } else {
      console.error(`[supadata] Request failed: ${url} — ${err.message}`);
    }
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Get video IDs for a channel (long-form only, excludes Shorts).
 * Also returns shortIds for informational/caching purposes.
 * Cached for 24 hours.
 * 
 * @param {string} channelId - YouTube channel ID (e.g. UCX6OQ3DkcsbYNE6H8uQQuVA)
 * @param {number} maxResults - Max video IDs to return (1-5000, default 50)
 * @returns {{ videoIds: string[], shortIds: string[] } | null}
 */
async function getChannelVideos(channelId, maxResults = 50) {
  const cacheKey = `videos:${channelId}`;
  
  return await apiCache.cachedApiCall(cacheKey, 24, async () => {
    // Use type=all to get both videoIds and shortIds in one call
    const data = await supadataFetch(
      `/youtube/channel/videos?id=${encodeURIComponent(channelId)}&type=all&limit=${maxResults}`
    );
    if (!data) return null;

    return {
      videoIds: data.videoIds || [],
      shortIds: data.shortIds || [],
      liveIds: data.liveIds || [],
    };
  });
}

/**
 * Fetch metadata for a single video ID.
 * Cached for 24 hours (views can change, but structure stays).
 * 
 * @param {string} id - YouTube video ID
 * @returns {Object|null}
 */
async function fetchSingleVideoDetail(id) {
  const cacheKey = `video:${id}:details`;
  
  return await apiCache.cachedApiCall(cacheKey, 24, async () => {
    const data = await supadataFetch(`/youtube/video?id=${encodeURIComponent(id)}`);
    if (!data) return null;
    return {
      id: data.id,
      title: data.title || '',
      duration: data.duration || 0,
      viewCount: data.viewCount || 0,
      likeCount: data.likeCount || 0,
      channelId: data.channel?.id || '',
      channelName: data.channel?.name || '',
      thumbnail: data.thumbnail || '',
      publishedAt: data.uploadDate || '',
      tags: data.tags || [],
    };
  });
}

/**
 * Get detailed metadata for a list of video IDs.
 * Fetches in parallel chunks of 5 for speed (respecting rate limits).
 * 
 * @param {string[]} videoIds - Array of YouTube video IDs
 * @returns {Array<Object|null>} - Array of video metadata objects (null for failures)
 */
async function getVideoDetails(videoIds) {
  const results = [];
  const chunkSize = 5;

  for (let i = 0; i < videoIds.length; i += chunkSize) {
    const chunk = videoIds.slice(i, i + chunkSize);
    const chunkResults = await Promise.all(
      chunk.map(id => fetchSingleVideoDetail(id).catch(() => null))
    );
    results.push(...chunkResults);
  }

  return results;
}

module.exports = {
  getChannelVideos,
  getVideoDetails,
  fetchSingleVideoDetail, // Exported for testerSync.js
};
