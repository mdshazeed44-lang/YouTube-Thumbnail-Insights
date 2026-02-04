const { parseTimedtextXml, extractVideoId } = require('../transcriptService');

const sampleXmlSingle = `<?xml version="1.0" encoding="utf-8" ?><transcript><text start="0" dur="3">Hello world</text></transcript>`;
const sampleXmlMulti = `<?xml version="1.0" encoding="utf-8" ?><transcript><text start="0" dur="3">First line</text><text start="3" dur="2">Second line</text></transcript>`;
const sampleWebVtt = `WEBVTT\n\n00:00.000 --> 00:03.000\nHello WebVTT\n\n00:03.000 --> 00:05.000\nAnother cue`;

describe('transcript parsing', () => {
  test('parse single XML text node', async () => {
    const res = await parseTimedtextXml(sampleXmlSingle);
    expect(Array.isArray(res)).toBe(true);
    expect(res.length).toBe(1);
    expect(res[0].text).toBe('Hello world');
    expect(res[0].start).toBe(0);
    expect(res[0].dur).toBe(3);
  });

  test('parse multiple XML text nodes', async () => {
    const res = await parseTimedtextXml(sampleXmlMulti);
    expect(res.length).toBe(2);
    expect(res[0].text).toBe('First line');
    expect(res[1].text).toBe('Second line');
  });

  test('parse simple WEBVTT', async () => {
    const res = await parseTimedtextXml(sampleWebVtt);
    expect(Array.isArray(res)).toBe(true);
    expect(res.length).toBeGreaterThanOrEqual(2);
    expect(res[0].text).toContain('Hello WebVTT');
  });

  test('extractVideoId supports youtu.be and youtube.com', () => {
    expect(extractVideoId('https://youtu.be/abc123')).toBe('abc123');
    expect(extractVideoId('https://www.youtube.com/watch?v=xyz789')).toBe('xyz789');
    expect(extractVideoId('not a url')).toBeNull();
  });
});