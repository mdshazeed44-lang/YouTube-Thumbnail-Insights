/**
 * youtubeAnalyticsFacade.js
 *
 * Facade for YouTube Analytics data access.
 *
 * Track C requirement: create clean scaffolding and mock/stub responses.
 *
 * Real implementation will:
 * - use analyticsService.getOAuth2Client() + analyticsReports.fetchVideoReports()
 * - map API rows -> normalized performance metrics
 * - return per-video snapshots (views, ctr, avgViewDuration, etc.)
 *
 * For now we return stable-ish mock data so UI + outcomes storage can be built.
 */

const analyticsService = require('./analyticsService');

function isConnected() {
  const s = analyticsService.getConnectionStatus();
  return !!(s && s.authenticated && !s.tokenExpired);
}

function mockVideoPerformance(videoId) {
  // Deterministic-ish mocks based on videoId so refreshes look consistent.
  const seed = Array.from(String(videoId)).reduce((a, c) => a + c.charCodeAt(0), 0);
  const rand = (n) => ((Math.sin(seed + n) + 1) / 2);

  const views = Math.round(500 + rand(1) * 50000);
  const impressions = Math.round(views * (8 + rand(2) * 12));
  const ctr = Math.max(0.5, Math.min(12, 100 * (views / impressions)));
  const avgViewDurationSec = Math.round(40 + rand(3) * 320);
  const likes = Math.round(views * (0.01 + rand(4) * 0.05));
  const comments = Math.round(views * (0.001 + rand(5) * 0.01));

  return {
    videoId,
    window: { startDate: '30daysAgo', endDate: 'today' },
    metrics: {
      views,
      impressions,
      ctr: Number(ctr.toFixed(2)),
      avgViewDurationSec,
      likes,
      comments,
    },
    source: 'mock',
    connected: isConnected(),
    note: 'Mock data (Track C scaffolding). Replace with YouTube Analytics API query.'
  };
}

async function getVideoPerformance({ videoId }) {
  if (!videoId) throw new Error('videoId is required');

  // If we are connected, we *could* attempt real calls, but Track C explicitly
  // prioritizes non-breaking scaffolding. So we only return mock for now.
  return mockVideoPerformance(videoId);
}

module.exports = {
  getVideoPerformance,
  mockVideoPerformance,
  isConnected,
};
