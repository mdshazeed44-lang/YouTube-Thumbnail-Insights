/**
 * Outlier Engine — detects videos that massively outperform their channel's median.
 *
 * Data sources:
 *   - video_cache table in data/video-cache.db (via server/videoCache.js)
 *   - channels + niches tables in data/outlier-scanner.db (for niche mapping)
 *   - Supadata API via server/videoCache.js (on cache miss)
 */

const videoCache = require('./videoCache');
const Database = require('better-sqlite3');
const path = require('path');

const SCANNER_DB = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
let scannerDb;
try {
  scannerDb = new Database(SCANNER_DB);
  scannerDb.pragma('journal_mode = WAL');
} catch (e) {
  console.error('[outlierEngine] Cannot open outlier-scanner.db:', e.message);
}

// ── Tier definitions ──

const TIERS = [
  { name: 'mega-viral', min: 20 },
  { name: 'viral', min: 10 },
  { name: 'strong', min: 5 },
  { name: 'notable', min: 3 },
];

function getTier(multiplier) {
  for (const t of TIERS) {
    if (multiplier >= t.min) return t.name;
  }
  return null;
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
      SELECT c.id, c.name, c.niche_id, n.label as niche_label
      FROM channels c
      LEFT JOIN niches n ON c.niche_id = n.id
      WHERE c.id = ?
    `).get(channelId);
  } catch { return null; }
}

// ── Core: scan one channel ──

const NINETY_DAYS_MS = 90 * 24 * 3600 * 1000;

async function scanChannelForOutliers(channelId) {
  let videos = videoCache.getCachedVideos(channelId);

  // If too few cached, try Supadata
  if (videos.length < 10) {
    const result = await videoCache.refreshChannel(channelId, 50);
    if (result && result.videos.length > 0) {
      videos = result.videos;
    }
  }

  const info = getChannelInfo(channelId);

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
  const outliers = [];

  for (const v of videos) {
    const views = v.views || 0;
    if (views <= 0) continue;

    // If published_at is set and older than 90 days, skip.
    // If published_at is empty/null, include it (Supadata sometimes lacks dates).
    if (v.published_at && v.published_at < cutoff) continue;

    const multiplier = views / median;
    if (multiplier < 3) continue;

    outliers.push({
      video_id: v.video_id,
      channel_id: channelId,
      niche_id: info?.niche_id || 'unknown',
      title: v.title || 'Untitled',
      views,
      channel_median: median,
      multiplier: Math.round(multiplier * 100) / 100,
      tier: getTier(multiplier),
      published_at: v.published_at || null,
      thumbnail_url: v.thumbnail_url || null,
      duration_seconds: v.duration_seconds || null,
    });
  }

  outliers.sort((a, b) => b.multiplier - a.multiplier);

  return {
    channelId,
    channelName: info?.name || channelId,
    nicheId: info?.niche_id || 'unknown',
    nicheLabel: info?.niche_label || null,
    median,
    outliers,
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
  TIERS,
};
