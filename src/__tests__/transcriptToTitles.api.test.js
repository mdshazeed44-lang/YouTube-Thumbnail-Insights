const request = require('supertest');
const express = require('express');

jest.mock('../services/transcriptService');
const { fetchTranscriptTextWithOptions, extractVideoId, extractTopics } = require('../services/transcriptService');

const apiRoute = require('../api/transcriptToTitles');

let app;
beforeAll(() => {
  app = express();
  app.use(express.json());
  app.use('/api', apiRoute);
});

describe('POST /api/transcript-to-topics', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  test('uses oauthToken when provided and returns candidates', async () => {
    fetchTranscriptTextWithOptions.mockResolvedValueOnce('this is a transcript about cats and baking and javascript');
    extractVideoId.mockImplementation((url) => 'abcd1234');
    extractTopics.mockImplementation((text, n) => ['cats', 'baking', 'javascript']);

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://youtube.com/watch?v=abcd1234', oauthToken: 'ya29.fake' })
      .expect(200);

    expect(fetchTranscriptTextWithOptions).toHaveBeenCalledWith('abcd1234', { apiKey: null, oauthToken: 'ya29.fake' });
    expect(res.body).toHaveProperty('videoId', 'abcd1234');
    expect(res.body).toHaveProperty('topics');
    expect(res.body).toHaveProperty('candidates');
    expect(res.body.candidates.length).toBeGreaterThan(0);
  });

  test('propagates 429 rate limit from upstream', async () => {
    const err = new Error('Rate limited');
    err.status = 429;
    err.retryAfter = 30;
    fetchTranscriptTextWithOptions.mockRejectedValueOnce(err);
    extractVideoId.mockImplementation((url) => 'rate123');

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://youtube.com/watch?v=rate123', apiKey: 'API_KEY' })
      .expect(429);

    expect(res.body).toMatchObject({ error: 'rate_limited' });
    expect(res.body.retryAfter).toBe(30);
  });

  test('returns 400 for invalid url', async () => {
    extractVideoId.mockImplementation(() => null);

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'not-a-url' })
      .expect(400);

    expect(res.body.error).toBe('invalid_url');
  });
});
