const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');

const oauthRoutes = require('../src/routes/api/oauth');

function makeApp() {
  const app = express();
  app.use(bodyParser.json());
  app.use('/api/oauth', oauthRoutes);
  return app;
}

describe('OAuth stub API', () => {
  test('POST /api/oauth/start returns url for provider', async () => {
    const app = makeApp();
    const res = await request(app).post('/api/oauth/start').send({ provider: 'youtube', state: 'abc' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.url).toContain('youtube');
  });

  test('GET /api/oauth/callback without code returns error', async () => {
    const app = makeApp();
    const res = await request(app).get('/api/oauth/callback').query({ provider: 'youtube' });
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBe('missing_code');
  });

  test('GET /api/oauth/callback with code returns stub token', async () => {
    const app = makeApp();
    const res = await request(app).get('/api/oauth/callback').query({ provider: 'youtube', code: 'fake' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.result).toHaveProperty('accessToken');
  });
});
