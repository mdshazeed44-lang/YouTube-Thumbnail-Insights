const request = require('supertest');
const nock = require('nock');
const app = require('../server/app'); // assume server exports express app

describe('POST /api/transcript-to-title', () => {
  afterEach(() => {
    nock.cleanAll();
  });

  it('returns generated titles when timedtext list returns transcript directly', async () => {
    const videoId = 'TESTVIDEO01';
    // mock timedtext?type=list returning a direct <transcript><text> segments</transcript>
    nock('https://video.google.com')
      .get(`/timedtext`) 
      .query(true)
      .reply(200, `<?xml version="1.0" encoding="utf-8" ?><transcript><text t="0">Hello world</text><text t="2">This is a test transcript</text></transcript>`);

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: `https://youtu.be/${videoId}` })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('titles');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
    // topics should include "test" or "transcript" word
    expect(res.body.topics.length).toBeGreaterThan(0);
  }, 10000);
});
