const request = require('supertest');
const express = require('express');

const analyticsRoute = require('../src/routes/api/analytics');

function createApp(){
  const app = express();
  app.use(express.json());
  app.use('/api/analytics', analyticsRoute);
  return app;
}

describe('Analytics API stub', ()=>{
  let app;
  beforeEach(()=>{ app = createApp(); });

  test('tracks event and returns stored event', async ()=>{
    const res = await request(app)
      .post('/api/analytics/track')
      .send({ event: 'test_event', payload: { foo: 'bar' } });
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.event).toHaveProperty('id');
    expect(res.body.event.event).toBe('test_event');
  });

  test('returns bad request if missing event', async ()=>{
    const res = await request(app)
      .post('/api/analytics/track')
      .send({ payload: {} });
    expect(res.statusCode).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  test('can list events', async ()=>{
    await request(app).post('/api/analytics/clear');
    await request(app).post('/api/analytics/track').send({ event: 'e1' });
    await request(app).post('/api/analytics/track').send({ event: 'e2' });
    const res = await request(app).get('/api/analytics/events?limit=10');
    expect(res.statusCode).toBe(200);
    expect(res.body.events.length).toBeGreaterThanOrEqual(2);
  });
});
