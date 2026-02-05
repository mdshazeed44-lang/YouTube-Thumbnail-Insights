const nock = require('nock');
const {fetchVideoReports} = require('../services/analyticsReports');
const {google} = require('googleapis');

// Simple smoke tests that mock the youtubeAnalytics reports.query response

describe('analyticsReports.fetchVideoReports', () => {
  let oauthClient;
  beforeAll(() => {
    // lightweight fake oauth client acceptable to googleapis as 'auth'
    oauthClient = {request: () => Promise.resolve({data: {}})};
  });

  afterEach(() => nock.cleanAll());

  test('parses headers and rows into items', async () => {
    const scope = nock('https://youtubeanalytics.googleapis.com')
      .post(/.*/)
      .reply(200, {
        columnHeaders: [{name: 'video'}, {name: 'views'}, {name: 'likes'}],
        rows: [ ['VIDEO_ID_1', '100', '5'], ['VIDEO_ID_2', '50', '2'] ],
      });

    const res = await fetchVideoReports(oauthClient, {channelId: 'UC_TEST', startDate: '2026-01-01', endDate: '2026-01-31'});
    expect(res.headers).toEqual(['video','views','likes']);
    expect(res.items).toHaveLength(2);
    expect(res.items[0]).toEqual({video: 'VIDEO_ID_1', views: '100', likes: '5'});
    scope.done();
  });

  test('returns empty items when rows missing', async () => {
    const scope = nock('https://youtubeanalytics.googleapis.com')
      .post(/.*/)
      .reply(200, { columnHeaders: [], rows: [] });

    const res = await fetchVideoReports(oauthClient, {channelId: 'UC_TEST', startDate: '2026-01-01', endDate: '2026-01-31'});
    expect(res.items).toEqual([]);
    scope.done();
  });
});
