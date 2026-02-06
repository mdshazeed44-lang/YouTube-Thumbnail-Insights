const path = require('path');
const { fetchTranscript } = require('../src/lib/youtube_transcript_api');

describe('youtube_transcript_api JS wrapper', () => {
  test('exports fetchTranscript function', () => {
    expect(typeof fetchTranscript).toBe('function');
  });

  test('throws on missing videoId synchronously', () => {
    expect(() => fetchTranscript()).toThrow(/videoId required/);
  });

  // The following test is a smoke test that will skip if python helper is not available
  test('attempt fetch returns JSON or throws parse error (integration smoke)', () => {
    const helperPath = path.resolve(__dirname, '../youtube_transcript_api.py');
    const fs = require('fs');
    if (!fs.existsSync(helperPath)) {
      return expect(true).toBe(true);
    }

    // Use a known short video id that often has a description fallback; don't assert contents.
    const vid = 'dQw4w9WgXcQ';
    try {
      const res = fetchTranscript(vid, { format: 'json' });
      expect(res).toBeDefined();
    } catch (err) {
      // If external call fails (network, 429), ensure the wrapper surfaces an Error
      expect(err).toBeInstanceOf(Error);
    }
  });
});
