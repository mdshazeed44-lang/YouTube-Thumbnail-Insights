const { fetchTranscriptFromYouTube } = require('../../src/transcriptService');
const fs = require('fs');
const path = require('path');

describe('transcriptService caching + stub fixture', () => {
  const videoId = 'VIDEO_ID_YTA_TEST_STUB';
  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const cachePath = path.join(__dirname, '..', '..', 'data', 'cache', 'transcripts', `${videoId}.json`);

  beforeAll(() => {
    process.env.YTA_TEST_STUB = '1';
    // ensure fixture exists
    const fixture = path.join(__dirname, '..', '..', 'test-fixtures', 'yta_test_stub', 'transcript.json');
    if (!fs.existsSync(fixture)) throw new Error('Test fixture missing: ' + fixture);
    // remove cache if present
    try { if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath); } catch (e) {}
  });

  afterAll(() => {
    delete process.env.YTA_TEST_STUB;
    try { if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath); } catch (e) {}
  });

  test('loads fixture and writes cache', async () => {
    const transcripts = await fetchTranscriptFromYouTube(videoUrl);
    expect(Array.isArray(transcripts)).toBe(true);
    // cache file should now exist
    expect(fs.existsSync(cachePath)).toBe(true);
    const raw = fs.readFileSync(cachePath, 'utf8');
    const cached = JSON.parse(raw);
    expect(Array.isArray(cached)).toBe(true);
    expect(cached.length).toBeGreaterThan(0);
  });

  test('reads from cache on subsequent calls', async () => {
    // modify cache to mark it as from-cache
    const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    cached.__from_cache_test = true;
    fs.writeFileSync(cachePath, JSON.stringify(cached), 'utf8');

    const transcripts = await fetchTranscriptFromYouTube(videoUrl);
    expect(transcripts.__from_cache_test).toBe(true);
  });
});
