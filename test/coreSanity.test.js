const fetch = require('node-fetch');
const { startServer } = require('./helpers/startServer');

async function getJson(url, opts) {
  const res = await fetch(url, opts);
  const body = await res.json().catch(() => ({}));
  return { res, body };
}

describe('Core sanity suite (server endpoints)', () => {
  let serverProc;
  const base = 'http://localhost:3951';

  beforeAll(async () => {
    serverProc = await startServer({
      port: 3951,
      env: {
        // Use stub mode so we don't need real YouTube API calls in CI/local tests
        YTA_TEST_STUB: '1'
      }
    });
  });

  afterAll(() => {
    if (serverProc && !serverProc.killed) serverProc.kill();
  });

  test('GET /health', async () => {
    const { res, body } = await getJson(`${base}/health`);
    expect(res.status).toBe(200);
    expect(body).toHaveProperty('status', 'ok');
  });

  test('GET /version', async () => {
    const { res, body } = await getJson(`${base}/version`);
    expect(res.status).toBe(200);
    expect(body).toHaveProperty('version');
    expect(body).toHaveProperty('name');
  });

  test('Trending fetch + filters: GET /api/trending', async () => {
    const { res, body } = await getJson(`${base}/api/trending?region=US&category=28&limit=2`);
    expect(res.status).toBe(200);
    expect(body).toHaveProperty('videos');
    expect(Array.isArray(body.videos)).toBe(true);
  });

  test('Score Title: POST /api/score', async () => {
    const { res, body } = await getJson(`${base}/api/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'I Tried Cold Showers for 30 Days — Here\'s What Happened' })
    });

    expect(res.status).toBe(200);
    expect(body).toHaveProperty('score');
    expect(body).toHaveProperty('breakdown');
  });

  test('Competitor tracking: POST /api/channels/track then GET /api/channels/tracked', async () => {
    const channelId = `chan-test-${Date.now()}`;
    const track = await getJson(`${base}/api/channels/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId })
    });
    expect(track.res.status).toBe(200);
    expect(track.body).toHaveProperty('success', true);

    const list = await getJson(`${base}/api/channels/tracked`);
    expect(list.res.status).toBe(200);
    expect(list.body).toHaveProperty('channels');
    expect(Array.isArray(list.body.channels)).toBe(true);
  });

  test('Cross-niche/outliers: GET /api/cross-niche', async () => {
    const { res, body } = await getJson(`${base}/api/cross-niche?region=US&categories=10,20`);
    expect(res.status).toBe(200);
    expect(body).toHaveProperty('results');
    expect(Array.isArray(body.results)).toBe(true);
  });

  test('Transcript → Title: POST /api/generate-titles', async () => {
    const transcript = 'This video explains how to start a fitness routine. We talk about habits, motivation, and beginner steps. '.repeat(20);

    const { res, body } = await getJson(`${base}/api/generate-titles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, videoTitle: 'My Fitness Journey', channelName: 'Test Channel' })
    });

    expect(res.status).toBe(200);
    expect(body).toHaveProperty('suggestions');
    expect(Array.isArray(body.suggestions)).toBe(true);
  });
});
