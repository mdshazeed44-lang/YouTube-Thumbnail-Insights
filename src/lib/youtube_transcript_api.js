const { spawnSync } = require('child_process');
const path = require('path');

// Lightweight JS wrapper around the existing python helper (youtube_transcript_api.py)
// Provides fetchTranscript(videoId) that returns transcript JSON or throws an Error.

const PY_HELPER = path.resolve(__dirname, '../../youtube_transcript_api.py');

function fetchTranscript(videoId, opts = {}) {
  if (!videoId) throw new Error('videoId required');
  const args = [PY_HELPER, videoId];
  if (opts.language) args.push('--lang', opts.language);
  if (opts.format) args.push('--format', opts.format);

  const res = spawnSync('python3', args, { encoding: 'utf8', timeout: 30_000 });

  if (res.error) {
    throw res.error;
  }
  if (res.status !== 0) {
    const msg = res.stderr || res.stdout || `python exited with status ${res.status}`;
    const e = new Error(`transcript fetch failed: ${msg}`);
    e.status = res.status;
    throw e;
  }

  try {
    return JSON.parse(res.stdout);
  } catch (err) {
    const e = new Error('failed to parse transcript JSON');
    e.cause = err;
    e.raw = res.stdout;
    throw e;
  }
}

module.exports = { fetchTranscript };
module.exports.default = { fetchTranscript };
