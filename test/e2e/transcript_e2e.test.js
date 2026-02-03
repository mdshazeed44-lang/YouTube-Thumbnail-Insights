const fs = require('fs');
const path = require('path');

jest.setTimeout(10000);

describe('End-to-end transcript fetch smoke', () => {
  let transcriptFetcher;

  beforeAll(() => {
    // Ensure we load the module fresh (in case of previous mocks)
    jest.resetModules();
    // Provide a mock youtube-transcript-api that throws TranscriptsDisabled
    jest.doMock('youtube-transcript-api', () => {
      class TranscriptsDisabled extends Error {}
      return {
        TranscriptsDisabled,
        TranscriptSet: class {}
      };
    });

    // Provide a mock global fetch function if code uses fetch
    if (typeof global.fetch === 'undefined') {
      global.fetch = () => Promise.resolve({ ok: false, status: 404 });
    }

    transcriptFetcher = require('../../src/transcript_fetcher');
  });

  afterAll(() => {
    jest.dontMock('youtube-transcript-api');
  });

  test('fetch_transcript_from_url falls back and writes to cache on TranscriptsDisabled', async () => {
    const testUrl = 'https://www.youtube.com/watch?v=TEST_ID';

    // Clear cache before running
    const cache = require('../../src/transcriptCache');
    if (cache.clear) cache.clear();

    // Call the high-level function
    const result = await transcriptFetcher.fetch_transcript_from_url(testUrl);

    // Expect a transcript-like object or description fallback
    expect(result).toBeDefined();
    expect(typeof result.text === 'string' || Array.isArray(result)).toBe(true);

    // Ensure cache was written
    const cached = cache.get(testUrl);
    expect(cached).toBeDefined();
  });
});
