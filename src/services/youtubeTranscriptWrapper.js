const { execFile } = require('child_process');
const path = require('path');

const PY_SCRIPT = path.resolve(__dirname, '../../youtube_transcript_api.py');

function fetchTranscript(videoUrl, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const args = [videoUrl];
    const child = execFile('python3', [PY_SCRIPT, ...args], { timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) {
        const msg = stderr && stderr.toString().trim() ? stderr.toString().trim() : (err.message || String(err));
        return reject(new Error(`Transcript fetch failed: ${msg}`));
      }
      try {
        const parsed = JSON.parse(stdout);
        resolve(parsed);
      } catch (e) {
        reject(new Error('Failed to parse transcript JSON from python helper: ' + e.message));
      }
    });

    // safety: kill if parent exits
    process.on('exit', () => { if (!child.killed) child.kill(); });
  });
}

module.exports = {
  fetchTranscript,
  // default export for test environments that import default
  default: { fetchTranscript }
};
