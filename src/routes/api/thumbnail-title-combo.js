const express = require('express');
const router = express.Router();

const { analyzeThumbnailTitleCombo } = require('../../services/thumbnailTitleCombo');

router.post('/api/thumbnail-title-combo', express.json({ limit: '1mb' }), (req, res) => {
  try {
    const { title, thumbnailUrl, thumbnailKeywords } = req.body || {};

    // thumbnailUrl is accepted for future use; current implementation is keyword-based.
    const result = analyzeThumbnailTitleCombo({
      title,
      thumbnailUrl: typeof thumbnailUrl === 'string' ? thumbnailUrl : undefined,
      thumbnailKeywords: Array.isArray(thumbnailKeywords) ? thumbnailKeywords : undefined
    });

    return res.json(result);
  } catch (e) {
    const status = e && e.statusCode ? e.statusCode : 500;
    return res.status(status).json({
      error: status === 400 ? 'invalid_request' : 'failed_to_analyze_thumbnail_title_combo',
      details: e && e.message ? e.message : String(e)
    });
  }
});

module.exports = router;
