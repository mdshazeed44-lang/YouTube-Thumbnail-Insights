const { transcriptToTitleHandler, fetchTranscriptForYouTube } = require('../server/transcriptToTitle');

function makeReq(body) {
  return { body };
}

function makeRes() {
  let statusCode = 200;
  let jsonBody = null;
  return {
    status(code) { statusCode = code; return this; },
    json(obj) { jsonBody = obj; return { statusCode, body: jsonBody }; },
    _get() { return { statusCode, body: jsonBody }; }
  };
}

describe('transcriptToTitleHandler (integration)', () => {
  beforeAll(() => {
    // Ensure real network calls are not made in CI by stubbing the transcript fetcher
    jest.spyOn(require('../server/transcriptToTitle'), 'fetchTranscriptForYouTube')
      .mockImplementation(async (url) => {
        // Return a predictable transcript for tests
        return `This is a test transcript about cats and baking. Cats love baking. Baking with cats is fun. Tips for baking cookies with cats nearby.`;
      });
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  test('returns 400 when url missing', async () => {
    const req = makeReq({});
    const res = makeRes();

    const result = await transcriptToTitleHandler(req, res);
    // handler returns via res.json - our mock returns { statusCode, body }
    const out = res._get();
    expect(out.statusCode).toBe(400);
    expect(out.body).toHaveProperty('status', 'error');
  });

  test('returns titles when transcript available', async () => {
    const req = makeReq({ url: 'https://youtu.be/TESTID' });
    const res = makeRes();

    await transcriptToTitleHandler(req, res);
    const out = res._get();
    expect(out.statusCode).toBe(200);
    expect(out.body).toHaveProperty('status', 'ok');
    expect(Array.isArray(out.body.titles)).toBe(true);
    expect(out.body.titles.length).toBeGreaterThan(0);
    expect(Array.isArray(out.body.topics)).toBe(true);
    expect(out.body.topics.length).toBeGreaterThan(0);
  });
});
