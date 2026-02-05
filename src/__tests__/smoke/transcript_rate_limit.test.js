const request = require('supertest');
const nock = require('nock');
const app = require('../../server');

describe('smoke: transcript rate limit handling', () => {
  beforeAll(() => {
    // allow localhost connections
    nock.disableNetConnect();
    nock.enableNetConnect('127.0.0.1');
  });
  afterAll(() => {
    nock.enableNetConnect();
    nock.cleanAll();
  });

  test('returns 429 when upstream captions API rate limits and includes retry info', async () => {
    // Mock YouTube captions.list endpoint to return 429 with Retry-After
    const yt = nock('https://www.googleapis.com')
      .get(/youtube\/v3\/captions/) 
      .reply(429, { error: { message: 'Rate Limit', code: 429 }, retryAfter: 30 }, { 'Retry-After': '30' });

    const res = await request(app)
      .post('/api/transcript-to-topics')
      .send({ url: 'https://youtube.com/watch?v=FAKE_ID' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(429);
    // body should expose retryAfter when available
    expect(res.body).toHaveProperty('retryAfter');
    expect(Number(res.body.retryAfter)).toBeGreaterThan(0);

    yt.done();
  });
});
