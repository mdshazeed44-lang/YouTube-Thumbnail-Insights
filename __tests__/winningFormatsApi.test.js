const request = require('supertest');
const express = require('express');

jest.mock('../src/winningFormats/channelFetcher', () => ({
  fetchChannelVideos: jest.fn()
}));

const { fetchChannelVideos } = require('../src/winningFormats/channelFetcher');
const winningFormatsRoute = require('../src/routes/api/winning-formats');

function createApp() {
  const app = express();
  app.use(winningFormatsRoute);
  return app;
}

describe('POST /api/winning-formats', () => {
  beforeEach(() => {
    fetchChannelVideos.mockReset();
  });

  test('returns grouped formats from outliers (3x avg views)', async () => {
    const normal = Array.from({ length: 60 }).map((_, i) => ({
      id: `n${i + 1}`,
      title: `Normal upload ${i + 1}`,
      views: 1000 + (i % 200),
      publishedAt: '2026-01-01T00:00:00Z'
    }));

    fetchChannelVideos.mockResolvedValue({
      channel: { id: 'UC123', name: 'Test Channel' },
      warnings: [],
      videos: [
        ...normal,
        { id: 'w1', title: "I Tried Cold Showers for 30 Days", views: 60000, publishedAt: '2026-01-04T00:00:00Z' },
        { id: 'w2', title: "I Tried No Sugar for 30 Days", views: 75000, publishedAt: '2026-01-05T00:00:00Z' },
        { id: 'w3', title: "I Tried Walking for 30 Days", views: 65000, publishedAt: '2026-01-06T00:00:00Z' }
      ]
    });

    const app = createApp();
    const res = await request(app)
      .post('/api/winning-formats')
      .send({ channelId: 'UC123' });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('formats');
    expect(Array.isArray(res.body.formats)).toBe(true);
    expect(res.body.formats.length).toBeGreaterThan(0);

    const top = res.body.formats[0];
    expect(top).toHaveProperty('template');
    expect(top).toHaveProperty('count');
    expect(top).toHaveProperty('avgViews');
    expect(top.count).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(top.examples)).toBe(true);
  });

  test('400 if no channelId and no tracked channels available', async () => {
    const prev = process.env.TRACKED_CHANNELS_PATH;
    process.env.TRACKED_CHANNELS_PATH = require('path').join(__dirname, 'tmp-empty-tracked.json');
    require('fs').writeFileSync(process.env.TRACKED_CHANNELS_PATH, JSON.stringify([]));

    const app = createApp();
    const res = await request(app)
      .post('/api/winning-formats')
      .send({});

    expect(res.statusCode).toBe(400);

    // cleanup
    try { require('fs').unlinkSync(process.env.TRACKED_CHANNELS_PATH); } catch {}
    if (prev === undefined) delete process.env.TRACKED_CHANNELS_PATH;
    else process.env.TRACKED_CHANNELS_PATH = prev;
  });
});
