const express = require('express');
const router = express.Router();

const { runFullAudit } = require('../../audit/fullAudit');

router.post('/api/full-audit', express.json({ limit: '1mb' }), async (req, res) => {
  const {
    channelUrl,
    maxVideos,
    outlierMultiplier,
    topWinningFormatsN,
    minAgeDays,
    underperformRatio,
    maxOpportunities
  } = req.body || {};

  if (!channelUrl || typeof channelUrl !== 'string') {
    return res.status(400).json({ error: 'provide { channelUrl }' });
  }

  try {
    const result = await runFullAudit(channelUrl, {
      maxVideos: typeof maxVideos === 'number' ? maxVideos : undefined,
      outlierMultiplier: typeof outlierMultiplier === 'number' ? outlierMultiplier : undefined,
      topWinningFormatsN: typeof topWinningFormatsN === 'number' ? topWinningFormatsN : undefined,
      minAgeDays: typeof minAgeDays === 'number' ? minAgeDays : undefined,
      underperformRatio: typeof underperformRatio === 'number' ? underperformRatio : undefined,
      maxOpportunities: typeof maxOpportunities === 'number' ? maxOpportunities : undefined
    });

    const rateLimited = Array.isArray(result.warnings) && result.warnings.some((w) => w && w.type === 'rate_limit');
    if (rateLimited) return res.status(206).json(result);

    return res.json(result);
  } catch (e) {
    if (e && (e.status === 429 || e.isRateLimit)) {
      return res.status(429).json({ error: 'rate_limited', details: e.message });
    }

    return res.status(500).json({ error: 'failed_to_run_full_audit', details: e && e.message ? e.message : String(e) });
  }
});

module.exports = router;
