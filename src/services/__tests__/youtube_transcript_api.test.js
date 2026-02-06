const yta = require('../../youtube_transcript_api');

describe('youtube_transcript_api shim', () => {
  test('exports function and respects YTA_TEST_STUB', async () => {
    process.env.YTA_TEST_STUB = '1';
    const res = await yta.getTranscriptForUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(res).toBeNull();
    delete process.env.YTA_TEST_STUB;
  });

  test('returns null quickly when python unavailable or times out', async () => {
    // Force skip python
    process.env.YTA_SKIP_PY = '1';
    const res = await yta.getTranscriptForUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', { timeout: 2000 });
    expect(res).toBeNull();
    delete process.env.YTA_SKIP_PY;
  });
});
