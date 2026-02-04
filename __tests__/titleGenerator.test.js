const { generateTitles, simpleScore, fillTemplate } = require('../src/titleGenerator');

test('fills template with mainTopic and numbers', () => {
  const tpl = "How to {mainTopic} in {number} Minutes";
  const out = fillTemplate(tpl, { mainTopic: 'baking' });
  expect(out).toMatch(/baking/i);
  expect(/\d+/.test(out)).toBe(true);
});

test('generates requested number of titles and sorts by score', () => {
  const topics = { mainTopic: 'space travel', keywords: ['space','rocket'] };
  const res = generateTitles(topics, 5);
  expect(res.length).toBe(5);
  for (let i=1;i<res.length;i++) {
    expect(res[i-1].score).toBeGreaterThanOrEqual(res[i].score);
  }
});

test('simpleScore rewards presence of main topic and penalizes vagueness', () => {
  const topics = { mainTopic: 'dogs' };
  const t1 = 'The truth about dogs';
  const t2 = 'Some things';
  expect(simpleScore(t1, topics)).toBeGreaterThan(simpleScore(t2, topics));
});
