const nock = require('nock');
const { fetchTranscript } = require('../server/transcriptToTitle');
const transcriptCache = require('../server/transcriptCache');

describe('Transcript fetcher captions API fallback', () => {
  beforeEach(() => {
    transcriptCache.clear();
    nock.cleanAll();
  });

  afterAll(() => {
    nock.restore();
  });

  test('falls back to video description when timedtext missing and captions API blocked', async () => {
    const videoId = 'TESTVIDEO01A';

    // Mock timedtext list endpoint to return empty body
    // Use a regex to match the timedtext path including query params
    nock('https://video.google.com')
      .get(/\/timedtext/) 
      .reply(200, '');

    // Mock Captions API to return 403 (auth blocked)
    nock('https://www.googleapis.com')
      .get(/\/youtube\/v3\/captions/) 
      .reply(403, { error: { message: 'Forbidden' } });

    // Mock videos.list to return a description
    nock('https://www.googleapis.com')
      .get(/\/youtube\/v3\/videos/) 
      .reply(200, {
        items: [
          { snippet: { description: 'This is the video description used as fallback.' } }
        ]
      });

    const transcript = await fetchTranscript(videoId);
    expect(transcript).toBe('This is the video description used as fallback.');
  }, 10000);
});
