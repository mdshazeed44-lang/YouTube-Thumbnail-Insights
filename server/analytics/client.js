/**
 * @fileoverview YouTube Analytics API client.
 * Provides methods to fetch video performance and channel statistics.
 * Currently returns mock data for scaffolding purposes.
 */

const { getStoredTokens, refreshAccessToken, getConnectionStatus } = require('./oauth');

// Import types for JSDoc
require('./types');

/**
 * YouTube Analytics API base URL
 */
const ANALYTICS_API_BASE = 'https://youtubeanalytics.googleapis.com/v2';

/**
 * YouTube Data API base URL (for video metadata)
 */
const DATA_API_BASE = 'https://www.googleapis.com/youtube/v3';

/**
 * Get performance metrics for a specific video
 * @param {string} videoId - The YouTube video ID
 * @param {Object} options - Optional parameters
 * @param {string} [options.startDate] - Start date (YYYY-MM-DD), defaults to video publish date
 * @param {string} [options.endDate] - End date (YYYY-MM-DD), defaults to today
 * @returns {Promise<VideoPerformance>} Video performance data
 */
async function getVideoPerformance(videoId, options = {}) {
  const status = getConnectionStatus();
  
  // Return mock data when not connected
  if (!status.connected) {
    return generateMockVideoPerformance(videoId);
  }
  
  // TODO: Implement real API call when OAuth is working
  // const tokens = getStoredTokens();
  // const response = await fetch(`${ANALYTICS_API_BASE}/reports`, {
  //   headers: { Authorization: `Bearer ${tokens.accessToken}` },
  //   // ... query parameters
  // });
  
  // For now, return mock data
  return generateMockVideoPerformance(videoId);
}

/**
 * Get channel-level statistics
 * @param {Object} options - Optional parameters
 * @param {string} [options.channelId] - Channel ID (uses connected channel if not specified)
 * @returns {Promise<ChannelStats>} Channel statistics
 */
async function getChannelStats(options = {}) {
  const status = getConnectionStatus();
  
  // Return mock data when not connected
  if (!status.connected) {
    return generateMockChannelStats();
  }
  
  // TODO: Implement real API call
  return generateMockChannelStats();
}

/**
 * Get time series analytics data for a video
 * @param {string} videoId - The YouTube video ID
 * @param {Object} options - Optional parameters
 * @param {string} [options.startDate] - Start date (YYYY-MM-DD)
 * @param {string} [options.endDate] - End date (YYYY-MM-DD)
 * @param {string} [options.granularity] - 'day' or 'month'
 * @returns {Promise<AnalyticsDataPoint[]>} Time series data
 */
async function getVideoTimeSeries(videoId, options = {}) {
  const status = getConnectionStatus();
  
  if (!status.connected) {
    return generateMockTimeSeries(options);
  }
  
  // TODO: Implement real API call
  return generateMockTimeSeries(options);
}

/**
 * Compare performance of two videos
 * @param {string} videoId1 - First video ID
 * @param {string} videoId2 - Second video ID
 * @returns {Promise<AnalyticsComparison>} Comparison data
 */
async function compareVideos(videoId1, videoId2) {
  const [perf1, perf2] = await Promise.all([
    getVideoPerformance(videoId1),
    getVideoPerformance(videoId2)
  ]);
  
  const percentChanges = {};
  const metrics = ['views', 'ctr', 'avgViewDuration', 'likes', 'comments'];
  
  for (const metric of metrics) {
    const val1 = perf1.metrics[metric] || 0;
    const val2 = perf2.metrics[metric] || 0;
    if (val1 > 0) {
      percentChanges[metric] = ((val2 - val1) / val1) * 100;
    } else {
      percentChanges[metric] = val2 > 0 ? 100 : 0;
    }
  }
  
  const insights = generateComparisonInsights(perf1, perf2, percentChanges);
  
  return {
    baseline: perf1,
    comparison: perf2,
    percentChanges,
    insights
  };
}

/**
 * Get title-to-performance correlation data for outcomes loop
 * @param {string[]} videoIds - Array of video IDs to analyze
 * @returns {Promise<TitlePerformanceCorrelation[]>} Correlation data
 */
async function getTitlePerformanceCorrelations(videoIds) {
  // This will be implemented when we have real analytics
  // For now, return placeholder
  return videoIds.map(videoId => ({
    videoId,
    title: `Video ${videoId}`,
    titleScore: Math.floor(Math.random() * 30) + 60, // 60-90
    actualCtr: (Math.random() * 8 + 2).toFixed(2), // 2-10%
    actualViews: Math.floor(Math.random() * 50000) + 1000,
    correlation: null, // Not enough data yet
    titleFeatures: [],
    analysisDate: new Date().toISOString(),
    isMock: true
  }));
}

// ============================================
// MOCK DATA GENERATORS
// ============================================

/**
 * Generate mock video performance data
 * @param {string} videoId - Video ID for the mock
 * @returns {VideoPerformance} Mock performance data
 */
