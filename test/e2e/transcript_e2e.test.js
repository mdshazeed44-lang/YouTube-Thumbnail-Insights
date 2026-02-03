const { fetchTranscriptForUrl } = require('../../src/transcript_fetcher');
const cache = require('../../src/transcriptCache');

jest.mock('youtube-transcript-api', () => {
  // Simulate the package throwing a TranscriptsDisabled-like error
  const err = new Error('TranscriptsDisabled');
  err.name = 'TranscriptsDisabled';
  throw err;
});

jest.mock('node-fetch', () => {
  return jest.fn(() => Promise.resolve({
    ok: true,
    text: () => Promise.resolve('WEBVTT\n\n00:00.000 --> 00:02.000\nHello world\n\n00:02.000 --> 00:04.000\nGoodbye world')
  }));
});

describe('End-to-end transcript fetch (fallback + cache)', () => {
  const url = 'https://www.youtube.com/watch?v=TEST_VIDEO_ID';

  beforeEach(() => {
    cache.clear();
    jest.resetModules();
  });

  test('falls back from youtube-transcript-api to timedtext and writes cache', async () => {
    // First call should fetch and return parsed WEBVTT
    const tr = await fetchTranscriptForUrl(url);
    expect(Array.isArray(tr)).toBe(true);
    expect(tr.map(t => t.text).join(' ')).toContain('Hello world');

    // Ensure cache write - the cache key is likely the URL; check stored value shape
    const cached = cache.get('https://www.youtube.com/watch?v=TEST_VIDEO_ID');
    expect(cached).toBeDefined();
    expect(Array.isArray(cached)).toBe(true);

    // Second call should read from cache (no additional network calls) — simulate by changing fetch mock
    const fetch = require('node-fetch');
    fetch.mockImplementation(() => { throw new Error('network should not be called when cache hits'); });

    const tr2 = await fetchTranscriptForUrl(url);
    expect(tr2).toEqual(cached);
  });
});
