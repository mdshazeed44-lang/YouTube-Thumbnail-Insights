const { extractTopics, generateTitlesFromTopics } = require('../server/transcriptToTitle');

test('extractTopics returns top tokens and bigrams', () => {
  const text = 'This is a test about electric cars and battery technology. Electric cars are evolving. Battery technology improves range.';
  const topics = extractTopics(text, 5);
  expect(Array.isArray(topics)).toBe(true);
  expect(topics.length).toBeGreaterThan(0);
  // Should prefer multi-word like 'battery technology' or 'electric cars'
  const joined = topics.join(' ');
  expect(joined).toMatch(/electric|battery/);
});

test('generateTitlesFromTopics produces scored titles containing topics', () => {
  const topics = ['electric cars', 'battery technology', 'range'];
  const titles = generateTitlesFromTopics(topics);
  expect(Array.isArray(titles)).toBe(true);
  expect(titles.length).toBeGreaterThan(0);
  for (const t of titles) {
    expect(t).toHaveProperty('text');
    expect(t).toHaveProperty('score');
    expect(typeof t.score).toBe('number');
  }
  // At least one title should include a topic word
  const anyHasTopic = titles.some(t => /electric|battery|range/i.test(t.text));
  expect(anyHasTopic).toBe(true);
});
