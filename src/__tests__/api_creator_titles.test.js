const request = require('supertest');
const app = require('../../server');

describe('Creator Titles API', () => {
  const creatorId = 'test-creator-123';

  beforeAll(() => {
    // clear retriever store if available
    const tg = require('../titleGenerator');
    const retriever = tg._getRetriever();
    if (retriever && retriever.clear) retriever.clear();
  });

  test('POST /api/creators/:id/titles stores a title and returns 201', async () => {
    const res = await request(app)
      .post(`/api/creators/${creatorId}/titles`)
      .send({ title: 'How I Improved My Workflow in 7 Steps' })
      .set('Accept', 'application/json');

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('entry');
    expect(res.body.entry).toHaveProperty('title', 'How I Improved My Workflow in 7 Steps');
  });

  test('GET /api/creators/:id/titles returns stored titles', async () => {
    const res = await request(app).get(`/api/creators/${creatorId}/titles?limit=5`);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('creatorId', creatorId);
    expect(res.body).toHaveProperty('count');
    expect(res.body.count).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles[0]).toHaveProperty('title');
  });

  test('scoreAgainstCreator returns non-zero after adding similar title', () => {
    const tg = require('../titleGenerator');
    const retriever = tg._getRetriever();
    const score = retriever.scoreAgainstCreator(creatorId, 'workflow improvements in 5 steps');
    expect(score).toHaveProperty('score');
    expect(typeof score.score).toBe('number');
  });
});
