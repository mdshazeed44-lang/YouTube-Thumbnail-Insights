/**
 * @fileoverview Tests for YouTube Analytics module
 * Tests the scaffolded analytics functionality returns expected structures
 */

// Unit tests for analytics module (no server required)
describe('Analytics Module', () => {
  const analytics = require('../server/analytics');
  
  describe('getConnectionStatus', () => {
    it('returns status object with required fields', () => {
      const status = analytics.getConnectionStatus();
      
      expect(status).toHaveProperty('connected');
      expect(typeof status.connected).toBe('boolean');
      expect(status).toHaveProperty('channelId');
      expect(status).toHaveProperty('channelName');
      expect(status).toHaveProperty('scopes');
      expect(Array.isArray(status.scopes)).toBe(true);
      expect(status).toHaveProperty('canReadAnalytics');
      expect(status).toHaveProperty('canReadReports');
      expect(status).toHaveProperty('configurationStatus');
    });
    
    it('returns connected: false when OAuth not configured', () => {
      const status = analytics.getConnectionStatus();
      
      // Without OAuth credentials in env, should be disconnected
      expect(status.connected).toBe(false);
    });
  });
  
  describe('isOAuthConfigured', () => {
    it('returns boolean', () => {
      const configured = analytics.isOAuthConfigured();
      expect(typeof configured).toBe('boolean');
    });
    
    it('returns false when env vars not set', () => {
      // Without YOUTUBE_OAUTH_CLIENT_ID and YOUTUBE_OAUTH_CLIENT_SECRET
      const configured = analytics.isOAuthConfigured();
      expect(configured).toBe(false);
    });
  });
  
  describe('generateAuthUrl', () => {
    it('returns URL and state', () => {
      const result = analytics.generateAuthUrl();
      
      expect(result).toHaveProperty('url');
      expect(typeof result.url).toBe('string');
      expect(result).toHaveProperty('state');
      expect(typeof result.state).toBe('string');
      expect(result).toHaveProperty('scopes');
      expect(Array.isArray(result.scopes)).toBe(true);
    });
    
    it('includes required OAuth scopes', () => {
      const result = analytics.generateAuthUrl();
      
      expect(result.scopes).toContain('https://www.googleapis.com/auth/youtube.readonly');
      expect(result.scopes).toContain('https://www.googleapis.com/auth/yt-analytics.readonly');
    });
    
    it('generates unique state tokens each call', () => {
      const result1 = analytics.generateAuthUrl();
      const result2 = analytics.generateAuthUrl();
      
      expect(result1.state).not.toBe(result2.state);
      expect(result1.state.length).toBeGreaterThan(10);
    });
    
    it('indicates stub state when OAuth not configured', () => {
      const result = analytics.generateAuthUrl();
      
      expect(result.isStub).toBe(true);
      expect(result.message).toContain('OAuth');
    });
  });
  
  describe('exchangeCodeForTokens', () => {
    it('returns error when OAuth not configured', async () => {
      const result = await analytics.exchangeCodeForTokens('test_code', 'test_state');
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });
  
  describe('getVideoPerformance', () => {
    it('returns performance data for any video ID', async () => {
      const result = await analytics.getVideoPerformance('dQw4w9WgXcQ');
      
      expect(result.videoId).toBe('dQw4w9WgXcQ');
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('publishedAt');
      expect(result).toHaveProperty('metrics');
      expect(result).toHaveProperty('fetchedAt');
    });
    
    it('includes all expected metrics', async () => {
      const result = await analytics.getVideoPerformance('test123');
      
      const { metrics } = result;
      expect(metrics).toHaveProperty('views');
      expect(metrics).toHaveProperty('likes');
      expect(metrics).toHaveProperty('comments');
      expect(metrics).toHaveProperty('impressions');
      expect(metrics).toHaveProperty('ctr');
      expect(metrics).toHaveProperty('avgViewDuration');
      expect(metrics).toHaveProperty('avgViewPercentage');
      expect(metrics).toHaveProperty('watchTimeHours');
      expect(metrics).toHaveProperty('subscribersGained');
    });
    
    it('returns positive metric values', async () => {
      const result = await analytics.getVideoPerformance('abc123');
      
      expect(result.metrics.views).toBeGreaterThan(0);
      expect(result.metrics.impressions).toBeGreaterThan(0);
      expect(result.metrics.ctr).toBeGreaterThan(0);
    });
    
    it('indicates mock data when not connected', async () => {
      const result = await analytics.getVideoPerformance('test123');
      
      expect(result.isMock).toBe(true);
      expect(result.mockReason).toBeDefined();
    });
    
    it('returns consistent mock data for same video ID', async () => {
      const result1 = await analytics.getVideoPerformance('consistent-test');
      const result2 = await analytics.getVideoPerformance('consistent-test');
      
      // Mock data should be deterministic based on video ID
      expect(result1.metrics.views).toBe(result2.metrics.views);
      expect(result1.metrics.ctr).toBe(result2.metrics.ctr);
    });
    
    it('returns different mock data for different video IDs', async () => {
      const result1 = await analytics.getVideoPerformance('video-a');
      const result2 = await analytics.getVideoPerformance('video-b');
      
      // Different IDs should produce different mock data
      expect(result1.metrics.views).not.toBe(result2.metrics.views);
    });
  });
  
  describe('getChannelStats', () => {
    it('returns channel statistics structure', async () => {
      const result = await analytics.getChannelStats();
      
      expect(result).toHaveProperty('channelId');
      expect(result).toHaveProperty('channelName');
      expect(result).toHaveProperty('totals');
      expect(result).toHaveProperty('last28Days');
      expect(result).toHaveProperty('last7Days');
      expect(result).toHaveProperty('fetchedAt');
    });
    
    it('includes expected metrics in totals', async () => {
      const result = await analytics.getChannelStats();
      
      const { totals } = result;
      expect(totals).toHaveProperty('views');
      expect(totals).toHaveProperty('watchTimeHours');
      expect(totals).toHaveProperty('subscribers');
      expect(totals).toHaveProperty('videos');
      expect(totals).toHaveProperty('avgCtr');
      expect(totals).toHaveProperty('avgViewDuration');
    });
    
    it('includes metrics for time periods', async () => {
      const result = await analytics.getChannelStats();
      
      expect(result.last28Days.views).toBeGreaterThan(0);
      expect(result.last7Days.views).toBeGreaterThan(0);
      expect(result.last7Days.views).toBeLessThan(result.last28Days.views);
    });
    
    it('indicates mock data when not connected', async () => {
      const result = await analytics.getChannelStats();
      
      expect(result.isMock).toBe(true);
    });
  });
  
  describe('compareVideos', () => {
    it('compares two videos and returns expected structure', async () => {
      const result = await analytics.compareVideos('video1', 'video2');
      
      expect(result).toHaveProperty('baseline');
      expect(result).toHaveProperty('comparison');
      expect(result).toHaveProperty('percentChanges');
      expect(result).toHaveProperty('insights');
    });
    
    it('baseline contains first video data', async () => {
      const result = await analytics.compareVideos('abc', 'xyz');
      
      expect(result.baseline.videoId).toBe('abc');
      expect(result.comparison.videoId).toBe('xyz');
    });
    
    it('calculates percent changes for key metrics', async () => {
      const result = await analytics.compareVideos('v1', 'v2');
      
      expect(result.percentChanges).toHaveProperty('views');
      expect(result.percentChanges).toHaveProperty('ctr');
      expect(result.percentChanges).toHaveProperty('avgViewDuration');
      expect(typeof result.percentChanges.views).toBe('number');
    });
    
    it('provides insights array', async () => {
      const result = await analytics.compareVideos('vid1', 'vid2');
      
      expect(Array.isArray(result.insights)).toBe(true);
      expect(result.insights.length).toBeGreaterThan(0);
    });
  });
  
  describe('getTitlePerformanceCorrelations', () => {
    it('returns correlation data for video IDs', async () => {
      const videoIds = ['a', 'b', 'c'];
      const result = await analytics.getTitlePerformanceCorrelations(videoIds);
      
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(3);
    });
    
    it('includes expected correlation fields', async () => {
      const result = await analytics.getTitlePerformanceCorrelations(['test']);
      
      const item = result[0];
      expect(item).toHaveProperty('videoId');
      expect(item).toHaveProperty('title');
      expect(item).toHaveProperty('titleScore');
      expect(item).toHaveProperty('actualCtr');
      expect(item).toHaveProperty('actualViews');
      expect(item).toHaveProperty('analysisDate');
    });
  });
  
  describe('storeTokens / getStoredTokens / clearTokens', () => {
    const testTokens = {
      accessToken: 'test_access_token',
      refreshToken: 'test_refresh_token',
      expiresAt: Date.now() + 3600000,
      scopes: ['scope1', 'scope2']
    };
    
    afterEach(() => {
      // Clean up after token tests
      analytics.clearTokens();
    });
    
    it('stores and retrieves tokens', () => {
      const stored = analytics.storeTokens(testTokens);
      expect(stored).toBe(true);
      
      const retrieved = analytics.getStoredTokens();
      expect(retrieved).not.toBeNull();
      expect(retrieved.accessToken).toBe(testTokens.accessToken);
      expect(retrieved.refreshToken).toBe(testTokens.refreshToken);
    });
    
    it('clears tokens', () => {
      analytics.storeTokens(testTokens);
      const cleared = analytics.clearTokens();
      expect(cleared).toBe(true);
      
      const retrieved = analytics.getStoredTokens();
      expect(retrieved).toBeNull();
    });
    
    it('returns null when no tokens stored', () => {
      analytics.clearTokens();
      const retrieved = analytics.getStoredTokens();
      expect(retrieved).toBeNull();
    });
  });
});

describe('Analytics Types', () => {
  // Just ensure types.js exports without error
  it('exports without error', () => {
    expect(() => require('../server/analytics/types')).not.toThrow();
  });
});
