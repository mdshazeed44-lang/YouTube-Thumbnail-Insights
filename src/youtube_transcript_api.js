// JS shim for tests and runtime to satisfy require('../../youtube_transcript_api')
// This file provides a simple async interface used by transcriptToTitles and tests.

async function getTranscriptForUrl(urlOrId, options = {}) {
  // Lightweight parse: if YTA_TEST_STUB=1 tests will stub behavior; otherwise return null
  if (process.env.YTA_TEST_STUB === '1') {
    return null;
  }
  // In production, prefer the existing python helper if present. Attempt to spawn it could be done later.
  return null;
}

module.exports = { getTranscriptForUrl };
