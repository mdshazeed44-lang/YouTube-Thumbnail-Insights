const { fetchChannelVideos } = require('../winningFormats/channelFetcher');
const { detectOutliers } = require('../winningFormats/outlierDetector');
const { extractPatterns } = require('../winningFormats/patternExtractor');
const { scoreFormats } = require('../winningFormats/formatScorer');

const { extractFingerprint } = require('../creator_fingerprint');
const { scanBackCatalogFromVideos } = require('../backCatalog/scanner');
const { buildExecutiveSummary } = require('./summary');

function computeQuestionPct(titles = []) {
  const arr = Array.isArray(titles) ? titles : [];
  if (!arr.length) return 0;
  const q = arr.filter((t) => /\?/.test(String(t || ''))).length;
  return +(q / arr.length * 100).toFixed(1);
}

function normalizeFingerprint(fp = {}, titles = []) {
  // Convert existing creator_fingerprint.js output into the shape used by the audit output.
  // Keep percents as numbers (0-100) for readability.
  return {
    sampleSize: fp.sample_size,
    avgLength: fp.avg_length_chars,
    avgWords: fp.avg_word_count,
    usesEmojiPct: fp.pct_with_emoji,
    usesNumbersPct: fp.pct_with_numbers,
    usesAllCapsPct: fp.pct_all_caps,
    usesQuestionsPct: computeQuestionPct(titles)
  };
}

async function runFullAudit(channelUrl, opts = {}) {
  const {
    maxVideos = 200,
    outlierMultiplier = 2,
    topWinningFormatsN = 5,

    // back-catalog defaults align with backCatalog scanner
    minAgeDays = 14,
    underperformRatio = 0.5,
    maxOpportunities = 30
  } = opts;

  const { channel, videos, warnings } = await fetchChannelVideos(channelUrl, { maxVideos });

  const titles = videos.map((v) => v.title).filter(Boolean);

  // 1) Winning formats
  const { medianViews, outliers, nonOutliers } = detectOutliers(videos, { multiplier: outlierMultiplier });
  const outliersWithPatterns = extractPatterns(outliers);
  const nonOutliersWithPatterns = extractPatterns(nonOutliers);
  const winningFormatsRaw = scoreFormats({
    outlierVideos: outliersWithPatterns,
    nonOutlierVideos: nonOutliersWithPatterns,
    topN: topWinningFormatsN
  });

  const winningFormats = winningFormatsRaw.map((f) => ({
    pattern: f.pattern,
    count: f.count,
    examples: f.examples,
    score: f.score,
    variations: f.variations
  }));

  // 2) Creator fingerprint
  const fpRaw = extractFingerprint(titles);
  const creatorFingerprint = normalizeFingerprint(fpRaw, titles);

  // 3) Back-catalog opportunities (reusing fetched videos)
  const backCatalog = await scanBackCatalogFromVideos({ channel, videos, warnings }, {
    maxVideos,
    minAgeDays,
    underperformRatio,
    maxOpportunities,
    topPatternN: Math.max(5, topWinningFormatsN),
    outlierMultiplier
  });

  const opportunities = backCatalog.opportunities || [];

  // 4) Executive summary
  const executiveSummary = buildExecutiveSummary({
    channel: { name: channel.name, videoCount: videos.length },
    winningFormats,
    creatorFingerprint,
    opportunities
  });

  return {
    channel: {
      id: channel.id,
      name: channel.name,
      videoCount: videos.length,
      medianViews
    },
    winningFormats,
    creatorFingerprint,
    opportunities,
    executiveSummary,
    warnings
  };
}

module.exports = {
  runFullAudit
};
