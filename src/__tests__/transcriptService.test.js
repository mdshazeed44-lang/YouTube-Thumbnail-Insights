const { extractVideoId, extractTopics } = require('../services/transcriptService');

describe('transcriptService utilities', () => {
  test('extractVideoId parses various YouTube URLs', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=ABCDEFGHIJK')).toBe('ABCDEFGHIJK');
    expect(extractVideoId('https://youtu.be/12345678901')).toBe('12345678901');
    expect(extractVideoId('not a url')).toBeNull();
  });

  test('extractTopics returns top words', () => {
    const text = 'This is a test. Test the extractor. The extractor should find test and extractor as frequent words. Test test extractor.';
    const topics = extractTopics(text, 3);
    expect(topics[0]).toBe('test');
    expect(topics).toContain('extractor');
  });
});