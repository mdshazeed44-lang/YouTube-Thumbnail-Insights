const { scoreEmotionTitle } = require('../src/services/emotionScorer');

describe('emotionScorer', () => {
  test('detects curiosity via question + tease words', () => {
    const r = scoreEmotionTitle('Why Nobody Tells You This Secret About iPhone Battery?');
    expect(r.emotions.curiosity).toBeGreaterThanOrEqual(50);
    expect(['curiosity', 'surprise', 'excitement', 'urgency', 'fear', 'joy', 'neutral']).toContain(r.dominantEmotion);
    expect(r.overallScore).toBeGreaterThan(30);
  });

  test('detects urgency/fear language', () => {
    const r = scoreEmotionTitle('STOP Doing This NOW (Dangerous Mistake)');
    expect(r.emotions.urgency).toBeGreaterThanOrEqual(50);
    expect(r.emotions.fear).toBeGreaterThanOrEqual(50);
    expect(r.sentiment).toBe('negative');
    expect(r.overallScore).toBeGreaterThan(40);
  });

  test('detects positive sentiment/joy', () => {
    const r = scoreEmotionTitle('Amazing Morning Routine That Made Me So Happy');
    expect(r.sentiment).toBe('positive');
    expect(r.emotions.joy).toBeGreaterThanOrEqual(20);
  });

  test('handles empty title defensively', () => {
    const r = scoreEmotionTitle('   ');
    expect(r.overallScore).toBeGreaterThanOrEqual(0);
    expect(r.overallScore).toBeLessThanOrEqual(100);
  });
});
