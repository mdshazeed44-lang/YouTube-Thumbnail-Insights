const { getRetitleSuggestions, parseVideoAgeToMonths, normalizeTopic } = require('../src/services/retitleSuggester');

describe('Re-title suggester (service)', () => {
  test('parses videoAge into months', () => {
    expect(parseVideoAgeToMonths('2y')).toBeCloseTo(24, 5);
    expect(parseVideoAgeToMonths('18 months')).toBeCloseTo(18, 5);
    expect(parseVideoAgeToMonths('8w')).toBeCloseTo(8 / 4.345, 4);
    expect(parseVideoAgeToMonths('90d')).toBeCloseTo(90 / 30.437, 4);
  });

  test('normalizes topic by removing year/episode markers', () => {
    expect(normalizeTopic('7 iPhone Settings You Need To Turn Off NOW (2024)')).toMatch(/iPhone Settings/i);
    expect(normalizeTopic('My Vlog Episode 12: Learning Guitar (2021)')).not.toMatch(/2021|Episode 12/i);
  });

  test('returns analysis and 3-5 suggestions with expectedImprovement', () => {
    const res = getRetitleSuggestions({
      title: 'How to Fix iPhone Battery Drain FAST (2021) - Episode 3',
      videoAge: '3y',
      currentViews: 1200,
      niche: 'tech'
    });

    expect(res).toHaveProperty('analysis');
    expect(res.analysis).toHaveProperty('issues');
    expect(res.analysis).toHaveProperty('strengths');
    expect(Array.isArray(res.analysis.issues)).toBe(true);
    expect(Array.isArray(res.analysis.strengths)).toBe(true);

    expect(res).toHaveProperty('suggestions');
    expect(Array.isArray(res.suggestions)).toBe(true);
    expect(res.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(res.suggestions.length).toBeLessThanOrEqual(5);

    for (const s of res.suggestions) {
      expect(s).toHaveProperty('newTitle');
      expect(typeof s.newTitle).toBe('string');
      expect(s.newTitle.length).toBeGreaterThan(0);

      expect(s).toHaveProperty('reasoning');
      expect(typeof s.reasoning).toBe('string');

      expect(s).toHaveProperty('expectedImprovement');
      expect(['minor', 'moderate', 'significant']).toContain(s.expectedImprovement);
    }
  });

  test('throws on missing title', () => {
    expect(() => getRetitleSuggestions({})).toThrow();
    expect(() => getRetitleSuggestions({ title: '' })).toThrow();
  });
});
