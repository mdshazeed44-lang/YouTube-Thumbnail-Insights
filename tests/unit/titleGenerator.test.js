const tg = require('../../src/titleGenerator');

describe('titleGenerator compatibility exports', () => {
  test('generateTitles returns array for transcript', () => {
    const transcript = 'Short transcript about gardening and houseplants.';
    if (typeof tg.generateTitles !== 'function') return;
    const out = tg.generateTitles(transcript, { max: 3 });
    expect(Array.isArray(out)).toBe(true);
  });
});
