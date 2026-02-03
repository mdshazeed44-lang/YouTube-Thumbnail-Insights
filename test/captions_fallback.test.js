const nock = require('nock');
const { fetchTranscriptForUrl } = require('../src/transcript_fetcher');
const { TranscriptsDisabledError } = require('../src/errors');

describe('YouTube captions API fallback', () => {
  afterEach(() => nock.cleanAll());

  test('uses captions.list fallback when youtube_transcript_api raises TranscriptsDisabled', async () => {
    const videoId = 'VIDEO_ID_123';
    const url = `https://www.youtube.com/watch?v=${videoId}`;

    // Simulate youtube_transcript_api raising TranscriptsDisabled by mocking internal call.
    // The fetcher should then call YouTube Data API captions.list and download timedtext.

    // Mock captions.list response
    nock('https://www.googleapis.com')
      .get(`/youtube/v3/captions`)
      .query(true)
      .reply(200, {
        items: [{ id: 'cap1', snippet: { language: 'en' } }]
      });

    // Mock timedtext timedtext endpoint
    nock('https://www.youtube.com')
      .get('/api/timedtext')
      .query(true)
      .reply(200, `<?xml version="1.0" encoding="utf-8" ?><transcript><text start="0.0" dur="2.0">Hello world</text></transcript>`);

    // Precondition: Ensure environment variable is set for API key to allow captions.list path
    process.env.YT_API_KEY = 'TEST_KEY';

    const transcript = await fetchTranscriptForUrl(url);

    expect(transcript).toBeDefined();
    expect(transcript.length).toBeGreaterThan(0);
    expect(transcript[0].text).toMatch(/Hello world/);
  }, 10000);

  test('falls back to description when captions API blocked or missing', async () => {
    const videoId = 'VIDEO_NO_CAPS';
    const url = `https://www.youtube.com/watch?v=${videoId}`;

    // Simulate captions.list returning empty
    nock('https://www.googleapis.com')
      .get(`/youtube/v3/captions`)
      .query(true)
      .reply(200, { items: [] });

    // Ensure description fallback is used — mock YouTube watch page fetch if used by fetcher
    nock('https://www.youtube.com')
      .get('/watch')
      .query(true)
      .reply(200, `<meta name="description" content="Fallback description transcript." />`);

    process.env.YT_API_KEY = 'TEST_KEY';

    const transcript = await fetchTranscriptForUrl(url);
    expect(transcript).toBeDefined();
    // If using description fallback, it should include description text
    const joined = transcript.map(t => t.text).join(' ');
    expect(joined).toMatch(/Fallback description transcript/);
  });
});
