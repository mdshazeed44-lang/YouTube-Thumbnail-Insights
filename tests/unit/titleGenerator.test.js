const tg = require('../../src/titleGenerator');

describe('titleGenerator compatibility exports', () => {
  test('exports expected functions', () => {
    expect(typeof tg.extractTopicsFromTranscript).toBe('function');
    expect(typeof tg.generateTitles).toBe('function');
    expect(typeof tg.fillTemplate).toBe('function');
    expect(typeof tg.scoreTitleHeuristic).toBe('function');
    expect(typeof tg._getRetriever).toBe('function');
    expect(typeof tg._setRetriever).toBe('function');
  });

  test('generateTitles accepts transcript string and returns array of strings', () => {
    const titles = tg.generateTitles('this is a test transcript about cats and coding');
    expect(Array.isArray(titles)).toBe(true);
    expect(titles.length).toBeGreaterThan(0);
    expect(typeof titles[0]).toBe('string');
  });

  test('fillTemplate replaces vars', () => {
    const out = tg.fillTemplate('Hello {name}', { name: 'World' });
    expect(out).toBe('Hello World');
  });

  test('scoreTitleHeuristic returns number between 0 and 100', () => {
    const score = tg.scoreTitleHeuristic('Amazing Cats: Secrets Revealed', { keywords: ['cats'] });
    expect(typeof score).toBe('number');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
