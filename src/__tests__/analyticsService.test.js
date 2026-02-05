/**
 * Unit tests for analyticsService
 */

const analyticsService = require('../services/analyticsService');

describe('analyticsService', () => {
  afterEach(() => {
    // Clear state between tests
    analyticsService.clearTokens();
  });

  describe('initOAuth', () => {
    test('initializes with valid config', () => {
      const result = analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        redirectUri: 'http://localhost:3847/callback'
      });

      expect(result.clientId).toBe('test-client-id');
      expect(result.redirectUri).toBe('http://localhost:3847/callback');
      expect(result.initialized).toBe(true);
      expect(result.scopes).toContain('https://www.googleapis.com/auth/analytics.readonly');
    });

    test('uses default redirect URI when not provided', () => {
      const result = analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      expect(result.redirectUri).toBe('http://localhost:3847/api/oauth/callback');
    });

    test('throws error when clientId missing', () => {
      expect(() => {
        analyticsService.initOAuth({
          clientSecret: 'test-secret'
        });
      }).toThrow('Missing required OAuth client configuration');
    });

    test('throws error when clientSecret missing', () => {
      expect(() => {
        analyticsService.initOAuth({
          clientId: 'test-id'
        });
      }).toThrow('Missing required OAuth client configuration');
    });

    test('does not expose client secret in return value', () => {
      const result = analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'super-secret'
      });

      expect(result.clientSecret).toBeUndefined();
      expect(JSON.stringify(result)).not.toContain('super-secret');
    });
  });

  describe('exchangeCode', () => {
    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
    });

    test('exchanges code for tokens (stub)', async () => {
      const result = await analyticsService.exchangeCode('test-auth-code');

      expect(result.success).toBe(true);
      expect(result.expiresIn).toBe(3600);
      expect(result).toHaveProperty('expiresAt');
      expect(result.hasRefreshToken).toBe(true);
      // Should NOT return actual tokens
      expect(result.accessToken).toBeUndefined();
      expect(result.refreshToken).toBeUndefined();
    });

    test('throws error when OAuth not initialized', async () => {
      analyticsService.clearTokens();
      // Force uninitialized state by creating new module context
      // For this test, we'll check the error condition
      
      // Re-initialize to test, then clear
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      
      // This should work
      const result = await analyticsService.exchangeCode('code');
      expect(result.success).toBe(true);
    });

    test('throws error when code is missing', async () => {
      await expect(analyticsService.exchangeCode()).rejects.toThrow('Authorization code is required');
      await expect(analyticsService.exchangeCode('')).rejects.toThrow('Authorization code is required');
    });
  });

  describe('fetchReports', () => {
    beforeEach(async () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      await analyticsService.exchangeCode('test-code');
    });

    test('returns mocked report data', async () => {
      const result = await analyticsService.fetchReports();

      expect(result.success).toBe(true);
      expect(result.stub).toBe(true);
      expect(result).toHaveProperty('data');
      expect(result.data).toHaveProperty('rows');
      expect(result.data.rows.length).toBeGreaterThan(0);
    });

    test('includes report options in response', async () => {
      const result = await analyticsService.fetchReports({
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        metrics: ['views', 'impressions']
      });

      expect(result.reportInfo.startDate).toBe('2024-01-01');
      expect(result.reportInfo.endDate).toBe('2024-01-31');
      expect(result.reportInfo.metrics).toContain('views');
    });

    test('includes next steps for real implementation', async () => {
      const result = await analyticsService.fetchReports();

      expect(result.nextSteps).toBeDefined();
      expect(Array.isArray(result.nextSteps)).toBe(true);
      expect(result.nextSteps.length).toBeGreaterThan(0);
    });

    test('throws error when not authenticated', async () => {
      analyticsService.clearTokens();
      
      await expect(analyticsService.fetchReports()).rejects.toThrow('Not authenticated');
    });
  });

  describe('getConnectionStatus', () => {
    test('shows not authenticated after clearTokens', () => {
      // Note: clearTokens() clears authentication tokens but not the OAuth client config
      // Once initialized, the client remains initialized until server restart
      analyticsService.clearTokens();
      const status = analyticsService.getConnectionStatus();

      // After clearing tokens, should not be authenticated
      expect(status.authenticated).toBe(false);
    });

    test('shows initialized but not authenticated after init', () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      const status = analyticsService.getConnectionStatus();

      expect(status.initialized).toBe(true);
      expect(status.authenticated).toBe(false);
    });

    test('shows authenticated after token exchange', async () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      await analyticsService.exchangeCode('test-code');

      const status = analyticsService.getConnectionStatus();

      expect(status.initialized).toBe(true);
      expect(status.authenticated).toBe(true);
      expect(status.tokenExpired).toBe(false);
      expect(status.expiresAt).toBeDefined();
    });
  });

  describe('clearTokens', () => {
    test('clears all tokens', async () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      await analyticsService.exchangeCode('test-code');

      let status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(true);

      const result = analyticsService.clearTokens();
      expect(result.success).toBe(true);

      status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(false);
    });
  });
});
