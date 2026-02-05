const request = require('supertest');
const express = require('express');

const { getTrendingTopics } = require('../src/services/trendingTopics');
const trendingTopicsRoute = require('../src/routes/api/trending-topics');

function makeApp() {
  const app = express();
  app.use(trendingTopicsRoute);
  return app;
}

describe('trending topics detector', () => {
  test('service returns topics with required fields', () => {
    const res = getTrendingTopics({ niche: 'tech', region: 'US', limit: 5 });
    expect(Array.isArray(res.topics)).toBe(true);
    expect(res.topics.length).toBe(5);
    expect(typeof res.updatedAt).toBe('string');

    for (const t of res.topics) {
      expect(typeof t.name).toBe('string');
      expect(['high', 'medium', 'low']).toContain(t.volumeTier);
      expect(Array.isArray(t.suggestedAngles)).toBe(true);
      expect(Array.isArray(t.relatedKeywords)).toBe(true);
    }
  });

  test('service clamps limit and falls back to general for unknown niche', () => {
    const res = getTrendingTopics({ niche: 'unknown-niche', limit: 999 });
    expect(res.topics.length).toBeLessThanOrEqual(50);
    expect(res.topics.length).toBeGreaterThan(0);
  });

  test('POST /api/trending-topics returns expected shape', async () => {
    const app = makeApp();
    const res = await request(app)
      .post('/api/trending-topics')
      .send({ niche: 'gaming', region: 'UK', limit: 3 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('topics');
    expect(res.body).toHaveProperty('updatedAt');
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBe(3);

    const t = res.body.topics[0];
    expect(t).toHaveProperty('name');
    expect(t).toHaveProperty('volumeTier');
    expect(t).toHaveProperty('suggestedAngles');
    expect(t).toHaveProperty('relatedKeywords');
  });
});
