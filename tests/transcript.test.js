const nock = require('nock');
const { fetchTimedText } = require('../src/transcript');

describe('fetchTimedText', ()=>{
  afterEach(()=> nock.cleanAll());

  test('parses simple timedtext XML into text', async ()=>{
    const videoId = 'abc123';
    const xml = `<?xml version="1.0" ?><transcript><text start="0">Hello &amp; welcome</text><text start="2">to testing</text></transcript>`;
    nock('https://video.google.com').get('/timedtext').query({ lang: 'en', v: videoId }).reply(200, xml);
    const out = await fetchTimedText(videoId, 'en');
    expect(out).toContain('Hello & welcome');
    expect(out).toContain('to testing');
  });

  test('returns null when empty body', async ()=>{
    const videoId = 'empty';
    nock('https://video.google.com').get('/timedtext').query({ lang: 'en', v: videoId }).reply(200, '');
    const out = await fetchTimedText(videoId, 'en');
    expect(out).toBeNull();
  });
});
