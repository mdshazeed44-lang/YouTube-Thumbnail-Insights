const express = require('express');
const router = express.Router();
const oauthStub = require('../../services/oauthStub');

// POST /api/oauth/start { provider, state }
router.post('/start', (req, res) => {
  const { provider, state } = req.body || {};
  if (!provider) return res.status(400).json({ ok: false, error: 'missing_provider' });
  const url = oauthStub.startAuth(provider, state);
  return res.json({ ok: true, url });
});

// GET /api/oauth/callback?provider=...&code=...
router.get('/callback', async (req, res) => {
  const { provider } = req.query;
  try {
    const result = await oauthStub.handleCallback(provider, req.query);
    // In a real app we'd create a session; here return token/profile
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

module.exports = router;
