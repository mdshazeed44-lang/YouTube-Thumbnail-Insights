const resolveAuthOptions = require('../utils/resolveAuthOptions');

describe('resolveAuthOptions', () => {
  it('prefers explicit values over session/env', () => {
    const req = { session: { tokens: { youtube: { access_token: 'session-token' } } }, user: {} };
    process.env.YOUTUBE_API_KEY = 'env-key';
    const out = resolveAuthOptions(req, 'explicit-key', 'explicit-oauth');
    expect(out.apiKey).toBe('explicit-key');
    expect(out.oauthToken).toBe('explicit-oauth');
  });

  it('falls back to session shapes', () => {
    const req = { session: { oauth: { access_token: 'session-oauth' } }, user: {} };
    delete process.env.YOUTUBE_API_KEY;
    const out = resolveAuthOptions(req, null, null);
    expect(out.apiKey).toBeNull();
    expect(out.oauthToken).toBe('session-oauth');
  });

  it('falls back to user shapes', () => {
    const req = { user: { tokens: { youtube: { access_token: 'user-token' } } } };
    const out = resolveAuthOptions(req, null, null);
    expect(out.oauthToken).toBe('user-token');
  });

  it('returns nulls when nothing present', () => {
    const out = resolveAuthOptions({}, null, null);
    expect(out.apiKey).toBeNull();
    expect(out.oauthToken).toBeNull();
  });
});