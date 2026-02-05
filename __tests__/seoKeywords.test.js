const { generateSeoKeywords } = require('../src/services/seoKeywords');

describe('SEO keyword suggester', () => {
  test('returns primaryKeyword, suggestions, titleWithKeywords', () => {
    const out = generateSeoKeywords({
      title: '7 iPhone Settings You Need To Turn Off NOW (2024)',
      limit: 10
    });

    expect(out).toHaveProperty('primaryKeyword');
    expect(typeof out.primaryKeyword).toBe('string');
    expect(out.primaryKeyword.length).toBeGreaterThan(0);

    expect(out).toHaveProperty('suggestions');
    expect(Array.isArray(out.suggestions)).toBe(true);
    expect(out.suggestions.length).toBeGreaterThan(0);
    expect(out.suggestions.length).toBeLessThanOrEqual(10);

    for (const s of out.suggestions) {
      expect(s).toHaveProperty('keyword');
      expect(typeof s.keyword).toBe('string');
      expect(s.keyword.length).toBeGreaterThan(0);

      expect(['long-tail', 'question', 'how-to', 'related']).toContain(s.type);
      expect(['high', 'medium', 'low']).toContain(s.searchPotential);
    }

    expect(out).toHaveProperty('titleWithKeywords');
    expect(typeof out.titleWithKeywords).toBe('string');
    expect(out.titleWithKeywords.length).toBeGreaterThan(0);
  });

  test('niche influences keyword set', () => {
    const out = generateSeoKeywords({
      title: 'How I Learned Python in 30 Days',
      niche: 'data science',
      limit: 20
    });

    const haystack = JSON.stringify(out).toLowerCase();
    expect(haystack).toContain('data science');
  });

  test('throws on missing title', () => {
    expect(() => generateSeoKeywords({})).toThrow(/title/i);
  });
});
