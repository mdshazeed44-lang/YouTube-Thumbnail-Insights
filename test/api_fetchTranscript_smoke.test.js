const express = require('express');
const request = require('supertest');
const assert = require('assert');
const { createRouter } = require('../src/routes/fetchTranscript');

// A smoke test that runs the /api/fetchTranscript route using a recorded fixture
describe('POST /api/fetchTranscript (smoke)', function () {
  it('returns transcript payload for known fixture videoId using injected fetcher', async function () {
    const app = express();
    app.use(express.json());

    // Create a fake transcriptFetcher that returns a simple fixture
    const fixture = [
      { text: 'Hello world', start: 0, dur: 2 },
      { text: 'This is a test transcript', start: 2, dur: 3 }
    ];

    const router = createRouter({
      transcriptFetcher: async (videoId, url) => {
        // validate that the handler passes through the videoId
        if (!videoId || videoId.length !== 11) throw new Error('bad-video-id');
        return fixture;
      },
      cache: new Map(),
      cacheTtlMs: 1000 * 60
    });

    app.use(router);

    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({ url: 'https://www.youtube.com/watch?v=abcdefghijkl' })
      .expect(200);

    assert.ok(res.body.transcript, 'transcript should be present');
    assert.ok(Array.isArray(res.body.transcript), 'transcript should be array');
    assert.strictEqual(res.body.transcript.length, fixture.length);
    assert.strictEqual(res.body.transcript[0].text, 'Hello world');
    assert.strictEqual(res.body.videoId, 'abcdefghijkl');
  });
});
