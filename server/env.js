const path = require('path');
const dotenv = require('dotenv');

/**
 * Load environment variables for local development.
 *
 * By convention this project uses .env.local (ignored by git).
 *
 * @param {object} [opts]
 * @param {string} [opts.envPath] - Optional path override (useful for tests)
 * @returns {{ envPath: string, parsed: object | undefined, error: Error | undefined }}
 */
function loadEnv(opts = {}) {
  const envPath = opts.envPath || path.resolve(process.cwd(), '.env.local');

  // Do not override existing process.env values (dotenv default), but also
  // do not treat a missing local env file as an error.
  const out = dotenv.config({ path: envPath });
  const error = out && out.error && out.error.code === 'ENOENT' ? undefined : out.error;

  return { envPath, parsed: out.parsed, error };
}

/**
 * Abort startup if the YouTube API key is missing.
 *
 * Tests and local stub mode can bypass this by setting YTA_TEST_STUB=1.
 */
function requireYouTubeApiKey() {
  const stubMode = process.env.YTA_TEST_STUB === '1';
  if (stubMode) return;

  const key = process.env.YOUTUBE_API_KEY;
  if (key && String(key).trim()) return;

  // Keep the message copy/paste friendly.
  // eslint-disable-next-line no-console
  console.error(
    [
      'Missing required environment variable: YOUTUBE_API_KEY',
      '',
      'Create a .env.local file in the project root with:',
      '  YOUTUBE_API_KEY=YOUR_KEY_HERE',
      '',
      'Or (for tests/dev without calling YouTube) run with:',
      '  YTA_TEST_STUB=1',
      ''
    ].join('\n')
  );

  // Exit fast so we don\'t start a server that will fail on first request.
  process.exit(1);
}

module.exports = {
  loadEnv,
  requireYouTubeApiKey
};
