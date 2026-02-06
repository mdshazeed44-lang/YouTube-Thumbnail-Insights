const request = require('supertest');
const retrieverSingleton = require('../services/retrieverSingleton');
const { InMemoryRetriever } = require('../services/retriever');

// Note: server exports the Express app
const app = require('../../server');

describe('POST /api/creator-fingerprint', () => {
  const channelId = 'channel-test-1';

  beforeEach(async () => {
    retrieverSingleton.clear();
    const r = new InMemoryRetriever();
    retrieverSingleton.set(r);

    await r.addTitle(channelId, 'How to Improve Your Workflow');
    await r.addTitle(channelId, '7 Workflow Tips That Actually Work');
    await r.addTitle(channelId, 'Why Your Workflow is Broken?');
  });

  test('returns fingerprint from channelId history (retriever)', async () => {
    const res = await request(app)
      .post('/api/creator-fingerprint')
      .send({ channelId })
      .set('Accept', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('ok', true);
    expect(res.body).toHaveProperty('fingerprint');
    expect(res.body.fingerprint).toHaveProperty('count');
    expect(res.body.fingerprint.count).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.sampleTitles)).toBe(true);
  });

  test('supports direct titles list', async () => {
    const res = await request(app)
      .post('/api/creator-fingerprint')
      .send({ titles: ['How to X', '7 Ways to X'] });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('ok', true);
    expect(res.body.fingerprint.count).toBe(2);
  });
});
