jest.mock('node-fetch', () => jest.fn());

jest.mock('googleapis', () => {
  const captions = {
    list: jest.fn(),
    download: jest.fn(),
  };
  const youtube = () => ({ captions });
  return {
    google: {
      youtube,
      auth: { OAuth2: function OAuth2() {} },
    },
    __captions: captions,
  };
});

const { __captions } = require('googleapis');
const { fetchTranscriptTextWithOptions, clearCache } = require('../services/transcriptService');

describe('transcriptService - oauth refresh retry', () => {
  afterEach(() => {
    __captions.list.mockReset();
    __captions.download.mockReset();
    clearCache();
  });

  test('retries captions.list after 401 when oauthClient can refresh', async () => {
    const oauthClient = {
      getAccessToken: jest.fn().mockResolvedValue('new-token'),
    };

    const err401 = new Error('Unauthorized');
    err401.response = { status: 401, headers: {} };

    __captions.list
      .mockRejectedValueOnce(err401)
      .mockResolvedValueOnce({ data: { items: [{ id: 'cap1', snippet: { language: 'en' } }] } });

    __captions.download.mockResolvedValueOnce({ data: 'WEBVTT\n\n00:00.000 --> 00:01.000\nRefreshed ok\n' });

    const text = await fetchTranscriptTextWithOptions('VIDEOID12345', { oauthClient });
    expect(text).toBe('Refreshed ok');
    expect(oauthClient.getAccessToken).toHaveBeenCalledTimes(1);
    expect(__captions.list).toHaveBeenCalledTimes(2);
  });
});
