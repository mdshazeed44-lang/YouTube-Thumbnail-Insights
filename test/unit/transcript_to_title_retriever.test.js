const { scoreTitles } = require('../../server/transcriptToTitle');

describe('scoreTitles retriever integration (unit)', () => {
  beforeEach(() => {
    process.env.ENABLE_RETRIEVER = '';
  });

  test('does not call retriever when fingerprint missing (even if flag on)', async () => {
    process.env.ENABLE_RETRIEVER = 'true';

    const fakeRetriever = {
      scoreAgainstCreator: jest.fn(async () => ({ score: 1, matches: [] }))
    };

    const titles = [{ text: 'Top 5 editing tips', reason: 'numbered-list' }];
    const topics = ['editing'];

    const out = await scoreTitles(titles, topics, {
      creatorId: 'chan-1',
      fingerprint: null,
      retriever: fakeRetriever
    });

    expect(fakeRetriever.scoreAgainstCreator).not.toHaveBeenCalled();
    expect(out[0]).not.toHaveProperty('retrieverScore');
    expect(out[0]).toHaveProperty('source', 'model');
  });

  test('calls retriever and attaches retrieverScore when flag on and fingerprint present', async () => {
    process.env.ENABLE_RETRIEVER = 'true';

    const fakeRetriever = {
      scoreAgainstCreator: jest.fn(async () => ({
        score: 0.5,
        matches: [{ title: 'My old title', score: 0.9 }]
      }))
    };

    const titles = [{ text: 'Top 7 EDITING Secrets', reason: 'numbered-list' }];
    const topics = ['editing'];

    const out = await scoreTitles(titles, topics, {
      creatorId: 'chan-1',
      fingerprint: { pct_with_numbers: 80, pct_with_emoji: 0, pct_all_caps: 50, sample_size: 10 },
      retriever: fakeRetriever
    });

    expect(fakeRetriever.scoreAgainstCreator).toHaveBeenCalledWith('chan-1', 'Top 7 EDITING Secrets');
    expect(out[0]).toHaveProperty('retrieverScore');
    expect(typeof out[0].retrieverScore).toBe('number');
    expect(out[0]).toHaveProperty('source', 'retriever');
  });
});
