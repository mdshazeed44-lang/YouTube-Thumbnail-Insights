/**
 * Outlier Engine — detects videos that massively outperform their channel's median.
 *
 * Data sources:
 *   - video_cache table in data/video-cache.db (via server/videoCache.js)
 *   - channels + niches tables in data/outlier-scanner.db (for niche mapping)
 *   - Supadata API via server/videoCache.js (on cache miss)
 */

const videoCache = require('./videoCache');
const apiCache = require('./apiCache');
const Database = require('better-sqlite3');
const path = require('path');

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const { canSpend, trackUsage } = require('./apiQuota');

// ── BUGFIX #5: Language filter — detect non-Latin scripts ──
// Covers: Chinese, Japanese, Korean, Arabic, Cyrillic, Thai, Hebrew, Devanagari, etc.
const NON_LATIN_REGEX = /[\u3000-\u9fff\u{1f300}-\u{1f9ff}\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f\u1100-\u11ff\u0590-\u05ff\u0900-\u097f]/u;

/**
 * Check if a video title contains non-Latin characters (non-English).
 * @param {string} title
 * @returns {boolean} true if non-English script detected
 */
function isNonEnglish(title) {
  if (!title) return false;
  return NON_LATIN_REGEX.test(title);
}

/**
 * Fetch publishedAt dates from YouTube Data API for a batch of video IDs.
 * Returns a Map of videoId → ISO date string.
 * Now cached per video with 7-day TTL.
 */
