/**
 * OAuth routes for Google Analytics integration
 * 
 * Endpoints:
 * - GET  /api/oauth/start    - Initiates OAuth flow (returns auth URL)
 * - GET  /api/oauth/callback - Handles OAuth callback (exchanges code for tokens)
 * - GET  /api/oauth/status   - Returns connection status
 * - POST /api/oauth/logout   - Clears stored tokens
 * 
 * SECURITY NOTES:
 * - CSRF protection via state parameter
 * - Secure cookies for session management
 * - Environment variables for secrets
 * - Never expose tokens to frontend
 */

const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const analyticsService = require('../../services/analyticsService');

// Read OAuth config from environment
const GA_CLIENT_ID = process.env.GA_CLIENT_ID || '';
const GA_CLIENT_SECRET = process.env.GA_CLIENT_SECRET || '';
const GA_REDIRECT_URI = process.env.GA_REDIRECT_URI || 'http://localhost:3847/api/oauth/callback';

// In-memory state store for CSRF protection (use Redis in production)
const stateStore = new Map();
const STATE_TTL = 10 * 60 * 1000; // 10 minutes

/**
 * Generate CSRF state token
 */
function generateState() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Validate and consume state token
 */
function validateState(state) {
  if (!state || !stateStore.has(state)) {
    return false;
  }
  const entry = stateStore.get(state);
  stateStore.delete(state); // Single-use
  
  // Check TTL
  if (Date.now() > entry.expiresAt) {
    return false;
  }
  return true;
}

/**
 * Clean expired states periodically
 *
 * NOTE: Do NOT start timers at module-import time (tests import routes without
 * wanting background timers). Provide start/stop helpers so the caller (eg
 * src/server.js) can control lifecycle. Tests can call startStateCleaner() in
 * integration runs or skip it entirely.
 */
let stateCleanerInterval = null;
function startStateCleaner() {
  if (stateCleanerInterval) return;
  stateCleanerInterval = setInterval(() => {
    const now = Date.now();
    for (const [state, entry] of stateStore.entries()) {
      if (now > entry.expiresAt) {
        stateStore.delete(state);
      }
    }
  }, 60000); // Every minute
}
function stopStateCleaner() {
  if (stateCleanerInterval) {
    clearInterval(stateCleanerInterval);
    stateCleanerInterval = null;
  }
}

/**
 * GET /api/oauth/start
 * Initiates OAuth flow - returns authorization URL
 * 
 * Query params:
 * - returnUrl (optional): URL to redirect to after auth
 */
