const express = require('express');
const router = express.Router();
const { fetchTranscript, extractVideoId } = require('../../services/transcriptStub');

// POST /api/transcripts { url }
router.post('/', async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ ok: false, error: 'missing_url' });
  const out = await fetchTranscript(url);
  if (!out.ok) return res.status(422).json(out);
  return res.json(out);
});

// GET /api/transcripts/:id
router.get('/:id', async (req, res) => {
  const id = req.params.id;
  if (!extractVideoId(id)) return res.status(400).json({ ok: false, error: 'invalid_id' });
  const out = await fetchTranscript(id);
  if (!out.ok) return res.status(422).json(out);
  return res.json(out);
});

module.exports = router;
