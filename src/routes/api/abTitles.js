const express = require('express');
const router = express.Router();

const { generateABVariants } = require('../../abTest/titleVariants');

router.post('/api/ab-titles', express.json(), async (req, res) => {
  try {
    const { topic, transcript, creatorFingerprint } = req.body || {};

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({ error: 'topic is required' });
    }

    const result = generateABVariants(topic.trim(), {
      transcript: typeof transcript === 'string' ? transcript : undefined,
      creatorFingerprint: typeof creatorFingerprint === 'string' ? creatorFingerprint : undefined,
    });

    return res.json(result);
  } catch (e) {
    return res.status(500).json({ error: 'Failed to generate A/B variants', details: e && e.message ? e.message : String(e) });
  }
});

module.exports = router;
