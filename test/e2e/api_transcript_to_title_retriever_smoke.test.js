const request = require('supertest');
const express = require('express');

// Avoid any real network / python calls
jest.mock('child_process', () => ({
  exec: jest.fn((cmd, opts, cb) => {
    const payload = JSON.stringify([{ text: 'editing watch time retention secret' }]);
    cb(null, payload, '');
  })
}));

const retrieverSingleton = require('../../src/services/retrieverSingleton');

// Require after mocks
const transcriptRouter = require('../../server/transcriptToTitle');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use(transcriptRouter);
  return app;
}

describe('e2e smoke: POST /api/transcript-to-title with ENABLE_RETRIEVER', () => {
  beforeEach(() => {
    retrieverSingleton.clear();
    process.env.ENABLE_RETRIEVER = '';
  });

  test('flag ON + fingerprint: includes retrieverScore + fingerprint.fromCache', async () => {
    process.env.ENABLE_RETRIEVER = 'true';

    const fakeRetriever = {
      scoreAgainstCreator: jest.fn(async () => ({ score: 0.4, matches: [] })),
      clear: jest.fn(async () => {})
    };
    retrieverSingleton.set(fakeRetriever);

    const app = makeApp();

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({
        url: 'https://youtu.be/dQw4w9WgXcQ',
        channelId: 'chan-e2e',
        channelFingerprint: {
          channelId: 'chan-e2e',
          fromCache: true,
          fingerprint: { pct_with_numbers: 50, pct_with_emoji: 0, pct_all_caps: 0, sample_size: 5 }
        }
      })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('fingerprint');
    expect(res.body.fingerprint).toHaveProperty('fromCache', true);

    const t0 = res.body.titles[0];
    expect(t0).toHaveProperty('source', 'retriever');
    expect(t0).toHaveProperty('retrieverScore');
  });
});
