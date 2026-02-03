const request = require('supertest');
const express = require('express');
const titleOptions = require('../src/routes/titleOptions');
const transcriptCache = require('../src/services/transcriptCache');

const app = express();
app.use('/api/title-options', titleOptions);

describe('GET /api/title-options', () => {
  beforeAll(async () => {
    // Pre-populate the transcriptCache to avoid external HTTP
    await transcriptCache.set('https://youtu.be/dummy', {
      text: 'This is a test transcript.\nIt mentions Node.js and testing.\nEnd of snippet.',
      topTopic: 'Node.js testing'
    });
  });

  it('returns 400 when url missing', async () => {
    const res = await request(app).get('/api/title-options');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('returns titles when transcript cached', async () => {
    const res = await request(app).get('/api/title-options').query({ url: 'https://youtu.be/dummy' });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.titles)).toBeTruthy();
    expect(res.body.snippet).toContain('This is a test transcript');
  });
});
