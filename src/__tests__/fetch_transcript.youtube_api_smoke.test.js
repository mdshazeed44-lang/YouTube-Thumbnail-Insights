const request = require('supertest');
const express = require('express');

// Mock googleapis so transcriptService uses a fake YouTube Data API client.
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

describe('smoke: POST /api/fetch-transcript (mocked YouTube API)', () => {
  let app;

  beforeAll(() => {
    process.env.YOUTUBE_API_KEY = 'TEST_KEY';

    // YouTube API stubs
    __captions.list.mockResolvedValueOnce({
      data: { items: [{ id: 'cap123', snippet: { language: 'en' } }] },
    });
    __captions.download.mockResolvedValueOnce({
      data: 'WEBVTT\n\n00:00.000 --> 00:01.000\nHello from YouTube API\n',
    });

    app = express();
    app.use(express.json());

    // Import route AFTER mocks/env are set.
    const route = require('../routes/transcript');
    app.use('/api', route);
  });

  afterAll(() => {
    delete process.env.YOUTUBE_API_KEY;
  });

  test('returns transcript using YouTube Data API captions.download path', async () => {
    const res = await request(app)
      .post('/api/fetch-transcript')
      .send({ url: 'https://youtu.be/abcdefghijk' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('videoId', 'abcdefghijk');
    expect(res.body).toHaveProperty('transcriptText');
    expect(res.body.transcriptText).toContain('Hello from YouTube API');

    expect(__captions.list).toHaveBeenCalledTimes(1);
    expect(__captions.download).toHaveBeenCalledTimes(1);

    // Ensure our API key was forwarded.
    const listArgs = __captions.list.mock.calls[0][0];
    expect(listArgs).toMatchObject({ videoId: 'abcdefghijk', key: 'TEST_KEY' });
  });
});
