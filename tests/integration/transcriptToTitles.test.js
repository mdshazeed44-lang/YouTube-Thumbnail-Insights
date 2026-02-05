const request = require('supertest');
const express = require('express');

// Create a small app mounting the route with a mocked transcript service
const app = express();
app.use(express.json());

// Mock scoreTitle function
app.locals = app.locals || {};
app.locals.scoreTitle = (t) => ({ score: 75 });

// Inject mocked fetchTranscriptFromYouTube by stubbing module used in route
jest.mock('../../src/transcriptService', () => ({
  fetchTranscriptFromYouTube: async (videoUrl) => {
    // Return simple segments
    return [
      { text: 'Today we talk about JavaScript promises and async patterns.' },
      { text: 'We show examples and pitfalls and how to avoid them.' }
    ];
  }
}));

const transcriptRoute = require('../../src/routes/transcriptToTitles');
app.use(transcriptRoute);

describe('POST /api/transform/transcript-to-titles', () => {
  test('returns titles for a valid video id', async () => {
    const res = await request(app)
      .post('/api/transform/transcript-to-titles')
      .send({ videoId: 'dQw4w9WgXcQ' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.videoId).toBe('dQw4w9WgXcQ');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
  });
});
