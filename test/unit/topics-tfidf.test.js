const assert = require('assert');
const { extractTopicsFromText } = require('../../server/transcriptToTitle');

// Simple unit test to ensure TF-IDF-like scoring prefers informative terms and bigrams
describe('extractTopicsFromText TF-IDF & bigrams', () => {
  it('should surface a prominent bigram and rarer informative unigram', () => {
    const text = `Machine learning is amazing. Machine learning allows models to learn patterns.\n` +
                 `We tested many models using supervised learning. This episode focuses on machine learning and deployment.\n` +
                 `Additionally we talk about transformers and attention mechanisms which are central to modern ML.`;

    const topics = extractTopicsFromText(text, 5);
    // Expect a bigram like 'machine learning' to be present and 'transformers' to surface
    assert(Array.isArray(topics));
    const joined = topics.join(' ');
    assert(joined.includes('machine learning') || topics.some(t=>t.includes('machine')),
      `expected topics to include 'machine learning' or related; got: ${topics}`);
    assert(topics.some(t => /transformers?/i.test(t) || /attention/i.test(t)),
      `expected transformers/attention to appear; got: ${topics}`);
  });
});
