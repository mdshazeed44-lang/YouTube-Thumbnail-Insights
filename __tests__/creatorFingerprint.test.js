const { analyzeTitles } = require('../src/creator/fingerprint');

describe('creator fingerprint analyzer', () => {
  test('returns zeros for empty list', () => {
    const res = analyzeTitles([]);
    expect(res.count).toBe(0);
    expect(res.avgLength).toBe(0);
    expect(res.commonTop.length).toBe(0);
  });

  test('analyzes simple titles', () => {
    const titles = [
      '10 Easy Tips for Better Sleep 😴',
      'How to Improve Your Sleep: Top Hacks',
      'The Best Sleep Routine',
      'Why You Wake Up Tired',
    ];

    const res = analyzeTitles(titles);
    expect(res.count).toBe(4);
    expect(res.avgLength).toBeGreaterThan(10);
    expect(res.numbersPercent).toBeGreaterThan(0);
    // contains power words like 'best' and 'how'
    const pw = res.powerWordsList.map((p) => p.word);
    expect(pw).toContain('how');
    expect(pw).toContain('best');
  });
});
