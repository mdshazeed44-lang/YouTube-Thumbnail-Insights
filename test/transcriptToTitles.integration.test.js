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

  // Mirror production setup: scoring function is provided via app.locals
  app.locals.scoreTitle = (title) => ({ score: title ? 50 : 0 });

  app.use(router);
  return app;
}

describe('POST /api/transform/transcript-to-titles (integration)', () => {
  beforeEach(() => {
    fetchTranscriptFromYouTube.mockReset();
  });

  it('returns scored titles and topics', async () => {
    const app = makeApp();

    fetchTranscriptFromYouTube.mockResolvedValue([
      { start: 0, dur: 1, text: 'cats cats cats training training' },
      { start: 1, dur: 1, text: 'how to train cats' }
    ]);

    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'https://www.youtube.com/watch?v=TESTVIDEO01' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
    expect(res.body.titles[0]).toHaveProperty('score');
  });
});
