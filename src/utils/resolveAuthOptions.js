// resolveAuthOptions.js
// Centralize logic to resolve apiKey / oauthToken from request, env, or explicit values.
module.exports = function resolveAuthOptions(req, explicitApiKey, explicitOauthToken) {
  const apiKey = explicitApiKey || process.env.YOUTUBE_API_KEY || null;
  let oauthToken = explicitOauthToken || null;

  // Common session shapes: req.session.tokens.youtube, req.session.oauth, req.user.tokens
  try {
    if (!oauthToken && req && req.session) {
      if (req.session.tokens && req.session.tokens.youtube && req.session.tokens.youtube.access_token) {
        oauthToken = req.session.tokens.youtube.access_token;
      } else if (req.session.oauth && req.session.oauth.access_token) {
        oauthToken = req.session.oauth.access_token;
      }
    }
    if (!oauthToken && req && req.user) {
      if (req.user.tokens && req.user.tokens.youtube && req.user.tokens.youtube.access_token) {
        oauthToken = req.user.tokens.youtube.access_token;
      } else if (req.user.oauth && req.user.oauth.access_token) {
        oauthToken = req.user.oauth.access_token;
      }
    }
  } catch (e) {
    // ignore shape errors
  }

  return { apiKey, oauthToken };
};