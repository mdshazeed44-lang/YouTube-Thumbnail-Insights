const request = require('supertest');
const express = require('express');
const nock = require('nock');
const fs = require('fs');

const route = require('../server/transcriptToTitle');
const cache = require('../server/transcriptCache');

const app = express();
app.use(express.json());
app.use(route);

describe('POST /api/transcript-to-title', () => {
  afterEach(()=> {
    nock.cleanAll();
    cache.clear();
  });

  test('returns titles and topics for valid mocked transcript', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    // mock google timedtext endpoint
    nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .reply(200, sampleXml);

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=aaaaaaaaAAA' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBe(5);
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);
    // each title has text, score, reason
    for (const t of res.body.titles) {
      expect(typeof t.text).toBe('string');
      expect(typeof t.score).toBe('number');
      expect(typeof t.reason).toBe('string');
    }
  });

  test('returns 400 for missing url', async () => {
    const res = await request(app).post('/api/transcript-to-title').send({}).expect(400);
    expect(res.body.status).toBe('error');
  });

  test('uses cache to avoid duplicate external fetches', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    // Expect only one external call even though we hit the endpoint twice
    const scope = nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .once()
      .reply(200, sampleXml);

    // First request populates cache
    await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=bbbbbbbbBBB' })
      .expect(200);

    // Second request should be served from cache; if an external request is attempted nock will throw
    await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=bbbbbbbbBBB' })
      .expect(200);

    expect(scope.isDone()).toBe(true);
  });
});
