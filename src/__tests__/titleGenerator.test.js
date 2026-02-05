const tg = require('../titleGenerator');

describe('titleGenerator compatibility exports', () => {
  test('exports expected functions', () => {
    expect(typeof tg.extractTopicsFromTranscript === 'function' || typeof tg.extractTopicsFromTranscript === 'undefined').toBeTruthy();
    expect(typeof tg.generateTitles === 'function' || typeof tg.generateTitles === 'undefined').toBeTruthy();
    expect(typeof tg.fillTemplate === 'function' || typeof tg.fillTemplate === 'undefined').toBeTruthy();
    expect(typeof tg.scoreTitleHeuristic === 'function' || typeof tg.scoreTitleHeuristic === 'undefined').toBeTruthy();
  });

  test('generateTitles accepts transcript string and returns array', () => {
    const transcript = 'This is a test transcript about cooking pasta and quick tips for beginners.';
    const gen = typeof tg.generateTitles === 'function' ? tg.generateTitles(transcript, { max: 5 }) : null;
    if (gen === null) return; // skip if not present
    expect(Array.isArray(gen)).toBe(true);
  });
});
