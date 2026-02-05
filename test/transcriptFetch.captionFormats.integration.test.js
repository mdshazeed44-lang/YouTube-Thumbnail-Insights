const nock = require('nock');
const fs = require('fs');
const path = require('path');

// Important: fetchTranscriptForYouTube requires child_process inside the function,
// so we mock child_process before requiring the module.
jest.mock('child_process', () => ({
  exec: (cmd, opts, cb) => cb(new Error('python helper unavailable'), ''),
}));

const { fetchTranscriptForYouTube } = require('../server/transcriptToTitle');

describe('fetchTranscriptForYouTube captions formats + fallback order', () => {
  const fixturesDir = path.resolve(__dirname, 'fixtures', 'captions');
  const srt = fs.readFileSync(path.join(fixturesDir, 'sample_en.srt'), 'utf8');
  const xml = fs.readFileSync(path.join(fixturesDir, 'sample_en.xml'), 'utf8');

  afterEach(() => {
    nock.cleanAll();
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.GOOGLE_API_KEY;
  });

  test('uses YouTube Data API captions download (SBV) and strips SBV to plain text', async () => {
    const videoId = 'VID_SBV_001';
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    process.env.YOUTUBE_API_KEY = 'TEST_KEY';

    const sbv = [
      '0:00:00.000,0:00:02.000',
      'Capybara quantum waffle.',
      '',
      '0:00:02.000,0:00:04.000',
      'Second line for topic extraction.',
      '',
    ].join('\n');

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions')
      .query({ part: 'snippet', videoId, key: 'TEST_KEY' })
      .reply(200, {
        items: [{ id: 'cap_sbv', snippet: { language: 'en' } }],
      });

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/cap_sbv')
      .query({ tfmt: 'sbv', key: 'TEST_KEY' })
      .reply(200, sbv);

    const transcript = await fetchTranscriptForYouTube(url);
    expect(typeof transcript).toBe('string');
    expect(transcript).toMatch(/Capybara quantum waffle\./);
    expect(transcript).toMatch(/Second line for topic extraction\./);
  });

  test('when SBV download fails, retries without tfmt and strips XML/SRT as needed', async () => {
    const videoId = 'VID_XML_001';
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    process.env.YOUTUBE_API_KEY = 'TEST_KEY';

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions')
      .query({ part: 'snippet', videoId, key: 'TEST_KEY' })
      .reply(200, {
        items: [{ id: 'cap_xml', snippet: { language: 'en' } }],
      });

    // First attempt (tfmt=sbv) fails
    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/cap_xml')
      .query({ tfmt: 'sbv', key: 'TEST_KEY' })
      .reply(403, 'forbidden');

    // Second attempt (no tfmt) succeeds and returns XML timedtext
    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions/cap_xml')
      .query({ key: 'TEST_KEY' })
      .reply(200, xml);

    const transcript = await fetchTranscriptForYouTube(url);
    expect(transcript).toMatch(/Capybara & waffles/);
    expect(transcript).toMatch(/Quantum topics appear here/);
  });

  test('fallback order: captions.list empty => falls back to public timedtext', async () => {
    const videoId = 'VID_TT_001';
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    process.env.YOUTUBE_API_KEY = 'TEST_KEY';

    nock('https://www.googleapis.com')
      .get('/youtube/v3/captions')
      .query({ part: 'snippet', videoId, key: 'TEST_KEY' })
      .reply(200, { items: [] });

    // timedtext fallback (first lang tried: en)
    nock('https://video.google.com')
      .get('/timedtext')
      .query({ lang: 'en', v: videoId })
      .reply(200, xml);

    const transcript = await fetchTranscriptForYouTube(url);
    expect(transcript).toMatch(/Capybara & waffles/);
    expect(transcript).toMatch(/Quantum topics appear here/);

    expect(nock.isDone()).toBe(true);
  });
});
