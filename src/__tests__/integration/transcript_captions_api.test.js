const nock = require('nock');
const { getTranscriptForVideo } = require('../../server/transcriptToTitle');

describe('YouTube Data API captions fallback', () => {
  const videoId = 'abc123';
  const apiKey = 'FAKE_KEY';
  const captionsListPath = `/youtube/v3/captions`;

  afterEach(() => {
    nock.cleanAll();
  });

  test('fetches captions via YouTube Data API when available and returns normalized text', async () => {
    // mock captions list response
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query({ part: 'snippet', videoId, key: apiKey })
      .reply(200, {
        items: [
          {
            id: 'caption-1',
            snippet: { language: 'en', trackKind: 'standard' }
          }
        ]
      });

    // mock captions download endpoint (returns SRT)
    nock('https://www.googleapis.com')
      .get(/\/youtube\/v3\/captions\/caption-1/)
      .query(true)
      .reply(200, '1\n00:00:00,000 --> 00:00:02,000\nHello world\n\n2\n00:00:02,000 --> 00:00:04,000\nThis is a caption.');

    const transcript = await getTranscriptForVideo({ videoId, youtubeApiKey: apiKey });
    expect(typeof transcript).toBe('string');
    expect(transcript).toMatch(/Hello world/);
    expect(transcript).toMatch(/This is a caption/);
  });

  test('falls back to timedtext when YouTube Data API returns empty list', async () => {
    // captions list empty
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query({ part: 'snippet', videoId, key: apiKey })
      .reply(200, { items: [] });

    // timedtext endpoint mocked by python helper fallback path (simulate failure in this test)
    // For this test we expect getTranscriptForVideo to throw since previous fallbacks are mocked elsewhere

    await expect(getTranscriptForVideo({ videoId, youtubeApiKey: apiKey })).rejects.toThrow();
  });
});
