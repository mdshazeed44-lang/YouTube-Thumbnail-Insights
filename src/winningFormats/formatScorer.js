const { suggestVariations } = require('./patternExtractor');

function clamp01(x) {
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

function scoreFormats({ outlierVideos, nonOutlierVideos, topN = 5, minPatternCount = 2 } = {}) {
  const outliers = Array.isArray(outlierVideos) ? outlierVideos : [];
  const nonOutliers = Array.isArray(nonOutlierVideos) ? nonOutlierVideos : [];

  const total = outliers.length + nonOutliers.length;
  const baseOutlierRate = total > 0 ? outliers.length / total : 0;

  const bucket = new Map();
  function add(v, isOutlier) {
    const pattern = v && v.pattern ? String(v.pattern) : '';
    if (!pattern) return;
    if (!bucket.has(pattern)) {
      bucket.set(pattern, { pattern, outlierCount: 0, nonOutlierCount: 0, outlierExamples: [], examples: [] });
    }
    const b = bucket.get(pattern);
    if (isOutlier) {
      b.outlierCount += 1;
      if (b.outlierExamples.length < 6) b.outlierExamples.push(v.title);
    } else {
      b.nonOutlierCount += 1;
    }
    if (b.examples.length < 6) b.examples.push(v.title);
  }

  outliers.forEach((v) => add(v, true));
  nonOutliers.forEach((v) => add(v, false));

  const scored = [];
  for (const b of bucket.values()) {
    const count = b.outlierCount + b.nonOutlierCount;
    if (count < minPatternCount) continue;

    const outlierRateInPattern = count > 0 ? b.outlierCount / count : 0;

    // Lift vs baseline, scaled by evidence.
    const lift = baseOutlierRate > 0 ? outlierRateInPattern / baseOutlierRate : outlierRateInPattern;

    // A simple, bounded score:
    //   - positive if pattern has higher outlier rate than baseline
    //   - increases with more outlier examples
    //   - penalize patterns common in non-outliers
    const evidence = Math.log(1 + b.outlierCount);
    const penalty = Math.log(1 + b.nonOutlierCount);
    const raw = (lift - 1) * evidence - 0.4 * penalty;

    // map to 0..1
    const score = clamp01(sigmoid(raw));

    scored.push({
      pattern: b.pattern,
      count: b.outlierCount,
      examples: b.outlierExamples.length ? b.outlierExamples : b.examples,
      score,
      debug: {
        totalInPattern: count,
        outlierRateInPattern: Math.round(outlierRateInPattern * 1000) / 1000,
        baseOutlierRate: Math.round(baseOutlierRate * 1000) / 1000,
        lift: Math.round(lift * 100) / 100
      },
      variations: suggestVariations(b.pattern)
    });
  }

  scored.sort((a, b) => (b.score - a.score) || (b.count - a.count));

  // De-dupe very similar patterns (basic heuristic: case-insensitive exact match)
  const seen = new Set();
  const top = [];
  for (const f of scored) {
    const key = f.pattern.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    top.push(f);
    if (top.length >= topN) break;
  }

  return top;
}

module.exports = {
  scoreFormats
};
