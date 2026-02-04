const { extractEntities } = require('../services/ner');

test('extracts capitalized names and brands', () => {
  const txt = `In this video, John Doe and Jane Smith talk about OpenAI, Apple, and the new iPhone. Visit https://example.com for more.`;
  const ents = extractEntities(txt);
  expect(ents).toContain('John Doe');
  expect(ents).toContain('Jane Smith');
  expect(ents).toContain('OpenAI');
  expect(ents).toContain('example.com');
});

test('extracts hashtags and mentions', () => {
  const txt = "We partnered with @coolcreator and launched #AmazingProduct today!";
  const ents = extractEntities(txt);
  expect(ents).toContain('coolcreator');
  expect(ents).toContain('AmazingProduct');
});

test('returns empty array on falsy input', () => {
  expect(extractEntities('')).toEqual([]);
  expect(extractEntities(null)).toEqual([]);
});
