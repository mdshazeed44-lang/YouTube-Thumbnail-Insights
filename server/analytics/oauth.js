/**
 * @fileoverview YouTube Analytics OAuth flow management.
 * This module handles OAuth authorization URL generation, token exchange,
 * and token storage/retrieval. Currently implemented as stubs for scaffolding.
 */

const path = require('path');
const fs = require('fs');

// Import types for JSDoc
require('./types');

/**
 * OAuth configuration - will be populated from environment variables
 * when real implementation is added
 */
const OAUTH_CONFIG = {
  clientId: process.env.YOUTUBE_OAUTH_CLIENT_ID || null,
  clientSecret: process.env.YOUTUBE_OAUTH_CLIENT_SECRET || null,
  redirectUri: process.env.YOUTUBE_OAUTH_REDIRECT_URI || 'http://localhost:3847/api/analytics/callback',
  scopes: [
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/yt-analytics.readonly',
    'https://www.googleapis.com/auth/yt-analytics-monetary.readonly'
  ]
};

/**
 * Token storage path
 */
const TOKEN_FILE = path.join(__dirname, '../../data/analytics-tokens.json');

/**
 * Generate the OAuth authorization URL for YouTube Analytics
 * @returns {Object} Authorization URL and state token
 */
function generateAuthUrl() {
  // Generate a random state token for CSRF protection
  const state = generateStateToken();
  
  // Placeholder URL - will be real Google OAuth URL when implemented
  const authUrl = buildAuthorizationUrl(state);
  
  return {
    url: authUrl,
    state,
    scopes: OAUTH_CONFIG.scopes,
    // Flag indicating this is a stub
    isStub: true,
    message: 'OAuth not yet configured. Add YOUTUBE_OAUTH_CLIENT_ID and YOUTUBE_OAUTH_CLIENT_SECRET to .env.local'
  };
}

/**
 * Build the Google OAuth authorization URL
 * @param {string} state - CSRF state token
 * @returns {string} The authorization URL
 */
function buildAuthorizationUrl(state) {
  if (!OAUTH_CONFIG.clientId) {
    // Return placeholder when not configured
    return 'https://accounts.google.com/o/oauth2/v2/auth?client_id=NOT_CONFIGURED';
  }
  
  const params = new URLSearchParams({
    client_id: OAUTH_CONFIG.clientId,
    redirect_uri: OAUTH_CONFIG.redirectUri,
    response_type: 'code',
    scope: OAUTH_CONFIG.scopes.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state
  });
  
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 * @param {string} code - The authorization code from OAuth callback
 * @param {string} state - The state token for CSRF validation
 * @returns {Promise<Object>} Token exchange result
 */
async function exchangeCodeForTokens(code, state) {
  // Stub implementation - will make real API call when OAuth is configured
  
  if (!OAUTH_CONFIG.clientId || !OAUTH_CONFIG.clientSecret) {
    return {
      success: false,
      error: 'oauth_not_configured',
      message: 'OAuth credentials not configured. Add YOUTUBE_OAUTH_CLIENT_ID and YOUTUBE_OAUTH_CLIENT_SECRET to .env.local'
    };
  }
  
  // TODO: Implement real token exchange
  // const response = await fetch('https://oauth2.googleapis.com/token', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  //   body: new URLSearchParams({
  //     code,
  //     client_id: OAUTH_CONFIG.clientId,
  //     client_secret: OAUTH_CONFIG.clientSecret,
  //     redirect_uri: OAUTH_CONFIG.redirectUri,
  //     grant_type: 'authorization_code'
  //   })
  // });
  
  return {
    success: false,
    error: 'not_implemented',
    message: 'Token exchange not yet implemented',
    isStub: true
  };
}

/**
 * Refresh an expired access token
 * @param {string} refreshToken - The refresh token
 * @returns {Promise<Object>} New token data or error
 */
async function refreshAccessToken(refreshToken) {
  // Stub implementation
  
  if (!OAUTH_CONFIG.clientId || !OAUTH_CONFIG.clientSecret) {
    return {
      success: false,
      error: 'oauth_not_configured'
    };
  }
  
  // TODO: Implement real token refresh
  return {
    success: false,
    error: 'not_implemented',
    message: 'Token refresh not yet implemented',
    isStub: true
  };
}

/**
 * Store OAuth tokens securely
 * @param {OAuthTokens} tokens - The tokens to store
 * @returns {boolean} Success status
 */
function storeTokens(tokens) {
  try {
    const dir = path.dirname(TOKEN_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // In production, tokens should be encrypted
    const tokenData = {
      ...tokens,
      storedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokenData, null, 2));
    return true;
  } catch (error) {
    console.error('Failed to store tokens:', error);
    return false;
  }
}

/**
 * Retrieve stored OAuth tokens
 * @returns {OAuthTokens|null} Stored tokens or null if not found
 */
function getStoredTokens() {
  try {
    if (!fs.existsSync(TOKEN_FILE)) {
      return null;
    }
    
    const data = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
    return data;
  } catch (error) {
    console.error('Failed to retrieve tokens:', error);
    return null;
  }
}

/**
 * Clear stored OAuth tokens (for disconnect)
 * @returns {boolean} Success status
 */
function clearTokens() {
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      fs.unlinkSync(TOKEN_FILE);
    }
    return true;
  } catch (error) {
    console.error('Failed to clear tokens:', error);
    return false;
  }
}

/**
 * Check if OAuth is properly configured
 * @returns {boolean} Whether OAuth credentials are set
 */
function isOAuthConfigured() {
  return !!(OAUTH_CONFIG.clientId && OAUTH_CONFIG.clientSecret);
}

/**
 * Get current connection status
 * @returns {AnalyticsConnectionStatus} Connection status object
 */
function getConnectionStatus() {
  const tokens = getStoredTokens();
  const configured = isOAuthConfigured();
  
  if (!configured) {
    return {
      connected: false,
      channelId: null,
      channelName: null,
      connectedAt: null,
      scopes: [],
      canReadAnalytics: false,
      canReadReports: false,
      configurationStatus: 'not_configured',
      message: 'OAuth credentials not configured'
    };
  }
  
  if (!tokens) {
    return {
      connected: false,
      channelId: null,
      channelName: null,
      connectedAt: null,
      scopes: [],
      canReadAnalytics: false,
      canReadReports: false,
      configurationStatus: 'configured_not_connected',
      message: 'OAuth configured but not connected'
    };
  }
  
  // Check if token is expired
  const isExpired = tokens.expiresAt && Date.now() > tokens.expiresAt;
  
  return {
    connected: !isExpired,
    channelId: tokens.channelId || null,
    channelName: tokens.channelName || null,
    connectedAt: tokens.storedAt || null,
    scopes: tokens.scopes || [],
    canReadAnalytics: (tokens.scopes || []).includes('https://www.googleapis.com/auth/yt-analytics.readonly'),
    canReadReports: (tokens.scopes || []).includes('https://www.googleapis.com/auth/yt-analytics-monetary.readonly'),
    configurationStatus: isExpired ? 'token_expired' : 'connected',
    message: isExpired ? 'Token expired, re-authentication required' : 'Connected to YouTube Analytics'
  };
}

/**
 * Generate a random state token for CSRF protection
 * @returns {string} Random hex string
 */
function generateStateToken() {
  const bytes = new Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}

module.exports = {
  generateAuthUrl,
  exchangeCodeForTokens,
  refreshAccessToken,
  storeTokens,
  getStoredTokens,
  clearTokens,
  isOAuthConfigured,
  getConnectionStatus,
  OAUTH_CONFIG
};
