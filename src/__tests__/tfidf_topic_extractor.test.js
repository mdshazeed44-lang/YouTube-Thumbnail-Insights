const { extractTopics } = require('../services/tfidfTopicExtractor');

test('extracts relevant topics from a short transcript', () => {
  const transcript = `Today we explore quantum computing basics. Quantum bits, entanglement, and quantum algorithms are explained.`;
  const topics = extractTopics(transcript, { topK: 5 });
  // Expect 'quantum' to be top
  expect(topics[0]).toBe('quantum');
  expect(topics).toContain('computing');
});

test('respects provided corpus to lower common terms', () => {
  const transcript = `Quick tips for growing tomatoes: water regularly, use compost, and prune.`;
  const corpus = [
    'tomatoes growing tips and tricks',
    'vegetable gardening basics and tips',
    'how to grow tomatoes at home'
  ];
  const topics = extractTopics(transcript, { corpusDocuments: corpus, topK: 5 });
  expect(topics).toContain('tomatoes');
});
