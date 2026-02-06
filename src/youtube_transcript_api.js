// JS shim for tests and runtime to satisfy require('../../youtube_transcript_api')
// Provides async getTranscriptForUrl(url[, options]) -> { video_id, transcript: [...], cached }

const { spawn } = require('child_process');
const path = require('path');

async function getTranscriptForUrl(urlOrId, options = {}) {
  // Tests can set a stub to avoid calling external python
  if (process.env.YTA_TEST_STUB === '1') {
    return null;
  }

  // If explicitly disabled, return null
  if (process.env.YTA_SKIP_PY === '1') {
    return null;
  }

  // Try to call the Python helper (src/transcript_fetcher.py) if python is available.
  // We'll run it with working directory set to the src/ folder so imports work.
  return new Promise((resolve) => {
    const projectRoot = path.resolve(__dirname);
    const pythonCmd = process.env.PYTHON || 'python3';
    const py = spawn(pythonCmd, ['-c', `import json,sys
from transcript_fetcher import fetch_transcript_from_url
try:
    res = fetch_transcript_from_url(sys.argv[1])
    print(json.dumps(res))
except Exception as e:
    # print nothing on error
    sys.exit(2)
`, urlOrId], { cwd: projectRoot, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });

    let out = '';
    let err = '';
    const timeout = setTimeout(() => {
      py.kill('SIGKILL');
      resolve(null);
    }, options.timeout || 8000);

    py.stdout.on('data', (b) => (out += b.toString()));
    py.stderr.on('data', (b) => (err += b.toString()));
    py.on('close', (code) => {
      clearTimeout(timeout);
      if (code === 0 && out) {
        try {
          const parsed = JSON.parse(out);
          resolve(parsed);
        } catch (e) {
          resolve(null);
        }
      } else {
        resolve(null);
      }
    });
    py.on('error', () => {
      clearTimeout(timeout);
      resolve(null);
    });
  });
}

module.exports = { getTranscriptForUrl };
