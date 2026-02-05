/* eslint-env jest */
const transcriptService = require('../../services/transcriptService');

// This is an end-to-end smoke test that actually calls YouTube captions API.
// It only runs when process.env.YOUTUBE_API_KEY is set and process.env.YTA_E2E=1 to avoid accidental quota use.

const YT_KEY = process.env.YOUTUBE_API_KEY;
const RUN_E2E = process.env.YTA_E2E === '1' && !!YT_KEY;

describe('transcriptService (e2e smoke)', () => {
  if (!RUN_E2E) {
    test.skip('e2e disabled - set YTA_E2E=1 and YOUTUBE_API_KEY to run', () => {});
    return;
  }

  jest.setTimeout(30000);

  test('fetches captions for a public/unlisted video id (smoke)', async () => {
    // Provide a video ID via env to avoid checking in secrets
    const VIDEO_ID = process.env.YTA_E2E_VIDEO_ID;
    if (!VIDEO_ID) {
      throw new Error('Set YTA_E2E_VIDEO_ID env to the video id you want to test');
    }

    const opts = { apiKey: YT_KEY };
    const result = await transcriptService.fetchCaptionsForVideo(VIDEO_ID, opts);

    expect(result).toBeTruthy();
    expect(typeof result.text).toBe('string');
    // Should be at least some content
    expect(result.text.length).toBeGreaterThan(20);
    // Ensure source metadata present
    expect(result.source).toMatch(/(youtube|proxy)/i);
  });
});
