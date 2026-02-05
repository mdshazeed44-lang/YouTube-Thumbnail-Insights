const fetch = require('node-fetch');
const { Response } = jest.requireActual('node-fetch');
jest.mock('node-fetch');

// Mock googleapis (unit-level integration around our service logic)
jest.mock('googleapis', () => {
  const captions = {
    list: jest.fn(),
    download: jest.fn(),
  };
  const youtube = () => ({ captions });

  const OAuth2 = function OAuth2() {
    this.setCredentials = jest.fn();
  };

  return {
    google: {
      youtube,
      auth: { OAuth2 },
    },
    __captions: captions,
  };
});

const { __captions } = require('googleapis');
const { fetchTranscriptTextWithOptions, extractVideoId, extractTopics, _cleanCaptionText, clearCache } = require('../services/transcriptService');

describe('transcriptService - fetchTranscriptTextWithOptions (YouTube Data API + fallback)', () => {
  afterEach(() => {
    fetch.mockReset();
    __captions.list.mockReset();
    __captions.download.mockReset();
    clearCache();
  });

  test('uses OAuth token path and returns cleaned caption text from captions.download', async () => {
    __captions.list.mockResolvedValueOnce({ data: { items: [{ id: 'cap123', snippet: { language: 'en' } }] } });
    __captions.download.mockResolvedValueOnce({ data: 'WEBVTT\n\n00:00.000 --> 00:01.000\nHello world\n' });

    const text = await fetchTranscriptTextWithOptions('VIDEOID12345', { oauthToken: 'ya29.token' });
    expect(text).toBe('Hello world');
    expect(__captions.list).toHaveBeenCalledTimes(1);
    expect(__captions.download).toHaveBeenCalledTimes(1);
  });

  test('uses apiKey path and returns cleaned caption text when captions.download works with key', async () => {
    __captions.list.mockResolvedValueOnce({ data: { items: [{ id: 'capA', snippet: { language: 'en' } }] } });
    __captions.download.mockResolvedValueOnce({ data: '1\n00:00:00,000 --> 00:00:01,000\nCats and baking\n' });

    const text = await fetchTranscriptTextWithOptions('VIDEOID12345', { apiKey: 'APIKEY' });
    expect(text).toContain('Cats and baking');
  });

  test('falls back to proxy when YouTube Data API returns 403', async () => {
    const err = new Error('Forbidden');
    err.response = { status: 403, headers: {} };

    __captions.list.mockRejectedValueOnce(err);
    fetch.mockResolvedValueOnce(new Response('<div>proxy transcript content</div>', { status: 200 }));

    const text = await fetchTranscriptTextWithOptions('VIDEOID12345', { apiKey: 'APIKEY' });
    expect(text).toContain('proxy transcript content');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('propagates 429 with retryAfter from YouTube Data API', async () => {
    const err = new Error('Rate limited');
    err.response = { status: 429, headers: { 'retry-after': '15' } };

    __captions.list.mockRejectedValueOnce(err);

    await expect(fetchTranscriptTextWithOptions('VIDEOID12345', { apiKey: 'APIKEY' }))
      .rejects
      .toMatchObject({ status: 429, retryAfter: 15 });
  });
});

describe('utilities', () => {
  test('extractVideoId parses urls', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=abcdefghijk')).toBe('abcdefghijk');
    expect(extractVideoId('https://youtu.be/ABCDEFGHIJK')).toBe('ABCDEFGHIJK');
    expect(extractVideoId('not a url')).toBeNull();
  });

  test('extractTopics returns top tokens', () => {
    const topics = extractTopics('This is a test. Hello hello world test test hello', 3);
    expect(topics.length).toBe(3);
    expect(topics).toContain('hello');
    expect(topics).toContain('test');
  });

  test('_cleanCaptionText strips timestamps and tags', () => {
    const cleaned = _cleanCaptionText('<p>Hi</p>\n00:00.000 --> 00:01.000\nThere');
    expect(cleaned).toBe('Hi There');
  });
});
