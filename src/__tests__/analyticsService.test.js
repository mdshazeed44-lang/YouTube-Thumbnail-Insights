/**
 * Unit tests for analyticsService - Real OAuth implementation
 */

const fs = require('fs');
const path = require('path');

// Set up test environment
const TEST_ENCRYPTION_KEY = 'a'.repeat(64); // 32 bytes in hex
const TEST_TOKEN_FILE = path.join(process.cwd(), '.test-ga-tokens.enc');

// Set environment variables before requiring the module
process.env.GA_TOKEN_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
process.env.GA_TOKEN_FILE_PATH = TEST_TOKEN_FILE;

const analyticsService = require('../services/analyticsService');

describe('analyticsService', () => {
  beforeEach(() => {
    // Clean up token file before each test
    if (fs.existsSync(TEST_TOKEN_FILE)) {
      fs.unlinkSync(TEST_TOKEN_FILE);
    }
    // Reset internal state
    analyticsService.clearTokens();
    analyticsService._setOAuth2Client(null);
    analyticsService._setClientConfig(null);
    analyticsService._setTokenCache(null);
  });

  afterEach(() => {
    // Clean up
    if (fs.existsSync(TEST_TOKEN_FILE)) {
      fs.unlinkSync(TEST_TOKEN_FILE);
    }
  });

  afterAll(() => {
    // Final cleanup
    if (fs.existsSync(TEST_TOKEN_FILE)) {
      fs.unlinkSync(TEST_TOKEN_FILE);
    }
  });

  describe('Token Encryption', () => {
    test('encrypts and decrypts tokens correctly', () => {
      const originalTokens = {
        access_token: 'test_access_token_12345',
        refresh_token: 'test_refresh_token_67890',
        expiry_date: Date.now() + 3600000
      };

      const encrypted = analyticsService._encryptTokens(originalTokens);
      expect(typeof encrypted).toBe('string');
      expect(encrypted).not.toContain('test_access_token');

      const decrypted = analyticsService._decryptTokens(encrypted);
      expect(decrypted).toEqual(originalTokens);
    });

    test('encrypted output is different each time (random IV)', () => {
      const tokens = { access_token: 'test' };
      const encrypted1 = analyticsService._encryptTokens(tokens);
      const encrypted2 = analyticsService._encryptTokens(tokens);
      expect(encrypted1).not.toBe(encrypted2);
    });

    test('decryption fails with wrong key', () => {
      const tokens = { access_token: 'test' };
      const encrypted = analyticsService._encryptTokens(tokens);
      
      // Change the encryption key
      const originalKey = process.env.GA_TOKEN_ENCRYPTION_KEY;
      process.env.GA_TOKEN_ENCRYPTION_KEY = 'b'.repeat(64);
      
      expect(() => {
        analyticsService._decryptTokens(encrypted);
      }).toThrow();
      
      // Restore key
      process.env.GA_TOKEN_ENCRYPTION_KEY = originalKey;
    });
  });

  describe('Token File Storage', () => {
    test('saves and loads tokens from file', () => {
      const tokens = {
        access_token: 'file_test_access',
        refresh_token: 'file_test_refresh',
        expiry_date: Date.now() + 3600000
      };

      analyticsService._saveTokensToFile(tokens);
      expect(fs.existsSync(TEST_TOKEN_FILE)).toBe(true);

      const loaded = analyticsService._loadTokensFromFile();
      expect(loaded).toEqual(tokens);
    });

    test('returns null when token file does not exist', () => {
      const loaded = analyticsService._loadTokensFromFile();
      expect(loaded).toBeNull();
    });

    test('deleteTokenFile removes the file', () => {
      const tokens = { access_token: 'test' };
      analyticsService._saveTokensToFile(tokens);
      expect(fs.existsSync(TEST_TOKEN_FILE)).toBe(true);

      analyticsService._deleteTokenFile();
      expect(fs.existsSync(TEST_TOKEN_FILE)).toBe(false);
    });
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

    test('loads existing tokens from file on init', () => {
      // Pre-save tokens
      const tokens = {
        access_token: 'saved_access_token',
        refresh_token: 'saved_refresh_token',
        expiry_date: Date.now() + 3600000
      };
      analyticsService._saveTokensToFile(tokens);

      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      const status = analyticsService.getConnectionStatus();
      expect(status.hasAccessToken).toBe(true);
      expect(status.hasRefreshToken).toBe(true);
    });
  });

  describe('exchangeCode', () => {
    let mockOAuth2Client;

    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        redirectUri: 'http://localhost:3847/callback'
      });
      
      // Get the real OAuth2Client and mock its getToken method
      mockOAuth2Client = analyticsService.getOAuth2Client();
    });

    test('exchanges code for tokens via Google API', async () => {
      const mockTokens = {
        access_token: 'mock_access_token_xyz',
        refresh_token: 'mock_refresh_token_abc',
        expiry_date: Date.now() + 3600000,
        token_type: 'Bearer',
        scope: 'https://www.googleapis.com/auth/analytics.readonly'
      };

      // Mock the getToken method
      mockOAuth2Client.getToken = jest.fn().mockResolvedValue({ tokens: mockTokens });

      const result = await analyticsService.exchangeCode('test-auth-code');

      expect(mockOAuth2Client.getToken).toHaveBeenCalledWith('test-auth-code');
      expect(result.success).toBe(true);
      expect(result.hasRefreshToken).toBe(true);
      expect(result.expiresAt).toBeDefined();
      // Should NOT return actual tokens
      expect(result.accessToken).toBeUndefined();
      expect(result.refreshToken).toBeUndefined();

      // Verify tokens are stored
      const cache = analyticsService._getTokenCache();
      expect(cache.access_token).toBe(mockTokens.access_token);
      expect(cache.refresh_token).toBe(mockTokens.refresh_token);

      // Verify tokens are saved to file
      const savedTokens = analyticsService._loadTokensFromFile();
      expect(savedTokens.access_token).toBe(mockTokens.access_token);
    });

    test('throws error when OAuth not initialized', async () => {
      analyticsService._setOAuth2Client(null);
      analyticsService._setClientConfig(null);

      await expect(analyticsService.exchangeCode('code'))
        .rejects.toThrow('OAuth client not initialized');
    });

    test('throws error when code is missing', async () => {
      await expect(analyticsService.exchangeCode())
        .rejects.toThrow('Authorization code is required');
      await expect(analyticsService.exchangeCode(''))
        .rejects.toThrow('Authorization code is required');
    });

    test('handles token exchange error from Google', async () => {
      mockOAuth2Client.getToken = jest.fn().mockRejectedValue(
        new Error('invalid_grant: Code has expired or been used')
      );

      await expect(analyticsService.exchangeCode('expired-code'))
        .rejects.toThrow('invalid_grant');
    });

    test('handles missing expiry_date in response', async () => {
      const mockTokens = {
        access_token: 'mock_access_token',
        refresh_token: 'mock_refresh_token',
        token_type: 'Bearer'
        // No expiry_date
      };

      mockOAuth2Client.getToken = jest.fn().mockResolvedValue({ tokens: mockTokens });

      const result = await analyticsService.exchangeCode('test-code');
      
      expect(result.success).toBe(true);
      expect(result.expiresIn).toBe(3600); // Default
      expect(result.expiresAt).toBeDefined();
    });
  });

  describe('refreshAccessToken', () => {
    let mockOAuth2Client;

    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      mockOAuth2Client = analyticsService.getOAuth2Client();
    });

    test('refreshes expired access token', async () => {
      // Set up expired tokens with refresh token
      analyticsService._setTokenCache({
        access_token: 'expired_access_token',
        refresh_token: 'valid_refresh_token',
        expiry_date: Date.now() - 1000 // Expired
      });

      // Mock refreshAccessToken
      mockOAuth2Client.refreshAccessToken = jest.fn().mockResolvedValue({
        credentials: {
          access_token: 'new_access_token',
          expiry_date: Date.now() + 3600000
        }
      });

      const result = await analyticsService.refreshAccessToken();
      expect(result).toBe(true);

      const cache = analyticsService._getTokenCache();
      expect(cache.access_token).toBe('new_access_token');
    });

    test('throws error when no refresh token available', async () => {
      analyticsService._setTokenCache({
        access_token: 'some_token',
        expiry_date: Date.now() - 1000
        // No refresh_token
      });

      await expect(analyticsService.refreshAccessToken())
        .rejects.toThrow('No refresh token available');
    });

    test('saves refreshed tokens to file', async () => {
      analyticsService._setTokenCache({
        access_token: 'old_token',
        refresh_token: 'valid_refresh',
        expiry_date: Date.now() - 1000
      });

      mockOAuth2Client.refreshAccessToken = jest.fn().mockResolvedValue({
        credentials: {
          access_token: 'new_access_token',
          expiry_date: Date.now() + 3600000
        }
      });

      await analyticsService.refreshAccessToken();

      const savedTokens = analyticsService._loadTokensFromFile();
      expect(savedTokens.access_token).toBe('new_access_token');
    });
  });

  describe('ensureValidToken', () => {
    let mockOAuth2Client;

    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      mockOAuth2Client = analyticsService.getOAuth2Client();
    });

    test('returns true for valid non-expired token', async () => {
      analyticsService._setTokenCache({
        access_token: 'valid_token',
        expiry_date: Date.now() + 3600000 // 1 hour from now
      });

      const result = await analyticsService.ensureValidToken();
      expect(result).toBe(true);
    });

    test('returns false when no token cache', async () => {
      const result = await analyticsService.ensureValidToken();
      expect(result).toBe(false);
    });

    test('refreshes token when expiring within 5 minutes', async () => {
      analyticsService._setTokenCache({
        access_token: 'expiring_soon_token',
        refresh_token: 'valid_refresh',
        expiry_date: Date.now() + 60000 // 1 minute from now (within 5 min buffer)
      });

      mockOAuth2Client.refreshAccessToken = jest.fn().mockResolvedValue({
        credentials: {
          access_token: 'refreshed_token',
          expiry_date: Date.now() + 3600000
        }
      });

      const result = await analyticsService.ensureValidToken();
      expect(result).toBe(true);

      const cache = analyticsService._getTokenCache();
      expect(cache.access_token).toBe('refreshed_token');
    });

    test('returns false when refresh fails and no valid token', async () => {
      analyticsService._setTokenCache({
        access_token: 'expired_token',
        refresh_token: 'invalid_refresh',
        expiry_date: Date.now() - 1000 // Expired
      });

      mockOAuth2Client.refreshAccessToken = jest.fn().mockRejectedValue(
        new Error('invalid_grant')
      );

      const result = await analyticsService.ensureValidToken();
      expect(result).toBe(false);
    });

    test('returns false when expired and no refresh token', async () => {
      analyticsService._setTokenCache({
        access_token: 'expired_token',
        expiry_date: Date.now() - 1000 // Expired, no refresh token
      });

      const result = await analyticsService.ensureValidToken();
      expect(result).toBe(false);
    });
  });

  describe('getConnectionStatus', () => {
    test('shows not initialized when no client', () => {
      const status = analyticsService.getConnectionStatus();
      expect(status.initialized).toBe(false);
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
      expect(status.hasAccessToken).toBe(false);
    });

    test('shows authenticated with valid token', () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      analyticsService._setTokenCache({
        access_token: 'valid_token',
        refresh_token: 'refresh_token',
        expiry_date: Date.now() + 3600000,
        updatedAt: Date.now()
      });

      const status = analyticsService.getConnectionStatus();
      expect(status.initialized).toBe(true);
      expect(status.authenticated).toBe(true);
      expect(status.hasAccessToken).toBe(true);
      expect(status.hasRefreshToken).toBe(true);
      expect(status.tokenExpired).toBe(false);
      expect(status.canRefresh).toBe(true);
      expect(status.expiresAt).toBeDefined();
      expect(status.updatedAt).toBeDefined();
    });

    test('shows authenticated with expired token if refresh available', () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      analyticsService._setTokenCache({
        access_token: 'expired_token',
        refresh_token: 'valid_refresh',
        expiry_date: Date.now() - 1000 // Expired
      });

      const status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(true); // Can still refresh
      expect(status.tokenExpired).toBe(true);
      expect(status.canRefresh).toBe(true);
    });

    test('shows not authenticated with expired token and no refresh', () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      analyticsService._setTokenCache({
        access_token: 'expired_token',
        expiry_date: Date.now() - 1000 // Expired, no refresh token
      });

      const status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(false);
      expect(status.tokenExpired).toBe(true);
      expect(status.canRefresh).toBe(false);
    });
  });

  describe('clearTokens', () => {
    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
    });

    test('clears token cache', () => {
      analyticsService._setTokenCache({
        access_token: 'token',
        refresh_token: 'refresh'
      });

      const result = analyticsService.clearTokens();
      expect(result.success).toBe(true);

      const cache = analyticsService._getTokenCache();
      expect(cache).toBeNull();
    });

    test('deletes token file', () => {
      const tokens = { access_token: 'test' };
      analyticsService._saveTokensToFile(tokens);
      expect(fs.existsSync(TEST_TOKEN_FILE)).toBe(true);

      analyticsService.clearTokens();
      expect(fs.existsSync(TEST_TOKEN_FILE)).toBe(false);
    });

    test('shows not authenticated after clear', () => {
      analyticsService._setTokenCache({
        access_token: 'token',
        refresh_token: 'refresh',
        expiry_date: Date.now() + 3600000
      });

      let status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(true);

      analyticsService.clearTokens();

      status = analyticsService.getConnectionStatus();
      expect(status.authenticated).toBe(false);
    });
  });

  describe('fetchReports', () => {
    let mockOAuth2Client;

    beforeEach(() => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });
      mockOAuth2Client = analyticsService.getOAuth2Client();
    });

    test('throws error when not authenticated', async () => {
      await expect(analyticsService.fetchReports())
        .rejects.toThrow('Not authenticated');
    });

    test('returns stub data when authenticated', async () => {
      analyticsService._setTokenCache({
        access_token: 'valid_token',
        expiry_date: Date.now() + 3600000
      });

      const result = await analyticsService.fetchReports();
      expect(result.success).toBe(true);
      expect(result.authenticated).toBe(true);
    });

    test('refreshes token if needed before fetching', async () => {
      analyticsService._setTokenCache({
        access_token: 'expiring_token',
        refresh_token: 'valid_refresh',
        expiry_date: Date.now() + 60000 // About to expire
      });

      mockOAuth2Client.refreshAccessToken = jest.fn().mockResolvedValue({
        credentials: {
          access_token: 'new_token',
          expiry_date: Date.now() + 3600000
        }
      });

      const result = await analyticsService.fetchReports();
      expect(result.success).toBe(true);
      expect(mockOAuth2Client.refreshAccessToken).toHaveBeenCalled();
    });

    test('throws when token refresh fails', async () => {
      analyticsService._setTokenCache({
        access_token: 'expired_token',
        refresh_token: 'invalid_refresh',
        expiry_date: Date.now() - 1000 // Expired
      });

      mockOAuth2Client.refreshAccessToken = jest.fn().mockRejectedValue(
        new Error('invalid_grant')
      );

      await expect(analyticsService.fetchReports())
        .rejects.toThrow('Re-authentication required');
    });
  });

  describe('getOAuth2Client', () => {
    test('returns null when not initialized', () => {
      const client = analyticsService.getOAuth2Client();
      expect(client).toBeNull();
    });

    test('returns OAuth2Client after init', () => {
      analyticsService.initOAuth({
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret'
      });

      const client = analyticsService.getOAuth2Client();
      expect(client).not.toBeNull();
      expect(typeof client.getToken).toBe('function');
    });
  });
});
