const request = require('supertest');

jest.mock('youtube-transcript', () => ({
  getTranscript: jest.fn()
}), { virtual: true });

const { getTranscript } = require('youtube-transcript');

const sampleTranscript = require('../../test/fixtures/sampleTranscript.json');

// Require the real Express app (server.js exports app without listening)
const app = require('../../server');

describe('POST /api/fetchTranscript (integration)', () => {
  beforeEach(() => {
    getTranscript.mockReset();
  });

  test('returns transcript/topics/candidates and caches by videoId', async () => {
    getTranscript.mockResolvedValue(sampleTranscript);

    const url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

    const res1 = await request(app)
      .post('/api/fetchTranscript')
      .send({ url })
      .set('Accept', 'application/json');

    expect(res1.status).toBe(200);
    expect(res1.body).toHaveProperty('fromCache', false);

    expect(res1.body).toHaveProperty('transcript');
    expect(Array.isArray(res1.body.transcript)).toBe(true);
    expect(res1.body.transcript.length).toBe(sampleTranscript.length);

    expect(res1.body).toHaveProperty('topics');
    expect(Array.isArray(res1.body.topics)).toBe(true);

    expect(res1.body).toHaveProperty('candidates');
    expect(Array.isArray(res1.body.candidates)).toBe(true);
    expect(res1.body.candidates.length).toBeGreaterThan(0);

    const res2 = await request(app)
      .post('/api/fetchTranscript')
      .send({ url })
      .set('Accept', 'application/json');

    expect(res2.status).toBe(200);
    expect(res2.body).toHaveProperty('fromCache', true);

    // Ensure the external fetcher was only called once due to cache
    expect(getTranscript).toHaveBeenCalledTimes(1);
  });
});
