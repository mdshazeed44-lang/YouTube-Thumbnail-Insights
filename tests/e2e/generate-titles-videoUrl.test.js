const request = require('supertest');
const app = require('../../src/server'); // adjust if server entry is different

describe('E2E: POST /api/generate-titles with videoUrl (stubbed)', () => {
  test('returns scored title suggestions when given a valid YouTube URL', async () => {
    const res = await request(app)
      .post('/api/generate-titles')
      .send({ videoUrl: 'https://youtu.be/VIDEO_ID_YTA_TEST_STUB' })
      .set('Accept', 'application/json')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body).toHaveProperty('titles');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);

    const first = res.body.titles[0];
    expect(first).toHaveProperty('text');
    expect(first).toHaveProperty('score');
    expect(typeof first.text).toBe('string');
    expect(typeof first.score).toBe('number');
  }, 20000);
});