function generateMockVideoPerformance(videoId) {
  // Generate consistent but varied mock data based on videoId
  const seed = hashString(videoId);
  const random = seededRandom(seed);
  
  const views = Math.floor(random() * 100000) + 1000;
  const impressions = Math.floor(views * (random() * 15 + 10)); // 10-25x views
  const ctr = ((views / impressions) * 100).toFixed(2);
  
  return {
    videoId,
    title: `Sample Video ${videoId.substring(0, 6)}`,
    publishedAt: new Date(Date.now() - Math.floor(random() * 30 * 24 * 60 * 60 * 1000)).toISOString(),
    metrics: {
      views,
      likes: Math.floor(views * (random() * 0.05 + 0.02)), // 2-7% like rate
      comments: Math.floor(views * (random() * 0.005 + 0.001)), // 0.1-0.6% comment rate
      shares: Math.floor(views * (random() * 0.01 + 0.001)), // 0.1-1.1% share rate
      impressions,
      ctr: parseFloat(ctr),
      avgViewDuration: Math.floor(random() * 300 + 60), // 1-6 minutes
      avgViewPercentage: Math.floor(random() * 40 + 30), // 30-70%
      watchTimeHours: Math.floor((views * (random() * 5 + 2)) / 60), // Rough estimate
      subscribersGained: Math.floor(views * (random() * 0.01 + 0.001)),
      subscribersLost: Math.floor(views * random() * 0.001)
    },
    fetchedAt: new Date().toISOString(),
    isMock: true,
    mockReason: 'Analytics not connected'
  };
}

/**
 * Generate mock channel statistics
 * @returns {ChannelStats} Mock channel stats
 */
function generateMockChannelStats() {
  return {
    channelId: 'MOCK_CHANNEL_ID',
    channelName: 'Your Channel',
    totals: {
      views: 1250000,
      watchTimeHours: 45000,
      subscribers: 25000,
      videos: 150,
      avgCtr: 4.5,
      avgViewDuration: 245
    },
    last28Days: {
      views: 85000,
      watchTimeHours: 3200,
      subscribers: 450, // Net change
      videos: 8,
      avgCtr: 5.2,
      avgViewDuration: 268
    },
    last7Days: {
      views: 22000,
      watchTimeHours: 850,
      subscribers: 120,
      videos: 2,
      avgCtr: 5.8,
      avgViewDuration: 275
    },
    fetchedAt: new Date().toISOString(),
    isMock: true,
    mockReason: 'Analytics not connected'
  };
}

/**
 * Generate mock time series data
 * @param {Object} options - Options
 * @returns {AnalyticsDataPoint[]} Mock time series
 */
function generateMockTimeSeries(options = {}) {
  const days = 14;
  const data = [];
  const baseDate = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() - i);
    
    // Add some variation
    const dayFactor = 0.8 + Math.random() * 0.4;
    const weekendFactor = [0, 6].includes(date.getDay()) ? 1.2 : 1;
    
    data.push({
      date: date.toISOString().split('T')[0],
      views: Math.floor(1500 * dayFactor * weekendFactor),
      watchTimeMinutes: Math.floor(5000 * dayFactor * weekendFactor),
      impressions: Math.floor(25000 * dayFactor * weekendFactor),
      ctr: parseFloat((4 + Math.random() * 3).toFixed(2)),
      subscribersChange: Math.floor(15 * dayFactor * weekendFactor) - Math.floor(Math.random() * 3)
    });
  }
  
  return data;
}

/**
 * Generate comparison insights
 * @param {VideoPerformance} perf1 - First video
 * @param {VideoPerformance} perf2 - Second video
 * @param {Object} percentChanges - Percent changes
 * @returns {string[]} Insights
 */
function generateComparisonInsights(perf1, perf2, percentChanges) {
  const insights = [];
  
  if (percentChanges.ctr > 20) {
    insights.push(`Video 2 has ${Math.round(percentChanges.ctr)}% higher CTR - its title/thumbnail is more compelling`);
  } else if (percentChanges.ctr < -20) {
    insights.push(`Video 1 has ${Math.round(-percentChanges.ctr)}% higher CTR - consider what makes its title work`);
  }
  
  if (percentChanges.avgViewDuration > 15) {
    insights.push(`Video 2 retains viewers ${Math.round(percentChanges.avgViewDuration)}% longer`);
  }
  
  if (percentChanges.views > 50) {
    insights.push(`Video 2 has significantly more views - analyze what drove this difference`);
  }
  
  if (insights.length === 0) {
    insights.push('Videos have similar performance - consider other factors like timing and promotion');
  }
  
  return insights;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Simple string hash for consistent mock data
 * @param {string} str - String to hash
 * @returns {number} Hash value
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

/**
 * Seeded random number generator
 * @param {number} seed - Seed value
 * @returns {Function} Random function
 */
function seededRandom(seed) {
  return function() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

module.exports = {
  getVideoPerformance,
  getChannelStats,
  getVideoTimeSeries,
  compareVideos,
  getTitlePerformanceCorrelations
};
