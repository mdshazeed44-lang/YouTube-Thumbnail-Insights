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

  // Provide a simple scoring stub similar to production app
  app.locals.scoreTitle = (title) => ({ score: typeof title === 'string' ? Math.max(1, Math.min(99, title.length % 100)) : 0 });

  app.use(router);
  return app;
}

describe('POST /api/transform/transcript-to-titles (smoke - edge cases)', () => {
  beforeEach(() => {
    fetchTranscriptFromYouTube.mockReset();
  });

  it('handles empty segments, whitespace-only segments, filler words, and long pauses', async () => {
    const app = makeApp();

    // Mock transcript containing edge cases
    fetchTranscriptFromYouTube.mockResolvedValue([
      { start: 0, dur: 0.5, text: '' },                      // empty segment
      { start: 1, dur: 0.3, text: '   ' },                   // whitespace-only
      { start: 2, dur: 0.8, text: 'um uh uh like you know' },// filler words
      { start: 10, dur: 15, text: 'In this video we build fast robots that learn' }, // long pause before
      { start: 25, dur: 1, text: 'fast robots learn quickly' }
    ]);

    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'https://www.youtube.com/watch?v=SMOKE_EDGE_CASE' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);

    // Ensure title candidates include scores and strings
    const first = res.body.titles[0];
    expect(first).toHaveProperty('title');
    expect(typeof first.title).toBe('string');
    expect(first).toHaveProperty('score');
    expect(typeof first.score === 'number' || typeof first.score === 'object').toBe(true);
  });
});
