const request = require('supertest');
const express = require('express');

// Bring in the server app
const app = require('../server');

describe('GET /analyze (cache-backed smoke test)', () => {
  it('returns 400 without url', async () => {
    const res = await request(app).get('/analyze');
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('returns OK when transcript cache present', async () => {
    // Use internal transcriptCache to pre-populate
    const tcache = require('../server/transcriptCache');
    const vid = 'TESTVID12345';
    // put a fake transcript so fetchTranscript will return quickly
    tcache.put(vid, 'this is a cached transcript about testing and titles');

    const res = await request(app).get('/analyze').query({ url: vid });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('titles');
    expect(res.body.titles.length).toBeGreaterThan(0);
  });
});
