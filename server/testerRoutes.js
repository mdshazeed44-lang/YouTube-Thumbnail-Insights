const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const db = require('./titleTesterDb');
const supadata = require('./supadata');
const apiCache = require('./apiCache');

// YouTube API config (fallback only)
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const { canSpend, trackUsage } = require('./apiQuota');

// Helper: Parse ISO 8601 duration to seconds
function parseIsoDuration(iso) {
  if (!iso) return 0;
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (parseInt(m[1] || 0) * 3600) + (parseInt(m[2] || 0) * 60) + parseInt(m[3] || 0);
}

// Helper: Calculate views per day
function calculateVPD(views, publishedAt) {
  if (!publishedAt) return 0;
  const ageInDays = Math.max(1, (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24));
  return views / ageInDays;
}

// Import real scoring engine
const { scoreTitle: scoreTitleFull } = require('./scoring');

// Helper: Score title (wrapper for the full scoring engine)
function scoreTitle(title) {
  const result = scoreTitleFull(title);
  return result.score;
}

// ============================================
// CHANNEL MANAGEMENT
// ============================================

// POST /api/tester/channels - Add channel by ID
// Uses Supadata (no quota limits) with YouTube Data API fallback
router.post('/channels', express.json(), async (req, res) => {
  try {
    const { channelId } = req.body;
    
    if (!channelId) {
      return res.status(400).json({ error: 'channelId required (e.g. UCBcRF18a7Qf58cCRy5xuWwQ)' });
    }

    const cleanId = channelId.trim();
    let channelInfo = null;

    // PRIMARY: Try Supadata (no quota limits) — CACHED 7 days
    try {
      const sd = await apiCache.cachedApiCall(`channel:${cleanId}`, 168, async () => {
        const sdRes = await fetch(`https://api.supadata.ai/v1/youtube/channel?id=${encodeURIComponent(cleanId)}`, {
          headers: { 'x-api-key': process.env.SUPADATA_API_KEY || '' },
          signal: AbortSignal.timeout(10000),
        });
        if (sdRes.ok) {
          return await sdRes.json();
        }
        return null;
      });
      
      if (sd && sd.id) {
        channelInfo = {
          channel_id: sd.id,
          channel_handle: sd.handle || '',
          channel_name: sd.name || '',
          channel_thumbnail: sd.thumbnail || null,
          subscriber_count: sd.subscriberCount || 0,
          video_count: sd.videoCount || 0,
        };
        console.log(`[tester] Channel fetched via Supadata: ${sd.name}`);
      }
    } catch (e) {
      console.warn(`[tester] Supadata channel lookup failed, trying YouTube API: ${e.message}`);
    }

    // FALLBACK: YouTube Data API (1 quota unit) — CACHED 7 days
    if (!channelInfo && YOUTUBE_API_KEY) {
      const data = await apiCache.cachedApiCall(`channel:yt:${cleanId}`, 168, async () => {
        if (!canSpend(1)) return { error: { code: 429, message: 'Daily API quota limit reached' } };
        const url = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&id=${encodeURIComponent(cleanId)}&key=${YOUTUBE_API_KEY}`;
        const apiRes = await fetch(url);
        const result = await apiRes.json();
        if (!result.error) trackUsage(1, 'tester_channel_lookup');
        return result;
      });

      if (data.error) {
        console.error('YouTube API error:', data.error);
        if (data.error.code === 403 && data.error.errors?.[0]?.reason === 'quotaExceeded') {
          return res.status(429).json({ error: 'YouTube API quota exceeded and Supadata lookup failed.' });
        }
        return res.status(data.error.code || 500).json({ error: data.error.message || 'YouTube API error' });
      }

      if (data.items && data.items.length > 0) {
        const ch = data.items[0];
        channelInfo = {
          channel_id: ch.id,
          channel_handle: ch.snippet.customUrl || '',
          channel_name: ch.snippet.title,
          channel_thumbnail: ch.snippet.thumbnails.high?.url || ch.snippet.thumbnails.medium?.url || ch.snippet.thumbnails.default?.url || null,
          subscriber_count: parseInt(ch.statistics.subscriberCount) || 0,
          video_count: parseInt(ch.statistics.videoCount) || 0,
        };
        console.log(`[tester] Channel fetched via YouTube API: ${ch.snippet.title}`);
      }
    }

    if (!channelInfo) {
      return res.status(404).json({ error: 'Channel not found. Make sure you\'re using the channel ID (starts with UC).' });
    }

    db.channelOps.add(channelInfo);
    res.json({ success: true, channel: channelInfo });
  } catch (error) {
    console.error('Add channel error:', error);
    res.status(500).json({ error: 'Failed to add channel' });
  }
});

// GET /api/tester/channels - List all channels
router.get('/channels', (req, res) => {
  try {
    const channels = db.channelOps.getAll();
    res.json({ channels });
  } catch (error) {
    console.error('List channels error:', error);
    res.status(500).json({ error: 'Failed to list channels' });
  }
});

// DELETE /api/tester/channels/:channelId - Remove channel
router.delete('/channels/:channelId', (req, res) => {
  try {
    const { channelId } = req.params;
    db.channelOps.remove(channelId);
    res.json({ success: true });
  } catch (error) {
    console.error('Remove channel error:', error);
    res.status(500).json({ error: 'Failed to remove channel' });
  }
});

// ============================================
// VIDEO FETCHING & SCORING
// ============================================

// Helper: score and enrich a list of raw video rows from SQLite
function scoreVideos(videos) {
  const vpds = videos.map(v => v.vpd || v.baseline_vpd || 0).sort((a, b) => a - b);
  const medianVPD = vpds.length > 0 ? vpds[Math.floor(vpds.length / 2)] : 0;

  const scored = videos.map(video => {
    const ageInDays = video.published_at
      ? (Date.now() - new Date(video.published_at).getTime()) / (1000 * 60 * 60 * 24)
      : 365;
    const vpd = video.baseline_vpd || (video.total_views && video.published_at
      ? calculateVPD(video.total_views, video.published_at) : 0);
    const titleScore = video.current_title_score || scoreTitle(video.current_title || video.original_title || '');
    const performanceRatio = medianVPD > 0 ? vpd / medianVPD : 1;
    const engagementRatio = video.total_views > 0
      ? ((video.likes || 0) + (video.comments || 0)) / video.total_views : 0;

    let opportunityScore = 0;
    if (performanceRatio < 0.5) opportunityScore += 30;
    else if (performanceRatio < 0.75) opportunityScore += 20;
    else if (performanceRatio < 1.0) opportunityScore += 10;
    if (engagementRatio > 0.05) opportunityScore += 15;
    else if (engagementRatio > 0.03) opportunityScore += 10;
    if (titleScore < 50) opportunityScore += 20;
    else if (titleScore < 65) opportunityScore += 10;
    if (ageInDays > 180) opportunityScore += 15;
    else if (ageInDays > 90) opportunityScore += 10;

    return {
      video_id: video.video_id,
      channel_id: video.channel_id,
      current_title: video.current_title || video.original_title || '',
      original_title: video.original_title || '',
      description: video.description || '',
      tags: typeof video.tags === 'string' ? JSON.parse(video.tags || '[]') : (video.tags || []),
      published_at: video.published_at,
      duration_seconds: video.duration_seconds,
      total_views: video.total_views || 0,
      likes: video.likes || 0,
      comments: video.comments || 0,
      thumbnail: video.thumbnail || '',
      vpd,
      age_days: Math.round(ageInDays),
      title_score: titleScore,
      performance_ratio: performanceRatio,
      engagement_ratio: engagementRatio,
      opportunity_score: opportunityScore,
      median_vpd: medianVPD,
      in_test_pool: video.in_test_pool || 0,
      last_synced: video.last_synced,
    };
  });

  scored.sort((a, b) => b.opportunity_score - a.opportunity_score);
  return { videos: scored, medianVPD };
}

// Helper: fetch videos from Supadata, store in SQLite, return scored list
async function fetchAndStoreVideos(channelId, channel, maxVideos) {
  const videos = [];

  // PRIMARY: Supadata
  const channelVideos = await supadata.getChannelVideos(channelId, maxVideos);
  let dataSource = 'supadata';

  if (channelVideos && channelVideos.videoIds.length > 0) {
    console.log(`[tester] Fetching ${channelVideos.videoIds.length} videos via Supadata for ${channel.channel_name}`);
    const details = await supadata.getVideoDetails(channelVideos.videoIds);

    for (const v of details) {
      if (!v) continue;
      const durationSec = v.duration || 0;
      const publishedAt = v.publishedAt || null;
      const ageInDays = publishedAt
        ? (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24) : 365;
      if (durationSec < 60 || ageInDays < 30) continue;

      const totalViews = v.viewCount || 0;
      const vpd = publishedAt ? calculateVPD(totalViews, publishedAt) : (totalViews / 365);
      const titleScore = scoreTitle(v.title || '');

      const videoRow = {
        video_id: v.id,
        channel_id: channelId,
        original_title: v.title || '',
        current_title: v.title || '',
        description: '',
        tags: v.tags || [],
        published_at: publishedAt,
        duration_seconds: durationSec,
        total_views: totalViews,
        likes: v.likeCount || 0,
        comments: 0,
        baseline_vpd: vpd,
        current_title_score: titleScore,
        opportunity_score: 0,
        thumbnail: v.thumbnail || '',
      };

      db.videoOps.upsert(videoRow);
      videos.push(videoRow);
    }

    // BACKFILL: Get likes/comments from YouTube API (Supadata doesn't have them) — CACHED 24 hours
    // Batch 50 IDs per request = 1 quota unit each, very efficient
    if (YOUTUBE_API_KEY && videos.length > 0) {
      console.log(`[tester] Backfilling engagement data for ${videos.length} videos via YouTube API`);
      const ids = videos.map(v => v.video_id);
      for (let i = 0; i < ids.length; i += 50) {
        const batch = ids.slice(i, i + 50).join(',');
        try {
          const ytData = await apiCache.cachedApiCall(`video:stats:${batch}`, 24, async () => {
            if (!canSpend(1)) return { error: { message: 'Daily API quota limit reached' } };
            const ytRes = await fetch(`${YOUTUBE_API_BASE}/videos?part=statistics&id=${batch}&key=${YOUTUBE_API_KEY}`);
            const result = await ytRes.json();
            if (!result.error) trackUsage(1, 'tester_video_backfill');
            return result;
          });
          
          if (ytData.error) {
            console.warn(`[tester] YouTube backfill quota error, skipping: ${ytData.error.message}`);
            break; // Don't burn more quota
          }
          if (ytData.items) {
            for (const item of ytData.items) {
              const likes = parseInt(item.statistics.likeCount) || 0;
              const comments = parseInt(item.statistics.commentCount) || 0;
              // Update the in-memory video object
              const video = videos.find(v => v.video_id === item.id);
              if (video) {
                video.likes = likes;
                video.comments = comments;
              }
              // Update SQLite (targeted engagement update, won't null other fields)
              db.videoOps.updateEngagement(item.id, likes, comments);
            }
          }
        } catch (e) {
          console.warn(`[tester] YouTube backfill failed: ${e.message}`);
          break;
        }
      }
    }
  }

  // FALLBACK: YouTube Data API (when Supadata returns nothing) — CACHED 24 hours
  if (videos.length === 0 && YOUTUBE_API_KEY) {
    dataSource = 'youtube';
    console.log(`[tester] Supadata returned no videos, falling back to YouTube API for ${channel.channel_name}`);
    
    const chData = await apiCache.cachedApiCall(`channel:uploads:${channelId}`, 24, async () => {
      if (!canSpend(1)) return { error: { message: 'Daily API quota limit reached' } };
      const chUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
      const chRes = await fetch(chUrl);
      const result = await chRes.json();
      if (!result.error) trackUsage(1, 'tester_channel_uploads');
      return result;
    });
    
    if (chData.error) throw new Error(chData.error.message || 'YouTube API error');

    const uploadsPlaylistId = chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (uploadsPlaylistId) {
      let pageToken = null;
      for (let page = 0; page < 5; page++) {
        let url = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50&key=${YOUTUBE_API_KEY}`;
        if (pageToken) url += `&pageToken=${pageToken}`;
        
        const plData = await apiCache.cachedApiCall(`playlist:${uploadsPlaylistId}:${page}:${pageToken || 'none'}`, 24, async () => {
          if (!canSpend(1)) return { error: { message: 'Daily API quota limit reached' } };
          const plRes = await fetch(url);
          const result = await plRes.json();
          if (!result.error) trackUsage(1, 'tester_playlist_items');
          return result;
        });
        
        if (plData.error || !plData.items) break;

        const videoIds = plData.items.map(item => item.snippet.resourceId.videoId).join(',');
        const detailsData = await apiCache.cachedApiCall(`video:details:${videoIds}`, 24, async () => {
          if (!canSpend(1)) return { error: { message: 'Daily API quota limit reached' } };
          const detailsUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics,contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
          const detailsRes = await fetch(detailsUrl);
          const result = await detailsRes.json();
          if (!result.error) trackUsage(1, 'tester_video_details');
          return result;
        });

        if (detailsData.items) {
          for (const video of detailsData.items) {
            const durationSec = parseIsoDuration(video.contentDetails.duration);
            const publishedAt = video.snippet.publishedAt;
            const ageInDays = (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24);
            if (durationSec < 60 || ageInDays < 30) continue;

            const totalViews = parseInt(video.statistics.viewCount) || 0;
            const vpd = calculateVPD(totalViews, publishedAt);
            const titleScore = scoreTitle(video.snippet.title);

            const videoRow = {
              video_id: video.id,
              channel_id: channelId,
              original_title: video.snippet.title,
              current_title: video.snippet.title,
              description: video.snippet.description || '',
              tags: video.snippet.tags || [],
              published_at: publishedAt,
              duration_seconds: durationSec,
              total_views: totalViews,
              likes: parseInt(video.statistics.likeCount) || 0,
              comments: parseInt(video.statistics.commentCount) || 0,
              baseline_vpd: vpd,
              current_title_score: titleScore,
              opportunity_score: 0,
              thumbnail: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.medium?.url || '',
            };
            db.videoOps.upsert(videoRow);
            videos.push(videoRow);
          }
        }
        pageToken = plData.nextPageToken;
        if (!pageToken) break;
      }
    }
  }

  db.channelOps.updateLastSync(channelId);
  return { videos, dataSource };
}

// GET /api/tester/channels/:channelId/videos - Get videos from LOCAL cache (SQLite)
// Returns scored videos. If no cached videos, auto-syncs from Supadata first.
router.get('/channels/:channelId/videos', async (req, res) => {
  try {
    const { channelId } = req.params;
    const channel = db.channelOps.getById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Read from SQLite first
    let cachedVideos = db.videoOps.getByChannel(channelId);
    let dataSource = 'cache';

    // If no cached videos, do initial sync
    if (!cachedVideos || cachedVideos.length === 0) {
      const maxVideos = parseInt(req.query.limit) || 200;
      const result = await fetchAndStoreVideos(channelId, channel, maxVideos);
      cachedVideos = db.videoOps.getByChannel(channelId);
      dataSource = result.dataSource;
    }

    if (!cachedVideos || cachedVideos.length === 0) {
      return res.status(404).json({ error: 'No eligible videos found (all may be Shorts or < 30 days old)' });
    }

    const { videos: scoredVideos, medianVPD } = scoreVideos(cachedVideos);

    res.json({
      channel_id: channelId,
      channel_name: channel.channel_name,
      median_vpd: medianVPD,
      videos: scoredVideos,
      total: scoredVideos.length,
      data_source: dataSource,
      last_synced: channel.last_sync,
    });
  } catch (error) {
    console.error('Fetch videos error:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// POST /api/tester/channels/:channelId/sync - Force re-sync videos from Supadata
router.post('/channels/:channelId/sync', async (req, res) => {
  try {
    const { channelId } = req.params;
    const channel = db.channelOps.getById(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const maxVideos = parseInt(req.query.limit) || 200;
    const { videos, dataSource } = await fetchAndStoreVideos(channelId, channel, maxVideos);

    const cachedVideos = db.videoOps.getByChannel(channelId);
    const { videos: scoredVideos, medianVPD } = scoreVideos(cachedVideos);

    res.json({
      channel_id: channelId,
      channel_name: channel.channel_name,
      median_vpd: medianVPD,
      videos: scoredVideos,
      total: scoredVideos.length,
      data_source: dataSource,
      last_synced: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Sync videos error:', error);
    res.status(500).json({ error: 'Failed to sync videos' });
  }
});

// POST /api/tester/channels/:channelId/refresh - Refresh channel info from Supadata
router.post('/channels/:channelId/refresh', async (req, res) => {
  try {
    const { channelId } = req.params;
    const existing = db.channelOps.getById(channelId);
    if (!existing) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Fetch fresh data from Supadata — short cache to prevent abuse (1 hour)
    const sd = await apiCache.cachedApiCall(`channel:refresh:${channelId}`, 1, async () => {
      const sdRes = await fetch(`https://api.supadata.ai/v1/youtube/channel?id=${encodeURIComponent(channelId)}`, {
        headers: { 'x-api-key': process.env.SUPADATA_API_KEY || '' },
        signal: AbortSignal.timeout(10000),
      });

      if (!sdRes.ok) {
        throw new Error('Failed to fetch from Supadata');
      }

      return await sdRes.json();
    });
    const channelInfo = {
      channel_id: sd.id,
      channel_handle: sd.handle || existing.channel_handle,
      channel_name: sd.name || existing.channel_name,
      channel_thumbnail: sd.thumbnail || existing.channel_thumbnail,
      subscriber_count: sd.subscriberCount || existing.subscriber_count,
      video_count: sd.videoCount || existing.video_count,
    };

    db.channelOps.add(channelInfo);
    db.channelOps.updateLastSync(channelId);

    res.json({ success: true, channel: { ...channelInfo, last_sync: new Date().toISOString() } });
  } catch (error) {
    console.error('Refresh channel error:', error);
    res.status(500).json({ error: 'Failed to refresh channel' });
  }
});

// POST /api/tester/videos/:videoId/pool - Add video to test pool
router.post('/videos/:videoId/pool', express.json(), (req, res) => {
  try {
    const { videoId } = req.params;
    const videoData = req.body;

    // Upsert video data
    if (videoData) {
      db.videoOps.upsert(videoData);
    }

    db.videoOps.addToPool(videoId);

    res.json({ success: true });
  } catch (error) {
    console.error('Add to pool error:', error);
    res.status(500).json({ error: 'Failed to add to pool' });
  }
});

// DELETE /api/tester/videos/:videoId/pool - Remove from pool
router.delete('/videos/:videoId/pool', (req, res) => {
  try {
    const { videoId } = req.params;
    db.videoOps.removeFromPool(videoId);
    res.json({ success: true });
  } catch (error) {
    console.error('Remove from pool error:', error);
    res.status(500).json({ error: 'Failed to remove from pool' });
  }
});

// GET /api/tester/pool - List all pool videos
router.get("/pool", (req, res) => {
  try {
    const videos = db.videoOps.getPoolVideos();
    res.json({ videos });
  } catch (error) {
    console.error("Get pool error:", error);
    res.status(500).json({ error: "Failed to get pool videos" });
  }
});

// GET /api/tester/pool - List all pool videos
router.get("/pool", (req, res) => {
  try {
    const videos = db.videoOps.getPoolVideos();
    res.json({ videos });
  } catch (error) {
    console.error("Get pool error:", error);
    res.status(500).json({ error: "Failed to get pool videos" });
  }
});

// ============================================
// TITLE GENERATION & ALTERNATIVES
// ============================================

// POST /api/tester/videos/:videoId/generate - Generate alternative titles
router.post('/videos/:videoId/generate', express.json(), async (req, res) => {
  try {
    const { videoId } = req.params;
    const video = db.videoOps.getById(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const currentScore = scoreTitle(video.current_title);
    const alternatives = [];
    const title = video.current_title;
    
    // 1. Use generateABVariants for proven patterns
    const { generateABVariants } = require('../src/abTest/titleVariants');
    const abTest = generateABVariants(title);
    
    if (abTest && abTest.variants) {
      if (abTest.variants.A && abTest.variants.A.title) {
        alternatives.push({
          title: abTest.variants.A.title,
          source: 'ab_test',
          strategy: abTest.variants.A.strategy,
          angle: abTest.variants.A.angle
        });
      }
      if (abTest.variants.B && abTest.variants.B.title) {
        alternatives.push({
          title: abTest.variants.B.title,
          source: 'ab_test',
          strategy: abTest.variants.B.strategy,
          angle: abTest.variants.B.angle
        });
      }
    }
    
    // 2. Query outlier patterns from swipe file database
    const { queryOutliers } = require('./outlierStorage');
    try {
      const outliers = queryOutliers({ 
        limit: 20, 
        days: 30, 
        sort: 'multiplier' 
      });
      
      // Extract proven patterns from viral titles
      const patterns = extractPatternsFromOutliers(outliers);
      
      // Apply top patterns to current title
      for (const pattern of patterns.slice(0, 5)) {
        const variant = applyPatternToTitle(title, pattern);
        if (variant && variant !== title) {
          alternatives.push({
            title: variant,
            source: 'outlier_pattern',
            pattern: pattern.name,
            examples: pattern.examples ? pattern.examples.slice(0, 2) : []
          });
        }
      }
    } catch (err) {
      console.error('[generate] Outlier pattern query failed:', err.message);
      // Continue without outlier patterns
    }
    
    // 3. Score all alternatives with the REAL scoring engine
    const { scoreTitle: scoreTitleFull } = require('./scoring');
    const scored = alternatives
      .map(alt => {
        const result = scoreTitleFull(alt.title);
        return {
          title: alt.title,
          score: result.score,
          grade: result.grade,
          source: alt.source,
          strategy: alt.strategy,
          angle: alt.angle,
          pattern: alt.pattern,
          breakdown: result.breakdown
        };
      })
      .filter(alt => alt.score > currentScore) // Only keep titles that score HIGHER
      .sort((a, b) => b.score - a.score) // Best scores first
      .slice(0, 5);
    
    const hasHigherScoring = scored.length > 0;
    
    res.json({
      video_id: videoId,
      current_title: video.current_title,
      current_score: currentScore,
      alternatives: scored,
      has_higher_scoring: hasHigherScoring,
      message: hasHigherScoring 
        ? `Generated ${scored.length} alternative${scored.length !== 1 ? 's' : ''} scoring higher than current title`
        : '🎯 Current title is already well-optimized - no alternatives scored higher!'
    });
  } catch (error) {
    console.error('Generate alternatives error:', error);
    res.status(500).json({ error: 'Failed to generate alternatives' });
  }
});

/**
 * Extract common patterns from high-performing outlier titles
 */
function extractPatternsFromOutliers(outliers) {
  const patterns = [];
  
  // Pattern detection regexes with proven viral structures
  const patternDefs = [
    { 
      name: 'I tried X for Y days', 
      regex: /\bi\s+(tried|tested|used|did)\s+.+\s+for\s+(\d+)\s+(days?|weeks?|months?)/i,
      template: (topic, match) => {
        const duration = match ? `${match[2]} ${match[3]}` : '30 days';
        return `I Tried ${topic} for ${duration} — Here's What Happened`;
      }
    },
    { 
      name: 'X changed my life', 
      regex: /\b(changed|transformed)\s+(my|our)\s+(life|business|career)/i,
      template: (topic) => `How ${topic} Changed Everything (Here's Why)`
    },
    { 
      name: 'The truth about X', 
      regex: /\b(the\s+)?(real\s+)?truth\s+about\b/i,
      template: (topic) => `The Truth About ${topic} (Nobody Tells You This)`
    },
    { 
      name: 'X vs Y comparison', 
      regex: /\b(\w+)\s+vs\.?\s+(\w+)\b/i,
      template: (topic) => `${topic} - Which Is Actually Better?`
    },
    { 
      name: 'Number + list', 
      regex: /\b(\d+)\s+(things?|ways?|tips?|tricks?|reasons?|mistakes?|secrets?)\b/i,
      template: (topic, match) => {
        const num = match ? match[1] : '7';
        const noun = match ? match[2] : 'things';
        return `${num} ${topic} ${noun.charAt(0).toUpperCase() + noun.slice(1)} You Need to Know`;
      }
    },
    { 
      name: 'Why everyone is wrong', 
      regex: /\bwhy\s+(everyone|most\s+people|you)\s+(is|are)\s+wrong\b/i,
      template: (topic) => `Why Everyone's Wrong About ${topic}`
    },
    { 
      name: 'What happens when', 
      regex: /\bwhat\s+happens\s+(when|if)\b/i,
      template: (topic) => `What Happens When You Try ${topic}?`
    },
    { 
      name: 'How I made X', 
      regex: /\bhow\s+i\s+(made|earned|got|built|grew)\s+(\$[\d,]+|\d+)/i,
      template: (topic, match) => {
        const amount = match ? match[2] : '$10,000';
        return `How I Made ${amount} With ${topic}`;
      }
    },
    { 
      name: 'Nobody tells you', 
      regex: /\b(nobody|no\s+one)\s+(tells|talks\s+about|knows)\b/i,
      template: (topic) => `What Nobody Tells You About ${topic}`
    },
    { 
      name: 'Stop doing X', 
      regex: /\bstop\s+(doing|making|using)\b/i,
      template: (topic) => `Stop Doing ${topic} Wrong (Do This Instead)`
    }
  ];
  
  // Count pattern occurrences and collect examples
  const patternCounts = new Map();
  
  for (const outlier of outliers) {
    for (const pDef of patternDefs) {
      const match = outlier.title.match(pDef.regex);
      if (match) {
        const key = pDef.name;
        if (!patternCounts.has(key)) {
          patternCounts.set(key, {
            name: pDef.name,
            count: 0,
            examples: [],
            template: pDef.template,
            multiplier_sum: 0
          });
        }
        const p = patternCounts.get(key);
        p.count++;
        p.multiplier_sum += outlier.multiplier || 0;
        if (p.examples.length < 3) {
          p.examples.push({
            title: outlier.title,
            multiplier: outlier.multiplier,
            views: outlier.views
          });
        }
        break; // Only count each title once
      }
    }
  }
  
  // Sort by count (most common viral patterns first) and avg multiplier
  const sorted = Array.from(patternCounts.values())
    .map(p => ({
      ...p,
      avg_multiplier: p.count > 0 ? p.multiplier_sum / p.count : 0
    }))
    .sort((a, b) => {
      // Prioritize patterns with both high count AND high multiplier
      const aScore = a.count * a.avg_multiplier;
      const bScore = b.count * b.avg_multiplier;
      return bScore - aScore;
    });
  
  return sorted;
}

/**
 * Apply a detected pattern to a title
 */
function applyPatternToTitle(title, pattern) {
  if (!pattern || !pattern.template) return null;
  
  // Clean the title for pattern application
  const cleanTitle = title
    .replace(/\s*[\[\(].*?[\]\)]\s*/g, '') // Remove bracketed content
    .replace(/[:\-–—].*/g, '') // Remove subtitle after colon/dash
    .trim();
  
  // Don't apply if title already uses this pattern
  const lowerTitle = title.toLowerCase();
  const patternKeywords = [
    'i tried', 'changed my', 'truth about', 'vs', 'things', 'ways', 
    'everyone', 'wrong', 'what happens', 'how i made', 'nobody tells', 'stop doing'
  ];
  
  for (const keyword of patternKeywords) {
    if (lowerTitle.includes(keyword)) {
      return null; // Already has a strong pattern
    }
  }
  
  try {
    // Try to apply the template
    return pattern.template(cleanTitle);
  } catch (err) {
    console.error('[applyPatternToTitle] Error:', err.message);
    return null;
  }
}

// POST /api/tester/videos/:videoId/alternatives - Save custom alternative
router.post('/videos/:videoId/alternatives', express.json(), (req, res) => {
  try {
    const { videoId } = req.params;
    const { title } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title required' });
    }

    const score = scoreTitle(title);
    const altId = db.alternativeOps.add(videoId, title, score);
    
    res.json({ 
      success: true, 
      alt_id: altId, 
      title, 
      score 
    });
  } catch (error) {
    console.error('Add alternative error:', error);
    res.status(500).json({ error: 'Failed to add alternative' });
  }
});

// GET /api/tester/videos/:videoId/alternatives - Get alternatives
router.get('/videos/:videoId/alternatives', (req, res) => {
  try {
    const { videoId } = req.params;
    const alternatives = db.alternativeOps.getByVideo(videoId);
    res.json({ alternatives });
  } catch (error) {
    console.error('Get alternatives error:', error);
    res.status(500).json({ error: 'Failed to get alternatives' });
  }
});

// DELETE /api/tester/alternatives/:altId - Remove alternative
router.delete('/alternatives/:altId', (req, res) => {
  try {
    const { altId } = req.params;
    db.alternativeOps.remove(altId);
    res.json({ success: true });
  } catch (error) {
    console.error('Remove alternative error:', error);
    res.status(500).json({ error: 'Failed to remove alternative' });
  }
});

// PUT /api/tester/videos/:videoId/alternatives/reorder - Reorder alternatives
router.put('/videos/:videoId/alternatives/reorder', express.json(), (req, res) => {
  try {
    const { videoId } = req.params;
    const { order } = req.body; // Array of { alt_id, test_order }
    
    if (!Array.isArray(order)) {
      return res.status(400).json({ error: 'Order array required' });
    }

    for (const item of order) {
      db.alternativeOps.reorder(item.alt_id, item.test_order);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Reorder alternatives error:', error);
    res.status(500).json({ error: 'Failed to reorder alternatives' });
  }
});

// ============================================
// TEST MANAGEMENT
// ============================================

// POST /api/tester/videos/:videoId/queue - Queue video for testing
router.post('/videos/:videoId/queue', express.json(), (req, res) => {
  try {
    const { videoId } = req.params;
    
    const video = db.videoOps.getById(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Check max active tests per channel (max 3)
    const activeCount = db.testOps.countActiveByChannel(video.channel_id);
    if (activeCount >= 3) {
      return res.status(400).json({ 
        error: 'Maximum 3 active tests per channel',
        active_count: activeCount 
      });
    }

    // Get alternatives
    const alternatives = db.alternativeOps.getByVideo(videoId);
    if (alternatives.length === 0) {
      return res.status(400).json({ error: 'No alternatives to test' });
    }

    // Create test rounds
    const roundIds = db.testOps.createRounds(videoId, video.channel_id, alternatives);

    res.json({ 
      success: true, 
      queued: roundIds.length,
      round_ids: roundIds 
    });
  } catch (error) {
    console.error('Queue tests error:', error);
    res.status(500).json({ error: 'Failed to queue tests' });
  }
});

// GET /api/tester/tests - Get all tests
router.get('/tests', (req, res) => {
  try {
    const filters = {};
    
    if (req.query.channel_id) {
      filters.channel_id = req.query.channel_id;
    }
    
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const tests = db.testOps.getAll(filters);
    res.json({ tests });
  } catch (error) {
    console.error('Get tests error:', error);
    res.status(500).json({ error: 'Failed to get tests' });
  }
});

// GET /api/tester/tests/:roundId - Get single test round
router.get('/tests/:roundId', (req, res) => {
  try {
    const { roundId } = req.params;
    const test = db.testOps.getById(roundId);
    
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }

    // Get snapshots for this round
    const snapshots = db.snapshotOps.getByRound(roundId);
    
    res.json({ test, snapshots });
  } catch (error) {
    console.error('Get test error:', error);
    res.status(500).json({ error: 'Failed to get test' });
  }
});

// POST /api/tester/tests/:roundId/revert - Revert to original title
router.post('/tests/:roundId/revert', express.json(), (req, res) => {
  try {
    const { roundId } = req.params;
    const test = db.testOps.getById(roundId);
    
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }

    // Log revert action
    db.logAudit(test.channel_id, test.video_id, 'revert_requested', test.test_title, test.original_title);
    
    // Update test status
    db.testOps.updateStatus(roundId, 'reverted');

    res.json({ 
      success: true,
      message: 'Revert logged - OAuth integration needed for actual title change',
      original_title: test.original_title
    });
  } catch (error) {
    console.error('Revert test error:', error);
    res.status(500).json({ error: 'Failed to revert test' });
  }
});

// POST /api/tester/revert-all - Panic button: revert all active tests
router.post('/revert-all', express.json(), (req, res) => {
  try {
    const activeTests = db.testOps.getAll({ status: 'active' });
    
    for (const test of activeTests) {
      db.logAudit(test.channel_id, test.video_id, 'panic_revert', test.test_title, test.original_title);
      db.testOps.updateStatus(test.round_id, 'reverted');
    }

    res.json({ 
      success: true,
      reverted: activeTests.length,
      message: 'All active tests marked for revert - OAuth needed for actual changes'
    });
  } catch (error) {
    console.error('Revert all error:', error);
    res.status(500).json({ error: 'Failed to revert all' });
  }
});

// ============================================
// RESULTS
// ============================================

// GET /api/tester/results - Get completed results
router.get('/results', (req, res) => {
  try {
    const filters = {};
    
    if (req.query.channel_id) {
      filters.channel_id = req.query.channel_id;
    }

    const results = db.resultOps.getAll(filters);
    res.json({ results });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ error: 'Failed to get results' });
  }
});

// GET /api/tester/results/aggregate - Aggregate stats
router.get('/results/aggregate', (req, res) => {
  try {
    const aggregate = db.resultOps.getAggregate();
    res.json(aggregate);
  } catch (error) {
    console.error('Get aggregate error:', error);
    res.status(500).json({ error: 'Failed to get aggregate stats' });
  }
});

// GET /api/tester/results/export - Export CSV
router.get('/results/export', (req, res) => {
  try {
    const results = db.resultOps.getAll();
    
    // Generate CSV
    const headers = ['Video ID', 'Original Title', 'Test Title', 'Baseline VPD', 'Test VPD', 'Lift %', 'Extra Views', 'Verdict'];
    const rows = results.map(r => [
      r.video_id,
      r.original_title || '',
      r.test_title || '',
      r.baseline_vpd || 0,
      r.test_vpd || 0,
      r.lift_percent || 0,
      r.lift_views || 0,
      r.verdict || ''
    ]);
    
    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=title-test-results.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export results error:', error);
    res.status(500).json({ error: 'Failed to export results' });
  }
});

// ============================================
// AUDIT LOG
// ============================================

// GET /api/tester/audit-log - Get audit log
router.get('/audit-log', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const log = db.auditOps.getAll(limit);
    res.json({ log });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ error: 'Failed to get audit log' });
  }
});

// ============================================
// STATUS
// ============================================

// GET /api/tester/status - Summary stats
router.get('/status', (req, res) => {
  try {
    const status = db.getStatus();
    res.json(status);
  } catch (error) {
    console.error('Get status error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// Start background sync
const { startSync } = require('./testerSync');
startSync();

module.exports = router;
