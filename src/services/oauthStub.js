// oauthStub.js - simple OAuth scaffolding stub for local/dev

module.exports = {
  startAuth: function(provider, state) {
    // Return a fake auth URL the frontend can redirect to
    return `https://auth.example.com/${provider}?state=${encodeURIComponent(state || 'dev')}`;
  },

  handleCallback: async function(provider, query) {
    // Validate minimal fields and return a stubbed token/profile
    if (!query || !query.code) {
      throw new Error('missing_code');
    }
    // Simulate exchanging code for token
    return {
      provider,
      accessToken: `stub-token-${provider}-${Date.now()}`,
      refreshToken: `stub-refresh-${provider}-${Date.now()}`,
      profile: {
        id: `stub-${provider}-user`,
        displayName: `${provider} Stub User`
      }
    };
  }
};
