const { extractTopics, generateCandidates, scoreCandidates } = require('../services/transcriptToTitleService');

test('extractTopics returns top words', ()=>{
  const t = 'This is a test transcript. The quick brown fox jumps over the lazy dog. Test test test. Amazing secret revealed.';
  const topics = extractTopics(t, 5);
  expect(topics.length).toBeGreaterThan(0);
  expect(topics).toContain('test');
});

test('generateCandidates produces titles and scoring sorts them', ()=>{
  const t = 'I tried a new editing technique that increased watch time. The technique is simple and surprising.';
  const topics = extractTopics(t,4);
  const c = generateCandidates(t, topics);
  expect(c.length).toBeGreaterThan(0);
  const scored = scoreCandidates(c);
  expect(scored[0].score).toBeGreaterThanOrEqual(scored[scored.length-1].score);
});
