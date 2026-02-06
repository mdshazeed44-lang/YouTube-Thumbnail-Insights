const assert = require('assert');
const InMemoryRetriever = require('../src/services/retriever');
const { fromTranscript } = require('../src/services/titleGenerator');

describe('titleGenerator retriever integration', () => {
  it('applies retriever scores when ENABLE_RETRIEVER=true', async () => {
    // Setup retriever with a creator who favors numeric-front titles
    const retriever = new InMemoryRetriever({ maxPerCreator: 50 });
    const creatorId = 'creator-123';

    // Seed some titles that are similar to "7 Amazing Tricks"
    retriever.addTitle(creatorId, '7 Amazing Tricks You Need');
    retriever.addTitle(creatorId, '5 Tricks That Saved My Time');
    retriever.addTitle(creatorId, '10 Ways To Improve Your Workflow');

    // Transcript that will lead to candidate titles including a numeric one
    const transcript = 'These are amazing tricks that save time and improve workflow';

    // Ask generator with retriever enabled via opts
    const results = await fromTranscript(transcript, { retriever, enableRetriever: true, creatorId, max: 5 });

    // Ensure results include retrieverScore and that top result has a retrieverScore >= 0
    assert(Array.isArray(results), 'results should be an array');
    assert(results.length > 0, 'results should not be empty');

    const top = results[0];
    assert('retrieverScore' in top, 'retrieverScore key present');
    assert(typeof top.retrieverScore === 'number', 'retrieverScore is a number');

    // When retriever is enabled, at least one candidate should have retrieverScore > 0
    const anyPositive = results.some(r => r.retrieverScore && r.retrieverScore > 0);
    assert(anyPositive, 'expected at least one candidate to have retrieverScore > 0');
  });

  it('does not crash when retriever is absent or disabled', async () => {
    const transcript = 'simple transcript without retriever';
    const results = await fromTranscript(transcript, { enableRetriever: false, max: 3 });
    assert(Array.isArray(results));
    assert(results.length <= 3);
  });
});
