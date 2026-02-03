const nock = require('nock');

describe('e2e smoke: fetch_transcript_from_url (TranscriptsDisabled -> timedtext fallback -> cache)', () => {
  const url = 'https://www.youtube.com/watch?v=TESTVIDEOID1';
  const videoId = 'TESTVIDEOID1';

  beforeEach(() => {
    jest.resetModules();
    nock.cleanAll();
  });

  afterEach(() => {
    // ensure we didn't accidentally hit the network
    nock.cleanAll();
    nock.enableNetConnect();
  });

  test('falls back when youtube-transcript-api throws TranscriptsDisabledError and writes transcriptCache', async () => {
    nock.disableNetConnect();

    // Mock youtube-transcript-api: first call throws TranscriptsDisabledError
    jest.doMock('youtube-transcript-api', () => {
      class TranscriptsDisabledError extends Error {
        constructor(message = 'TranscriptsDisabled') {
          super(message);
          this.name = 'TranscriptsDisabledError';
        }
      }

      const get_transcript = jest
        .fn()
        .mockImplementationOnce(() => {
          throw new TranscriptsDisabledError('disabled');
        });

      return { get_transcript, TranscriptsDisabledError };
    });

    // Mock timedtext endpoint used by transcriptService fallback.
    const timedtextXml = `<?xml version="1.0" encoding="utf-8" ?>
<transcript>
  <text start="0" dur="2">Hello world</text>
  <text start="2" dur="2">This is a test</text>
</transcript>`;

    // transcriptService tries multiple URLs under https://www.youtube.com/api/timedtext
    // Reply with XML for any of them.
    nock('https://www.youtube.com')
      .get('/api/timedtext')
      .query(true)
      .reply(200, timedtextXml);

    // Load modules AFTER mocks.
    const transcriptCache = require('../../src/transcriptCache');
    const { fetch_transcript_from_url } = require('../../src/fetch_transcript_from_url');

    transcriptCache.clear();

    const result = await fetch_transcript_from_url(url);

    expect(result).toEqual({
      video_id: videoId,
      cached: false,
      transcript: [
        { start: 0, dur: 2, text: 'Hello world' },
        { start: 2, dur: 2, text: 'This is a test' }
      ]
    });

    const cached = transcriptCache.get(url);
    expect(cached).toBeDefined();
    expect(cached).toEqual(result.transcript);

    // Second call should hit cache and make zero HTTP calls.
    nock.cleanAll();
    const result2 = await fetch_transcript_from_url(url);
    expect(result2.cached).toBe(true);
    expect(result2.video_id).toBe(videoId);
    expect(result2.transcript).toEqual(result.transcript);
  });
});
