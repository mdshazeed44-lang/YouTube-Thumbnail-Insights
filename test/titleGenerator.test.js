const { generateTitlesFromTranscript, scoreTitle } = require('../src/titleGenerator');

const sample = `Today we're talking about how to grow on YouTube using thumbnails, titles, and hooks. We'll cover A/B testing, analytics, and creator psychology. Interview with an editor.`;

test('generate returns array of results with score', ()=>{
  const res = generateTitlesFromTranscript(sample);
  expect(Array.isArray(res)).toBe(true);
  expect(res.length).toBeGreaterThan(0);
  for(const r of res){
    expect(r).toHaveProperty('title');
    expect(typeof r.score).toBe('number');
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  }
});

test('scoreTitle clamps and scores sensibly', ()=>{
  const s1 = scoreTitle('Short Title', { keywords:['Short'] });
  const s2 = scoreTitle('A very long title that will probably be penalized because it exceeds the good length for YouTube titles and becomes verbose', { keywords:[] });
  expect(s1).toBeGreaterThan(s2);
  expect(s1).toBeLessThanOrEqual(100);
  expect(s2).toBeGreaterThanOrEqual(0);
});
