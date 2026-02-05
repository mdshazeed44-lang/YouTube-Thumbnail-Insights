const {google} = require('googleapis');
const fs = require('fs');
const path = require('path');

// Wrapper to fetch YouTube Analytics reports using a prepared OAuth2Client
// Exports: fetchVideoReports(oauthClient, options)

async function fetchVideoReports(oauthClient, {channelId, startDate, endDate, metrics = 'views,likes,comments', dimensions = 'video', filters, maxResults = 25} = {}) {
  if (!oauthClient) throw new Error('oauthClient required');
  const youtubeAnalytics = google.youtubeAnalytics({version: 'v2', auth: oauthClient});

  const params = {
    ids: `channel==${channelId}`,
    startDate,
    endDate,
    metrics,
    dimensions,
    maxResults,
  };
  if (filters) params.filters = filters;

  const res = await youtubeAnalytics.reports.query(params);
  // The API returns columnHeaders + rows. Normalize to array of objects.
  const headers = (res.data.columnHeaders || []).map(h => h.name);
  const rows = res.data.rows || [];
  const items = rows.map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
  return {headers, items, raw: res.data};
}

module.exports = {fetchVideoReports};
