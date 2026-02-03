const request = require('supertest');
const express = require('express');

// Create a small app mounting the router
const router = require('../../src/routes/transcriptToTitles');

function makeApp() {
  const app = express();
  app.use(express.json());
  // inject a dummy scoreTitle
  app.locals.scoreTitle = (title) => ({ score: Math.round(Math.random()*100) });
  app.use(router);
  return app;
}

jest.mock('../../src/transcriptService', () => ({
  fetchTranscriptFromYouTube: jest.fn(async (url) => {
    return [
      { start: 0, dur: 3, text: 'this is a test of the transcript and it mentions cooking and pasta' },
      { start: 4, dur: 5, text: 'we also talk about recipes and sauce and cooking tips' }
    ];
  })
}));

describe('POST /api/transform/transcript-to-titles', () => {
  test('returns titles generated from transcript', async () => {
    const app = makeApp();
    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'https://www.youtube.com/watch?v=ABCDEFGHIJK' })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('videoId', 'ABCDEFGHIJK');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
    for (const t of res.body.titles) {
      expect(typeof t.title).toBe('string');
      expect(typeof t.score === 'number' || t.score === null).toBeTruthy();
    }
  });

  test('returns 400 for missing video id', async () => {
    const app = makeApp();
    await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'not a url' })
      .expect(400);
  });
});
