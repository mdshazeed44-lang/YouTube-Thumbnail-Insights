const fetch = require('node-fetch');
const { startServer } = require('./helpers/startServer');

describe('GET /health', () => {
  let serverProc;

  beforeAll(async () => {
    serverProc = await startServer({ port: 3950, env: { YTA_TEST_STUB: '1' } });
  });

  afterAll(() => {
    if (serverProc && !serverProc.killed) serverProc.kill();
  });

  it('returns 200 and basic health info', async () => {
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
    expect(body).toHaveProperty('uptimeSeconds');
    expect(body).toHaveProperty('pid');
  }, 15000);
});
