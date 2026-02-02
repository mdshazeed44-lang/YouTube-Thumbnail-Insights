const request = require('supertest');
const { spawn } = require('child_process');
const fetch = require('node-fetch');

// Start server as a child process to avoid requiring the bundled server.js (which can cause parser issues in Jest)
function startServer() {
  const proc = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT: '3950' }, stdio: ['ignore', 'pipe', 'pipe'] });
  // Wait for server to be ready by listening to stdout for 'listening' or just delay briefly
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(proc);
      }
    }, 400);

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
  });
}

describe('GET /health', () => {
  let serverProc;

  beforeAll(async () => {
    serverProc = await startServer();
  });

  afterAll(() => {
    if (serverProc && !serverProc.killed) serverProc.kill();
  });

  it('returns 200 and basic health info', async () => {
    // Poll until /health returns 200 or timeout
    const start = Date.now();
    let res;
    while (Date.now() - start < 5000) {
      try {
        res = await fetch('http://localhost:3950/health');
        if (res.status === 200) break;
      } catch (e) {
        // ignore
      }
      await new Promise(r => setTimeout(r, 200));
    }
    expect(res).toBeDefined();
    expect(res.status).toBe(200);
    const body = await res.json();
    // server returns uptimeSeconds field
    expect(body).toHaveProperty('uptimeSeconds');
    expect(typeof body.uptimeSeconds).toBe('number');
    expect(body).toHaveProperty('pid');
  }, 15000);
});
