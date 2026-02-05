const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');
const analyticsRoute = require('../src/routes/api/analytics');
const analytics = require('../src/services/analyticsStub');

describe('Analytics API (stub)', () => {
  let app;
  beforeEach(() => {
    analytics.clearEvents();
    app = express();
    app.use(bodyParser.json());
    app.use('/api/analytics', analyticsRoute);
  });

  test('records an event and returns it', async () => {
    const res = await request(app)
      .post('/api/analytics/event')
      .send({ type: 'video_view', payload: { videoId: 'abc123' } });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.event).toHaveProperty('id');
    expect(res.body.event.type).toBe('video_view');
  });

  test('returns events list', async () => {
    await request(app).post('/api/analytics/event').send({ type: 'a' });
    await request(app).post('/api/analytics/event').send({ type: 'b' });
    const res = await request(app).get('/api/analytics/events?limit=10');
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.events)).toBe(true);
    expect(res.body.events.length).toBe(2);
  });

  test('validation: missing type', async () => {
    const res = await request(app).post('/api/analytics/event').send({});
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });
});
