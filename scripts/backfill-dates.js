/**
 * Backfill published_at dates from video_cache to outliers table
 */

const Database = require('better-sqlite3');
const path = require('path');
const fetch = require('node-fetch');
const { loadEnv } = require('../server/env');

// Load env for YouTube API key
loadEnv();

const outlierDb = new Database(path.join(__dirname, '..', 'data', 'outlier-scanner.db'));
const cacheDb = new Database(path.join(__dirname, '..', 'data', 'video-cache.db'));

// ISO 8601 duration parser (copied from server.js pattern)
function parseIsoDuration(duration) {
  if (!duration) return null;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return null;
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

async function backfillDates() {
  console.log('=== Backfill Published Dates ===\n');

  // Get all outliers missing dates
  const outliers = outlierDb.prepare("SELECT video_id FROM outliers WHERE published_at IS NULL OR published_at = ''").all();
  console.log(`Found ${outliers.length} outliers missing published_at`);

  // Phase 1: Copy from video_cache
  console.log('\n--- Phase 1: Copy from video_cache ---');
  let updated = 0;
  const update = outlierDb.prepare("UPDATE outliers SET published_at = ?, duration_seconds = COALESCE(duration_seconds, ?) WHERE video_id = ?");

  for (const o of outliers) {
    const cached = cacheDb.prepare("SELECT published_at, duration_seconds FROM video_cache WHERE video_id = ?").get(o.video_id);
    if (cached && cached.published_at) {
      update.run(cached.published_at, cached.duration_seconds || null, o.video_id);
      updated++;
    }
  }

  console.log(`✓ Updated ${updated} outliers from video_cache`);

  // Check remaining
  const remaining = outlierDb.prepare("SELECT COUNT(*) as count FROM outliers WHERE published_at IS NULL OR published_at = ''").get();
  console.log(`Still missing dates: ${remaining.count}`);

  // Phase 2: Batch fetch from YouTube API if needed
  if (remaining.count > 0) {
    console.log('\n--- Phase 2: Batch fetch from YouTube API ---');
    const missing = outlierDb.prepare("SELECT video_id FROM outliers WHERE published_at IS NULL OR published_at = ''").all();
    console.log(`Batch fetching ${missing.length} videos from YouTube API...`);
    
    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
    if (!YOUTUBE_API_KEY) {
      console.error('ERROR: YOUTUBE_API_KEY not found in environment');
      process.exit(1);
    }

    let fetched = 0;
    for (let i = 0; i < missing.length; i += 50) {
      const batch = missing.slice(i, i + 50);
      const ids = batch.map(v => v.video_id).join(',');
      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${ids}&key=${YOUTUBE_API_KEY}`;
      
      const res = await fetch(url);
      const data = await res.json();
      
      if (data.error) {
        console.error(`API Error: ${data.error.message}`);
        break;
      }

      for (const item of (data.items || [])) {
        const duration = parseIsoDuration(item.contentDetails?.duration);
        update.run(item.snippet.publishedAt, duration || null, item.id);
        fetched++;
      }
      
      console.log(`Batch ${Math.floor(i/50) + 1}: fetched ${data.items?.length || 0} videos (total: ${fetched})`);
      
      // Rate limit: small delay between batches
      if (i + 50 < missing.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    console.log(`✓ Fetched ${fetched} videos from YouTube API`);
  }

  // Final report
  console.log('\n=== Final Report ===');
  const total = outlierDb.prepare("SELECT COUNT(*) as total, COUNT(CASE WHEN published_at IS NOT NULL AND published_at != '' THEN 1 END) as has_date FROM outliers").get();
  console.log(`Total outliers: ${total.total}`);
  console.log(`With dates: ${total.has_date} (${Math.round(total.has_date / total.total * 100)}%)`);
  console.log(`Still missing: ${total.total - total.has_date}`);

  outlierDb.close();
  cacheDb.close();
}

backfillDates().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
