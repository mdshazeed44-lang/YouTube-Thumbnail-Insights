const request = require('supertest');
const express = require('express');

const transcriptsRouter = require('../src/routes/api/transcripts');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/transcripts', transcriptsRouter);
  return app;
}

describe('Transcripts API (stub)', () => {
  const app = createApp();

  test('POST /api/transcripts with invalid body returns 400', async () => {
    const res = await request(app).post('/api/transcripts').send({});
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBe('missing_url');
  });

  test('POST /api/transcripts with YouTube URL returns transcript', async () => {
    const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const res = await request(app).post('/api/transcripts').send({ url });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.videoId).toBe('dQw4w9WgXcQ');
    expect(Array.isArray(res.body.transcript)).toBe(true);
    expect(res.body.source).toBe('stub');
  });

  test('GET /api/transcripts/:id returns transcript for id', async () => {
    const res = await request(app).get('/api/transcripts/dQw4w9WgXcQ');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.videoId).toBe('dQw4w9WgXcQ');
  });

  test('GET /api/transcripts/:id with invalid id returns 400', async () => {
    const res = await request(app).get('/api/transcripts/invalid-id');
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });
});
