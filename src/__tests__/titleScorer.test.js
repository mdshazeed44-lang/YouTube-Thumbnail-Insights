const { generateCandidates, scoreTitle } = require('../services/titleScorer');

describe('titleScorer', ()=>{
  const transcript = 'This is a short tutorial on how to build a static site. Learn fast and deploy now.';
  const topics = ['static site','deploy','tutorial'];

  test('generates candidates and scores them', ()=>{
    const c = generateCandidates(transcript, topics);
    expect(c.length).toBeGreaterThan(0);
    expect(c[0]).toHaveProperty('title');
    expect(c[0]).toHaveProperty('score');
    // scores in reasonable range
    for (const item of c) expect(typeof item.score).toBe('number');
  });

  test('scoreTitle penalizes verbatim titles', ()=>{
    const title = transcript.split(' ').slice(0,7).join(' ');
    const s = scoreTitle(title, topics, transcript);
    expect(s).toBeLessThan(50);
  });
});
