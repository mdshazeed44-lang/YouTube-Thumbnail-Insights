const fs = require('fs');
const path = require('path');
const express = require('express');

// Integration-ish test but using the router directly to avoid spawning server and external network calls

const TMP_TRACKED = path.resolve(__dirname, 'tmp-tracked-channels.json');

describe('fingerprint cache invalidation (integration)', () => {
  let app;
  beforeEach(() => {
    jest.resetModules();
    // mock node-fetch to avoid external calls
    jest.doMock('node-fetch', () => {
      return async function fetchMock(url, opts) {
        return { ok: true, text: async () => '<transcript><text>hello</text></transcript>' };
      };
    });
    // mock creator_fingerprint to deterministic output
    jest.doMock('../../../src/creator_fingerprint', () => ({
      extractFingerprintWithCache: (titles, opts) => ({ fingerprint: { joined_sample: (titles||[]).join('|'), pct_with_numbers: /\d/.test((titles||[]).join('|')) ? 42 : 5, pct_with_emoji: 2, pct_all_caps: 10 } })
    }));

    const transcriptRouter = require('../../../server/transcriptToTitle');
    app = express();
    app.use(express.json());
    app.use(transcriptRouter);

    try { fs.unlinkSync(TMP_TRACKED); } catch(e){}
  });

  afterEach(() => {
    try { fs.unlinkSync(TMP_TRACKED); } catch(e){}
    jest.resetModules();
  });

  test('returns updated fingerprint after tracked file update', async () => {
    const request = require('supertest');

    // write initial tracked file
    const initial = [{ id: 'C_TEST', videos: [{ title: 'first title' }, { title: 'another' }] }];
    fs.writeFileSync(TMP_TRACKED, JSON.stringify(initial), 'utf8');
    process.env.TRACKED_CHANNELS_PATH = TMP_TRACKED;

    // first request
    const res1 = await request(app).post('/api/transcript-to-title').send({ url: 'https://youtu.be/TEST12345AA', channelId: 'C_TEST' }).set('Accept', 'application/json');
    expect(res1.status).toBe(200);
    expect(res1.body.fingerprint).toBeDefined();
    const fp1 = res1.body.fingerprint;
    expect(fp1.joined_sample).toMatch(/first title/);

    // update tracked file
    const later = [{ id: 'C_TEST', videos: [{ title: 'UPDATED TITLE 123' }] }];
    fs.writeFileSync(TMP_TRACKED, JSON.stringify(later), 'utf8');
    await new Promise(r => setTimeout(r, 50));

    // second request
    const res2 = await request(app).post('/api/transcript-to-title').send({ url: 'https://youtu.be/TEST12345AA', channelId: 'C_TEST' }).set('Accept', 'application/json');
    expect(res2.status).toBe(200);
    expect(res2.body.fingerprint).toBeDefined();
    const fp2 = res2.body.fingerprint;
    expect(fp2.joined_sample).toMatch(/UPDATED TITLE/);
    expect(fp2.pct_with_numbers).toBe(42);
  }, 20000);
});
