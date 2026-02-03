const { extractFingerprint } = require('../src/creator_fingerprint');

describe('extractFingerprint', () => {
  test('returns zeros for empty input', () => {
    const r = extractFingerprint([]);
    expect(r.sample_size).toBe(0);
    expect(r.avg_length_chars).toBe(0);
  });

  test('computes basic metrics', () => {
    const titles = [
      'I tried 100 diets and this worked 😱',
      'TOP 10 Camera Hacks',
      'how to bake sourdough at home',
      'Review: The Best Phone in 2025',
    ];
    const r = extractFingerprint(titles);
    expect(r.sample_size).toBe(4);
    expect(r.avg_word_count).toBeGreaterThan(0);
    expect(r.pct_with_emoji).toBeGreaterThan(0);
    // TOP 10 Camera Hacks has numbers and is caps
    expect(r.pct_with_numbers).toBeGreaterThan(0);
    expect(r.pct_all_caps).toBeGreaterThan(0);
  });

  test('throws on invalid input', () => {
    expect(() => extractFingerprint(null)).toThrow();
  });
});
