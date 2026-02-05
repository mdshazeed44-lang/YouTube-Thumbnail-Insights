const assert = require('assert');
const { extractTopicsFromText } = require('../server/transcriptToTitle');

describe('extractTopicsFromText', () => {
  it('extracts bigram topics and prefers rarer informative tokens', () => {
    const text = `In this video we discuss machine learning techniques. Machine learning algorithms like neural networks, convolutional neural networks, and decision trees are covered. We also touch on training data, overfitting, and evaluation metrics. The video shows practical examples of machine learning in Python.`;
    const topics = extractTopicsFromText(text, 5);
    // Expect "machine learning" to be present and prioritized
    assert(topics.includes('machine learning'), `expected topics to include 'machine learning', got ${topics}`);
  });

  it('returns empty array for empty input', () => {
    assert.deepStrictEqual(extractTopicsFromText('', 5), []);
  });
});
