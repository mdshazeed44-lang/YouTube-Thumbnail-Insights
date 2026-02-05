const { transcriptToTitles } = require('../src/transcript/transcriptToTitles');

jest.mock('youtube-transcript-api', () => ({
  getTranscript: jest.fn()
}));

const { getTranscript } = require('youtube-transcript-api');

describe('transcriptToTitles', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('returns error when transcript missing', async () => {
    getTranscript.mockResolvedValue([]);
    const res = await transcriptToTitles('https://youtube.com/watch?v=abc123');
    expect(res).toHaveProperty('error', 'no_transcript');
    expect(res.message).toMatch(/No transcript/);
  });

  test('generates ideas when transcript present', async () => {
    // simple transcript shape: array of objects with text
    getTranscript.mockResolvedValue([
      { text: 'This is a test transcript about gardening and plants.' },
      { text: 'We talk about watering schedules and soil.' }
    ]);

    const res = await transcriptToTitles('https://youtube.com/watch?v=abc123', { count: 3 });
    expect(res).toHaveProperty('videoUrl');
    expect(res.videoUrl).toContain('youtube');
    expect(Array.isArray(res.topics)).toBe(true);
    expect(res.primaryTopic).toBeTruthy();
    expect(Array.isArray(res.ideas)).toBe(true);
    expect(res.ideas.length).toBeLessThanOrEqual(3);
  });
});
