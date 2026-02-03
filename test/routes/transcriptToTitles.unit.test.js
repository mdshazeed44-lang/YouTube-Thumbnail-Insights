const request = require('supertest');
const express = require('express');

const router = require('../../src/routes/transcriptToTitles');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.locals.scoreTitle = (title) => ({ score: 50 });
  app.use(router);
  return app;
}

jest.mock('../../src/transcriptService', () => ({
  fetchTranscriptFromYouTube: jest.fn(async (url) => {
    return [
      { start: 0, dur: 3, text: 'cooking pasta and sauce' },
      { start: 4, dur: 5, text: 'recipes and tips for cooking' }
    ];
  })
}));

describe('transcriptToTitles route', () => {
  test('generates titles and topics from video url', async () => {
    const app = makeApp();
    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ url: 'https://www.youtube.com/watch?v=ABCDEFGHIJK' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.videoId).toBe('ABCDEFGHIJK');
    expect(Array.isArray(res.body.topics)).toBeTruthy();
    expect(res.body.titles.length).toBeGreaterThan(0);
  });
});
