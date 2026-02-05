const express = require('express');
const router = express.Router();

const { optimizeTitle } = require('../../optimize/titleOptimizer');

router.post('/api/optimize-title', express.json({ limit: '1mb' }), async (req, res) => {
  try {
    const { title, channelUrl, topic, transcript } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }

    const result = await optimizeTitle(title.trim(), {
      channelUrl: typeof channelUrl === 'string' ? channelUrl.trim() : undefined,
      topic: typeof topic === 'string' ? topic.trim() : undefined,
      transcript: typeof transcript === 'string' ? transcript : undefined
    });

    return res.json(result);
  } catch (e) {
    return res.status(500).json({
      error: 'failed_to_optimize_title',
      details: e && e.message ? e.message : String(e)
    });
  }
});

module.exports = router;
