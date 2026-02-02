const { titleSignature, detectWinningFormats } = require('../server/winningFormats');

describe('winningFormats.titleSignature', () => {
  test('normalizes numbers and years into placeholders', () => {
    expect(titleSignature('I Tried Keto for 30 Days (2024)')).toBe(
      'i tried {x} for {#} days {year}'
    );
  });

  test('keeps question marks as structure', () => {
    expect(titleSignature('Why This Works?')).toBe('why this {x} ?');
  });

  test('collapses repeated content words', () => {
    expect(titleSignature('My Amazing Incredible Secret Technique')).toBe('my {x}');
  });
});

describe('winningFormats.detectWinningFormats', () => {
  test('finds a winning format cluster with lift and outlier hit rate', () => {
    const now = new Date('2026-01-01T00:00:00Z').getTime();

    const mk = (id, title, daysAgo, views) => ({
      id,
      title,
      publishedAt: new Date(now - daysAgo * 86400000).toISOString(),
      viewCount: views
    });

    const videos = [
      // Baseline-ish videos
      mk('a', 'Random vlog day 1', 10, 1000),
      mk('b', 'Another random upload', 10, 900),
      mk('c', 'Just chatting', 10, 1100),
      mk('d', 'Update on life', 10, 950),

      // Winning format reused (high views/day)
      mk('w1', 'I Tried Cold Showers for 30 Days — Here\'s What Happened', 10, 8000),
      mk('w2', 'I Tried No Sugar for 30 Days — Here\'s What Happened', 10, 9000),
      mk('w3', 'I Tried Walking for 30 Days — Here\'s What Happened', 10, 8500)
    ];

    const out = detectWinningFormats(videos, { now, minClusterSize: 3, outlierMultiplier: 1.5, minLift: 1.2 });
    expect(out).toHaveProperty('baselineViewsPerDay');
    expect(out).toHaveProperty('winningFormats');
    expect(out.winningFormats.length).toBeGreaterThan(0);
    expect(out.winningFormats[0]).toHaveProperty('template');
    expect(out.winningFormats[0]).toHaveProperty('avgMultiplier');
  });
});
