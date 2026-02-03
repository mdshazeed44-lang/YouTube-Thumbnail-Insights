const { extractTopics, generateTitlesFromTopics } = require('../server/transcriptTopics');

test('extractTopics from string transcript', () => {
  const text = "Today we're going to talk about javascript and web development. JavaScript fundamentals are important. Web frameworks and javascript libraries. Learn javascript now.";
  const topics = extractTopics(text, 3);
  expect(topics.length).toBe(3);
  expect(topics[0].term).toBe('javascript');
  expect(typeof topics[0].score).toBe('number');
});

test('extractTopics from segments', () => {
  const segs = [
    {start:0, dur:3, text:'how to bake a cake'},
    {start:3, dur:4, text:'best cake recipe for beginners'},
    {start:7, dur:2, text:'cake tips and tricks'}
  ];
  const topics = extractTopics(segs, 2);
  expect(topics[0].term).toBe('cake');
});

test('generateTitlesFromTopics returns templates filled', () => {
  const topics = [{term:'cake', count:5}];
  const titles = generateTitlesFromTopics(topics);
  expect(titles.length).toBeGreaterThan(0);
  expect(titles[0].toLowerCase()).toContain('cake');
});
