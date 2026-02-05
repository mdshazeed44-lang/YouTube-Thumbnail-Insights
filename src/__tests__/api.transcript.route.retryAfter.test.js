const request = require('supertest');
const express = require('express');

// Load the route under test (assumes it exports an express Router)
const transcriptRoute = require('../../routes/api/transcript');

jest.mock('../../services/transcriptService');
const transcriptService = require('../../services/transcriptService');

function makeApp() {
  const app = express();
  app.use('/api/transcript', transcriptRoute);
  // Basic error handler similar to app's
  app.use((err, req, res, next) => {
    if (err && err.status) {
      if (err.status === 429) {
        if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));
        return res.status(429).json({ error: 'rate_limited', retryAfter: err.retryAfter || null });
      }
      return res.status(err.status).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}

describe('/api/transcript rate-limit propagation', () => {
  afterEach(() => jest.resetAllMocks());

  test('propagates 429 + Retry-After header and body when upstream rate-limits', async () => {
    // Arrange: make the service throw an error shaped like upstream 429
    const err = new Error('Upstream rate limit');
    err.status = 429;
    err.retryAfter = 60; // seconds
    transcriptService.fetchTranscriptFromUrl.mockImplementation(() => { throw err; });

    const app = makeApp();

    // Act
    const res = await request(app).get('/api/transcript?url=https://www.youtube.com/watch?v=abc123');

    // Assert
    expect(res.status).toBe(429);
    expect(res.headers['retry-after']).toBe(String(60));
    expect(res.body).toEqual({ error: 'rate_limited', retryAfter: 60 });
  });

  test('returns 400 when url param is missing', async () => {
    const app = makeApp();
    const res = await request(app).get('/api/transcript');
    expect(res.status).toBe(400);
  });
});
