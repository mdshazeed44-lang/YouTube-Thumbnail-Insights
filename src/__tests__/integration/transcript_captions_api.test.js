const nock = require('nock');
const fs = require('fs');
const path = require('path');
// mock python helper so this test uses the captions API path
jest.mock('child_process', () => ({
  exec: (cmd, opts, cb) => cb(new Error('python helper unavailable'), ''),
}));

const { fetchTranscriptForYouTube } = require('../../../server/transcriptToTitle');

describe('YouTube Data API captions fallback', () => {
  const videoId = 'abc123';
  const apiKey = 'FAKE_KEY';
  const captionsListPath = `/youtube/v3/captions`;
  const fixturesDir = path.resolve(__dirname, '../../../test/fixtures/captions');

  afterEach(() => {
    nock.cleanAll();
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.GOOGLE_API_KEY;
  });

  test('fetches SRT captions via YouTube Data API and returns normalized text', async () => {
    const srt = fs.readFileSync(path.join(fixturesDir, 'sample_en.srt'), 'utf8');

    // mock captions list response
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query({ part: 'snippet', videoId, key: apiKey })
      .reply(200, {
        items: [
          {
            id: 'caption-srt',
            snippet: { language: 'en', trackKind: 'standard' }
          }
        ]
      });

    // mock captions download endpoint (returns SRT)
    nock('https://www.googleapis.com')
      .get(/\/youtube\/v3\/captions\/caption-srt/)
      .query(true)
      .reply(200, srt);

    process.env.YOUTUBE_API_KEY = apiKey;
    const transcript = await fetchTranscriptForYouTube(`https://www.youtube.com/watch?v=${videoId}`);
    expect(typeof transcript).toBe('string');
    expect(transcript).toMatch(/Capybara quantum waffle/);
    expect(transcript).toMatch(/Second line for topic extraction/);
  });

  test('fetches XML captions via YouTube Data API and returns normalized text', async () => {
    const xml = fs.readFileSync(path.join(fixturesDir, 'sample_en.xml'), 'utf8');

    // mock captions list response with xml caption id
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query({ part: 'snippet', videoId, key: apiKey })
      .reply(200, {
        items: [
          {
            id: 'caption-xml',
            snippet: { language: 'en', trackKind: 'standard' }
          }
        ]
      });

    // mock captions download endpoint (returns XML timedtext)
    nock('https://www.googleapis.com')
      .get(/\/youtube\/v3\/captions\/caption-xml/)
      .query(true)
      .reply(200, xml);

    process.env.YOUTUBE_API_KEY = apiKey;
    const transcript = await fetchTranscriptForYouTube(`https://www.youtube.com/watch?v=${videoId}`);
    expect(transcript).toMatch(/Capybara & waffles/);
    expect(transcript).toMatch(/Quantum topics appear here/);
  });

  test('falls back to timedtext when YouTube Data API returns empty list', async () => {
    const xml = fs.readFileSync(path.join(fixturesDir, 'sample_en.xml'), 'utf8');

    // captions list empty
    nock('https://www.googleapis.com')
      .get(captionsListPath)
      .query({ part: 'snippet', videoId, key: apiKey })
      .reply(200, { items: [] });

    // timedtext fallback (first lang tried: en)
    nock('https://video.google.com')
      .get('/timedtext')
      .query({ lang: 'en', v: videoId })
      .reply(200, xml);

    process.env.YOUTUBE_API_KEY = apiKey;
    const transcript = await fetchTranscriptForYouTube(`https://www.youtube.com/watch?v=${videoId}`);
    expect(transcript).toMatch(/Capybara & waffles/);
  });
});
