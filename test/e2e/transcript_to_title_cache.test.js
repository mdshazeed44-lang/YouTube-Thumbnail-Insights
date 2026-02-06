const request = require('supertest');
const nock = require('nock');
const app = require('../../src/app');


describe('POST /api/transform/transcript-to-titles - cache behavior', () => {
  const videoId = 'dQw4w9WgXcQ';
  const transcriptResponse = [{ text: 'Never gonna give you up', start: 0 }];

  beforeAll(() => {
    // best-effort: clear in-memory cache if app exposes it
    try {
      if (app && app.locals && app.locals.cache && typeof app.locals.cache.clear === 'function') {
        app.locals.cache.clear();
      }
    } catch (e) {
      // ignore
    }
  });

  afterEach(() => nock.cleanAll());

  test('fetches transcript from external provider then serves from cache on second request', async () => {
    // mock external transcript provider endpoint that transcriptService calls
    const ytApi = nock('https://video.google.com')
      .get(new RegExp(`/timedtext`))
      .query(true)
      .reply(200, JSON.stringify(transcriptResponse));

    // first request should hit external provider
    const res1 = await request(app)
      .post('/api/generate-titles')
      .send({ videoUrl: `https://www.youtube.com/watch?v=${videoId}` })
      .expect(200);

    // generate-titles currently doesn't set a fromCache flag; instead ensure external provider was called
    expect(ytApi.isDone()).toBe(true);
    expect(Array.isArray(res1.body.titles)).toBe(true);

    // now mock external provider so that if it's called again the test would fail
    const ytApi2 = nock('https://video.google.com')
      .get(new RegExp(`/timedtext`))
      .query(true)
      .reply(500, 'should not be called');

    // second request should still succeed (server may cache internally) — call again
    const res2 = await request(app)
      .post('/api/generate-titles')
      .send({ videoUrl: `https://www.youtube.com/watch?v=${videoId}` })
      .expect(200);

    // if server used cache, ytApi2 won't be called
    expect(ytApi2.isDone()).toBe(false);
    expect(Array.isArray(res2.body.titles)).toBe(true);
  }, 20000);
});
