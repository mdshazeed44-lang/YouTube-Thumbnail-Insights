const fs = require('fs');
const path = require('path');
const express = require('express');
const request = require('supertest');
const nock = require('nock');

// Force the /api/fetchTranscript route to fall back to internal timedtext fetching
// by making the optional helper dependency appear "missing".
jest.mock('youtube-transcript', () => {
  throw new Error('youtube-transcript not available');
}, { virtual: true });

describe('integration: timedtext XML fallback for transcript fetch', () => {
  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
    delete process.env.YTA_TRANSCRIPT_CACHE_TTL_MS;
  });

  test('POST /api/fetchTranscript returns topics + candidate titles when helper is missing (timedtext XML)', async () => {
    // Disable transcriptService filesystem cache for this test (must be set before requiring modules).
    process.env.YTA_TRANSCRIPT_CACHE_TTL_MS = '0';

    // Ensure we pick up the env var + mocks on fresh requires.
    jest.resetModules();

    const xml = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'timedtext.xml'), 'utf8');

    const videoId = 'A1B2C3D4E5F';

    // Ensure no filesystem cache short-circuits the timedtext request.
    try {
      const cachePath = path.join(__dirname, '..', '..', 'data', 'cache', 'transcripts', `${videoId}.json`);
      if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);
    } catch (e) {}

    // Stub YouTube timedtext XML response.
    // NOTE: fetchTranscriptFromYouTube tries several timedtext variants; respond to any.
    nock.disableNetConnect();
    nock.enableNetConnect('127.0.0.1'); // allow supertest internal server

    const ytScope = nock('https://www.youtube.com')
      .get((uri) => uri.startsWith('/api/timedtext'))
      .reply(200, xml, { 'Content-Type': 'text/xml; charset=utf-8' });

    const app = express();
    app.use(express.json());
    app.use(require('../../src/routes/fetchTranscript'));

    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({ url: `https://www.youtube.com/watch?v=${videoId}` })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('videoId', videoId);

    expect(res.body).toHaveProperty('transcript');
    expect(Array.isArray(res.body.transcript)).toBe(true);
    expect(res.body.transcript.length).toBeGreaterThan(0);

    // Ensure our timedtext stub was actually exercised.
    expect(ytScope.isDone()).toBe(true);

    // The endpoint should derive topics + title candidates from the transcript text.
    expect(res.body).toHaveProperty('topics');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);

    expect(res.body).toHaveProperty('candidates');
    expect(Array.isArray(res.body.candidates)).toBe(true);
    expect(res.body.candidates.length).toBeGreaterThan(0);

    const topicsLower = res.body.topics.map(t => String(t).toLowerCase());
    expect(topicsLower).toEqual(expect.arrayContaining(['testing', 'javascript']));
  });
});
