const Database = require('better-sqlite3');
const path = require('path');
const HOME = require('os').homedir();

const DB_PATH = path.join(HOME, 'clawd/youtube-title-analyzer/data/outlier-scanner.db');
const CACHE_DB_PATH = path.join(HOME, 'clawd/youtube-title-analyzer/data/video-cache.db');
const API_KEY = 'sd_571680e225c6513442a2816c8638881e';
const API_BASE = 'https://api.supadata.ai/v1';

const db = new Database(DB_PATH);
const cacheDb = new Database(CACHE_DB_PATH);

const channels = db.prepare(
  "SELECT id, name FROM channels WHERE median_views = 0 OR median_views IS NULL"
).all();

console.log(`Found ${channels.length} unscanned channels. Scanning first 30...\n`);

const MAX = 30;
let success = 0, fail = 0, consecutiveFail = 0;

const updateMedian = db.prepare(
  "UPDATE channels SET median_views = ?, total_videos_scanned = ?, last_scanned_at = datetime('now') WHERE id = ?"
);

function trimmedMedian(arr) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const trim = Math.floor(sorted.length * 0.1);
  const trimmed = sorted.slice(trim, sorted.length - trim);
  if (trimmed.length === 0) return sorted[Math.floor(sorted.length / 2)];
  const mid = Math.floor(trimmed.length / 2);
  return trimmed.length % 2 === 0
    ? Math.round((trimmed[mid - 1] + trimmed[mid]) / 2)
    : trimmed[mid];
}

async function apiFetch(urlPath) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${API_BASE}${urlPath}`, {
      signal: controller.signal,
      headers: { 'x-api-key': API_KEY },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

async function scanChannel(channelId) {
  // Check cache first
  const cached = cacheDb.prepare(
    "SELECT views FROM video_cache WHERE channel_id = ? AND is_short = 0 AND views > 0"
  ).all(channelId);
  
  if (cached.length >= 10) {
    return { views: cached.map(r => r.views), source: 'cache', count: cached.length };
  }

  // Get video IDs from Supadata
  const data = await apiFetch(`/youtube/channel/videos?id=${encodeURIComponent(channelId)}&type=all&limit=50`);
  if (!data || !data.videoIds || data.videoIds.length === 0) return null;

  const videoIds = data.videoIds;
  const views = [];

  // Fetch details in chunks of 5
  for (let i = 0; i < videoIds.length; i += 5) {
    const chunk = videoIds.slice(i, i + 5);
    const results = await Promise.all(chunk.map(vid => apiFetch(`/youtube/video?id=${encodeURIComponent(vid)}`)));
    for (const v of results) {
      if (v && v.viewCount > 0 && (v.duration || 0) > 180) {
        views.push(v.viewCount);
        try {
          cacheDb.prepare(
            `INSERT OR REPLACE INTO video_cache (video_id, channel_id, title, views, duration_seconds, published_at, is_short, thumbnail_url, last_updated)
             VALUES (?, ?, ?, ?, ?, ?, 0, ?, datetime('now'))`
          ).run(v.id, channelId, v.title || '', v.viewCount, v.duration || 0, v.uploadDate || null, v.thumbnail || null);
        } catch {}
      }
    }
  }

  return { views, source: 'supadata', count: views.length };
}

async function main() {
  console.log(`#  | Channel                      | Time  | Median       | Vids | Status`);
  console.log(`---+------------------------------+-------+--------------+------+-------`);

  for (let i = 0; i < Math.min(channels.length, MAX); i++) {
    const { id: cid, name } = channels[i];
    const start = Date.now();

    try {
      const result = await scanChannel(cid);
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);

      if (!result || result.views.length < 5) {
        console.log(`${String(i+1).padStart(2)} | ${name.padEnd(28).slice(0,28)} | ${elapsed.padStart(5)}s | -            | ${String(result?.count||0).padStart(4)} | ❌ insufficient`);
        fail++;
        consecutiveFail++;
      } else {
        const median = trimmedMedian(result.views);
        updateMedian.run(median, result.views.length, cid);
        console.log(`${String(i+1).padStart(2)} | ${name.padEnd(28).slice(0,28)} | ${elapsed.padStart(5)}s | ${median.toLocaleString().padStart(12)} | ${String(result.count).padStart(4)} | ✅ ${result.source}`);
        success++;
        consecutiveFail = 0;
      }
    } catch (err) {
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`${String(i+1).padStart(2)} | ${name.padEnd(28).slice(0,28)} | ${elapsed.padStart(5)}s | -            |    - | ❌ ${err.message?.slice(0,40)}`);
      fail++;
      consecutiveFail++;
    }

    if (consecutiveFail >= 5) {
      console.log(`\n⛔ 5 consecutive failures — stopping.`);
      break;
    }

    await new Promise(r => setTimeout(r, 2000));
  }

  console.log(`\n========================================`);
  console.log(`SCAN COMPLETE`);
  console.log(`Success: ${success}`);
  console.log(`Failed:  ${fail}`);
  console.log(`Total:   ${success + fail}`);
  console.log(`========================================`);

  db.close();
  cacheDb.close();
}

main().catch(console.error);
