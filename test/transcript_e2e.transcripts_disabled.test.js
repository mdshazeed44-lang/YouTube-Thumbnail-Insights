const path = require('path');

describe('E2E: fetchTranscriptForUrl with youtube-transcript-api disabled', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('falls back to fetchTranscriptFromYouTube and populates cache', async () => {
    // Arrange: mock youtube-transcript-api to throw when required
    jest.doMock('youtube-transcript-api', () => {
      // Simulate module that throws on use
      return {
        get_transcript: () => { throw new Error('TranscriptsDisabled'); }
      };
    }, { virtual: true });

    // Mock transcriptService.fetchTranscriptFromYouTube to return predictable transcript
    const fakeTranscript = [{ start: 0, dur: 5, text: 'Fallback transcript line' }];
    jest.doMock('../src/transcriptService', () => ({
      fetchTranscriptFromYouTube: async (url) => fakeTranscript,
      extractVideoId: (url) => {
        const m = url.match(/v=([A-Za-z0-9_-]{11})/);
        return m ? m[1] : null;
      }
    }));

    // Import after mocks
    const { fetchTranscriptForUrl } = require('../src/transcript_fetcher');
    const cache = require('../src/transcriptCache');

    const url = 'https://www.youtube.com/watch?v=ABCDEFGHIJK';

    // Ensure cache empty initially
    expect(cache.get('ABCDEFGHIJK')).toBeUndefined();

    // Act
    const tr = await fetchTranscriptForUrl(url);

    // Assert
    expect(tr).toEqual(fakeTranscript);

    // Cache should have been written
    const cached = cache.get('ABCDEFGHIJK');
    expect(cached).toBeDefined();
    expect(cached[0].text).toBe('Fallback transcript line');
  });
});
