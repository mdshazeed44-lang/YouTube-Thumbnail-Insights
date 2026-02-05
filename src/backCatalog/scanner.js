const { fetchChannelVideos } = require('../winningFormats/channelFetcher');
const { detectOutliers } = require('../winningFormats/outlierDetector');
const { extractPatterns } = require('../winningFormats/patternExtractor');
const { scoreFormats } = require('../winningFormats/formatScorer');

const { analyzeTitleWeakness } = require('./weaknessDetector');
const { generateTitleAlternatives } = require('./upgradeSuggester');

function median(nums) {
  const a = (Array.isArray(nums) ? nums : []).filter((n) => Number.isFinite(n)).sort((x, y) => x - y);
  if (!a.length) return 0;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

function daysSince(isoDate, now = new Date()) {
  const d = isoDate ? new Date(isoDate) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  const ms = now.getTime() - d.getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

function ageBucket(ageDays) {
  if (ageDays === null || ageDays === undefined) return 'unknown';
  if (ageDays <= 30) return '0-30';
  if (ageDays <= 90) return '31-90';
  if (ageDays <= 180) return '91-180';
  if (ageDays <= 365) return '181-365';
  return '365+';
}

function computeExpectedViewsByAge(videos, { now = new Date(), minAgeDays = 7 } = {}) {
  const byBucket = new Map();

  for (const v of Array.isArray(videos) ? videos : []) {
    const ageDays = daysSince(v.publishedAt, now);
    if (ageDays === null) continue;
    if (ageDays < minAgeDays) continue; // too fresh
    const b = ageBucket(ageDays);
    if (!byBucket.has(b)) byBucket.set(b, []);
    byBucket.get(b).push(Number(v.views || 0));
  }

  const bucketMedians = {};
  for (const [b, arr] of byBucket.entries()) {
    bucketMedians[b] = median(arr);
  }

  // Fallback overall median (robust)
  const overallMedian = median((Array.isArray(videos) ? videos : []).map((v) => Number(v.views || 0)));

  function expectedForVideo(v) {
    const ageDays = daysSince(v.publishedAt, now);
    const b = ageBucket(ageDays);
    const exp = bucketMedians[b];
    const expectedViews = Number.isFinite(exp) && exp > 0 ? exp : overallMedian;
    return {
      ageDays,
      bucket: b,
      expectedViews: Math.max(0, Math.round(expectedViews))
    };
  }

  return { expectedForVideo, bucketMedians, overallMedian };
}

function computeLikeRateStats(videos) {
  const rates = [];
  for (const v of Array.isArray(videos) ? videos : []) {
    const views = Number(v.views || 0);
    const likes = Number(v.likes || 0);
    if (views < 100) continue; // noisy
    const r = likes > 0 && views > 0 ? likes / views : 0;
    if (Number.isFinite(r) && r > 0) rates.push(r);
  }
  return {
    medianLikeRate: median(rates)
  };
}

function estimatePotentialGain({ views, expectedViews }) {
  const v = Math.max(0, Number(views || 0));
  const e = Math.max(0, Number(expectedViews || 0));
  if (!e || !v) return null;
  const ratio = e / v;
  if (!Number.isFinite(ratio)) return null;
  return Math.max(1, Math.round(ratio * 10) / 10);
}

function scanBackCatalogFromVideos(input, opts = {}) {
  const {
    channel,
    videos,
    warnings
  } = input || {};

  const {
    minAgeDays = 14,
    underperformRatio = 0.5,
    maxOpportunities = 30,
    topPatternN = 5,
    outlierMultiplier = 2
  } = opts;

  const now = new Date();
  const { expectedForVideo } = computeExpectedViewsByAge(videos, { now, minAgeDays: 7 });
  const { medianLikeRate } = computeLikeRateStats(videos);

  // Detect channel-winning patterns so suggestions can match the creator's style.
  const { outliers, nonOutliers } = detectOutliers(videos, { multiplier: outlierMultiplier });
  const winningPatterns = scoreFormats({
    outlierVideos: extractPatterns(outliers),
    nonOutlierVideos: extractPatterns(nonOutliers),
    topN: topPatternN
  });

  const opportunities = [];

  for (const v of videos) {
    const { ageDays, expectedViews } = expectedForVideo(v);
    if (ageDays === null) continue;
    if (ageDays < minAgeDays) continue;

    const views = Number(v.views || 0);
    if (expectedViews <= 0) continue;

    const underperforming = views < underperformRatio * expectedViews;
    if (!underperforming) continue;

    const likes = Number(v.likes || 0);
    const likeRate = likes > 0 && views > 0 ? likes / views : 0;

    // "Content is good" proxy: likeRate at/above channel median OR decent absolute likes.
    const contentLooksGood = (medianLikeRate > 0 && likeRate >= medianLikeRate) || likes >= 25;
    if (!contentLooksGood) continue;

    const weak = analyzeTitleWeakness(v.title);

    // If title doesn't look weak, skip (we're specifically back-catalog title upgrade ops)
    if (!weak.flags.length) continue;

    const suggestions = generateTitleAlternatives(v.title, { descriptionSnippet: v.descriptionSnippet }, { winningPatterns, maxSuggestions: 5 });

    opportunities.push({
      video: {
        id: v.id,
        title: v.title,
        views,
        likes,
        publishedAt: v.publishedAt,
        expectedViews
      },
      performance: {
        ageDays: Math.round(ageDays * 10) / 10,
        underperformRatio: Math.round((views / expectedViews) * 100) / 100,
        likeRate: Math.round(likeRate * 10000) / 10000,
        medianLikeRate: Math.round(medianLikeRate * 10000) / 10000,
        potentialGainX: estimatePotentialGain({ views, expectedViews })
      },
      weaknesses: weak.flags,
      weaknessSuggestions: weak.suggestions,
      suggestions
    });
  }

  opportunities.sort((a, b) => {
    // Highest potential gain first, then weakest relative performance
    const ga = a.performance && a.performance.potentialGainX ? a.performance.potentialGainX : 1;
    const gb = b.performance && b.performance.potentialGainX ? b.performance.potentialGainX : 1;
    if (gb !== ga) return gb - ga;
    return (a.performance.underperformRatio || 1) - (b.performance.underperformRatio || 1);
  });

  const top = opportunities.slice(0, maxOpportunities);

  const gains = top.map((o) => o.performance && o.performance.potentialGainX).filter((x) => Number.isFinite(x));
  const topPotentialGain = gains.length ? `${Math.max(...gains)}x views` : null;

  return {
    channel: {
      id: channel && channel.id,
      name: channel && channel.name,
      totalVideos: (Array.isArray(videos) ? videos : []).length
    },
    winningPatterns: winningPatterns.map((p) => ({ pattern: p.pattern, score: p.score, examples: p.examples, variations: p.variations })),
    opportunities: top,
    summary: {
      totalOpportunities: top.length,
      topPotentialGain: topPotentialGain || 'n/a',
      scannedVideos: (Array.isArray(videos) ? videos : []).length
    },
    warnings
  };
}

async function scanChannelBackCatalog(channelUrlOrId, opts = {}) {
  const {
    maxVideos = 200,
    minAgeDays = 14,
    underperformRatio = 0.5,
    maxOpportunities = 30,
    topPatternN = 5,
    outlierMultiplier = 2
  } = opts;

  const { channel, videos, warnings } = await fetchChannelVideos(channelUrlOrId, { maxVideos });

  return scanBackCatalogFromVideos({ channel, videos, warnings }, { minAgeDays, underperformRatio, maxOpportunities, topPatternN, outlierMultiplier });
}

module.exports = {
  scanChannelBackCatalog,
  scanBackCatalogFromVideos
};
