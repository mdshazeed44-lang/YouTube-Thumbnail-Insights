const ts = require('../services/transcriptService');
const fetch = require('node-fetch');
jest.mock('node-fetch');

describe('transcriptService cache', ()=>{
  beforeEach(()=>{
    ts.clearCache();
    fetch.mockReset();
  });

  test('caches proxy fetch results', async ()=>{
    const videoId = 'VIDEO12345A';
    // first call: proxy returns text
    fetch.mockResolvedValueOnce({ ok: true, text: async ()=>'<p>hello world</p>' });
    const r1 = await ts.fetchTranscriptTextWithOptions(videoId, { timeout: 100 });
    expect(r1).toContain('hello world');
    // replace fetch to fail if called again
    fetch.mockImplementation(()=>{ throw new Error('should not be called'); });
    const r2 = await ts.fetchTranscriptTextWithOptions(videoId, { timeout: 100 });
    expect(r2).toBe(r1);
  });

  test('cache key varies by apiKey/oauth presence', async ()=>{
    const videoId = 'VIDEOKEY0001';
    fetch.mockResolvedValue({ ok: true, json: async ()=>({ items: [{ snippet: { language: 'en' }}] }) });
    const withKey = await ts.fetchTranscriptTextWithOptions(videoId, { apiKey: 'KEY1' });
    expect(withKey).toContain('[captions:en]');
    // now call without apiKey; since different cache key, it should call fetch again
    fetch.mockResolvedValue({ ok: true, text: async ()=>'<div>no captions</div>' });
    const withoutKey = await ts.fetchTranscriptTextWithOptions(videoId, {});
    expect(withoutKey).toContain('no captions');
  });
});
