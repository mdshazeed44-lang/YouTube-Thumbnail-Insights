const { extractTopics } = require('../src/topicExtractor');

describe('topicExtractor.extractTopics', () => {
  test('basic topic extraction returns main topic + subtopics/keywords', () => {
    const text = [
      "Today we're talking about JavaScript and web development.",
      'JavaScript fundamentals are important for web development.',
      'We will cover async functions, promises, and JavaScript tooling.',
      'Web performance and JavaScript frameworks come up a lot.'
    ].join(' ');

    const out = extractTopics(text);
    expect(out).toHaveProperty('mainTopic');
    expect(out).toHaveProperty('subtopics');
    expect(out).toHaveProperty('entities');
    expect(out).toHaveProperty('keywords');

    expect(out.mainTopic).toBe('javascript');
    expect(out.keywords).toContain('javascript');
    expect(out.keywords).toContain('development');

    // should surface a phrase-y subtopic when repeated
    expect(out.subtopics.join(' ')).toMatch(/web development/);
  });

  test('stop word removal: only stopwords yields empty keyword list', () => {
    const text = 'the the and and to to of in on for with is are was were';
    const out = extractTopics(text);
    expect(out.keywords).toEqual([]);
    expect(out.subtopics).toEqual([]);
    expect(out.mainTopic).toBe('');
  });

  test('entity detection: finds common proper nouns/acronyms/camelcase', () => {
    const text = 'Today Elon Musk talked about Tesla and SpaceX at NASA. We also mentioned ChatGPT.';
    const out = extractTopics(text);
    expect(out.entities).toEqual(expect.arrayContaining(['Elon Musk', 'Tesla', 'SpaceX', 'NASA', 'ChatGPT']));
  });

  test('edge case: empty transcript', () => {
    const out = extractTopics('');
    expect(out).toEqual({ mainTopic: '', subtopics: [], entities: [], keywords: [] });
  });

  test('edge case: very short text is deterministic on ties (alphabetical)', () => {
    const out = extractTopics('Hello world');
    // both appear once; tie-break should pick alphabetically: hello
    expect(out.mainTopic).toBe('hello');
    expect(out.keywords.slice(0, 2)).toEqual(['hello', 'world']);
  });
});
