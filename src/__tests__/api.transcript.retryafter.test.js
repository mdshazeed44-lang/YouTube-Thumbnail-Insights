const request = require('supertest');
const createApp = require('../../server');

jest.mock('../../src/services/transcriptService');
const transcriptService = require('../../src/services/transcriptService');

describe('/api/transcript rate-limit propagation', () => {
  let app;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(() => {
    jest.resetAllMocks();
  });

  test('propagates 429 status and Retry-After header/body when upstream rate-limits', async () => {
    // Arrange: mock the service to throw an error with status 429 and retryAfter
    const err = new Error('Upstream rate limit');
    err.status = 429;
    err.retryAfter = '120';
    transcriptService.fetchTranscriptFromUrl.mockImplementation(() => {
      const e = err;
      throw e;
    });

    // Act
    const res = await request(app).get('/api/transcript').query({ url: 'https://youtube.com/watch?v=FAKE' });

    // Assert
    expect(res.status).toBe(429);
    // Server should set Retry-After header when available
    expect(res.headers['retry-after']).toBeDefined();
    expect(res.headers['retry-after']).toBe('120');
    expect(res.body).toHaveProperty('error', 'rate_limited');
    expect(res.body).toHaveProperty('retryAfter', '120');
  });

  test('returns 400 when url param missing', async () => {
    const res = await request(app).get('/api/transcript');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});
