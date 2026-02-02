const request = require('supertest');
const express = require('express');

// Load the router module under test
const transcriptRouter = require('../server/transcriptToTitle');

// Mock the transcriptCache to avoid network calls
jest.mock('../server/transcriptCache', () => ({
  get: jest.fn(() => 'cached transcript text for testing'),
  put: jest.fn()
}));

const app = express();
app.use(express.json());
app.use(transcriptRouter);

describe('POST /api/transcript-to-title', () => {
  test('accepts raw videoId in body and returns titles', async () => {
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ videoId: 'dQw4w9WgXcQ' })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(Array.isArray(res.body.topics)).toBe(true);
  });

  test('accepts full YouTube URL in body and returns titles', async () => {
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://youtu.be/dQw4w9WgXcQ' })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(Array.isArray(res.body.topics)).toBe(true);
  });

  test('returns 400 for missing input', async () => {
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({})
      .expect(400);
    expect(res.body).toHaveProperty('status', 'error');
  });
});
