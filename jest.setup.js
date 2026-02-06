const nock = require('nock');

// Ensure server boot does not require real API keys during tests.
process.env.YTA_TEST_STUB = process.env.YTA_TEST_STUB || '1';

// Prevent tests from accidentally hitting the real network.
// Allow localhost/127.0.0.1 so supertest can talk to the in-memory server.
beforeAll(() => {
  nock.disableNetConnect();
  nock.enableNetConnect((host) => host.includes('127.0.0.1') || host.includes('localhost'));
});

afterEach(() => {
  // Keep teardown light to avoid interfering with suites that set up interceptors dynamically.
  nock.cleanAll();
});

afterAll(() => {
  nock.enableNetConnect();
});
