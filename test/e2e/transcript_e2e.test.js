const nock = require('nock');

describe('End-to-end transcript fetch (fallback + cache)', () => {
  const url = 'https://www.youtube.com/watch?v=TEST_VIDEO_ID';
  const videoId = 'TEST_VIDEO_ID';

  beforeEach(() => {
    jest.resetModules();
    nock.cleanAll();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  test('falls back from youtube-transcript-api to timedtext and caches the result', async () => {
    nock.disableNetConnect();

    jest.doMock('youtube-transcript-api', () => {
      class TranscriptsDisabledError extends Error {
        constructor(message = 'TranscriptsDisabled') {
          super(message);
          this.name = 'TranscriptsDisabledError';
        }
      }

      return {
        get_transcript: jest.fn(() => { throw new TranscriptsDisabledError('disabled'); }),
        TranscriptsDisabledError,
      };
    });

    const timedtextXml = `<?xml version="1.0" encoding="utf-8" ?>
<transcript>
  <text start="0" dur="2">Hello world</text>
  <text start="2" dur="2">Goodbye world</text>
</transcript>`;

    nock('https://www.youtube.com')
      .get('/api/timedtext')
      .query(true)
      .reply(200, timedtextXml);

    const transcriptCache = require('../../src/transcriptCache');
    const { fetch_transcript_from_url } = require('../../src/fetch_transcript_from_url');

    transcriptCache.clear();

    const res1 = await fetch_transcript_from_url(url);
    expect(res1.cached).toBe(false);
    expect(res1.video_id).toBe(videoId);
    expect(res1.transcript.map(t => t.text).join(' ')).toContain('Hello world');

    const cached = transcriptCache.get(url);
    expect(cached).toEqual(res1.transcript);

    // Second call should be served from cache (no HTTP requests).
    nock.cleanAll();
    const res2 = await fetch_transcript_from_url(url);
    expect(res2.cached).toBe(true);
    expect(res2.transcript).toEqual(res1.transcript);
  });
});
