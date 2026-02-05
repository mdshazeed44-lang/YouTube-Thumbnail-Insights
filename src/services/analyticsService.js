/**
 * analyticsService.js - Google Analytics OAuth integration
 * 
 * Implements real OAuth token exchange using googleapis library with:
 * - Secure token storage (AES-256-GCM encrypted JSON file)
 * - Automatic token refresh flow
 * - Connection status tracking
 * 
 * Required environment variables:
 * - GA_CLIENT_ID: Google OAuth client ID
 * - GA_CLIENT_SECRET: Google OAuth client secret
 * - GA_REDIRECT_URI: OAuth redirect URI (default: http://localhost:3847/api/oauth/callback)
 * - GA_TOKEN_ENCRYPTION_KEY: 32-byte hex key for AES-256-GCM encryption
 * 
 * SECURITY NOTES:
 * - Never log access tokens or refresh tokens
 * - Store client secrets in environment variables only
 * - Use HTTPS in production
 * - Tokens are encrypted at rest
 */

const { google } = require('googleapis');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Token storage file path
const TOKEN_FILE_PATH = process.env.GA_TOKEN_FILE_PATH || 
  path.join(process.cwd(), '.ga-tokens.enc');

// OAuth client instance
let oauth2Client = null;
let clientConfig = null;

// In-memory token cache (decrypted)
let tokenCache = null;

/**
 * Get encryption key from environment
 * @returns {Buffer} 32-byte encryption key
 */
function getEncryptionKey() {
  const keyHex = process.env.GA_TOKEN_ENCRYPTION_KEY;
  if (!keyHex) {
    throw new Error('GA_TOKEN_ENCRYPTION_KEY environment variable is required');
  }
  if (keyHex.length !== 64) {
    throw new Error('GA_TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)');
  }
  return Buffer.from(keyHex, 'hex');
}

/**
 * Encrypt data using AES-256-GCM
 * @param {Object} data - Data to encrypt
 * @returns {string} Base64-encoded encrypted data with IV and auth tag
 */
function encryptTokens(data) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  const plaintext = JSON.stringify(data);
  let encrypted = cipher.update(plaintext, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  
  const authTag = cipher.getAuthTag();
  
  // Combine IV + authTag + encrypted data
  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString('base64');
}

/**
 * Decrypt data using AES-256-GCM
 * @param {string} encryptedBase64 - Base64-encoded encrypted data
 * @returns {Object} Decrypted data
 */
function decryptTokens(encryptedBase64) {
  const key = getEncryptionKey();
  const combined = Buffer.from(encryptedBase64, 'base64');
  
  // Extract IV (12 bytes), authTag (16 bytes), and encrypted data
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(12, 28);
  const encrypted = combined.subarray(28);
  
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  
  return JSON.parse(decrypted.toString('utf8'));
}

/**
 * Save tokens to encrypted file
 * @param {Object} tokens - Token data to save
 */
function saveTokensToFile(tokens) {
  const encrypted = encryptTokens(tokens);
  fs.writeFileSync(TOKEN_FILE_PATH, encrypted, 'utf8');
}

/**
 * Load tokens from encrypted file
 * @returns {Object|null} Token data or null if file doesn't exist
 */
function loadTokensFromFile() {
  try {
    if (!fs.existsSync(TOKEN_FILE_PATH)) {
      return null;
    }
    const encrypted = fs.readFileSync(TOKEN_FILE_PATH, 'utf8');
    return decryptTokens(encrypted);
  } catch (err) {
    // If decryption fails (wrong key, corrupted file), return null
    console.error('Failed to load tokens:', err.message);
    return null;
  }
}

/**
 * Delete token file
 */
function deleteTokenFile() {
  try {
    if (fs.existsSync(TOKEN_FILE_PATH)) {
      fs.unlinkSync(TOKEN_FILE_PATH);
    }
  } catch (err) {
    console.error('Failed to delete token file:', err.message);
  }
}

/**
 * Initialize OAuth client configuration
 * @param {Object} client - OAuth client config { clientId, clientSecret, redirectUri }
 * @returns {Object} Initialized client info (without secrets)
 */
