const request = require('supertest');
const express = require('express');
const bodyParser = require('express').json;

const router = require('../server/transcriptToTitle');
const transcriptCache = require('../server/transcriptCache');

describe('POST /api/transcript-to-title (cache-backed smoke test)', () => {
  let app;
  beforeAll(() => {
    app = express();
    app.use(bodyParser());
    app.use(router);
  });

  afterEach(() => {
    transcriptCache.clear();
  });

  test('returns generated titles when transcript is present in cache', async () => {
    const videoId = 'dQw4w9WgXcQ';
    const sampleTranscript = 'This is a sample transcript about building fast robots and testing AI in the lab. Fast robots and testing.';
    transcriptCache.put(videoId, sampleTranscript);

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: `https://youtu.be/${videoId}` })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('titles');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
    // Ensure topics were extracted and include a meaningful phrase (bigram)
    expect(res.body.topics.some(t => /fast robots/i.test(t))).toBe(true);
  });

  test('returns 400 for missing url', async () => {
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({})
      .expect(400);
    expect(res.body).toHaveProperty('status', 'error');
  });
});
