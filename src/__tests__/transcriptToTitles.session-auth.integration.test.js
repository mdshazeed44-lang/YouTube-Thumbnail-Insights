const request = require('supertest');
const express = require('express');

// We'll load the real route but stub the transcriptService
jest.mock('../../services/transcriptService');
const transcriptService = require('../../services/transcriptService');

// Bring in the route under test
const transcriptToTitlesRoute = require('../../api/transcriptToTitles');

function makeAppWithSession(sessionShape = {}) {
  const app = express();
  app.use(express.json());
  // simple fake session middleware
  app.use((req, res, next) => {
    req.session = sessionShape.session || {};
    req.user = sessionShape.user || {};
    next();
  });
  app.use('/api/transcript-to-topics', transcriptToTitlesRoute);
  // error handler passthrough for easier assertions
  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ error: err.message });
  });
  return app;
}

describe('POST /api/transcript-to-topics — session-stored auth forwarding', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  test('forwards oauthToken from req.session.oauth to fetchTranscriptTextWithOptions', async () => {
    transcriptService.fetchTranscriptTextWithOptions.mockResolvedValue('dummy transcript');
    transcriptService.extractTopics.mockReturnValue(['topic1', 'topic2']);

    const app = makeAppWithSession({ session: { oauth: { youtube: { access_token: 'SESS_TOKEN' } } } });

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://www.youtube.com/watch?v=abcd1234' })
      .expect(200);

    expect(transcriptService.fetchTranscriptTextWithOptions).toHaveBeenCalled();
    const calledWithOptions = transcriptService.fetchTranscriptTextWithOptions.mock.calls[0][1] || {};
    expect(calledWithOptions.oauthToken).toBe('SESS_TOKEN');
    expect(res.body.candidates).toBeDefined();
  });

  test('forwards oauth token from req.user.oauth when session missing', async () => {
    transcriptService.fetchTranscriptTextWithOptions.mockResolvedValue('dummy transcript');
    transcriptService.extractTopics.mockReturnValue(['t1']);

    const app = makeAppWithSession({ user: { oauth: { youtube: { access_token: 'USER_TOKEN' } } } });

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://youtu.be/abcd1234' })
      .expect(200);

    const calledWithOptions = transcriptService.fetchTranscriptTextWithOptions.mock.calls[0][1] || {};
    expect(calledWithOptions.oauthToken).toBe('USER_TOKEN');
    expect(res.body.candidates).toBeDefined();
  });

  test('translates upstream 429 into { error: "rate_limited", retryAfter }', async () => {
    const err = new Error('Upstream rate limit');
    err.status = 429;
    err.retryAfter = 10;
    transcriptService.fetchTranscriptTextWithOptions.mockRejectedValue(err);

    const app = makeAppWithSession({ session: { oauth: { youtube: { access_token: 'SESS_TOKEN' } } } });

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://www.youtube.com/watch?v=abcd1234' })
      .expect(429);

    expect(res.body).toMatchObject({ error: 'rate_limited', retryAfter: 10 });
  });
});
