const { analyzeThumbnailTitleCombo } = require('../src/services/thumbnailTitleCombo');

describe('thumbnail-title combo analyzer', () => {
  test('throws 400 when title missing', () => {
    try {
      analyzeThumbnailTitleCombo({});
      throw new Error('expected to throw');
    } catch (e) {
      expect(e.statusCode).toBe(400);
    }
  });

  test('returns score/breakdown/suggestions/synergy', () => {
    const res = analyzeThumbnailTitleCombo({
      title: 'I Tried Living on $1 for 24 Hours (This Was Brutal)',
      thumbnailKeywords: ['$1', '24 hours', 'empty fridge']
    });

    expect(res).toHaveProperty('score');
    expect(res.score).toBeGreaterThanOrEqual(0);
    expect(res.score).toBeLessThanOrEqual(100);

    expect(res).toHaveProperty('breakdown');
    expect(res.breakdown).toHaveProperty('clarity');
    expect(res.breakdown).toHaveProperty('curiosity');
    expect(res.breakdown).toHaveProperty('clickWorthiness');
    expect(res.breakdown).toHaveProperty('titleThumbnailSynergy');

    expect(res).toHaveProperty('suggestions');
    expect(Array.isArray(res.suggestions)).toBe(true);

    expect(res).toHaveProperty('synergy');
    expect(['aligned', 'contrasting', 'mismatched']).toContain(res.synergy);
  });

  test('flags mismatched synergy when no overlap and no contrast cues', () => {
    const res = analyzeThumbnailTitleCombo({
      title: 'How to Build a PC in 2024',
      thumbnailKeywords: ['best pizza', 'pepperoni', 'slice']
    });

    expect(res.synergy).toBe('mismatched');
  });

  test('flags contrasting when title includes contrast cues', () => {
    const res = analyzeThumbnailTitleCombo({
      title: 'This vs That: Which One Wins?',
      thumbnailKeywords: ['option a', 'option b']
    });

    expect(res.synergy).toBe('contrasting');
  });
});
