const tokenize = (title) => title.split(/\s+/).filter(Boolean);

function analyzeTitles(titles = []) {
  if (!Array.isArray(titles)) throw new TypeError('titles must be an array');

  const stats = {
    count: titles.length,
    avgLength: 0,
    emojiPercent: 0,
    numbersPercent: 0,
    powerWords: {},
    commonWords: {},
  };

  if (titles.length === 0) return stats;

  const powerWordList = ['secret', 'best', 'why', 'how', 'improve', 'easy', 'top', 'ultimate', 'hack', 'tips'];
  let totalLength = 0;
  let emojiCount = 0;
  let numbersCount = 0;

  titles.forEach((t) => {
    const len = t.length;
    totalLength += len;

    // emoji heuristic: characters outside basic ASCII range (simple heuristic)
    const emojiMatches = t.match(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}]/gu);
    if (emojiMatches) emojiCount += emojiMatches.length;

    // numbers
    if (/[0-9]/.test(t)) numbersCount += 1;

    const tokens = tokenize(t.toLowerCase().replace(/[^a-z0-9\s]/g, ' '));
    tokens.forEach((w) => {
      stats.commonWords[w] = (stats.commonWords[w] || 0) + 1;
      if (powerWordList.includes(w)) stats.powerWords[w] = (stats.powerWords[w] || 0) + 1;
    });
  });

  stats.avgLength = +(totalLength / titles.length).toFixed(1);
  stats.emojiPercent = +((emojiCount / titles.length) * 100).toFixed(1);
  stats.numbersPercent = +((numbersCount / titles.length) * 100).toFixed(1);

  // top 10 common words
  const commonSorted = Object.entries(stats.commonWords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  const powerSorted = Object.entries(stats.powerWords)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));

  return Object.assign(stats, { commonTop: commonSorted, powerWordsList: powerSorted });
}

module.exports = { analyzeTitles };
