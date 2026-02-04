const InMemoryRetriever = require('../services/retriever');

describe('InMemoryRetriever', ()=>{
  let r;
  beforeEach(()=>{
    r = new InMemoryRetriever({ maxPerCreator: 10 });
  });

  test('adds and retrieves titles per creator', ()=>{
    r.addTitle('chanA', 'My first video: cooking pasta');
    r.addTitle('chanA', 'How to cook the best pasta ever');
    const titles = r.getTitles('chanA');
    expect(titles.length).toBe(2);
    expect(titles[0].title).toContain('How to cook');
  });

  test('scores similarity against creator', ()=>{
    r.addTitle('chanB', 'Top 5 tips for DSLR photography');
    r.addTitle('chanB', 'How to shoot better photos with your phone');
    const res = r.scoreAgainstCreator('chanB', 'Beginner photography tips: phone and DSLR');
    expect(res.score).toBeGreaterThan(0);
    expect(Array.isArray(res.matches)).toBe(true);
  });

  test('returns zero score when no data for creator', ()=>{
    const res = r.scoreAgainstCreator('unknown', 'some title');
    expect(res.score).toBe(0);
    expect(res.matches.length).toBe(0);
  });
});
