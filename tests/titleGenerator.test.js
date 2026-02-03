const { extractTopicsFromTranscript, generateTitles } = require('../src/titleGenerator');

describe('title generator', ()=>{
  test('extracts topics from transcript', ()=>{
    const text = 'JavaScript async await promise JavaScript node node server';
    const topics = extractTopicsFromTranscript(text, 3);
    expect(topics).toContain('javascript');
    expect(topics.length).toBeLessThanOrEqual(3);
  });

  test('generates titles from topics', ()=>{
    const titles = generateTitles(['javascript','node']);
    expect(titles.length).toBeGreaterThan(0);
    expect(titles[0].toLowerCase()).toContain('javascript');
  });
});
