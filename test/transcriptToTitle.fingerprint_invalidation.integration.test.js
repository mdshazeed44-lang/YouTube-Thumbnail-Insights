const request = require('supertest');
const express = require('express');
const fs = require('fs');
const path = require('path');

// We'll programmatically mock the creator_fingerprint module to return deterministic fingerprints
// and verify that when tracked-channels.json mtime changes the server picks up a new fingerprint.

// Also mock network fetches (node-fetch) to return a tiny inline transcript so tests don't hit external APIs.

describe('transcript-to-title fingerprint cache invalidation (integration)', () => {
  const TMP_TRACKED = path.join(__dirname, 'tmp-tracked-channels.json');
  let app;

  beforeEach(() => {
    // ensure any existing mock state cleared
    jest.resetModules();

    // mock node-fetch to avoid external HTTP calls
    jest.doMock('node-fetch', () => {
      return async function fetchMock(url, opts) {
        return {
          ok: true,
          text: async () => '<transcript><text>hello world</text></transcript>'
        };
      };
    });

    // mock creator_fingerprint to produce deterministic fingerprints based on provided titles
    jest.doMock('../src/creator_fingerprint', () => ({
      extractFingerprintWithCache: (titles, opts) => {
        // fingerprint will include hash-like deterministic fields based on joined titles
        const joined = (titles || []).join('|');
        const fingerprint = {
          joined_sample: joined.slice(0, 40),
          pct_with_numbers: /\d/.test(joined) ? 42 : 5,
          pct_with_emoji: /\p{Emoji}/u.test(joined) ? 20 : 2,
          pct_all_caps: /[A-Z]{3,}/.test(joined) ? 30 : 10
        };
        return { fingerprint };
      }
    }));

    // require the router AFTER mocking
    const transcriptRouter = require('../server/transcriptToTitle');
    app = express();
    app.use(express.json());
    app.use(transcriptRouter);

    // ensure tmp tracked file removed
    try { fs.unlinkSync(TMP_TRACKED); } catch (e) {}
  });

  afterEach(() => {
    try { fs.unlinkSync(TMP_TRACKED); } catch (e) {}
    jest.resetModules();
    jest.dontMock('../src/creator_fingerprint');
    try { jest.dontMock('node-fetch'); } catch (e) {}
  });

  it('returns updated fingerprint after tracked-channels.json is changed (cache invalidation)', async () => {
    // write initial tracked-channels.json
    const initial = [
      { id: 'CHANX', videos: [{ title: 'first title' }, { title: 'another' }] }
    ];
    fs.writeFileSync(TMP_TRACKED, JSON.stringify(initial), 'utf8');

    // set env so server reads our tmp file path
    process.env.TRACKED_CHANNELS_PATH = TMP_TRACKED;

    // First request: should compute fingerprint from initial titles
    const res1 = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://youtu.be/TESTVIDEO01', channelId: 'CHANX' })
      .set('Accept', 'application/json');

    expect(res1.status).toBe(200);
    expect(res1.body).toHaveProperty('fingerprint');
    const fp1 = res1.body.fingerprint;
    expect(fp1).toBeTruthy();
    // ensure fingerprint reflects initial titles (joined_sample contains "first title")
    expect(fp1.joined_sample).toMatch(/first title/);

    // Now update tracked file (simulate tracked channels update) with different titles
    const later = [
      { id: 'CHANX', videos: [{ title: 'UPDATED TITLE 123' }, { title: 'more' }] }
    ];
    // write new file and ensure mtime changes
    fs.writeFileSync(TMP_TRACKED, JSON.stringify(later), 'utf8');
    // Node may batch mtime resolution; ensure a slight delay so mtime differs
    await new Promise(r => setTimeout(r, 20));

    // Second request: should detect tracked file change and return fingerprint based on updated titles
    const res2 = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://youtu.be/TESTVIDEO01', channelId: 'CHANX' })
      .set('Accept', 'application/json');

    expect(res2.status).toBe(200);
    expect(res2.body).toHaveProperty('fingerprint');
    const fp2 = res2.body.fingerprint;
    expect(fp2).toBeTruthy();
    // fingerprint should reflect updated titles (contains UPDATED TITLE)
    expect(fp2.joined_sample).toMatch(/UPDATED TITLE/);
    // also ensure pct_with_numbers picks up numbers from updated title
    expect(fp2.pct_with_numbers).toBe(42);
  }, 20000);
});
