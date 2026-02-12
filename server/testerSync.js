/**
 * Background Sync for Title Tester
 * 
 * - Runs every 6 hours via setInterval
 * - Refreshes video stats for videos in test pool or active tests
 * - Stores snapshots for active test rounds
 * - Checks if measurement windows ended → calculates results
 * - Uses Supadata primarily, YouTube API as fallback
 * - Logs sync activity to audit_log
 */

const { db: titleTesterDb } = require('./titleTesterDb');
const supadata = require('./supadata');
const apiCache = require('./apiCache');
const { canSpend, trackUsage } = require('./apiQuota');

const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
let syncInterval = null;

/**
 * Log activity to audit_log table
 */
function logActivity(action, details = {}) {
  try {
    titleTesterDb.prepare(`
      INSERT INTO audit_log (action, new_value)
      VALUES (?, ?)
    `).run(action, JSON.stringify(details));
  } catch (err) {
    console.error('[testerSync] Failed to log activity:', err.message);
  }
}

/**
 * Fetch current stats for a video using Supadata (with YouTube API fallback)
 */
async function fetchVideoStats(videoId) {
  try {
    // Try Supadata first (no quota limits)
    const details = await supadata.fetchSingleVideoDetail(videoId);
    
    if (details && details.viewCount !== undefined) {
      return {
        views: details.viewCount || 0,
        likes: details.likeCount || 0,
        comments: details.commentCount || 0,
        source: 'supadata',
        success: true
      };
    }
    
    // Fallback to YouTube API if Supadata fails
    console.log(`[testerSync] Supadata failed for ${videoId}, trying YouTube API`);
    const ytResult = await fetchFromYouTubeAPI(videoId);
    return ytResult;
    
  } catch (err) {
    console.error(`[testerSync] Error fetching stats for ${videoId}:`, err.message);
    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * Fetch from YouTube Data API (fallback) — cached for 6 hours
 */
async function fetchFromYouTubeAPI(videoId) {
  const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
  
  if (!YOUTUBE_API_KEY) {
    return {
      success: false,
      error: 'YouTube API key not configured'
    };
  }
  
  const cacheKey = `video:${videoId}:stats`;
  
  return await apiCache.cachedApiCall(cacheKey, 6, async () => {
    try {
      if (!canSpend(1)) {
        return { success: false, error: 'Daily API quota limit reached' };
      }
      const url = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=statistics&key=${YOUTUBE_API_KEY}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      
      if (!res.ok) {
        return {
          success: false,
          error: `YouTube API returned ${res.status}`
        };
      }
      
      trackUsage(1, 'tester_sync_stats');
      const data = await res.json();
      const item = data.items?.[0];
      
      if (!item) {
        return {
          success: false,
          error: 'Video not found'
        };
      }
      
      return {
        views: parseInt(item.statistics?.viewCount || 0),
        likes: parseInt(item.statistics?.likeCount || 0),
        comments: parseInt(item.statistics?.commentCount || 0),
        source: 'youtube_api',
        success: true
      };
    } catch (err) {
      return {
        success: false,
        error: err.message
      };
    }
  });
}

/**
 * Create a snapshot for an active test round
 */
function createSnapshot(testRoundId, videoId, views, vpd) {
  try {
    titleTesterDb.prepare(`
      INSERT INTO test_snapshots (
        test_round_id,
        video_id,
        snapshot_at,
        views,
        vpd
      ) VALUES (?, ?, datetime('now'), ?, ?)
    `).run(testRoundId, videoId, views, vpd);
  } catch (err) {
    console.error(`[testerSync] Failed to create snapshot for round ${testRoundId}:`, err.message);
  }
}

/**
 * Calculate VPD (views per day) for a video
 */
function calculateVPD(views, publishedAt) {
  if (!publishedAt) return 0;
  
  try {
    const published = new Date(publishedAt);
    const now = new Date();
    const daysSincePublish = Math.max(1, (now - published) / (24 * 60 * 60 * 1000));
    return Math.round(views / daysSincePublish);
  } catch (err) {
    return 0;
  }
}

/**
 * Calculate test results for a completed measurement window
 */
function calculateTestResults(testRound) {
  try {
    const baselineVPD = testRound.baseline_vpd || 0;
    const testVPD = testRound.test_vpd || 0;
    
    if (baselineVPD === 0) {
      return {
        lift_percentage: 0,
        verdict: 'insufficient_data',
        confidence: 'none'
      };
    }
    
    const lift = ((testVPD - baselineVPD) / baselineVPD) * 100;
    
    // Determine verdict based on lift
    let verdict, confidence;
    
    if (Math.abs(lift) < 5) {
      verdict = 'neutral';
      confidence = 'medium';
    } else if (lift >= 20) {
      verdict = 'strong_winner';
      confidence = 'high';
    } else if (lift >= 10) {
      verdict = 'winner';
      confidence = 'medium';
    } else if (lift >= 5) {
      verdict = 'slight_winner';
      confidence = 'low';
    } else if (lift <= -20) {
      verdict = 'strong_loser';
      confidence = 'high';
    } else if (lift <= -10) {
      verdict = 'loser';
      confidence = 'medium';
    } else {
      verdict = 'slight_loser';
      confidence = 'low';
    }
    
    // Update test round with results
    titleTesterDb.prepare(`
      UPDATE test_rounds SET
        lift_percentage = ?,
        verdict = ?,
        confidence = ?,
        completed_at = datetime('now'),
        status = 'completed'
      WHERE round_id = ?
    `).run(lift, verdict, confidence, testRound.round_id);
    
    return { lift_percentage: lift, verdict, confidence };
    
  } catch (err) {
    console.error(`[testerSync] Failed to calculate results for round ${testRound.round_id}:`, err.message);
    return null;
  }
}

/**
 * Main sync function
 */
async function runSync() {
  const startTime = Date.now();
  console.log('[testerSync] Starting sync run...');
  
  try {
    // 1. Get all videos in test pool or with active tests
    const videosToSync = titleTesterDb.prepare(`
      SELECT DISTINCT v.video_id, v.published_at, v.channel_id
      FROM videos v
      WHERE v.in_test_pool = 1
         OR EXISTS (
           SELECT 1 FROM test_rounds tr 
           WHERE tr.video_id = v.video_id 
           AND tr.status = 'active'
         )
    `).all();
    
    console.log(`[testerSync] Found ${videosToSync.length} video(s) to sync`);
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    // 2. Refresh stats for each video
    for (const video of videosToSync) {
      try {
        const stats = await fetchVideoStats(video.video_id);
        
        if (!stats.success) {
          errorCount++;
          errors.push({
            video_id: video.video_id,
            error: stats.error
          });
          continue;
        }
        
        // Update video record with fresh stats
        const vpd = calculateVPD(stats.views, video.published_at);
        
        titleTesterDb.prepare(`
          UPDATE videos SET
            total_views = ?,
            likes = ?,
            comments = ?,
            baseline_vpd = ?,
            last_synced = datetime('now')
          WHERE video_id = ?
        `).run(stats.views, stats.likes, stats.comments, vpd, video.video_id);
        
        successCount++;
        
        // 3. Create snapshots for active test rounds
        const activeRounds = titleTesterDb.prepare(`
          SELECT round_id, video_id
          FROM test_rounds
          WHERE video_id = ? AND status = 'active'
        `).all(video.video_id);
        
        for (const round of activeRounds) {
          createSnapshot(round.round_id, video.video_id, stats.views, vpd);
        }
        
      } catch (err) {
        errorCount++;
        errors.push({
          video_id: video.video_id,
          error: err.message
        });
        console.error(`[testerSync] Error syncing video ${video.video_id}:`, err.message);
      }
    }
    
    // 4. Check for completed measurement windows
    const completedTests = titleTesterDb.prepare(`
      SELECT *
      FROM test_rounds
      WHERE status = 'active'
        AND measurement_ends_at IS NOT NULL
        AND datetime(measurement_ends_at) <= datetime('now')
    `).all();
    
    console.log(`[testerSync] Found ${completedTests.length} completed test(s) to finalize`);
    
    for (const test of completedTests) {
      const results = calculateTestResults( test);
      if (results) {
        console.log(`[testerSync] Test ${test.round_id} completed: ${results.verdict} (lift: ${results.lift_percentage.toFixed(1)}%)`);
      }
    }
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    // Log sync activity
    logActivity('sync_completed', {
      videos_synced: successCount,
      errors: errorCount,
      error_details: errors.slice(0, 5), // Log first 5 errors
      tests_completed: completedTests.length,
      duration_seconds: parseFloat(duration)
    });
    
    console.log(`[testerSync] Sync completed in ${duration}s: ${successCount} success, ${errorCount} errors, ${completedTests.length} tests finalized`);
    
  } catch (err) {
    console.error('[testerSync] Sync failed:', err.message);
    logActivity('sync_failed', {
      error: err.message,
      stack: err.stack
    });
  }
}

/**
 * Start the sync interval
 */
function startSync() {
  if (syncInterval) {
    console.log('[testerSync] Sync already running');
    return;
  }
  
  console.log(`[testerSync] Starting background sync (every 6 hours)`);
  
  // Run immediately on start
  runSync().catch(err => {
    console.error('[testerSync] Initial sync failed:', err);
  });
  
  // Then run every 6 hours
  syncInterval = setInterval(() => {
    runSync().catch(err => {
      console.error('[testerSync] Sync failed:', err);
    });
  }, SYNC_INTERVAL_MS);
  
  // Log startup
  logActivity('sync_started', {
    interval_hours: 6
  });
}

/**
 * Stop the sync interval (for graceful shutdown)
 */
function stopSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log('[testerSync] Background sync stopped');
    logActivity('sync_stopped', {});
  }
}

module.exports = {
  startSync,
  stopSync,
  runSync // Export for manual triggering
};
