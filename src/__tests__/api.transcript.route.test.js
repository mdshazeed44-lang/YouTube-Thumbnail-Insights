const request = require('supertest');
const express = require('express');

jest.mock('../services/transcriptService');
const transcriptService = require('../services/transcriptService');

const apiRoute = require('../routes/api/transcript');

let app;
beforeAll(() => {
  app = express();
  app.use(express.json());
  app.use('/api/transcript', apiRoute);
});

describe('POST /api/transcript', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  test('returns 400 when url missing', async () => {
    const res = await request(app)
      .post('/api/transcript')
      .send({})
      .expect(400);

    expect(res.body).toHaveProperty('error', 'missing url');
  });

  test('propagates 429 and sets Retry-After header when service rate-limited', async () => {
    const err = new Error('Rate limited');
    err.status = 429;
    err.retryAfter = 12; // seconds
    transcriptService.fetchTranscriptFromUrl.mockRejectedValueOnce(err);

    const res = await request(app)
      .post('/api/transcript')
      .send({ url: 'https://youtube.com/watch?v=rate123' })
      .expect(429);

    expect(res.headers['retry-after']).toBe(String(12));
    expect(res.body).toMatchObject({ ok: false, error: 'rate_limited', retryAfter: 12 });
  });

  test('returns 500 when service throws generic error', async () => {
    const err = new Error('boom');
    transcriptService.fetchTranscriptFromUrl.mockRejectedValueOnce(err);

    const res = await request(app)
      .post('/api/transcript')
      .send({ url: 'https://youtube.com/watch?v=err123' })
      .expect(500);

    expect(res.body).toHaveProperty('error', 'boom');
  });
});
