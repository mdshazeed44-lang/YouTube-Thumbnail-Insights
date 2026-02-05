const express = require('express');
const router = express.Router();

const { scanBackCatalog } = require('../../backCatalog');

router.post('/api/back-catalog', express.json({ limit: '1mb' }), async (req, res) => {
  try {
    const {
      channelUrl,
      channelId,
      maxVideos,
      maxOpportunities,
      minAgeDays,
      underperformRatio
    } = req.body || {};

    const channel = (typeof channelUrl === 'string' && channelUrl.trim())
      ? channelUrl.trim()
      : (typeof channelId === 'string' && channelId.trim() ? channelId.trim() : null);

    if (!channel) {
      return res.status(400).json({ error: 'provide { channelUrl } or { channelId }' });
    }

    const result = await scanBackCatalog(channel, {
      maxVideos: typeof maxVideos === 'number' ? maxVideos : 200,
      maxOpportunities: typeof maxOpportunities === 'number' ? maxOpportunities : 30,
      minAgeDays: typeof minAgeDays === 'number' ? minAgeDays : 14,
      underperformRatio: typeof underperformRatio === 'number' ? underperformRatio : 0.5
    });

    return res.json({ status: 'ok', ...result });
  } catch (e) {
    const msg = e && e.message ? e.message : String(e);
    const code = e && e.code ? e.code : undefined;
    const status = e && e.status ? e.status : 500;

    // Common case: missing API key
    if (code === 'NO_API_KEY') return res.status(500).json({ error: msg, code });

    return res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg, code });
  }
});

module.exports = router;
