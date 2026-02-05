const express = require('express');
const router = express.Router();

const { getTrendingTopics } = require('../../services/trendingTopics');

// POST /api/trending-topics
// Body: { niche?: string, region?: string, limit?: number }
router.post('/api/trending-topics', express.json(), (req, res) => {
  try {
    const body = req.body || {};
    const out = getTrendingTopics({
      niche: body.niche,
      region: body.region,
      limit: body.limit,
    });

    // Keep response shape stable/minimal per spec.
    return res.json({
      topics: out.topics,
      updatedAt: out.updatedAt,
    });
  } catch (e) {
    console.error('trending-topics error:', e);
    return res.status(500).json({ error: 'Failed to get trending topics' });
  }
});

module.exports = router;
