const { extractYouTubeId, extractTopicsFromText, generateTitlesFromTopics, scoreTitles } = require('../server/transcriptToTitle');

test('extractYouTubeId from youtube.com and youtu.be', () => {
  expect(extractYouTubeId('https://www.youtube.com/watch?v=abcdef12345')).toBe('abcdef12345');
  expect(extractYouTubeId('https://youtu.be/xyz987')).toBe('xyz987');
  expect(extractYouTubeId('abcdefGHIJK')).toBe('abcdefGHIJK');
});

test('topic extraction and title generation + scoring flow (mock transcript)', () => {
  const mock = 'This is a test transcript about baking chocolate cake. Chocolate cake recipe, baking tips, oven temperature, cake texture, frosting, chocolate.';
  const topics = extractTopicsFromText(mock, 5);
  expect(Array.isArray(topics)).toBe(true);
  expect(topics.length).toBeGreaterThan(0);
  const titles = generateTitlesFromTopics(topics);
  expect(titles.length).toBe(5);
  const scored = scoreTitles(titles, topics);
  expect(scored[0]).toHaveProperty('score');
  expect(scored[0].text).toEqual(expect.any(String));
});
