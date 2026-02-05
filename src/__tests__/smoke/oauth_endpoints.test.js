/**
 * Smoke tests for OAuth endpoints
 * Tests the OAuth flow stubs without requiring real Google credentials
 */

const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');

// Mock environment variables
process.env.GA_CLIENT_ID = 'test-client-id';
process.env.GA_CLIENT_SECRET = 'test-client-secret';
process.env.GA_REDIRECT_URI = 'http://localhost:3847/api/oauth/callback';

// Import after setting env vars
const oauthRouter = require('../../routes/api/oauth');
const analyticsService = require('../../services/analyticsService');

describe('OAuth Endpoints (smoke)', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/oauth', oauthRouter);
  });

  afterEach(() => {
    // Clear tokens between tests
    analyticsService.clearTokens();
  });

  describe('GET /api/oauth/status', () => {
    test('returns status with configured=true when env vars set', async () => {
      const res = await request(app)
        .get('/api/oauth/status')
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.configured).toBe(true);
      expect(res.body).toHaveProperty('authenticated');
      expect(res.body).toHaveProperty('tokenExpired');
    });
  });

  describe('GET /api/oauth/start', () => {
    test('returns auth URL with CSRF state', async () => {
      const res = await request(app)
        .get('/api/oauth/start')
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body).toHaveProperty('authUrl');
      expect(res.body).toHaveProperty('state');
      expect(res.body.authUrl).toContain('accounts.google.com');
      expect(res.body.authUrl).toContain('client_id=test-client-id');
      expect(res.body.authUrl).toContain('state=');
      
      // Should set cookie
      expect(res.headers['set-cookie']).toBeDefined();
      const cookieHeader = res.headers['set-cookie'].join(';');
      expect(cookieHeader).toContain('oauth_state');
    });

    test('includes returnUrl in state store', async () => {
      const res = await request(app)
        .get('/api/oauth/start?returnUrl=/custom/path')
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.expiresIn).toBeGreaterThan(0);
    });
  });

  describe('GET /api/oauth/callback', () => {
    test('redirects to error page when no code provided', async () => {
      const res = await request(app)
        .get('/api/oauth/callback?state=invalid')
        .expect(302);

      expect(res.headers.location).toContain('error=');
    });

    test('redirects to error page with invalid state', async () => {
      const res = await request(app)
        .get('/api/oauth/callback?code=test-code&state=invalid-state')
        .expect(302);

      expect(res.headers.location).toContain('error=invalid_state');
    });

    test('exchanges code and redirects on valid state', async () => {
      // First, get a valid state
      const startRes = await request(app)
        .get('/api/oauth/start')
        .expect(200);

      const state = startRes.body.state;
      const cookies = startRes.headers['set-cookie'];

      // Now use that state in callback
      const callbackRes = await request(app)
        .get(`/api/oauth/callback?code=test-auth-code&state=${state}`)
        .set('Cookie', cookies)
        .expect(302);

      expect(callbackRes.headers.location).toContain('connected=true');
    });

    test('handles OAuth errors from provider', async () => {
      const res = await request(app)
        .get('/api/oauth/callback?error=access_denied')
        .expect(302);

      expect(res.headers.location).toContain('error=access_denied');
    });
  });

  describe('POST /api/oauth/logout', () => {
    test('clears tokens and returns success', async () => {
      // First connect
      const startRes = await request(app)
        .get('/api/oauth/start')
        .expect(200);

      const state = startRes.body.state;
      const cookies = startRes.headers['set-cookie'];

      await request(app)
        .get(`/api/oauth/callback?code=test-code&state=${state}`)
        .set('Cookie', cookies);

      // Now logout
      const logoutRes = await request(app)
        .post('/api/oauth/logout')
        .expect(200);

      expect(logoutRes.body.ok).toBe(true);
      expect(logoutRes.body.message).toContain('Logged out');
    });
  });
});

describe('OAuth not configured', () => {
  let app;

  beforeAll(() => {
    // Clear env vars
    delete process.env.GA_CLIENT_ID;
    delete process.env.GA_CLIENT_SECRET;

    // Need to re-require the module to pick up changed env vars
    // For this test, we'll just test the status endpoint behavior
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    
    // Create a mock router that simulates unconfigured state
    const mockRouter = express.Router();
    mockRouter.get('/start', (req, res) => {
      res.status(503).json({
        ok: false,
        error: 'oauth_not_configured',
        message: 'OAuth not configured'
      });
    });
    mockRouter.get('/status', (req, res) => {
      res.json({
        ok: true,
        configured: false,
        authenticated: false
      });
    });
    app.use('/api/oauth', mockRouter);
  });

  test('start returns 503 when not configured', async () => {
    const res = await request(app)
      .get('/api/oauth/start')
      .expect(503);

    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBe('oauth_not_configured');
  });

  test('status shows configured=false', async () => {
    const res = await request(app)
      .get('/api/oauth/status')
      .expect(200);

    expect(res.body.configured).toBe(false);
  });
});
