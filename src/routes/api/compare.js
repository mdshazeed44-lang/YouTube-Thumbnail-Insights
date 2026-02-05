const express = require('express');
const router = express.Router();

const { resolveChannelId, fetchChannelVideos } = require('../../winningFormats/channelFetcher');
const { scorecardTitle } = require('../../scorecard/titleScorecard');

function avg(nums) {
  const xs = (nums || []).filter((n) => typeof n === 'number' && Number.isFinite(n));
  if (!xs.length) return null;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function topN(arr, n, byFn) {
  return (arr || [])
    .slice()
    .sort((a, b) => {
      const av = byFn(a);
      const bv = byFn(b);
      return (bv ?? -Infinity) - (av ?? -Infinity);
    })
    .slice(0, n);
}

// POST /api/compare { channelUrls: string[] } -> lightweight channel title comparison
router.post('/api/compare', express.json({ limit: '1mb' }), async (req, res) => {
  try {
    const { channelUrls, maxVideos } = req.body || {};

    const urls = Array.isArray(channelUrls)
      ? channelUrls.filter((u) => typeof u === 'string').map((u) => u.trim()).filter(Boolean)
      : [];

    if (urls.length < 2) {
      return res.status(400).json({ error: 'provide { channelUrls: string[] } (min 2)' });
    }

    if (urls.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 channels can be compared at once' });
    }

    const comparisons = [];
    const warnings = [];

    for (const channelUrl of urls) {
      let channelId = null;
      try {
        channelId = await resolveChannelId(channelUrl, {
          apiKey: process.env.YOUTUBE_API_KEY,
          timeoutMs: 20000
        });
      } catch (e) {
        warnings.push({ type: 'resolve_channel_id_failed', channelUrl, details: e && e.message ? e.message : String(e) });
      }

      if (!channelId) {
        comparisons.push({ channelUrl, error: 'failed_to_resolve_channel_id' });
        continue;
      }

      try {
        const fetched = await fetchChannelVideos(channelUrl, {
          apiKey: process.env.YOUTUBE_API_KEY,
          maxVideos: typeof maxVideos === 'number' ? maxVideos : 60
        });

        const videos = Array.isArray(fetched.videos) ? fetched.videos : [];
        const scored = videos.map((v) => {
          const title = v && v.title ? String(v.title) : '';
          const sc = title ? scorecardTitle(title) : null;
          return {
            id: v.id,
            title,
            publishedAt: v.publishedAt,
            viewCount: v.viewCount,
            likeCount: v.likeCount,
            scorecard: sc
          };
        }).filter((x) => x.title);

        const avgOverallScore = avg(scored.map((s) => s.scorecard && typeof s.scorecard.overallScore === 'number' ? s.scorecard.overallScore : null));

        const topTitles = topN(scored, 5, (s) => s.scorecard ? s.scorecard.overallScore : null)
          .map((s) => ({
            title: s.title,
            overallScore: s.scorecard ? s.scorecard.overallScore : null,
            overallGrade: s.scorecard ? s.scorecard.overallGrade : null,
            topIssue: s.scorecard ? s.scorecard.topIssue : null,
            quickWin: s.scorecard ? s.scorecard.quickWin : null,
            videoId: s.id,
            viewCount: s.viewCount
          }));

        // Aggregate common "topIssue" and "quickWin" strings as quick patterns
        const issueCounts = {};
        const winCounts = {};
        scored.forEach((s) => {
          const issue = s.scorecard && s.scorecard.topIssue ? String(s.scorecard.topIssue) : '';
          const win = s.scorecard && s.scorecard.quickWin ? String(s.scorecard.quickWin) : '';
          if (issue) issueCounts[issue] = (issueCounts[issue] || 0) + 1;
          if (win) winCounts[win] = (winCounts[win] || 0) + 1;
        });

        const commonIssues = topN(Object.entries(issueCounts).map(([text, count]) => ({ text, count })), 5, (x) => x.count);
        const commonQuickWins = topN(Object.entries(winCounts).map(([text, count]) => ({ text, count })), 5, (x) => x.count);

        comparisons.push({
          channelUrl,
          channelId,
          channel: fetched.channel || { id: channelId },
          videoSampleSize: scored.length,
          avgOverallScore,
          commonIssues,
          commonQuickWins,
          topTitles
        });
      } catch (e) {
        comparisons.push({ channelUrl, channelId, error: 'failed_to_fetch_or_score', details: e && e.message ? e.message : String(e) });
      }
    }

    // Simple cross-channel insights
    const ranked = comparisons
      .filter((c) => !c.error && typeof c.avgOverallScore === 'number')
      .slice()
      .sort((a, b) => (b.avgOverallScore || 0) - (a.avgOverallScore || 0));

    const best = ranked[0] || null;
    const worst = ranked[ranked.length - 1] || null;

    return res.json({
      channels: comparisons,
      insights: {
        bestByAvgScore: best ? { channelUrl: best.channelUrl, channelId: best.channelId, avgOverallScore: best.avgOverallScore } : null,
        worstByAvgScore: worst ? { channelUrl: worst.channelUrl, channelId: worst.channelId, avgOverallScore: worst.avgOverallScore } : null
      },
      warnings
    });
  } catch (e) {
    return res.status(500).json({ error: 'failed_to_compare_channels', details: e && e.message ? e.message : String(e) });
  }
});

module.exports = router;
