const { extractPattern } = require('../src/winningFormats/patternExtractor');

describe('Winning Formats: pattern extraction', () => {
  test('keeps structural words and replaces content with placeholders', () => {
    const p = extractPattern("How I Built a $1000 Side Hustle in 30 Days?");
    // Structural prefix should survive
    expect(p.toLowerCase().startsWith('how i')).toBe(true);
    // Should contain Money + Duration placeholders
    expect(p).toMatch(/\[Money\]/);
    expect(p).toMatch(/\[Duration\]/);
  });

  test('captures listicle-ish structure', () => {
    const p = extractPattern('10 Things That Changed My Life');
    expect(p).toMatch(/\[Number\]/);
    expect(p.toLowerCase()).toContain('things');
    expect(p.toLowerCase()).toContain('that');
  });
});
