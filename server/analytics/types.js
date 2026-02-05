/**
 * @fileoverview JSDoc type definitions for YouTube Analytics data structures.
 * These types define the shape of analytics data throughout the application.
 */

/**
 * OAuth token data structure
 * @typedef {Object} OAuthTokens
 * @property {string} accessToken - The OAuth access token for API requests
 * @property {string} refreshToken - The refresh token for obtaining new access tokens
 * @property {number} expiresAt - Unix timestamp when the access token expires
 * @property {string[]} scopes - Array of granted OAuth scopes
 */

/**
 * YouTube Analytics connection status
 * @typedef {Object} AnalyticsConnectionStatus
 * @property {boolean} connected - Whether analytics is connected
 * @property {string|null} channelId - Connected channel ID if any
 * @property {string|null} channelName - Connected channel name if any
 * @property {string|null} connectedAt - ISO timestamp of when connection was established
 * @property {string[]} scopes - Array of granted scopes
 * @property {boolean} canReadAnalytics - Whether we have analytics read permission
 * @property {boolean} canReadReports - Whether we have reporting API permission
 */

/**
 * Video performance metrics from YouTube Analytics
 * @typedef {Object} VideoPerformance
 * @property {string} videoId - The YouTube video ID
 * @property {string} title - Video title at time of fetch
 * @property {string} publishedAt - ISO timestamp of video publication
 * @property {VideoMetrics} metrics - Performance metrics
 * @property {string} fetchedAt - ISO timestamp of when data was fetched
 */

/**
 * Core video metrics
 * @typedef {Object} VideoMetrics
 * @property {number} views - Total view count
 * @property {number} likes - Total likes
 * @property {number} comments - Total comments
 * @property {number} shares - Total shares (if available)
 * @property {number} impressions - Total impressions (thumbnail views)
 * @property {number} ctr - Click-through rate as percentage (0-100)
 * @property {number} avgViewDuration - Average view duration in seconds
 * @property {number} avgViewPercentage - Average percentage of video watched (0-100)
 * @property {number} watchTimeHours - Total watch time in hours
 * @property {number} subscribersGained - Subscribers gained from this video
 * @property {number} subscribersLost - Subscribers lost from this video
 */

/**
 * Channel-level statistics
 * @typedef {Object} ChannelStats
 * @property {string} channelId - The YouTube channel ID
 * @property {string} channelName - Channel display name
 * @property {ChannelMetrics} totals - Total channel metrics
 * @property {ChannelMetrics} last28Days - Metrics for last 28 days
 * @property {ChannelMetrics} last7Days - Metrics for last 7 days
 * @property {string} fetchedAt - ISO timestamp of when data was fetched
 */

/**
 * Channel metrics for a time period
 * @typedef {Object} ChannelMetrics
 * @property {number} views - View count
 * @property {number} watchTimeHours - Watch time in hours
 * @property {number} subscribers - Subscriber count (totals) or net change (periods)
 * @property {number} videos - Video count (totals) or uploads (periods)
 * @property {number} avgCtr - Average CTR across videos
 * @property {number} avgViewDuration - Average view duration in seconds
 */

/**
 * Time series data point for analytics charts
 * @typedef {Object} AnalyticsDataPoint
 * @property {string} date - Date string (YYYY-MM-DD)
 * @property {number} views - Views on this date
 * @property {number} watchTimeMinutes - Watch time in minutes
 * @property {number} impressions - Impressions on this date
 * @property {number} ctr - CTR on this date (0-100)
 * @property {number} subscribersChange - Net subscriber change
 */

/**
 * Analytics comparison between two videos or time periods
 * @typedef {Object} AnalyticsComparison
 * @property {VideoPerformance|ChannelMetrics} baseline - Baseline data
 * @property {VideoPerformance|ChannelMetrics} comparison - Comparison data
 * @property {Object.<string, number>} percentChanges - Percent change per metric
 * @property {string[]} insights - Auto-generated insights
 */

/**
 * Title performance correlation data (for outcomes loop)
 * @typedef {Object} TitlePerformanceCorrelation
 * @property {string} videoId - Video ID
 * @property {string} title - The video title
 * @property {number} titleScore - Score from our title analyzer
 * @property {number} actualCtr - Actual CTR from YouTube Analytics
 * @property {number} actualViews - Actual view count
 * @property {number} correlation - Correlation strength (-1 to 1)
 * @property {string[]} titleFeatures - Features detected in the title
 * @property {string} analysisDate - When this correlation was calculated
 */

module.exports = {
  // Types are exported for documentation purposes
  // In practice, these are used via JSDoc annotations
};
