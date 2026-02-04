const request = require('supertest');
const express = require('express');

const fetchTranscriptRouter = require('../routes/fetchTranscript');

describe('fetchTranscript router', () => {
  it('returns 400 without url', async () => {
    const app = express();
    app.use(express.json());
    app.use(fetchTranscriptRouter);

    const res = await request(app)
      .post('/api/fetchTranscript')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});
