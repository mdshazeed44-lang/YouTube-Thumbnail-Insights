const request = require('supertest');
const express = require('express');

jest.mock('../services/transcriptService');
const transcriptService = require('../services/transcriptService');

const app = express();
app.use(express.json());
app.use(require('../api/transcriptToTitles'));

describe('POST /api/transcript-to-topics', () => {
  afterEach(() => jest.resetAllMocks());

  test('returns 400 for invalid url', async () => {
    const res = await request(app).post('/transcript-to-topics').send({ url: 'not-a-url' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_url');
  });

  test('returns 404 when transcript not found', async () => {
    transcriptService.fetchTranscriptTextWithOptions.mockResolvedValue(null);
    const res = await request(app).post('/transcript-to-topics').send({ url: 'https://youtube.com/watch?v=abc123' });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('no_transcript');
  });

  test('returns candidates when transcript found', async () => {
    transcriptService.fetchTranscriptTextWithOptions.mockResolvedValue('this is a test transcript about cats and gardening and cooking');
    transcriptService.extractVideoId = jest.requireActual('../services/transcriptService').extractVideoId;
    transcriptService.extractTopics = jest.requireActual('../services/transcriptService').extractTopics;

    const res = await request(app).post('/transcript-to-topics').send({ url: 'https://youtube.com/watch?v=abc123' });
    expect(res.status).toBe(200);
    expect(res.body.videoId).toBe('abc123');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(Array.isArray(res.body.candidates)).toBe(true);
    expect(res.body.candidates.length).toBeGreaterThan(0);
  });

  test('propagates 429 from upstream as 429 response', async () => {
    const err = new Error('rate limited');
    err.status = 429;
    err.retryAfter = 30;
    transcriptService.fetchTranscriptTextWithOptions.mockRejectedValue(err);

    const res = await request(app).post('/transcript-to-topics').send({ url: 'https://youtube.com/watch?v=abc123' });
    expect(res.status).toBe(429);
    expect(res.body.error).toBe('rate_limited');
    expect(res.body.retryAfter).toBe(30);
  });
});
