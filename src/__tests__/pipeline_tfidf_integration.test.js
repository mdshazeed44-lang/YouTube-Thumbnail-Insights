describe('TF-IDF integration: transcript -> topics -> titles', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('when ENABLE_TFIDF=true, pipeline calls TF-IDF extractor and merges topics', () => {
    process.env.ENABLE_TFIDF = 'true';

    const mockExtractTopics = jest.fn(() => ['quantum', 'entanglement']);
    jest.doMock('../services/tfidfTopicExtractor', () => ({
      extractTopics: mockExtractTopics,
    }));

    const { extractTopicsFromTranscript } = require('../titleGenerator');

    const transcript = 'Quantum computing is here. Entanglement makes it weird.';
    const topics = extractTopicsFromTranscript(transcript, 6);

    expect(mockExtractTopics).toHaveBeenCalledTimes(1);
    expect(mockExtractTopics).toHaveBeenCalledWith(transcript, expect.objectContaining({ topK: expect.any(Number) }));
    expect(topics).toContain('quantum');
  });

  test('when ENABLE_TFIDF is disabled, pipeline does not call TF-IDF extractor', () => {
    delete process.env.ENABLE_TFIDF;

    const mockExtractTopics = jest.fn(() => ['quantum']);
    jest.doMock('../services/tfidfTopicExtractor', () => ({
      extractTopics: mockExtractTopics,
    }));

    const { extractTopicsFromTranscript } = require('../titleGenerator');

    const transcript = 'Quantum computing is here. Entanglement makes it weird.';
    extractTopicsFromTranscript(transcript, 6);

    expect(mockExtractTopics).toHaveBeenCalledTimes(0);
  });

  test('integration: generated title options reference at least one TF-IDF topic', async () => {
    process.env.ENABLE_TFIDF = 'true';

    // Use real extractor (do not mock)
    jest.dontMock('../services/tfidfTopicExtractor');

    const { fromTranscript } = require('../services/titleGenerator');
    const { extractTopics } = require('../services/tfidfTopicExtractor');

    const transcript = [
      'Today we explore quantum computing basics.',
      'Quantum bits, entanglement, and quantum algorithms are explained.',
      'We also discuss error correction and why it matters.',
    ].join(' ');

    const tfidfTopics = extractTopics(transcript, { topK: 8 });
    expect(Array.isArray(tfidfTopics)).toBe(true);
    expect(tfidfTopics.length).toBeGreaterThan(0);

    const titles = await fromTranscript(transcript, { max: 10 });
    const titleStrings = titles.map(t => String(t.text).toLowerCase());

    const anyTfidfTopicReferenced = tfidfTopics.some(topic =>
      titleStrings.some(ttl => ttl.includes(String(topic).toLowerCase()))
    );

    expect(anyTfidfTopicReferenced).toBe(true);
  });
});