router.get('/start', (req, res) => {
  // Check if OAuth is configured
  if (!GA_CLIENT_ID || !GA_CLIENT_SECRET) {
    return res.status(503).json({
      ok: false,
      error: 'oauth_not_configured',
      message: 'OAuth not configured. Set GA_CLIENT_ID and GA_CLIENT_SECRET in environment.',
      setup: {
        required: ['GA_CLIENT_ID', 'GA_CLIENT_SECRET'],
        optional: ['GA_REDIRECT_URI'],
        docs: 'https://console.cloud.google.com/apis/credentials'
      }
    });
  }
  
  try {
    // Initialize OAuth client
    analyticsService.initOAuth({
      clientId: GA_CLIENT_ID,
      clientSecret: GA_CLIENT_SECRET,
      redirectUri: GA_REDIRECT_URI
    });
    
    // Generate CSRF state
    const state = generateState();
    const returnUrl = req.query.returnUrl || '/settings/outcomes';
    
    stateStore.set(state, {
      createdAt: Date.now(),
      expiresAt: Date.now() + STATE_TTL,
      returnUrl
    });
    
    // TODO: In production, construct real Google OAuth URL
    // const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
    //   `client_id=${encodeURIComponent(GA_CLIENT_ID)}` +
    //   `&redirect_uri=${encodeURIComponent(GA_REDIRECT_URI)}` +
    //   `&response_type=code` +
    //   `&scope=${encodeURIComponent('https://www.googleapis.com/auth/analytics.readonly')}` +
    //   `&state=${encodeURIComponent(state)}` +
    //   `&access_type=offline` +
    //   `&prompt=consent`;
    
    // STUB: Return a placeholder auth URL
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${encodeURIComponent(GA_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(GA_REDIRECT_URI)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/yt-analytics.readonly')}` +
      `&state=${encodeURIComponent(state)}` +
      `&access_type=offline` +
      `&prompt=consent`;
    
    // Set secure session cookie for state validation
    res.cookie('oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: STATE_TTL
    });
    
    return res.json({
      ok: true,
      authUrl,
      state, // Also return state so frontend can track
      expiresIn: STATE_TTL / 1000
    });
    
  } catch (err) {
    console.error('OAuth start error:', err);
    return res.status(500).json({
      ok: false,
      error: 'oauth_init_failed',
      message: err.message
    });
  }
});

/**
 * GET /api/oauth/callback
 * Handles OAuth callback - exchanges code for tokens
 * 
 * Query params:
 * - code: Authorization code from Google
 * - state: CSRF state token
 * - error: Error from OAuth provider (if any)
 */
router.get('/callback', async (req, res) => {
  const { code, state, error } = req.query;
  
  // Check for OAuth errors
  if (error) {
    console.error('OAuth error from provider:', error);
    return res.redirect(`/settings/outcomes?error=${encodeURIComponent(error)}`);
  }
  
  // Validate CSRF state
  const cookieState = req.cookies?.oauth_state;
  if (!state || !validateState(state)) {
    console.error('Invalid or expired OAuth state');
    return res.redirect('/settings/outcomes?error=invalid_state');
  }
  
  // Additional validation: compare with cookie state
  if (cookieState && cookieState !== state) {
    console.error('State mismatch between cookie and query param');
    return res.redirect('/settings/outcomes?error=state_mismatch');
  }
  
  // Clear state cookie
  res.clearCookie('oauth_state');
  
  if (!code) {
    return res.redirect('/settings/outcomes?error=missing_code');
  }
  
  try {
    // Ensure OAuth client is initialized before exchanging code
    if (!analyticsService.getConnectionStatus().initialized) {
      analyticsService.initOAuth({
        clientId: GA_CLIENT_ID,
        clientSecret: GA_CLIENT_SECRET,
        redirectUri: GA_REDIRECT_URI
      });
    }
    
    // Exchange code for tokens (real implementation)
    const tokenInfo = await analyticsService.exchangeCode(code);
    
    // Set cookie expiry based on whether we have refresh token capability
    // If we have refresh token, set longer cookie (tokens can be refreshed)
    const cookieMaxAge = tokenInfo.hasRefreshToken 
      ? 30 * 24 * 60 * 60 * 1000  // 30 days if refresh token available
      : 24 * 60 * 60 * 1000;       // 24 hours otherwise
    
    // Set secure session cookie to indicate authenticated state
    res.cookie('ga_connected', 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: cookieMaxAge
    });
    
    // Also set a non-httpOnly cookie for frontend status checks
    res.cookie('ga_status', JSON.stringify({
      connected: true,
      expiresAt: tokenInfo.expiresAt,
      hasRefresh: tokenInfo.hasRefreshToken
    }), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: cookieMaxAge
    });
    
    // Redirect back to settings page with success
    return res.redirect('/settings/outcomes?connected=true');
    
  } catch (err) {
    console.error('OAuth callback error:', err);
    // Clear any partial state
    res.clearCookie('ga_connected');
    res.clearCookie('ga_status');
    return res.redirect(`/settings/outcomes?error=${encodeURIComponent(err.message)}`);
  }
});

/**
 * GET /api/oauth/status
 * Returns current OAuth connection status
 */
router.get('/status', (req, res) => {
  // Try to initialize client if not already (to load saved tokens)
  if (GA_CLIENT_ID && GA_CLIENT_SECRET) {
    try {
      const currentStatus = analyticsService.getConnectionStatus();
      if (!currentStatus.initialized) {
        analyticsService.initOAuth({
          clientId: GA_CLIENT_ID,
          clientSecret: GA_CLIENT_SECRET,
          redirectUri: GA_REDIRECT_URI
        });
      }
    } catch (err) {
      // Ignore init errors in status check
    }
  }
  
  const status = analyticsService.getConnectionStatus();
  const gaConnectedCookie = req.cookies?.ga_connected;
  const configured = !!(GA_CLIENT_ID && GA_CLIENT_SECRET);
  const encryptionKeySet = !!process.env.GA_TOKEN_ENCRYPTION_KEY;
  
  return res.json({
    ok: true,
    ...status,
    configured,
    encryptionKeySet,
    sessionActive: gaConnectedCookie === 'true',
    // Warn if encryption key is missing
    warnings: !encryptionKeySet && configured ? 
      ['GA_TOKEN_ENCRYPTION_KEY not set - tokens cannot be persisted'] : []
  });
});

/**
 * POST /api/oauth/logout
 * Clears stored tokens and session
 */
router.post('/logout', (req, res) => {
  try {
    analyticsService.clearTokens();
    res.clearCookie('ga_connected');
    res.clearCookie('ga_status');
    
    return res.json({
      ok: true,
      message: 'Logged out successfully'
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message
    });
  }
});

// Export router and lifecycle controls. Keep backwards-compatible default export (router)
module.exports = router;
module.exports.startStateCleaner = startStateCleaner;
module.exports.stopStateCleaner = stopStateCleaner;
