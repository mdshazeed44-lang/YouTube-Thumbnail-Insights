const { extractEntities } = require('../services/nerExtractor');

test('extractEntities returns common proper nouns and dates', ()=>{
  const text = `In 2024, Apple announced new M4 chips. Tim Cook hosted the keynote in Cupertino. The event started at 10:00.`;
  const ents = extractEntities(text, { topK: 6 });
  expect(ents).toEqual(expect.arrayContaining(['2024','Apple','Tim Cook','Cupertino','10:00']));
});

test('extractEntities is resilient on empty input', ()=>{
  expect(extractEntities('', { topK: 5 })).toEqual([]);
});
