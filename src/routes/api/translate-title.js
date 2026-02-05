const express = require('express');
const router = express.Router();

const { translateTitleVariants } = require('../../services/titleTranslator');

router.post('/api/translate-title', express.json({ limit: '256kb' }), (req, res) => {
  try {
    const { title, targetLanguages, preserveStyle } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }

    const result = translateTitleVariants({
      title: title.trim(),
      targetLanguages: Array.isArray(targetLanguages) ? targetLanguages : undefined,
      preserveStyle: typeof preserveStyle === 'boolean' ? preserveStyle : undefined
    });

    return res.json(result);
  } catch (e) {
    return res.status(500).json({
      error: 'failed_to_translate_title',
      details: e && e.message ? e.message : String(e)
    });
  }
});

module.exports = router;
