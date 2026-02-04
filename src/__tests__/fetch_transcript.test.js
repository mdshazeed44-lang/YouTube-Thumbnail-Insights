const request = require('supertest');
const express = require('express');

// Stub the transcriptService before requiring the route
jest.mock('../services/transcriptService', () => ({
  getTranscriptByVideoId: jest.fn(async (id) => {
    // Expect 11-char video IDs as extracted by the route
    if (id === 'FOUND12345A') return [{ text: 'hello world', offset: 0 }];
    return null;
  }),
}));

// We'll mount the route and stub the service to avoid external calls.

describe('POST /api/fetch-transcript', () => {
  let app;
  beforeAll(() => {
    app = express();
    app.use(express.json());

    const route = require('../routes/transcript');
    app.use('/api', route);
  });

  it('returns 400 when url missing', async () => {
    const res = await request(app).post('/api/fetch-transcript').send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid URL', async () => {
    const res = await request(app).post('/api/fetch-transcript').send({ url: 'https://example.com' });
    expect(res.status).toBe(400);
  });

  it('returns 404 when transcript not found', async () => {
    const res = await request(app).post('/api/fetch-transcript').send({ url: 'https://youtu.be/NOTFOUNDabc' });
    expect(res.status).toBe(404);
  });

  it('returns transcript when found', async () => {
    const res = await request(app).post('/api/fetch-transcript').send({ url: 'https://youtu.be/FOUND12345A' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('transcript');
    expect(Array.isArray(res.body.transcript)).toBe(true);
  });
});
