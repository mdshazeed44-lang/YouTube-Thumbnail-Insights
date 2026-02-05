/**
 * @fileoverview YouTube Analytics module entry point.
 * Re-exports all analytics functionality for easy importing.
 */

const oauth = require('./oauth');
const client = require('./client');

module.exports = {
  // OAuth management
  generateAuthUrl: oauth.generateAuthUrl,
  exchangeCodeForTokens: oauth.exchangeCodeForTokens,
  refreshAccessToken: oauth.refreshAccessToken,
  getConnectionStatus: oauth.getConnectionStatus,
  isOAuthConfigured: oauth.isOAuthConfigured,
  storeTokens: oauth.storeTokens,
  getStoredTokens: oauth.getStoredTokens,
  clearTokens: oauth.clearTokens,
  
  // Analytics client
  getVideoPerformance: client.getVideoPerformance,
  getChannelStats: client.getChannelStats,
  getVideoTimeSeries: client.getVideoTimeSeries,
  compareVideos: client.compareVideos,
  getTitlePerformanceCorrelations: client.getTitlePerformanceCorrelations
};
