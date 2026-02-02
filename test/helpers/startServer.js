const { spawn } = require('child_process');
const fetch = require('node-fetch');

async function waitForHealth(port, timeoutMs = 7000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/health`);
      if (res.status === 200) return true;
    } catch (_) {
      // ignore
    }
    await new Promise(r => setTimeout(r, 150));
  }
  return false;
}

function startServer({ port = 3950, env = {} } = {}) {
  const proc = spawn('node', ['server.js'], {
    cwd: __dirname + '/..' + '/..',
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  return new Promise((resolve, reject) => {
    let stderr = '';

    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    proc.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`server.js exited with code ${code}\n${stderr}`));
      }
    });

    (async () => {
      const ok = await waitForHealth(port);
      if (!ok) {
        try { proc.kill(); } catch (_) {}
        return reject(new Error(`Timed out waiting for /health on port ${port}\n${stderr}`));
      }
      resolve(proc);
    })().catch(reject);
  });
}

module.exports = { startServer };
