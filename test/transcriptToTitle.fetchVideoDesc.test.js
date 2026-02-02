const nock = require('nock');
const { fetchTranscript, fetchTranscriptDirect } = require('../server/transcriptToTitle');
const transcriptCache = require('../server/transcriptCache');

describe('fetchTranscript fallback to YouTube Data API description', () => {
  beforeEach(() => {
    transcriptCache.clear && transcriptCache.clear();
    delete process.env.YOUTUBE_API_KEY;
    nock.cleanAll();
  });

  afterAll(() => {
    nock.restore();
  });

  test('returns description when timedtext endpoints have no captions and API provides description', async () => {
    process.env.YOUTUBE_API_KEY = 'DUMMY_KEY';
    const videoId = 'ABCDEFGHIJK';

    // timedtext?type=list returns empty
    nock('https://video.google.com')
      .get(`/timedtext`) // query will include ?type=list&v=...
      .query(true)
      .reply(200, '');

    // timedtext?lang=en returns empty
    nock('https://video.google.com')
      .get(`/timedtext`)
      .query(true)
      .reply(200, '');

    // YouTube Data API videos list returns description
    nock('https://www.googleapis.com')
      .get('/youtube/v3/videos')
      .query(true)
      .reply(200, {
        items: [
          { snippet: { description: 'This is the video description.\nWith newlines.' } }
        ]
      });

    const transcript = await fetchTranscript(videoId);
    expect(transcript).toBe('This is the video description. With newlines.');
  });
});
