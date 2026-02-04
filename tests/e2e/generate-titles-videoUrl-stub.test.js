const request = require('supertest');
const app = require('../../server'); // adjust path as needed

describe('POST /api/generate-titles with videoUrl (YTA_TEST_STUB)', () => {
  it('returns generated titles using test stub without calling YouTube API', async () => {
    const res = await request(app)
      .post('/api/generate-titles')
      .send({ videoUrl: 'https://youtu.be/dQw4w9WgXcQ', YTA_TEST_STUB: true })
      .set('Accept', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('titles');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBeGreaterThan(0);
    // check scoring fields
    expect(res.body.titles[0]).toHaveProperty('text');
    expect(res.body.titles[0]).toHaveProperty('score');
  });
});
