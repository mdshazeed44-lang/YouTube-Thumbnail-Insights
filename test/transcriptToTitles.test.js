const request = require('supertest');
const express = require('express');

jest.mock('../src/transcriptService', () => ({
  fetchTranscriptFromYouTube: jest.fn()
}));

const { fetchTranscriptFromYouTube } = require('../src/transcriptService');
const router = require('../src/routes/transcriptToTitles');

function makeApp() {
  const app = express();
  app.use(express.json());

  // Provide scoring function via app.locals as production server does
  app.locals.scoreTitle = jest.fn((title) => ({ score: title.includes('Truth') ? 80 : 60 }));

  app.use(router);
  return app;
}

describe('POST /api/transform/transcript-to-titles (unit)', () => {
  beforeEach(() => {
    fetchTranscriptFromYouTube.mockReset();
  });

  it('generates and ranks titles with scores and topic highlights', async () => {
    const app = makeApp();

    fetchTranscriptFromYouTube.mockResolvedValue([
      { start: 0, dur: 1, text: 'hello world topic topic' },
      { start: 1, dur: 2, text: 'more topic content' }
    ]);

    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'https://youtu.be/TESTVIDEO01' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.videoId).toBe('TESTVIDEO01');

    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);

    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);

    // Ranked desc
    const scores = res.body.titles.map(t => t.score);
    const sorted = [...scores].sort((a, b) => b - a);
    expect(scores).toEqual(sorted);

    // highlights present (when term appears)
    const hasHighlights = res.body.titles.some(t => Array.isArray(t.topicHighlights));
    expect(hasHighlights).toBe(true);
  });

  it('returns 400 for invalid input', async () => {
    const app = makeApp();

    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'not a youtube url' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  it('returns 404 when transcript is unavailable', async () => {
    const app = makeApp();

    fetchTranscriptFromYouTube.mockRejectedValue(new Error('Transcript not found'));

    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ videoId: 'TESTVIDEO01' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.message).toBe('transcript_unavailable');
  });
});
