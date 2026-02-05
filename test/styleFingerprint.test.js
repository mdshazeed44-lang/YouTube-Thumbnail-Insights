const { extractFingerprint } = require('../src/services/styleFingerprint');

describe('extractFingerprint (styleFingerprint)', () => {
  test('returns empty fingerprint for empty input', () => {
    const fp = extractFingerprint([]);
    expect(fp).toBeTruthy();
    expect(fp.sampleSize).toBe(0);
    expect(fp.avgLength).toBe(0);
    expect(fp.patternFrequencies).toBeTruthy();
  });

  test('computes length + pattern frequencies', () => {
    const titles = [
      'How to Fix Your Sleep in 7 Days (Science-Backed)',
      '7 Sleep Mistakes You MUST Stop Now!',
      'Is Melatonin Bad for You?',
      'The Hidden Secret Behind Better Sleep ✅'
    ];

    const fp = extractFingerprint(titles);

    expect(fp.sampleSize).toBe(4);
    expect(fp.avgLength).toBeGreaterThan(10);
    expect(fp.lengthRange.min).toBeGreaterThan(0);
    expect(fp.lengthRange.max).toBeGreaterThan(fp.lengthRange.min);

    // Patterns
    expect(fp.patternFrequencies.howTo).toBeGreaterThan(0);
    expect(fp.patternFrequencies.numbers).toBeGreaterThan(0);
    expect(fp.patternFrequencies.questions).toBeGreaterThan(0);
    expect(fp.patternFrequencies.brackets).toBeGreaterThan(0);
    expect(fp.patternFrequencies.urgency).toBeGreaterThan(0);
    expect(fp.patternFrequencies.secrets).toBeGreaterThan(0);

    // Openers
    expect(Array.isArray(fp.commonOpeningWords)).toBe(true);

    // Tone indicators
    expect(fp.toneIndicators).toHaveProperty('formalScore');
    expect(fp.toneIndicators).toHaveProperty('casualScore');
    expect(fp.toneIndicators).toHaveProperty('energyLevel');
    expect(fp.toneIndicators).toHaveProperty('emotionalValence');
  });

  test('common phrases include repeated bigrams/trigrams', () => {
    const titles = [
      'Here is what happened when I tried X',
      'Here is what happened when I tried Y',
      'Here is what happened when I tried Z'
    ];
    const fp = extractFingerprint(titles);

    const bigrams = fp.commonPhrases.bigrams.map(x => x.phrase);
    const trigrams = fp.commonPhrases.trigrams.map(x => x.phrase);

    expect(bigrams.some(p => p.includes('here is'))).toBe(true);
    expect(trigrams.some(p => p.includes('here is what'))).toBe(true);
  });
});
