const { predictCtr } = require('../src/services/ctrPredictor');

describe('CTR Predictor (service)', () => {
  test('returns required fields', () => {
    const res = predictCtr({ title: 'How to Improve Your Aim in 7 Days?' });

    expect(res).toHaveProperty('predictedCtr');
    expect(res.predictedCtr).toHaveProperty('low');
    expect(res.predictedCtr).toHaveProperty('mid');
    expect(res.predictedCtr).toHaveProperty('high');

    expect(res).toHaveProperty('confidence');
    expect(typeof res.confidence).toBe('number');
    expect(res.confidence).toBeGreaterThanOrEqual(0);
    expect(res.confidence).toBeLessThanOrEqual(100);

    expect(res).toHaveProperty('factors');
    expect(res.factors).toHaveProperty('positive');
    expect(res.factors).toHaveProperty('negative');
    expect(Array.isArray(res.factors.positive)).toBe(true);
    expect(Array.isArray(res.factors.negative)).toBe(true);

    expect(res).toHaveProperty('suggestions');
    expect(Array.isArray(res.suggestions)).toBe(true);
  });

  test('throws on missing/empty title', () => {
    expect(() => predictCtr({ title: '' })).toThrow();
    expect(() => predictCtr({})).toThrow();
    expect(() => predictCtr(null)).toThrow();
  });

  test('applies niche baseline (gaming higher than finance)', () => {
    const gaming = predictCtr({ title: 'Regular video title', niche: 'gaming' });
    const finance = predictCtr({ title: 'Regular video title', niche: 'finance' });

    expect(gaming.predictedCtr.mid).toBeGreaterThan(finance.predictedCtr.mid);
  });

  test('thumbnailScore influences CTR', () => {
    const lowThumb = predictCtr({ title: 'Regular video title', thumbnailScore: 2 });
    const highThumb = predictCtr({ title: 'Regular video title', thumbnailScore: 9 });

    expect(highThumb.predictedCtr.mid).toBeGreaterThan(lowThumb.predictedCtr.mid);
  });
});
