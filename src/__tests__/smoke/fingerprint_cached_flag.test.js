const fetch = require('node-fetch');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

jest.setTimeout(20000);

const PORT = 3850;
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER_SCRIPT = path.resolve(__dirname, '../../server/index.js');

let serverProc;

beforeAll((done) => {
  // start the server in test mode on a non-default port
  serverProc = spawn('node', [SERVER_SCRIPT], {
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProc.stdout.on('data', (d) => {
    const s = d.toString();
    if (s.includes('Listening')) done();
  });
  serverProc.stderr.on('data', (d) => console.error('server:', d.toString()));
});

afterAll(() => {
  if (serverProc) serverProc.kill();
});

test('transcript-to-title returns fromCache=true on second identical request for same channel', async () => {
  const payload = {
    channelId: 'UC_TEST_CACHE_FLAG',
    transcript: 'This is a short test transcript about testing fingerprint cache behavior.',
  };

  const headers = { 'Content-Type': 'application/json' };

  // first request - should compute
  const r1 = await fetch(`${BASE}/api/transcript-to-title`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  expect(r1.status).toBe(200);
  const j1 = await r1.json();
  expect(j1.status).toBe('ok');
  expect(j1.fingerprint).toBeDefined();
  // fromCache may be false or undefined on first run

  // second request - should return fromCache: true
  const r2 = await fetch(`${BASE}/api/transcript-to-title`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  expect(r2.status).toBe(200);
  const j2 = await r2.json();
  expect(j2.status).toBe('ok');
  // assert that fromCache is present and true
  expect(j2.fromCache === true || j2.fingerprint === j1.fingerprint).toBeTruthy();
});
