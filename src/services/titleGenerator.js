const { extractTopicsFromTranscript, generateTitles } = require('../titleGenerator');

// Lightweight adapter for routes that expect a "service" interface.
async function fromTranscript(text, opts = {}) {
  const max = Number.isFinite(opts.max) ? opts.max : 10;
  const topics = extractTopicsFromTranscript(text, 6);
  const titles = generateTitles(topics).slice(0, max);
  // Return objects with text + a simple deterministic score.
  return titles.map((t, idx) => ({ text: String(t), score: Math.max(0, 100 - idx * 5) }));
}

module.exports = { fromTranscript };
