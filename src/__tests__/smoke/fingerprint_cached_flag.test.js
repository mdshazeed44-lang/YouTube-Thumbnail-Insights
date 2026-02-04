const request = require('supertest');
const express = require('express');
const fs = require('fs');
const path = require('path');

jest.setTimeout(20000);

// Avoid network calls from transcript fetcher in server/transcriptToTitle
jest.mock('node-fetch', () => {
  return async (url) => {
    const u = String(url);
    if (u.includes('timedtext?type=list')) {
      return { ok: true, text: async () => '' };
    }
    if (u.includes('timedtext?lang=')) {
      const xml = '<transcript><text>Sample transcript segment one.</text><text>Another segment.</text></transcript>';
      return { ok: true, text: async () => xml };
    }
    return { ok: false, status: 429, text: async () => 'rate_limited' };
  };
});

describe('transcript-to-title fingerprint cache flag (smoke)', () => {
  test('returns fingerprint.fromCache=true on second identical request for same channel', async () => {
    // Create a temporary tracked-channels file with a matching channel entry.
    const tmpPath = path.join(__dirname, '../../../tmp_tracked_channels_smoke.json');
    fs.writeFileSync(tmpPath, JSON.stringify([
      { id: 'UC_TEST_CACHE_FLAG', videos: [{ title: 'First title' }, { title: 'Second title' }] }
    ]), 'utf8');

    process.env.TRACKED_CHANNELS_PATH = tmpPath;

    // Require AFTER setting env so the router reads the correct file.
    const transcriptRouter = require('../../../server/transcriptToTitle');

    // Stub transcript fetcher to avoid any network calls.
    transcriptRouter.fetchTranscript = async () => 'This is a short test transcript about testing fingerprint cache behavior.';

    const app = express();
    app.use(express.json());
    app.use('/', transcriptRouter);

    const payload = {
      channelId: 'UC_TEST_CACHE_FLAG',
      url: 'https://youtu.be/AAAAAAAAAAA'
    };

    const r1 = await request(app)
      .post('/api/transcript-to-title')
      .send(payload)
      .set('Accept', 'application/json');

    expect(r1.status).toBe(200);
    expect(r1.body.status).toBe('ok');

    const r2 = await request(app)
      .post('/api/transcript-to-title')
      .send(payload)
      .set('Accept', 'application/json');

    expect(r2.status).toBe(200);
    expect(r2.body.status).toBe('ok');

    // Second call should hit fingerprint cache (not necessarily transcript cache)
    expect(r2.body).toHaveProperty('fingerprint');
    expect(r2.body.fingerprint).toHaveProperty('fromCache', true);

    // cleanup
    try { fs.unlinkSync(tmpPath); } catch (e) {}
  });
});
