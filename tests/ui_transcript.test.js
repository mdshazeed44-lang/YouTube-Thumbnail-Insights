const request = require('supertest');
const app = require('../server');
const fs = require('fs');

describe('UI routes', () => {
  test('GET /ui/transcript serves the transcript UI', async () => {
    const res = await request(app).get('/ui/transcript');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    // Basic sanity check that the page contains the UI title
    expect(res.text).toMatch(/Transcript → Title \(Paste YouTube URL\)/);
  });
});
