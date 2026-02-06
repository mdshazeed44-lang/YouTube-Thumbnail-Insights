const express = require('express');
const router = express.Router();

const { detectWinningFormatsFromChannel } = require('../../winningFormats');

const fs = require('fs');
const path = require('path');

router.post('/api/winning-formats', express.json({ limit: '1mb' }), async (req, res) => {
  const { channelId, channelUrlOrId, maxVideos, outlierMultiplier } = req.body || {};

  // Accept either { channelId } or { channelUrlOrId }. If neither provided, fall back to tracked channels.
  let target = null;
  if (typeof channelUrlOrId === 'string' && channelUrlOrId.trim()) target = channelUrlOrId.trim();
  if (!target && typeof channelId === 'string' && channelId.trim()) target = channelId.trim();

  if (!target) {
    const trackedPath = process.env.TRACKED_CHANNELS_PATH || path.join(__dirname, '..', '..', '..', 'data', 'tracked-channels.json');
    try {
      const tracked = JSON.parse(fs.readFileSync(trackedPath, 'utf8')) || [];
      if (Array.isArray(tracked) && tracked[0] && tracked[0].id) {
        target = tracked[0].id;
      }
    } catch (e) {
      // ignore
    }
  }

  if (!target) {
    return res.status(400).json({ error: 'provide { channelId } (or { channelUrlOrId }) or track a channel first' });
  }

  try {
    const result = await detectWinningFormatsFromChannel(target, {
      maxVideos: typeof maxVideos === 'number' ? maxVideos : undefined,
      outlierMultiplier: typeof outlierMultiplier === 'number' ? outlierMultiplier : undefined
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
      console.warn('[winning-formats] rate limited (429):', e.message);
      // Per spec: log note and exit early.
      return res.status(429).json({ error: 'rate_limited', details: e.message });
    }

    return res.status(500).json({ error: 'failed_to_detect_winning_formats', details: e && e.message ? e.message : String(e) });
  }
});

module.exports = router;
