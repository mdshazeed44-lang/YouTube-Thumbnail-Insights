const { generateTitlesFromExtractedTopics, scoreTitleHeuristic } = require('../src/titleGenerator');

describe('titleGenerator.generateTitlesFromExtractedTopics', () => {
  test('generates 5-10 scored title variations from sample topics', () => {
    const topics = {
      mainTopic: 'cold plunge',
      subtopics: ['breathing technique', 'recovery', 'sleep quality'],
      entities: ['Wim Hof', 'YouTube'],
      keywords: ['cold', 'plunge', 'recovery', 'sleep', 'breathing']
    };

    const result = generateTitlesFromExtractedTopics(topics);
    expect(result).toBeTruthy();
    expect(Array.isArray(result.titles)).toBe(true);
    expect(result.titles.length).toBeGreaterThanOrEqual(5);
    expect(result.titles.length).toBeLessThanOrEqual(10);

    for (const t of result.titles) {
      expect(typeof t.title).toBe('string');
      expect(t.title.length).toBeGreaterThan(0);
      expect(typeof t.score).toBe('number');
      expect(t.score).toBeGreaterThanOrEqual(0);
      expect(t.score).toBeLessThanOrEqual(100);
      expect(typeof t.pattern).toBe('string');
      expect(typeof t.reasoning).toBe('string');
    }
  });

  test('produces pattern variety (not all the same pattern)', () => {
    const topics = {
      mainTopic: 'budget meal prep',
      subtopics: ['grocery list', 'high protein', 'batch cooking'],
      entities: ['Costco'],
      keywords: ['budget', 'meal', 'prep', 'protein', 'grocery']
    };

    const { titles } = generateTitlesFromExtractedTopics(topics);
    const patterns = new Set(titles.map((t) => t.pattern));

    // We expect at least 4 distinct patterns among the defaults.
    expect(patterns.size).toBeGreaterThanOrEqual(4);
  });

  test('score heuristic rewards specificity/hooks (numbers + power words)', () => {
    const topics = {
      mainTopic: 'morning routine',
      subtopics: ['habits', 'focus'],
      entities: ['Andrew Huberman'],
      keywords: ['morning', 'routine', 'focus', 'habits']
    };

    const plain = scoreTitleHeuristic('How to Morning Routine', topics).score;
    const hooked = scoreTitleHeuristic('7 Secret Morning Routine Tips That Will Save You Hours', topics).score;

    expect(hooked).toBeGreaterThan(plain);
  });
});
