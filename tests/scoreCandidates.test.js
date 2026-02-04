const { scoreCandidates } = require('../src/services/transcriptToTitleService');
const retrieverModule = require('../src/services/retriever');
const singleton = require('../src/services/retrieverSingleton');

describe('scoreCandidates retriever integration', ()=>{
  test('uses injected retriever and includes retrieverScore', ()=>{
    const r = new retrieverModule();
    // seed some titles for creator 'creator-123'
    r.addTitle('creator-123', 'My JavaScript journey');
    r.addTitle('creator-123', 'Why I love Node.js');

    const candidates = [
      { title: 'JavaScript: what they don\'t tell you', reason: 'template' },
      { title: 'A day with Node.js', reason: 'phrase' }
    ];

    const scored = scoreCandidates(candidates, { retriever: r });
    expect(Array.isArray(scored)).toBe(true);
    expect(scored.length).toBe(2);
    for (const s of scored) {
      expect(s).toHaveProperty('retrieverScore');
      expect(typeof s.retrieverScore).toBe('number');
      expect(s.retrieverScore).toBeGreaterThanOrEqual(0);
      expect(s.retrieverScore).toBeLessThanOrEqual(1);
      expect(s).toHaveProperty('score');
    }
  });

  test('falls back to shared singleton when not injected', ()=>{
    // clear singleton and set our own
    singleton.clear();
    singleton.set(new retrieverModule());
    const srt = singleton.get();
    srt.addTitle('creator-123', 'Node.js secrets');

    process.env.CREATOR_ID = 'creator-123';
    process.env.ENABLE_RETRIEVER = 'true';

    const candidates = [{ title: 'Node.js secrets revealed', reason: 'template' }];
    const scored = scoreCandidates(candidates, {});
    expect(scored[0]).toHaveProperty('retrieverScore');

    // cleanup
    singleton.clear();
    delete process.env.CREATOR_ID;
    delete process.env.ENABLE_RETRIEVER;
  });
});
