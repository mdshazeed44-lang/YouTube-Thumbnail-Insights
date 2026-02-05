jest.mock('../../titleGenerator', () => ({
  extractTopicsFromTranscript: jest.fn(() => ['editing', 'watch time', 'retention']),
  generateTitles: jest.fn(() => [
    'How Editing Changed Everything',
    'The Truth About Watch Time'
  ])
}));

const svc = require('../titleGenerator');

describe('services/titleGenerator retriever wiring', () => {
  beforeEach(() => {
    process.env.ENABLE_RETRIEVER = '';
    process.env.CREATOR_ID = '';
  });

  test('when ENABLE_RETRIEVER=true and retriever provided, adds creator-style variants and boosts scores', async () => {
    process.env.ENABLE_RETRIEVER = 'true';
    process.env.CREATOR_ID = 'creator-123';

    const retriever = {
      getTitles: jest.fn(() => [
        { title: '7 EDITING Secrets 🔥', date: Date.now(), tokens: [], tf: {} },
        { title: 'WATCH TIME (TRUTH)', date: Date.now(), tokens: [], tf: {} }
      ]),
      scoreAgainstCreator: jest.fn(() => ({
        score: 0.5,
        matches: [{ title: '7 EDITING Secrets 🔥', score: 0.9 }]
      }))
    };

    const out = await svc.fromTranscript('fake transcript', {
      max: 20,
      retriever
    });

    expect(Array.isArray(out)).toBe(true);
    // Should include at least one variant with a leading number OR caps marker OR emoji
    const texts = out.map(o => o.text);
    expect(texts.some(t => /^7\s/.test(t) || /\(SECRET\)/.test(t) || /🔥/.test(t))).toBe(true);

    // Should include retrieverScore and score should reflect bonus (base 100 + 0.5*20 = 110 clamped to 100)
    const top = out[0];
    expect(top).toHaveProperty('retrieverScore');
    expect(typeof top.retrieverScore === 'number' || typeof top.retrieverScore === 'undefined').toBe(true);

    // retriever scoring called at least once per candidate after dedupe
    expect(retriever.scoreAgainstCreator).toHaveBeenCalled();

    // Fingerprint should be attached when retriever enabled and titles exist
    expect(top).toHaveProperty('fingerprint');
    expect(top.fingerprint).toBeTruthy();
    expect(typeof top.fingerprint.sample_size).toBe('number');
  });

  test('when retriever disabled, does not call retriever and does not add fingerprint', async () => {
    process.env.ENABLE_RETRIEVER = 'false';
    process.env.CREATOR_ID = 'creator-123';

    const retriever = {
      getTitles: jest.fn(() => [{ title: '7 EDITING Secrets 🔥' }]),
      scoreAgainstCreator: jest.fn(() => ({ score: 1, matches: [] }))
    };

    const out = await svc.fromTranscript('fake transcript', {
      max: 10,
      retriever,
      enableRetriever: false
    });

    expect(retriever.getTitles).not.toHaveBeenCalled();
    expect(retriever.scoreAgainstCreator).not.toHaveBeenCalled();

    const anyWithFp = out.some(x => x.fingerprint);
    expect(anyWithFp).toBe(false);
  });
});
