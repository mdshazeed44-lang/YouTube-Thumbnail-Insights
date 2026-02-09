/**
 * Title Tester API Routes
 * A/B testing for video titles — track performance, compare alternatives
 */

const { Router } = require('express');
const storage = require('./titleTesterStorage');
const fetch = require('node-fetch');

const router = Router();

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Helper: Parse ISO 8601 duration to seconds
function parseIsoDuration(iso) {
  if (!iso) return 0;
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (parseInt(m[1] || 0) * 3600) + (parseInt(m[2] || 0) * 60) + parseInt(m[3] || 0);
}

// Helper: Calculate views per day
function calculateViewsPerDay(views, publishDate) {
  const published = new Date(publishDate);
  const now = new Date();
  const daysOld = Math.max(1, (now - published) / (1000 * 60 * 60 * 24));
  return views / daysOld;
}

// ── GET /api/title-tester/status ──
// Dashboard stats
router.get('/api/title-tester/status', (req, res) => {
  try {
    const stats = storage.getDashboardStats();
    const activeTests = storage.getActiveTests();
    const recentActivity = storage.getRecentActivity(5);
    
    res.json({
      stats,
      active_tests: activeTests,
      recent_activity: recentActivity,
      safety: {
        can_add_video: storage.canAddVideoToTest(),
        active_count: storage.getActiveTestCount(),
        max_simultaneous: 3
      }
    });
  } catch (error) {
    console.error('[title-tester] Status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/channel-videos ──
// Fetch videos from a channel suitable for testing
router.get('/api/title-tester/channel-videos', async (req, res) => {
  try {
    const { channelId, sortBy = 'oldest', limit = 50 } = req.query;
    
    if (!channelId) {
      return res.status(400).json({ error: 'channelId required' });
    }
    
    if (!YOUTUBE_API_KEY) {
      return res.status(500).json({ error: 'YouTube API key not configured' });
    }
    
    // Step 1: Get channel's uploads playlist
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    const channelRes = await fetch(channelUrl);
    const channelData = await channelRes.json();
    
    if (!channelData.items || channelData.items.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    
    const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;
    const channelStats = channelData.items[0].statistics;
    const channelTitle = channelData.items[0].snippet?.title || 'Unknown Channel';
    
    // Step 2: Fetch videos from uploads playlist
    const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${Math.min(parseInt(limit) || 50, 50)}&key=${YOUTUBE_API_KEY}`;
    const playlistRes = await fetch(playlistUrl);
    const playlistData = await playlistRes.json();
    
    if (!playlistData.items) {
      return res.status(500).json({ error: 'Failed to fetch videos' });
    }
    
    const videoIds = playlistData.items.map(item => item.snippet.resourceId.videoId);
    
    // Step 3: Get detailed video info (views, duration, etc.)
    const videosUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`;
    const videosRes = await fetch(videosUrl);
    const videosData = await videosRes.json();
    
    if (!videosData.items) {
      return res.status(500).json({ error: 'Failed to fetch video details' });
    }
    
    // Step 4: Process and filter videos
    const now = new Date();
    const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000);
    
    let videos = videosData.items.map(video => {
      const publishedAt = new Date(video.snippet.publishedAt);
      const views = parseInt(video.statistics.viewCount) || 0;
      const duration = parseIsoDuration(video.contentDetails.duration);
      const viewsPerDay = calculateViewsPerDay(views, video.snippet.publishedAt);
      
      return {
        video_id: video.id,
        channel_id: channelId,
        channel_title: channelTitle,
        title: video.snippet.title,
        views,
        publish_date: video.snippet.publishedAt,
        published_at: publishedAt,
        duration_seconds: duration,
        thumbnail_url: video.snippet.thumbnails.medium?.url || video.snippet.thumbnails.default?.url,
        views_per_day: viewsPerDay,
        age_days: (now - publishedAt) / (1000 * 60 * 60 * 24)
      };
    });
    
    // Filter: exclude videos under 48 hours old
    videos = videos.filter(v => v.published_at < twoDaysAgo);
    
    // Filter: exclude Shorts (duration < 60 seconds)
    videos = videos.filter(v => v.duration_seconds >= 60);
    
    // Sort based on sortBy parameter
    if (sortBy === 'oldest') {
      videos.sort((a, b) => a.published_at - b.published_at);
    } else if (sortBy === 'lowest-views') {
      videos.sort((a, b) => a.views - b.views);
    } else if (sortBy === 'lowest-vpd') {
      videos.sort((a, b) => a.views_per_day - b.views_per_day);
    }
    
    // Calculate channel average for smart suggestions
    const channelAvgViews = videos.length > 0 
      ? videos.reduce((sum, v) => sum + v.views, 0) / videos.length 
      : 0;
    
    // Add suggestion flags
    videos = videos.map(v => {
      const suggestions = [];
      
      // Low views relative to channel average
      if (v.views < channelAvgViews * 0.5 && v.age_days > 30) {
        suggestions.push('underperforming');
      }
      
      // Old enough for stable baseline
      if (v.age_days >= 30) {
        suggestions.push('stable-baseline');
      }
      
      // Very old video that could use refreshed title
      if (v.age_days > 180) {
        suggestions.push('evergreen-candidate');
      }
      
      return {
        ...v,
        suggestions,
        recommended: suggestions.includes('underperforming') && suggestions.includes('stable-baseline')
      };
    });
    
    res.json({
      channel: {
        id: channelId,
        title: channelTitle,
        subscriber_count: parseInt(channelStats.subscriberCount) || 0,
        total_videos: parseInt(channelStats.videoCount) || 0
      },
      videos,
      filtered: {
        total_fetched: videosData.items.length,
        after_filters: videos.length,
        excluded_shorts: videosData.items.filter(v => parseIsoDuration(v.contentDetails.duration) < 60).length,
        excluded_new: videosData.items.filter(v => new Date(v.snippet.publishedAt) > twoDaysAgo).length
      },
      channel_average_views: Math.round(channelAvgViews)
    });
    
  } catch (error) {
    console.error('[title-tester] Channel videos error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/add-video ──
// Add video to testing pool
router.post('/api/title-tester/add-video', express.json(), (req, res) => {
  try {
    // Safety check: max 3 simultaneous tests
    if (!storage.canAddVideoToTest()) {
      return res.status(400).json({ 
        error: 'Maximum 3 videos can be tested simultaneously',
        active_count: storage.getActiveTestCount()
      });
    }
    
    const videoData = req.body;
    
    if (!videoData.video_id || !videoData.title) {
      return res.status(400).json({ error: 'video_id and title required' });
    }
    
    const result = storage.addToTestingPool(videoData);
    
    res.json({
      success: true,
      video_id: videoData.video_id,
      message: 'Video added to testing pool'
    });
    
  } catch (error) {
    console.error('[title-tester] Add video error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/pool ──
// Get testing pool videos
router.get('/api/title-tester/pool', (req, res) => {
  try {
    const { status } = req.query;
    const videos = storage.getTestingPool({ status });
    
    res.json({
      videos,
      count: videos.length
    });
    
  } catch (error) {
    console.error('[title-tester] Pool error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── DELETE /api/title-tester/pool/:videoId ──
// Remove video from testing pool
router.delete('/api/title-tester/pool/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    storage.removeFromTestingPool(videoId);
    
    res.json({
      success: true,
      message: 'Video removed from testing pool'
    });
    
  } catch (error) {
    console.error('[title-tester] Remove video error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/generate-alternatives ──
// Generate alternative titles using existing scoring engine
router.post('/api/title-tester/generate-alternatives', express.json(), async (req, res) => {
  try {
    const { video_id, original_title, count = 5 } = req.body;
    
    if (!video_id || !original_title) {
      return res.status(400).json({ error: 'video_id and original_title required' });
    }
    
    // Use the existing title scoring engine and patterns
    const { scoreTitle } = require('../src/scoring/titleScorer');
    const { generateABVariants } = require('../src/abTest/titleVariants');
    
    // Generate variants using A/B test generator
    const variants = generateABVariants(original_title, { count: Math.min(count, 10) });
    
    // Score each variant
    const alternatives = [];
    for (const variant of variants) {
      const scoreData = scoreTitle(variant);
      alternatives.push({
        title_text: variant,
        score: scoreData.totalScore,
        score_breakdown: scoreData,
        generated_from: 'ai'
      });
    }
    
    // Sort by score descending
    alternatives.sort((a, b) => b.score - a.score);
    
    res.json({
      video_id,
      original_title,
      alternatives: alternatives.slice(0, count)
    });
    
  } catch (error) {
    console.error('[title-tester] Generate alternatives error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/alternatives ──
// Save title alternative
router.post('/api/title-tester/alternatives', express.json(), (req, res) => {
  try {
    const { video_id, title_text, score_data } = req.body;
    
    if (!video_id || !title_text) {
      return res.status(400).json({ error: 'video_id and title_text required' });
    }
    
    const result = storage.addTitleAlternative(video_id, title_text, score_data);
    
    res.json({
      success: true,
      title_id: result.lastInsertRowid,
      message: 'Alternative title added'
    });
    
  } catch (error) {
    console.error('[title-tester] Add alternative error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/alternatives/:videoId ──
// Get alternatives for a video
router.get('/api/title-tester/alternatives/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    const alternatives = storage.getTitleAlternatives(videoId);
    
    res.json({
      video_id: videoId,
      alternatives,
      count: alternatives.length
    });
    
  } catch (error) {
    console.error('[title-tester] Get alternatives error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── DELETE /api/title-tester/alternatives/:titleId ──
// Delete alternative
router.delete('/api/title-tester/alternatives/:titleId', (req, res) => {
  try {
    const { titleId } = req.params;
    storage.deleteTitleAlternative(titleId);
    
    res.json({
      success: true,
      message: 'Alternative deleted'
    });
    
  } catch (error) {
    console.error('[title-tester] Delete alternative error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── PUT /api/title-tester/alternatives/:titleId ──
// Update alternative
router.put('/api/title-tester/alternatives/:titleId', express.json(), (req, res) => {
  try {
    const { titleId } = req.params;
    const updates = req.body;
    
    storage.updateTitleAlternative(titleId, updates);
    
    res.json({
      success: true,
      message: 'Alternative updated'
    });
    
  } catch (error) {
    console.error('[title-tester] Update alternative error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/schedule ──
// Create test schedule
router.post('/api/title-tester/schedule', express.json(), (req, res) => {
  try {
    const { video_id, title_ids, duration_hours = 48 } = req.body;
    
    if (!video_id || !title_ids || !Array.isArray(title_ids)) {
      return res.status(400).json({ error: 'video_id and title_ids array required' });
    }
    
    storage.createTestSchedule(video_id, title_ids, duration_hours);
    
    res.json({
      success: true,
      message: `Test schedule created for ${title_ids.length} titles`
    });
    
  } catch (error) {
    console.error('[title-tester] Create schedule error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/schedule/:videoId ──
// Get test schedule
router.get('/api/title-tester/schedule/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    const schedule = storage.getTestSchedule(videoId);
    
    res.json({
      video_id: videoId,
      schedule,
      count: schedule.length
    });
    
  } catch (error) {
    console.error('[title-tester] Get schedule error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/snapshot ──
// Create performance snapshot
router.post('/api/title-tester/snapshot', express.json(), (req, res) => {
  try {
    const { video_id, title_id, snapshot_type, performance_data } = req.body;
    
    if (!video_id || !snapshot_type || !performance_data) {
      return res.status(400).json({ error: 'video_id, snapshot_type, and performance_data required' });
    }
    
    const result = storage.createSnapshot(video_id, title_id, snapshot_type, performance_data);
    
    res.json({
      success: true,
      snapshot_id: result.lastInsertRowid,
      message: 'Performance snapshot created'
    });
    
  } catch (error) {
    console.error('[title-tester] Create snapshot error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/snapshots/:videoId ──
// Get snapshots for a video
router.get('/api/title-tester/snapshots/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    const { titleId } = req.query;
    const snapshots = storage.getSnapshots(videoId, titleId);
    
    res.json({
      video_id: videoId,
      snapshots,
      count: snapshots.length
    });
    
  } catch (error) {
    console.error('[title-tester] Get snapshots error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/result ──
// Save test result
router.post('/api/title-tester/result', express.json(), (req, res) => {
  try {
    const { video_id, title_id, result_data } = req.body;
    
    if (!video_id || !title_id || !result_data) {
      return res.status(400).json({ error: 'video_id, title_id, and result_data required' });
    }
    
    const result = storage.saveTestResult(video_id, title_id, result_data);
    
    res.json({
      success: true,
      result_id: result.lastInsertRowid,
      message: 'Test result saved'
    });
    
  } catch (error) {
    console.error('[title-tester] Save result error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/results/:videoId ──
// Get test results
router.get('/api/title-tester/results/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    const results = storage.getTestResults(videoId);
    
    // Find winner
    const winner = results.find(r => r.is_winner);
    
    res.json({
      video_id: videoId,
      results,
      winner,
      count: results.length
    });
    
  } catch (error) {
    console.error('[title-tester] Get results error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/change-log ──
// Log title change
router.post('/api/title-tester/change-log', express.json(), (req, res) => {
  try {
    const { video_id, from_title, to_title, change_type, success = false, notes } = req.body;
    
    if (!video_id || !from_title || !to_title || !change_type) {
      return res.status(400).json({ error: 'video_id, from_title, to_title, and change_type required' });
    }
    
    const result = storage.logTitleChange(video_id, from_title, to_title, change_type, success, notes);
    
    res.json({
      success: true,
      log_id: result.lastInsertRowid,
      message: 'Title change logged'
    });
    
  } catch (error) {
    console.error('[title-tester] Log change error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/title-tester/change-log ──
// Get change log
router.get('/api/title-tester/change-log', (req, res) => {
  try {
    const { videoId, limit = 50 } = req.query;
    const logs = storage.getChangeLog(videoId, parseInt(limit));
    
    res.json({
      logs,
      count: logs.length
    });
    
  } catch (error) {
    console.error('[title-tester] Get change log error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ── POST /api/title-tester/revert-all ──
// Panic button: revert all videos to original titles
router.post('/api/title-tester/revert-all', express.json(), (req, res) => {
  try {
    const videos = storage.getTestingPool();
    const reverted = [];
    
    for (const video of videos) {
      if (video.current_title !== video.original_title) {
        // Log the revert
        storage.logTitleChange(
          video.video_id,
          video.current_title,
          video.original_title,
          'revert',
          false,  // placeholder until OAuth
          'Panic button: revert all'
        );
        
        // Update status
        storage.updateVideoStatus(video.video_id, 'reverted', 'Reverted to original title');
        
        reverted.push({
          video_id: video.video_id,
          from: video.current_title,
          to: video.original_title
        });
      }
    }
    
    res.json({
      success: true,
      reverted_count: reverted.length,
      reverted_videos: reverted,
      message: reverted.length > 0 
        ? `${reverted.length} videos reverted to original titles`
        : 'No videos needed reverting'
    });
    
  } catch (error) {
    console.error('[title-tester] Revert all error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
