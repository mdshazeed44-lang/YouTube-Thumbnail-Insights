// JS shim for tests that require '../../youtube_transcript_api'
// Re-exports the real implementation if available in src/services
try {
  module.exports = require('./src/services/youtubeTranscriptWrapper');
} catch (e) {
  // Fallback: try to invoke the python helper directly
  const { execFileSync } = require('child_process');
  module.exports.getTranscriptForUrl = function (url) {
    const out = execFileSync('python3', [__dirname + '/youtube_transcript_api.py', url], { encoding: 'utf8' });
    try {
      return JSON.parse(out);
    } catch (err) {
      throw new Error('Failed to parse transcript JSON from python helper: ' + err.message);
    }
  };
}
