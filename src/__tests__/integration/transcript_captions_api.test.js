const request = require('supertest');
const nock = require('nock');
const fs = require('fs');
const path = require('path');

let app;

describe('integration: transcript fetch uses YouTube Data API captions when YOUTUBE_API_KEY is present', () => {
  beforeAll(() => {
    // Build a minimal Express app that exercises the real transcriptToTitleHandler
    // without requiring the full server.js (which starts background intervals).
    const express = require('express');
    const { transcriptToTitleHandler } = require('../../../server/transcriptToTitle');

    app = express();
    app.use(express.json());
    app.post('/api/transcript-to-title', (req, res) => transcriptToTitleHandler(req, res));
  });
  const videoId = 'abcdefghijk'; // 11 chars
  const url = `https://www.youtube.com/watch?v=${videoId}`;

  let execSpy;
  const originalEnv = process.env.YOUTUBE_API_KEY;

  beforeEach(() => {
    // Force python helper path to fail so we exercise the Data API captions fallback.
    const childProcess = require('child_process');
    execSpy = jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      cb(new Error('python helper failed'), '', '');
    });

    process.env.YOUTUBE_API_KEY = 'test-key';
  });

  afterEach(() => {
    execSpy?.mockRestore();
    if (originalEnv === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = originalEnv;
  });

  test('downloads captions (SRT) via captions.list + captions.download and returns topics derived from caption text', async () => {
    const captionsList = {
      kind: 'youtube#captionListResponse',
      items: [
        {
          kind: 'youtube#caption',
          id: 'CAPTION123',
          snippet: {
            videoId,
            language: 'en',
            name: '',
            trackKind: 'standard'
          }
        }
      ]
    };

    const srt = fs.readFileSync(
      path.join(__dirname, '../../../test/fixtures/captions/sample_en.srt'),
      'utf8'
    );

    // Mock YouTube Data API calls.
    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions')
      .query({ part: 'snippet', videoId, key: 'test-key' })
      .reply(200, captionsList);

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/CAPTION123')
      .query({ tfmt: 'sbv', key: 'test-key' })
      .reply(200, srt, { 'Content-Type': 'text/plain' });

    // If the code incorrectly falls through to timedtext, the request would hit the real network and fail
    // (blocked by jest.setup.js), so success here implies Data API captions were used.
    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.topics)).toBe(true);

    // Topics should reflect caption text (stripCaptionText() should have removed timestamps).
    // The topic extractor may return bigrams, so we assert presence more flexibly.
    const topics = res.body.topics.map(t => String(t).toLowerCase());
    const all = topics.join(' ');
    expect(all).toContain('capybara');
    expect(all).toContain('quantum');
    expect(all).toContain('waffle');

    // Ensure python helper was attempted first.
    expect(execSpy).toHaveBeenCalled();
  });

  test('falls back to non-tfmt captions download (XML) when tfmt download fails', async () => {
    const captionsList = {
      kind: 'youtube#captionListResponse',
      items: [
        {
          kind: 'youtube#caption',
          id: 'CAPTION999',
          snippet: { videoId, language: 'en', trackKind: 'standard' }
        }
      ]
    };

    const xml = fs.readFileSync(
      path.join(__dirname, '../../../test/fixtures/captions/sample_en.xml'),
      'utf8'
    );

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions')
      .query({ part: 'snippet', videoId, key: 'test-key' })
      .reply(200, captionsList);

    // First attempt (tfmt=sbv) fails
    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/CAPTION999')
      .query({ tfmt: 'sbv', key: 'test-key' })
      .reply(403, { error: { message: 'forbidden' } });

    // Second attempt (no tfmt) succeeds with XML
    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/CAPTION999')
      .query({ key: 'test-key' })
      .reply(200, xml, { 'Content-Type': 'text/xml' });

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url })
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    const topics = res.body.topics.map(t => String(t).toLowerCase());
    const all = topics.join(' ');
    expect(all).toContain('capybara');
    expect(all).toContain('waffles');
    expect(all).toContain('quantum');
  });
});
