const request = require('supertest');
const express = require('express');

// Avoid any real network / python calls: make the python helper return a tiny transcript.
jest.mock('child_process', () => ({
  exec: jest.fn((cmd, opts, cb) => {
    const payload = JSON.stringify([{ text: 'editing watch time retention secret' }]);
    cb(null, payload, '');
  })
}));

const retrieverSingleton = require('../src/services/retrieverSingleton');

// Module under test must be required AFTER child_process is mocked.
const transcriptRouter = require('../server/transcriptToTitle');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use(transcriptRouter);
  return app;
}

describe('POST /api/transcript-to-title retriever flag (integration)', () => {
  beforeEach(() => {
    retrieverSingleton.clear();
    process.env.ENABLE_RETRIEVER = '';
  });

  test('flag OFF: response does not include retrieverScore/fingerprint', async () => {
    const app = makeApp();

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({ url: 'https://youtu.be/dQw4w9WgXcQ' })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.titles)).toBe(true);

    const anyWithRetrieverFields = (res.body.titles || []).some(t => t && (t.retrieverScore !== undefined || t.fingerprint));
    expect(anyWithRetrieverFields).toBe(false);
  });

  test('flag ON: response includes retrieverScore and fingerprint', async () => {
    process.env.ENABLE_RETRIEVER = 'true';

    // Seed singleton retriever instance used by server/transcriptToTitle.
    const fakeRetriever = {
      scoreAgainstCreator: jest.fn(async () => ({
        score: 0.6,
        matches: [{ title: '7 EDITING Secrets 🔥', score: 0.9 }]
      })),
      clear: jest.fn(async () => {})
    };
    retrieverSingleton.set(fakeRetriever);

    const app = makeApp();

    const res = await request(app)
      .post('/api/transcript-to-title')
      .send({
        url: 'https://youtu.be/dQw4w9WgXcQ',
        channelId: 'creator-123',
        channelFingerprint: {
          channelId: 'creator-123',
          fromCache: false,
          fingerprint: { pct_with_numbers: 40, pct_with_emoji: 30, pct_all_caps: 20, sample_size: 10 }
        }
      })
      .expect(200);

    expect(res.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(res.body.titles)).toBe(true);
    expect(res.body).toHaveProperty('fingerprint');
    expect(res.body.fingerprint).toHaveProperty('fromCache', false);
    expect(res.body.fingerprint).toHaveProperty('channelId', 'creator-123');

    const first = res.body.titles[0];
    expect(first).toHaveProperty('retrieverScore');
    expect(typeof first.retrieverScore).toBe('number');
    expect(first).toHaveProperty('source', 'retriever');

    expect(fakeRetriever.scoreAgainstCreator).toHaveBeenCalled();
  });
});
