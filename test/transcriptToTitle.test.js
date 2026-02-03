const request = require('supertest');
const express = require('express');
const nock = require('nock');
const fs = require('fs');
const path = require('path');

const route = require('../server/transcriptToTitle');
const cache = require('../server/transcriptCache');

const app = express();
app.use(express.json());
app.use(route);

describe('POST /api/transcript-to-title', () => {
  afterEach(()=> {
    nock.cleanAll();
    cache.clear();
    // cleanup any test tracked data
    try { fs.unlinkSync(path.join(__dirname, '..', 'data', 'tracked-channels.test.json')); } catch (e) {}
  });

  test('returns titles and topics for valid mocked transcript', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    // mock google timedtext endpoint
    nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .reply(200, sampleXml);

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=aaaaaaaaAAA' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body.titles.length).toBe(5);
    expect(Array.isArray(res.body.topics)).toBe(true);
    expect(res.body.topics.length).toBeGreaterThan(0);
    // each title has text, score, reason
    for (const t of res.body.titles) {
      expect(typeof t.text).toBe('string');
      expect(typeof t.score).toBe('number');
      expect(typeof t.reason).toBe('string');
    }
  });

  test('returns 400 for missing url', async () => {
    const res = await request(app).post('/api/transcript-to-title').send({}).expect(400);
    expect(res.body.status).toBe('error');
  });

  test('uses cache to avoid duplicate external fetches', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    // Expect only one external call even though we hit the endpoint twice
    const scope = nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .once()
      .reply(200, sampleXml);

    // First request populates cache
    await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=bbbbbbbbBBB' })
      .expect(200);

    // Second request should be served from cache; if an external request is attempted nock will throw
    await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=bbbbbbbbBBB' })
      .expect(200);

    expect(scope.isDone()).toBe(true);
  });

  test('applies creator fingerprint boost when channel tracked and prefers numbers', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    // mock google timedtext endpoint
    nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .reply(200, sampleXml);

    // create a mock tracked-channels.json with one channel that has >30% titles containing numbers
    const tracked = [
      {
        id: 'channel-123',
        videos: [
          { id: 'v1', title: '5 Tips for Cooking' },
          { id: 'v2', title: '10 Easy Recipes' },
          { id: 'v3', title: 'How to boil an egg' },
          { id: 'v4', title: '7-minute meals' }
        ]
      }
    ];
    const trackedPath = path.join(__dirname, '..', 'data', 'tracked-channels.test.json');
    fs.writeFileSync(trackedPath, JSON.stringify(tracked), 'utf8');

    // Temporarily patch server code to point to our test tracked file by setting an env var that server checks in tests
    process.env.TRACKED_CHANNELS_PATH = trackedPath;

    // Now call endpoint with channelId set
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=ccccccccCCC', channelId: 'channel-123' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    // find any title that contains a digit
    const digitTitles = res.body.titles.filter(t => /\d/.test(t.text));
    // when fingerprint prefers numbers, those titles should have a note indicating boost
    expect(digitTitles.length).toBeGreaterThan(0);
    for (const dt of digitTitles) {
      expect(dt.note && dt.note.includes('creator-prefers-numbers')).toBe(true);
    }

    // cleanup env var
    delete process.env.TRACKED_CHANNELS_PATH;
  });

  test('applies creator fingerprint boost for emoji preference', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .reply(200, sampleXml);

    const tracked = [
      {
        id: 'channel-emoji',
        videos: [
          { id: 'v1', title: 'Cooking 🍳' },
          { id: 'v2', title: 'Delicious 😋' },
          { id: 'v3', title: 'Simple Recipes' },
          { id: 'v4', title: 'Quick Snacks' }
        ]
      }
    ];
    const trackedPath = path.join(__dirname, '..', 'data', 'tracked-channels.test.json');
    fs.writeFileSync(trackedPath, JSON.stringify(tracked), 'utf8');
    process.env.TRACKED_CHANNELS_PATH = trackedPath;

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=ddddddddDDD', channelId: 'channel-emoji' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.fingerprint).toBeDefined();
    expect(res.body.fingerprint.pct_with_emoji).toBeGreaterThan(0);
    const emojiBoosted = res.body.titles.filter(t => (t.note || '').includes('creator-prefers-emoji'));
    expect(emojiBoosted.length).toBeGreaterThan(0);
    delete process.env.TRACKED_CHANNELS_PATH;
  });

  test('applies creator fingerprint boost for ALL-CAPS preference', async () => {
    const sampleXml = fs.readFileSync(__dirname + '/fixtures/sample-transcript.xml', 'utf8');
    nock('https://video.google.com')
      .get(uri => uri.includes('timedtext'))
      .reply(200, sampleXml);

    const tracked = [
      {
        id: 'channel-caps',
        videos: [
          { id: 'v1', title: 'TOP 10 HACKS' },
          { id: 'v2', title: 'BEST TIPS EVER' },
          { id: 'v3', title: 'how to cook' },
          { id: 'v4', title: 'easy recipes' }
        ]
      }
    ];
    const trackedPath = path.join(__dirname, '..', 'data', 'tracked-channels.test.json');
    fs.writeFileSync(trackedPath, JSON.stringify(tracked), 'utf8');
    process.env.TRACKED_CHANNELS_PATH = trackedPath;

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://www.youtube.com/watch?v=eeeeeeeeEEE', channelId: 'channel-caps' })
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.fingerprint).toBeDefined();
    expect(res.body.fingerprint.pct_all_caps).toBeGreaterThan(0);
    const capsBoosted = res.body.titles.filter(t => (t.note || '').includes('creator-prefers-allcaps'));
    expect(capsBoosted.length).toBeGreaterThan(0);
    delete process.env.TRACKED_CHANNELS_PATH;
  });
});
