const nock = require('nock');
const { fetchTranscriptForUrl } = require('../src/transcript_fetcher');
const { TranscriptsDisabled } = require('youtube-transcript-api');
const transcriptCache = require('../src/transcriptCache');

describe('Transcript fetcher captions API fallback', () => {
  beforeAll(() => {
    // Ensure cache cleared
    transcriptCache.clear && transcriptCache.clear();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  test('uses captions API fallback when youtube_transcript_api raises TranscriptsDisabled', async () => {
    // Arrange: mock youtube_transcript_api to throw TranscriptsDisabled
    jest.mock('youtube-transcript-api', () => ({
      get_transcript: jest.fn(() => { const e = new Error('disabled'); e.name = 'TranscriptsDisabled'; throw e; })
    }));

    // Mock YouTube captions.list response via Data API (search for captions)
    const videoId = 'testvideo123';
    const captionsListPath = `/youtube/v3/captions`;

    // Mock captions.list returning one caption id
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query(true)
      .reply(200, {
        items: [{ id: 'captionId123', snippet: { language: 'en', trackKind: 'standard' } }]
      });

    // Mock timedtext download endpoint
    nock('https://www.youtube.com')
      .get('/api/timedtext')
      .query(true)
      .reply(200, 'WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nHello world\n\n00:00:02.000 --> 00:00:04.000\nThis is a test transcript');

    // Act
    const result = await fetchTranscriptForUrl(`https://www.youtube.com/watch?v=${videoId}`);

    // Assert
    expect(result).toBeDefined();
    const joined = result.map(r => (typeof r === 'string' ? r : (r && r.text) || '')).join(' ');
    expect(joined).toMatch(/Hello world/);
    expect(joined).toMatch(/This is a test transcript/);
  });
});
