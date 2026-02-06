const { fetchChannelVideos } = require('./channelFetcher');
const { detectOutliers } = require('./outlierDetector');
const { extractPatterns } = require('./patternExtractor');

function mean(values) {
  const arr = (values || []).map((v) => Number(v)).filter((v) => Number.isFinite(v));
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function groupFormatsFromOutliers(outlierVideos, { baselineAvgViews = 0 } = {}) {
  const groups = new Map();

  for (const v of outlierVideos || []) {
    const template = v.pattern || '[X]';
    if (!groups.has(template)) groups.set(template, []);
    groups.get(template).push(v);
  }

  const formats = [];
  for (const [template, vids] of groups.entries()) {
    const avgViews = mean(vids.map((x) => x.views));
    const score = (vids.length || 0) * (baselineAvgViews > 0 ? (avgViews / baselineAvgViews) : 0);

    formats.push({
      template,
      count: vids.length,
      avgViews,
      score,
      examples: [...vids]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5)
        .map((x) => x.title)
    });
  }

  formats.sort((a, b) => (b.score - a.score) || (b.count - a.count) || (b.avgViews - a.avgViews));

  return formats;
}

// Main detector used by POST /api/winning-formats
// Outliers: views >= (avg views * outlierMultiplier) where outlierMultiplier defaults to 3.
async function detectWinningFormatsFromChannel(channelUrlOrId, opts = {}) {
  const {
    maxVideos = 200,
    outlierMultiplier = 3,
    minOutliers = 3
  } = opts;

  const { channel, videos, warnings } = await fetchChannelVideos(channelUrlOrId, { maxVideos });

  const avgViews = mean(videos.map((v) => v.views));

  const { outliers, thresholdViews } = detectOutliers(videos, {
    multiplier: outlierMultiplier,
    baseline: 'mean'
  });

  const outliersWithPatterns = extractPatterns(outliers);

  const formats = groupFormatsFromOutliers(outliersWithPatterns, { baselineAvgViews: avgViews });

  const insights = [];
  insights.push(`Outliers: ${outliersWithPatterns.length}/${videos.length} videos at ≥ ${outlierMultiplier}× avg views (${Math.round(thresholdViews).toLocaleString()}+ views)`);
  if (formats[0]) insights.push(`Top winning format: ${formats[0].template} (used ${formats[0].count}× in outliers)`);
  if (outliersWithPatterns.length < minOutliers) insights.push('Not enough outliers to confidently detect repeated formats — try increasing maxVideos.');

  return {
    channel: {
      id: channel.id,
      name: channel.name,
      videoCount: videos.length,
      avgViews: Math.round(avgViews)
    },
    outlierThresholdViews: Math.round(thresholdViews),
    formats: formats.map((f) => ({
      template: f.template,
      count: f.count,
      avgViews: Math.round(f.avgViews),
      examples: f.examples
    })),
    insights,
    warnings
  };
}

module.exports = {
  detectWinningFormatsFromChannel,
  groupFormatsFromOutliers
};
