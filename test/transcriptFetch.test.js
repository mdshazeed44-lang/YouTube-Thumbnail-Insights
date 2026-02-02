const nock = require('nock');
const { fetchTranscriptFromVideoId } = require('../server/transcriptFetcher');

describe('transcriptFetcher', () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test('parses JSON3 timedtext response', async () => {
    const videoId = 'abc123';
    const json3 = { events: [ { t: 0, d: 2000, se: [{ utf8: 'Hello world' }] }, { t: 2, d: 1500, se: [{ utf8: 'More text' }] } ] };
    nock('https://www.youtube.com')
      .get(/api\/timedtext/) 
      .reply(200, JSON.stringify(json3));

    const segs = await fetchTranscriptFromVideoId(videoId, 'en');
    expect(Array.isArray(segs)).toBe(true);
    expect(segs.length).toBe(2);
    expect(segs[0].text).toContain('Hello world');
  });

  test('falls back to timedtext list and xml', async () => {
    const videoId = 'xyz789';
    // initial timedtext returns 404
    nock('https://www.youtube.com')
      .get(/api\/timedtext\?lang=/)
      .reply(404, 'Not found');

    // list endpoint returns XML with track
    const listXml = '<transcript><track id="0" name="English" lang_code="en" lang_original="English"/></transcript>';
    nock('https://www.youtube.com')
      .get(uri => uri.includes('type=list'))
      .reply(200, listXml);

    const ttXml = '<transcript><text start="0" dur="2">Hello XML</text><text start="2" dur="3">World</text></transcript>';
    nock('https://www.youtube.com')
      .get(uri => uri.includes('api/timedtext') && uri.includes('lang='))
      .reply(200, ttXml);

    const segs = await fetchTranscriptFromVideoId(videoId, 'en');
    expect(segs.length).toBe(2);
    expect(segs[0].text).toContain('Hello XML');
  });
});
