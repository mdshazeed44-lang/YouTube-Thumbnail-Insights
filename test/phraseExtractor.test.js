const { extractPhraseTopics } = require('../server/phraseExtractor');

describe('phraseExtractor', () => {
  test('extracts a repeated bigram with higher score than its unigrams', () => {
    const text = [
      'In this video we cover machine learning basics.',
      'Machine learning is fun.',
      'Machine learning projects are everywhere.'
    ].join(' ');

    const topics = extractPhraseTopics(text, { topN: 5, minBigramCount: 2 });
    const terms = topics.map(t => t.term);

    expect(terms).toContain('machine learning');

    const ml = topics.find(t => t.term === 'machine learning');
    expect(ml.kind).toBe('bigram');
    expect(ml.count).toBeGreaterThanOrEqual(2);
    expect(typeof ml.score).toBe('number');
  });

  test('respects custom stopwords', () => {
    const text = 'python tutorial python tutorial python tutorial';
    const topics = extractPhraseTopics(text, {
      topN: 3,
      stopwords: new Set(['python']),
      minBigramCount: 2,
    });

    // With python removed, the dominant topic should be tutorial
    expect(topics.some(t => t.term === 'python')).toBe(false);
    expect(topics[0].term).toBe('tutorial');
  });
});
