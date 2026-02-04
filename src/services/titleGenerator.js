const { extractTopicsFromTranscript, generateTitles, _getRetriever } = require('../titleGenerator');

// Lightweight adapter for routes that expect a "service" interface.
async function fromTranscript(text, opts = {}) {
  const max = Number.isFinite(opts.max) ? opts.max : 10;
  const topics = extractTopicsFromTranscript(text, 6);
  const titles = generateTitles(topics).slice(0, max);

  // Determine if retriever is available to compute retrieverScore per title
  let retriever = null;
  try {
    if (typeof _getRetriever === 'function') retriever = _getRetriever();
  } catch (e) {
    retriever = null;
  }

  // Return objects with text + a simple deterministic score and optional retrieverScore
  return titles.map((t, idx) => {
    const baseScore = Math.max(0, 100 - idx * 5);
    let retrieverScore = undefined;
    if (retriever && process.env.CREATOR_ID) {
      try {
        const r = retriever.scoreAgainstCreator(process.env.CREATOR_ID, String(t));
        retrieverScore = (r && typeof r.score === 'number') ? r.score : 0;
        // Map retrieverScore (0..1) to 0..20 bonus and apply to base score in returned object for UI clarity
      } catch (e) {
        retrieverScore = 0;
      }
    }

    return {
      text: String(t),
      score: baseScore,
      retrieverScore // may be undefined when not available
    };
  });
}

module.exports = { fromTranscript };
