const express = require('express');
const router = express.Router();

const { detectWinningFormatsFromChannel } = require('../../winningFormats');

router.post('/api/winning-formats', express.json({ limit: '1mb' }), async (req, res) => {
  const { channelUrl, maxVideos, outlierMultiplier, topN } = req.body || {};

  if (!channelUrl || typeof channelUrl !== 'string') {
    return res.status(400).json({ error: 'provide { channelUrl }' });
  }

  try {
    const result = await detectWinningFormatsFromChannel(channelUrl, {
      maxVideos: typeof maxVideos === 'number' ? maxVideos : undefined,
      outlierMultiplier: typeof outlierMultiplier === 'number' ? outlierMultiplier : undefined,
      topN: typeof topN === 'number' ? topN : undefined
    });

    // If rate limited, surface partial results as 206 Partial Content
    const rateLimited = Array.isArray(result.warnings) && result.warnings.some((w) => w && w.type === 'rate_limit');
    if (rateLimited) {
      return res.status(206).json(result);
    }

    return res.json(result);
  } catch (e) {
    // Graceful rate-limit behaviour
    if (e && (e.status === 429 || e.isRateLimit)) {
      return res.status(429).json({ error: 'rate_limited', details: e.message });
    }

    return res.status(500).json({ error: 'failed_to_detect_winning_formats', details: e && e.message ? e.message : String(e) });
  }
});

module.exports = router;
