const { fetchChannelVideos } = require('./channelFetcher');
const { detectOutliers } = require('./outlierDetector');
const { extractPatterns } = require('./patternExtractor');
const { scoreFormats } = require('./formatScorer');

async function detectWinningFormatsFromChannel(channelUrl, opts = {}) {
  const {
    maxVideos = 200,
    outlierMultiplier = 2,
    topN = 5
  } = opts;

  const { channel, videos, warnings } = await fetchChannelVideos(channelUrl, { maxVideos });

  const { medianViews, outliers, nonOutliers } = detectOutliers(videos, { multiplier: outlierMultiplier });

  const outliersWithPatterns = extractPatterns(outliers);
  const nonOutliersWithPatterns = extractPatterns(nonOutliers);

  const winningFormats = scoreFormats({ outlierVideos: outliersWithPatterns, nonOutlierVideos: nonOutliersWithPatterns, topN });

  return {
    channel: {
      name: channel.name,
      videoCount: videos.length,
      medianViews
    },
    outliers: outliersWithPatterns.map((v) => ({ title: v.title, views: v.views, ratio: v.ratio })),
    winningFormats: winningFormats.map((f) => ({
      pattern: f.pattern,
      count: f.count,
      examples: f.examples,
      score: f.score,
      variations: f.variations
    })),
    warnings
  };
}

module.exports = {
  detectWinningFormatsFromChannel
};
