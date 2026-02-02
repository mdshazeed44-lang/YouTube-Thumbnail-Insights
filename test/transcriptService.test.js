const nock = require('nock');
const { fetchTranscriptFromYouTube, extractVideoId } = require('../src/transcriptService');

describe('transcriptService', () => {
  afterEach(() => nock.cleanAll());

  test('extracts video id from youtube url', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=abc123')).toBe('abc123');
    expect(extractVideoId('https://youtu.be/xyz789')).toBe('xyz789');
  });

  test('fetches transcript via timedtext xml', async () => {
    const videoId = 'vid123';
    const xml = `<?xml version="1.0" ?><transcript><text start="0" dur="2">Hello world</text><text start="2" dur="3">More text</text></transcript>`;

    nock('https://www.youtube.com')
      .get(`/api/timedtext?v=${videoId}&lang=en&fmt=xml`)
      .reply(200, xml, { 'Content-Type': 'application/xml' });

    const result = await fetchTranscriptFromYouTube(`https://www.youtube.com/watch?v=${videoId}`);
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
    expect(result[0].text).toBe('Hello world');
  });

  test('falls back to track list and selects first track', async () => {
    const videoId = 'vidlist';
    const listXml = `<?xml version="1.0" ?><transcript><track id="0" name="English" lang_code="en"/></transcript>`;
    const fetchXml = `<?xml version="1.0" ?><transcript><text start="0" dur="1">Fallback</text></transcript>`;

    nock('https://www.youtube.com')
      .get(`/api/timedtext?v=${videoId}&lang=en&fmt=xml`)
      .reply(404);

    nock('https://www.youtube.com')
      .get(`/api/timedtext?type=list&v=${videoId}`)
      .reply(200, listXml, { 'Content-Type': 'application/xml' });

    nock('https://www.youtube.com')
      .get(`/api/timedtext?v=${videoId}&lang=en&fmt=xml`)
      .reply(200, fetchXml, { 'Content-Type': 'application/xml' });

    const result = await fetchTranscriptFromYouTube(`https://www.youtube.com/watch?v=${videoId}`);
    expect(result[0].text).toBe('Fallback');
  });

  test('throws when no transcript found', async () => {
    const videoId = 'notfound';
    nock('https://www.youtube.com')
      .get(uri => uri.includes('/api/timedtext'))
      .reply(404);

    await expect(fetchTranscriptFromYouTube(`https://www.youtube.com/watch?v=${videoId}`)).rejects.toThrow('Transcript not found');
  });
});
