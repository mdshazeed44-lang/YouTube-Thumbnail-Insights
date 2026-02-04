const request = require('supertest');
const express = require('express');

// Mock fingerprint_cache to simulate fromCache behavior BEFORE requiring the router
jest.mock('../fingerprint_cache', () => ({
  getCachedFingerprint: (channelId, trackedPath, titlesForChannel, ttlMs) => {
    return { fingerprint: { pct_with_numbers: 40, pct_with_emoji: 0, pct_all_caps: 0 }, fromCache: true };
  }
}));

// Mock node-fetch to avoid network calls in server.fetchTranscript
jest.mock('node-fetch', () => {
  return async (url, opts) => {
    // respond to timedtext list with an empty body (no tracks)
    if (String(url).includes('timedtext?type=list')) {
      return { ok: true, text: async () => '' };
    }
    // respond to timedtext direct fetch with a small XML transcript
    if (String(url).includes('timedtext?lang=')) {
      const xml = '<transcript><text>Sample transcript segment one.</text><text>Another segment.</text></transcript>';
      return { ok: true, text: async () => xml };
    }
    // fallback: pretend rate-limited if unknown
    return { ok: false, status: 429, text: async () => 'rate_limited' };
  };
});

const transcriptRouter = require('../../server/transcriptToTitle');

// Ensure fetchTranscript is stubbed to avoid network calls when possible
if(transcriptRouter){
  transcriptRouter.fetchTranscript = async (videoId) => 'this is a sample transcript about javascript and testing';
}

const app = express();
app.use(express.json());
app.use('/', transcriptRouter);

describe('API /api/transcript-to-title fingerprint cache flag', () => {
  test('includes fingerprint.fromCache when fingerprint cache reports a hit', async () => {
    // Create a temporary tracked-channels file containing a matching channel entry so the server code
    // will exercise the fingerprint cache branch.
    const tmpPath = require('path').join(__dirname, '../../tmp_tracked_channels.json');
    const fs = require('fs');
    fs.writeFileSync(tmpPath, JSON.stringify([{ id: 'chan1', videos: [{ title: 'First title' }, { title: 'Second' }] }]), 'utf8');
    process.env.TRACKED_CHANNELS_PATH = tmpPath;

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://youtu.be/AAAAAAAAAAA', channelId: 'chan1' })
      .set('Accept', 'application/json');

    // clean up
    try{ fs.unlinkSync(tmpPath); }catch(e){}

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('fingerprint');
    expect(res.body.fingerprint).toHaveProperty('fromCache', true);
    expect(Array.isArray(res.body.titles)).toBe(true);
  });
});