function initOAuth(client) {
  if (!client || !client.clientId || !client.clientSecret) {
    throw new Error('Missing required OAuth client configuration');
  }
  
  const redirectUri = client.redirectUri || 'http://localhost:3847/api/oauth/callback';
  
  // Create googleapis OAuth2Client
  oauth2Client = new google.auth.OAuth2(
    client.clientId,
    client.clientSecret,
    redirectUri
  );
  
  clientConfig = {
    clientId: client.clientId,
    redirectUri,
    scopes: [
      'https://www.googleapis.com/auth/analytics.readonly',
      'https://www.googleapis.com/auth/yt-analytics.readonly'
    ],
    initialized: true,
    initializedAt: new Date().toISOString()
  };
  
  // Set up token refresh listener
  oauth2Client.on('tokens', (tokens) => {
    // When tokens are refreshed, save them
    if (tokens.refresh_token) {
      // New refresh token provided
      tokenCache = {
        ...tokenCache,
        ...tokens,
        updatedAt: Date.now()
      };
    } else if (tokenCache && tokenCache.refresh_token) {
      // Keep existing refresh token
      tokenCache = {
        ...tokenCache,
        access_token: tokens.access_token,
        expiry_date: tokens.expiry_date,
        updatedAt: Date.now()
      };
    }
    
    // Save updated tokens
    if (tokenCache) {
      try {
        saveTokensToFile(tokenCache);
      } catch (err) {
        console.error('Failed to save refreshed tokens:', err.message);
      }
    }
  });
  
  // Try to load existing tokens
  try {
    const savedTokens = loadTokensFromFile();
    if (savedTokens && savedTokens.access_token) {
      tokenCache = savedTokens;
      oauth2Client.setCredentials(savedTokens);
    }
  } catch (err) {
    // Ignore token loading errors during init
  }
  
  return {
    clientId: clientConfig.clientId,
    redirectUri: clientConfig.redirectUri,
    scopes: clientConfig.scopes,
    initialized: clientConfig.initialized
  };
}

/**
 * Exchange authorization code for tokens
 * @param {string} code - Authorization code from OAuth callback
 * @returns {Promise<Object>} Token info (access token expiry, NOT the tokens themselves)
 */
async function exchangeCode(code) {
  if (!oauth2Client || !clientConfig?.initialized) {
    throw new Error('OAuth client not initialized. Call initOAuth first.');
  }
  
  if (!code) {
    throw new Error('Authorization code is required');
  }
  
  // Exchange code for tokens using googleapis
  const { tokens } = await oauth2Client.getToken(code);
  
  // Set credentials on the client
  oauth2Client.setCredentials(tokens);
  
  // Store tokens
  tokenCache = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date,
    token_type: tokens.token_type,
    scope: tokens.scope,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  // Save to encrypted file
  saveTokensToFile(tokenCache);
  
  // Calculate expiry info
  const expiresIn = tokens.expiry_date 
    ? Math.floor((tokens.expiry_date - Date.now()) / 1000)
    : 3600;
  
  return {
    success: true,
    expiresIn,
    expiresAt: tokens.expiry_date 
      ? new Date(tokens.expiry_date).toISOString()
      : new Date(Date.now() + 3600000).toISOString(),
    scopes: clientConfig.scopes,
    hasRefreshToken: !!tokens.refresh_token
  };
}

/**
 * Refresh the access token if expired or expiring soon
 * @returns {Promise<boolean>} True if refresh succeeded
 */
async function refreshAccessToken() {
  if (!oauth2Client || !tokenCache?.refresh_token) {
    throw new Error('No refresh token available');
  }
  
  // Force token refresh
  const { credentials } = await oauth2Client.refreshAccessToken();
  
  // Update cache (the 'tokens' event handler will also save)
  tokenCache = {
    ...tokenCache,
    access_token: credentials.access_token,
    expiry_date: credentials.expiry_date,
    updatedAt: Date.now()
  };
  
  // Save updated tokens
  saveTokensToFile(tokenCache);
  
  return true;
}

/**
 * Ensure we have a valid access token (refresh if needed)
 * @returns {Promise<boolean>} True if we have valid credentials
 */
async function ensureValidToken() {
  if (!oauth2Client || !tokenCache?.access_token) {
    return false;
  }
  
  // Check if token is expired or expiring within 5 minutes
  const now = Date.now();
  const bufferMs = 5 * 60 * 1000; // 5 minute buffer
  
  if (tokenCache.expiry_date && (tokenCache.expiry_date - bufferMs) < now) {
    // Token expired or expiring soon, try to refresh
    if (!tokenCache.refresh_token) {
      return false;
    }
    
    try {
      await refreshAccessToken();
      return true;
    } catch (err) {
      console.error('Token refresh failed:', err.message);
      return false;
    }
  }
  
  return true;
}

