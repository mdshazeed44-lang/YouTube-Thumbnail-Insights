const nock = require('nock');
const analyticsService = require('../services/analyticsService');

// Integration-style test: wire a fake oauth client into analyticsService and
// ensure fetchReports delegates to analyticsReports.fetchVideoReports (nock the API)

describe('analyticsService.fetchReports (integration)', () => {
  afterEach(() => {
    nock.cleanAll();
    // clear oauth client
    analyticsService._setOAuth2Client(null);
    analyticsService._setTokenCache(null);
  });

  test('delegates to analyticsReports and returns parsed report', async () => {
    // simple fake oauth client accepted by googleapis in tests
    const fakeOauth = { request: () => Promise.resolve({ data: {} }) };

    // Set the oauth client into the service
    analyticsService._setOAuth2Client(fakeOauth);
    analyticsService._setTokenCache({ access_token: 'FAKE', expiry_date: Date.now() + 3600000 });

    // Nock the youtubeanalytics endpoint to return a sample report
    const scope = nock('https://youtubeanalytics.googleapis.com')
      .post(/.*/)
      .reply(200, {
        columnHeaders: [{ name: 'video' }, { name: 'views' }, { name: 'likes' }],
        rows: [['VID1', '123', '4']]
      });

    const res = await analyticsService.fetchReports({ channelId: 'UC_TEST', startDate: '2026-01-01', endDate: '2026-01-31' });

    expect(res.success).toBe(true);
    expect(res.authenticated).toBe(true);
    expect(res.report).toBeDefined();
    expect(res.report.items).toHaveLength(1);
    expect(res.report.items[0]).toEqual({ video: 'VID1', views: '123', likes: '4' });

    scope.done();
  });
});
