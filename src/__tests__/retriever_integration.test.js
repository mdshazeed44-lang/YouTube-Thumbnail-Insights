const { extractTopicsFromTranscript, _getRetriever } = require('../titleGenerator');

describe('retriever integration', () => {
  const origCreator = process.env.CREATOR_ID;
  const origFlag = process.env.ENABLE_RETRIEVER;

  beforeEach(() => {
    process.env.ENABLE_RETRIEVER = 'true';
    process.env.CREATOR_ID = 'creator-test-1';
    // seed retriever with past titles biased towards 'unusualtopic'
    const r = _getRetriever();
    r.clear();
    r.addTitle('creator-test-1', 'UnusualTopic: The Secret You Need');
    r.addTitle('creator-test-1', 'UnusualTopic Explained');
    r.addTitle('creator-test-1', 'Why UnusualTopic Matters');
  });

  afterEach(() => {
    process.env.CREATOR_ID = origCreator;
    process.env.ENABLE_RETRIEVER = origFlag;
    const r = _getRetriever();
    r.clear();
  });

  test('biases topics towards creator history when enabled', () => {
    const transcript = 'today we discuss unusualtopic and some other stuff about computing and coding';
    const topics = extractTopicsFromTranscript(transcript, 5);
    // expect 'unusualtopic' to be the top topic when retriever enabled and seeded
    expect(topics[0]).toBe('unusualtopic');
  });

  test('falls back gracefully when creator has no history', () => {
    const r = _getRetriever();
    r.clear();
    const transcript = 'something about computing and coding and performance';
    const topics = extractTopicsFromTranscript(transcript, 5);
    expect(topics.length).toBeGreaterThan(0);
  });
});