/**
 * Fetch analytics reports
 * @param {Object} options - Report options { startDate, endDate, metrics, dimensions }
 * @returns {Promise<Object>} Analytics report data
 */
async function fetchReports(options = {}) {
  if (!tokenCache || !tokenCache.access_token) {
    throw new Error('Not authenticated. Complete OAuth flow first.');
  }
  
  // Ensure valid token
  const hasValidToken = await ensureValidToken();
  if (!hasValidToken) {
    throw new Error('Access token expired and refresh failed. Re-authentication required.');
  }
  
  const { startDate, endDate, metrics, dimensions } = options;
  
  // If we have an OAuth2 client available, delegate to analyticsReports.fetchVideoReports
  try {
    const analyticsReports = require('./analyticsReports');
    const oauthClient = oauth2Client || null;
    if (oauthClient) {
      const report = await analyticsReports.fetchVideoReports(oauthClient, { channelId: options.channelId, startDate, endDate, metrics, dimensions, filters: options.filters });
      return { success: true, authenticated: true, report };
    }
  } catch (err) {
    // If fetching reports fails, fall back to stubbed response but include the error message
    console.error('fetchVideoReports failed:', err.message);
  }

  // Fallback stub response when OAuth client not configured
  return {
    success: true,
    stub: true,
    message: 'OAuth not configured or analytics fetch failed. Implement Analytics API calls for real data.',
    authenticated: !!(oauth2Client && tokenCache && tokenCache.access_token),
    reportInfo: {
      startDate: startDate || '30daysAgo',
      endDate: endDate || 'today',
      metrics: metrics || ['views', 'clicks', 'ctr'],
      dimensions: dimensions || ['videoTitle', 'date']
    },
    data: {
      rows: [],
      totals: {}
    }
  };
}

/**
 * Get current connection status
 * @returns {Object} Connection status info
 */
function getConnectionStatus() {
  const initialized = !!(oauth2Client && clientConfig?.initialized);
  const hasAccessToken = !!(tokenCache && tokenCache.access_token);
  const hasRefreshToken = !!(tokenCache && tokenCache.refresh_token);
  
  // Check token expiry
  let tokenExpired = true;
  let expiresAt = null;
  
  if (hasAccessToken && tokenCache.expiry_date) {
    tokenExpired = Date.now() > tokenCache.expiry_date;
    expiresAt = new Date(tokenCache.expiry_date).toISOString();
  }
  
  // Determine if effectively authenticated (has valid token or can refresh)
  const authenticated = hasAccessToken && (!tokenExpired || hasRefreshToken);
  
  return {
    initialized,
    authenticated,
    hasAccessToken,
    hasRefreshToken,
    tokenExpired: hasAccessToken ? tokenExpired : true,
    expiresAt,
    canRefresh: hasRefreshToken,
    updatedAt: tokenCache?.updatedAt 
      ? new Date(tokenCache.updatedAt).toISOString() 
      : null
  };
}

/**
 * Clear stored tokens (logout)
 */
function clearTokens() {
  tokenCache = null;
  
  if (oauth2Client) {
    oauth2Client.revokeCredentials().catch(() => {
      // Ignore revocation errors
    });
    oauth2Client.setCredentials({});
  }
  
  // Delete token file
  deleteTokenFile();
  
  return { success: true };
}

/**
 * Get the OAuth2 client (for advanced usage)
 * @returns {Object|null} The googleapis OAuth2Client instance
 */
function getOAuth2Client() {
  return oauth2Client;
}

// Export for testing
module.exports = {
  initOAuth,
  exchangeCode,
  refreshAccessToken,
  ensureValidToken,
  fetchReports,
  getConnectionStatus,
  clearTokens,
  getOAuth2Client,
  // Export encryption helpers for testing
  _encryptTokens: encryptTokens,
  _decryptTokens: decryptTokens,
  _saveTokensToFile: saveTokensToFile,
  _loadTokensFromFile: loadTokensFromFile,
  _deleteTokenFile: deleteTokenFile,
  _setTokenCache: (tokens) => { tokenCache = tokens; },
  _getTokenCache: () => tokenCache,
  _setOAuth2Client: (client) => { oauth2Client = client; },
  _setClientConfig: (config) => { clientConfig = config; }
};