async function fetchPublishDates(videoIds) {
  const dates = new Map();
  if (!YOUTUBE_API_KEY || videoIds.length === 0) return dates;

  // Process each video individually with caching
  for (const videoId of videoIds) {
    try {
      const cacheKey = `video:${videoId}:publishDate`;
      const publishedAt = await apiCache.cachedApiCall(cacheKey, 168, async () => {
        // Check quota before YouTube API call
        if (!canSpend(1)) {
          console.warn(`[outlierEngine] Quota limit reached, skipping publish date fetch for ${videoId}`);
          return null;
        }
        // Fetch from YouTube Data API
        const url = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet&fields=items(id,snippet/publishedAt)&key=${YOUTUBE_API_KEY}`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timeout);
          
          if (!res.ok) {
            console.error(`[outlierEngine] YouTube API ${res.status} for ${videoId}: ${await res.text().catch(() => '')}`);
            return null;
          }
          
          trackUsage(1, 'outlier_engine_publish_date');
          const data = await res.json();
          const item = data.items?.[0];
          return item?.snippet?.publishedAt || null;
        } catch (err) {
          clearTimeout(timeout);
          console.error(`[outlierEngine] YouTube API date fetch failed for ${videoId}: ${err.message}`);
          return null;
        }
      });
      
      if (publishedAt) {
        dates.set(videoId, publishedAt);
      }
    } catch (err) {
      console.error(`[outlierEngine] Error fetching publish date for ${videoId}:`, err.message);
    }
  }

  return dates;
}

const SCANNER_DB = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
let scannerDb;
try {
  scannerDb = new Database(SCANNER_DB);
  scannerDb.pragma('journal_mode = WAL');
} catch (e) {
  console.error('[outlierEngine] Cannot open outlier-scanner.db:', e.message);
}

// ── Tier definitions (evaluated in order — first match wins) ──
// Rule 4 is the VIEW OVERRIDE: any 3x+ video with 500K+ views is at minimum "strong"
// This prevents high-view moderate-multiplier videos from falling to "notable"

function getTier(multiplier, views) {
  if (multiplier < 3) return null; // Don't store if under 3x multiplier

  // 1. mega-viral: 10x+ AND 500K+ views
  if (multiplier >= 10 && views >= 500000) return 'mega-viral';
  // 2. viral: 5x+ AND 100K+ views
  if (multiplier >= 5 && views >= 100000) return 'viral';
  // 3. strong: 3x+ AND 50K+ views
  if (multiplier >= 3 && views >= 50000) return 'strong';
  // 4. VIEW OVERRIDE: 3x+ AND 500K+ views → strong (already caught by rule 3, but explicit for clarity)
  // (This is redundant now since rule 3 catches 50K+, but kept for documentation)
  // 5. notable: 3x+ but under 50K views
  return 'notable';
}

// ── Trimmed median (drop top/bottom 10%) ──

function trimmedMedian(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const trim = Math.floor(sorted.length * 0.1);
  const trimmed = trim > 0 ? sorted.slice(trim, -trim) : sorted;
  if (trimmed.length === 0) return sorted[Math.floor(sorted.length / 2)];
  const mid = Math.floor(trimmed.length / 2);
  return trimmed.length % 2 === 1
    ? trimmed[mid]
    : Math.round((trimmed[mid - 1] + trimmed[mid]) / 2);
}

// ── Channel info from outlier-scanner.db ──

function getChannelInfo(channelId) {
  if (!scannerDb) return null;
  try {
    return scannerDb.prepare(`
      SELECT c.id, c.name, c.niche_id, n.label as niche_label,
             c.subscriber_count, c.last_scanned_at, c.median_views
      FROM channels c
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE c.id = ?
    `).get(channelId);
  } catch { return null; }
}

// ── Core: scan one channel ──

const NINETY_DAYS_MS = 90 * 24 * 3600 * 1000;
const ONE_DAY_MS = 24 * 3600 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 3600 * 1000;

async function scanChannelForOutliers(channelId, forceRefresh = false) {
  const info = getChannelInfo(channelId);
  
  // Check last_scanned_at timestamp for scan optimization
  if (!forceRefresh && info?.last_scanned_at) {
    const lastScanned = new Date(info.last_scanned_at).getTime();
    const now = Date.now();
    const timeSinceLastScan = now - lastScanned;
    
    // If scanned < 24 hours ago, return cached outliers
    if (timeSinceLastScan < ONE_DAY_MS) {
      console.log(`[outlierEngine] Channel ${channelId} scanned ${Math.round(timeSinceLastScan / 3600000)}h ago — returning cached results`);
      
      // Return cached outliers from storage
      const storage = require('./outlierStorage');
      const cachedOutliers = storage.getOutliersByChannel(channelId);
      
      return {
        channelId,
        channelName: info?.name || channelId,
        nicheId: info?.niche_id || 'unknown',
        nicheLabel: info?.niche_label || null,
        median: info?.median_views || 0,
        outliers: cachedOutliers,
        cached: true,
        lastScanned: info.last_scanned_at,
      };
    }
    
    // For 1-7 days old scans, we'll do incremental (TODO: implement incremental scan logic)
    // For now, just log and do a full scan
    if (timeSinceLastScan < SEVEN_DAYS_MS) {
      console.log(`[outlierEngine] Channel ${channelId} last scanned ${Math.round(timeSinceLastScan / ONE_DAY_MS)} days ago — doing full scan`);
    }
  }
  
  let videos = videoCache.getCachedVideos(channelId);

  // Only refresh from Supadata if cache is empty/too small OR stale
  if (videos.length < 10 || !videoCache.isCacheFresh(channelId)) {
    const result = await videoCache.refreshChannel(channelId, 50);
    if (result && result.videos.length > 0) {
      videos = result.videos;
    }
  }

  if (videos.length < 5) {
    return {
      channelId,
      channelName: info?.name || channelId,
      nicheId: info?.niche_id || 'unknown',
      nicheLabel: info?.niche_label || null,
      median: 0,
      outliers: [],
    };
  }

  // Median from all cached long-form views
  const viewCounts = videos.map(v => v.views || 0).filter(v => v > 0);
  const median = trimmedMedian(viewCounts);

  if (median <= 0) {
    return {
      channelId,
      channelName: info?.name || channelId,
      nicheId: info?.niche_id || 'unknown',
      nicheLabel: info?.niche_label || null,
      median: 0,
      outliers: [],
    };
  }

  const cutoff = new Date(Date.now() - NINETY_DAYS_MS).toISOString();

  // Step 1: Find outlier candidates (3x+ median)
  const candidates = [];
  for (const v of videos) {
    const views = v.views || 0;
    if (views <= 0) continue;
    
    // BUGFIX #5: Filter out non-English videos at scan time
    const title = v.title || 'Untitled';
    if (isNonEnglish(title)) {
      continue; // Skip videos with non-Latin scripts
    }
    
    const multiplier = views / median;
    if (multiplier < 3) continue;

    // If we already have a date and it's too old, skip immediately
    if (v.published_at && v.published_at < cutoff) continue;

    const tier = getTier(multiplier, views);
    if (!tier) continue; // Skip if doesn't meet tier requirements

    candidates.push({
      video_id: v.video_id,
      channel_id: channelId,
      niche_id: info?.niche_id || 'unknown',
      title,
      views,
      channel_median: median,
      multiplier: Math.round(multiplier * 100) / 100,
      tier,
      published_at: v.published_at || null,
      thumbnail_url: v.thumbnail_url || null,
      duration_seconds: v.duration_seconds || null,
      subscriber_count: info?.subscriber_count || null,
    });
  }

  // Step 2: For candidates missing published_at, fetch from YouTube Data API
  const needDates = candidates.filter(c => !c.published_at).map(c => c.video_id);
  if (needDates.length > 0) {
    console.log(`[outlierEngine] Fetching publish dates for ${needDates.length} outlier candidates via YouTube API`);
    const dates = await fetchPublishDates(needDates);

    // Update candidates and video cache with fetched dates
    for (const c of candidates) {
      if (!c.published_at && dates.has(c.video_id)) {
        c.published_at = dates.get(c.video_id);
        // Also update the video cache so we don't re-fetch next time
        videoCache.updatePublishedAt(c.video_id, c.published_at);
      }
    }
  }

  // Step 3: Filter out videos older than 90 days
  const outliers = candidates.filter(c => {
    if (!c.published_at) return true; // If still no date, keep it (shouldn't happen often)
    return c.published_at >= cutoff;
  });

  const filtered = candidates.length - outliers.length;
  if (filtered > 0) {
    console.log(`[outlierEngine] Filtered out ${filtered} outlier(s) older than 90 days`);
  }

  outliers.sort((a, b) => b.multiplier - a.multiplier);
  
  // Update last_scanned_at timestamp
  if (scannerDb) {
    try {
      scannerDb.prepare('UPDATE channels SET last_scanned_at = datetime(\'now\') WHERE id = ?').run(channelId);
    } catch (err) {
      console.error(`[outlierEngine] Failed to update last_scanned_at for ${channelId}:`, err.message);
    }
  }

  return {
    channelId,
    channelName: info?.name || channelId,
    nicheId: info?.niche_id || 'unknown',
    nicheLabel: info?.niche_label || null,
    median,
    outliers,
    cached: false,
    lastScanned: new Date().toISOString(),
  };
}

// ── Scan all channels from outlier-scanner.db ──

async function scanAllChannels(onProgress = null) {
  if (!scannerDb) throw new Error('outlier-scanner.db not available');

  const channels = scannerDb.prepare(
    'SELECT id FROM channels WHERE is_active = 1'
  ).all();

  const allOutliers = [];

  for (let i = 0; i < channels.length; i++) {
    const cid = channels[i].id;
    try {
      const result = await scanChannelForOutliers(cid);
      allOutliers.push(...result.outliers);
      if (onProgress) onProgress(cid, i + 1, channels.length, result.outliers.length);
    } catch (err) {
      console.error(`[outlierEngine] Error scanning ${cid}:`, err.message);
      if (onProgress) onProgress(cid, i + 1, channels.length, 0);
    }
  }

  allOutliers.sort((a, b) => b.multiplier - a.multiplier);
  return allOutliers;
}

// Expose scannerDb for storage module
function getScannerDb() { return scannerDb; }

module.exports = {
  scanChannelForOutliers,
  scanAllChannels,
  trimmedMedian,
  getTier,
  getScannerDb,
  getChannelInfo,
};
