const { computeFingerprint, _private } = require('../creatorFingerprint');

describe('creatorFingerprint service', () => {
  test('computes average length + format rates', () => {
    const titles = [
      'How to Improve Your Morning Routine',
      '7 Morning Routine Tips That Actually Work',
      'Why Your Morning Routine Fails?'
    ];

    const fp = computeFingerprint(titles);
    expect(fp.count).toBe(3);
    expect(fp.avgTitleLength).toBeGreaterThan(10);

    // formats
    expect(fp.formats.howToRate).toBeGreaterThan(0);
    expect(fp.formats.listicleRate).toBeGreaterThan(0);
    expect(fp.formats.questionRate).toBeGreaterThan(0);
  });

  test('extracts common n-grams (bigrams)', () => {
    const titles = [
      'Morning Routine for Productivity',
      'My Morning Routine: 5 Tips',
      'The Morning Routine That Changed Everything'
    ];

    const fp = computeFingerprint(titles);
    const bigrams = fp.commonNgrams.bigrams.map(x => x.key);
    expect(bigrams).toContain('morning routine');
  });

  test('format detectors: listicle + question', () => {
    expect(_private.isListicle('10 Ways to Save Money')).toBe(true);
    expect(_private.isQuestion('Is This Worth It?')).toBe(true);
  });
});
