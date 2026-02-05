const fetch = require('node-fetch');

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function isLikelyChannelId(s) {
  return typeof s === 'string' && /^UC[a-zA-Z0-9_-]{20,}$/.test(s);
}

function extractChannelIdFromUrl(channelUrl) {
  if (!channelUrl || typeof channelUrl !== 'string') return null;
  const s = channelUrl.trim();

  // Raw channel id
  if (isLikelyChannelId(s)) return s;

  try {
    const u = new URL(s);
    const path = u.pathname || '';

    // /channel/UCxxxx
    const m = path.match(/\/channel\/(UC[a-zA-Z0-9_-]{20,})/);
    if (m) return m[1];

    // Sometimes a query param
    const q = u.searchParams.get('channel');
    if (isLikelyChannelId(q)) return q;
  } catch {
    // ignore
    const m = s.match(/\/channel\/(UC[a-zA-Z0-9_-]{20,})/);
    if (m) return m[1];
  }

  return null;
}

async function scrapeChannelIdFromPage(channelUrl, { timeoutMs = 15000 } = {}) {
  // Works for @handle and custom URLs by scraping the channel page HTML for channelId.
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(channelUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; youtube-title-analyzer/1.0)'
      },
      signal: controller.signal
    });
    if (!res.ok) {
      const err = new Error(`Failed to fetch channel page (${res.status})`);
      err.status = res.status;
      throw err;
    }
    const html = await res.text();

    // Common occurrences:
    // "channelId":"UC..."
    // externalId":"UC..."
    // browseId":"UC..."
    const m = html.match(/"(?:channelId|externalId|browseId)"\s*:\s*"(UC[a-zA-Z0-9_-]{20,})"/);
    return m ? m[1] : null;
  } finally {
    clearTimeout(t);
  }
}

async function ytApiGet(path, params, { apiKey, timeoutMs = 20000, quotaTracker } = {}) {
  const url = new URL(`${YOUTUBE_API_BASE}/${path}`);
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    url.searchParams.set(k, String(v));
  });
  if (apiKey) url.searchParams.set('key', apiKey);

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url.toString(), { signal: controller.signal });
  } catch (e) {
    const err = new Error(`YouTube API request failed: ${e && e.message ? e.message : String(e)}`);
    err.cause = e;
    throw err;
  } finally {
    clearTimeout(t);
  }

  // Track quotas if caller provided tracker
  try {
    if (quotaTracker && typeof quotaTracker.track === 'function') quotaTracker.track(path);
  } catch {
    // ignore
  }

  if (res.status === 429) {
    const err = new Error('YouTube API rate limit (429)');
    err.status = 429;
    err.isRateLimit = true;
    throw err;
  }

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    // ignore
  }

  if (!res.ok) {
    const msg = json && json.error && json.error.message ? json.error.message : `YouTube API error (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = json;

    const reason = json && json.error && Array.isArray(json.error.errors) && json.error.errors[0] && json.error.errors[0].reason;
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || reason === 'rateLimitExceeded') {
      err.isRateLimit = true;
    }

    throw err;
  }

  return json;
}

async function resolveChannelId(channelUrlOrId, { apiKey } = {}) {
  // 1) direct channel id
  const direct = extractChannelIdFromUrl(channelUrlOrId);
  if (direct) return direct;

  // 2) try scrape for @handle/custom URL
  if (typeof channelUrlOrId === 'string' && channelUrlOrId.startsWith('http')) {
    const scraped = await scrapeChannelIdFromPage(channelUrlOrId).catch(() => null);
    if (scraped) return scraped;
  }

  // 3) Try interpreting as handle without URL
  if (typeof channelUrlOrId === 'string' && channelUrlOrId.trim().startsWith('@')) {
    const maybeUrl = `https://www.youtube.com/${channelUrlOrId.trim()}`;
    const scraped = await scrapeChannelIdFromPage(maybeUrl).catch(() => null);
    if (scraped) return scraped;
  }

  // 4) As a last resort, attempt search.list for channel
  // NOTE: expensive (quota 100). Only do this if we have an API key.
  if (apiKey && typeof channelUrlOrId === 'string' && channelUrlOrId.trim()) {
    const q = channelUrlOrId.trim().replace(/^https?:\/\//, '');
    const data = await ytApiGet(
      'search',
      { part: 'snippet', q, type: 'channel', maxResults: 1 },
      { apiKey }
    );
    const item = data && data.items && data.items[0];
    const id = item && item.id && item.id.channelId;
    if (isLikelyChannelId(id)) return id;
  }

  return null;
}

async function fetchChannelVideos(channelUrlOrId, opts = {}) {
  const {
    apiKey = process.env.YOUTUBE_API_KEY,
    maxVideos = 200,
    includeShorts = true,
    timeoutMs = 20000
  } = opts;

  if (!apiKey) {
    const err = new Error('Missing YOUTUBE_API_KEY in environment');
    err.code = 'NO_API_KEY';
    throw err;
  }

  const channelId = await resolveChannelId(channelUrlOrId, { apiKey });
  if (!channelId) {
    const err = new Error('Could not resolve channel ID from input');
    err.code = 'BAD_CHANNEL';
    throw err;
  }

  const warnings = [];

  // Get channel metadata + uploads playlist
  const channelData = await ytApiGet(
    'channels',
    { part: 'snippet,contentDetails,statistics', id: channelId },
    { apiKey, timeoutMs }
  );

  const ch = channelData && channelData.items && channelData.items[0];
  const channelName = ch && ch.snippet && ch.snippet.title ? ch.snippet.title : channelId;
  const uploadsPlaylistId = ch && ch.contentDetails && ch.contentDetails.relatedPlaylists && ch.contentDetails.relatedPlaylists.uploads;
  const channelVideoCount = ch && ch.statistics && ch.statistics.videoCount ? Number(ch.statistics.videoCount) : null;

  if (!uploadsPlaylistId) {
    const err = new Error('Could not find uploads playlist for channel');
    err.code = 'NO_UPLOADS_PLAYLIST';
    throw err;
  }

  // Fetch playlist items (video ids)
  const videoIds = [];
  let pageToken = null;

  while (videoIds.length < maxVideos) {
    let data;
    try {
      data = await ytApiGet(
        'playlistItems',
        {
          part: 'snippet,contentDetails',
          playlistId: uploadsPlaylistId,
          maxResults: 50,
          pageToken
        },
        { apiKey, timeoutMs }
      );
    } catch (e) {
      if (e && e.isRateLimit) {
        warnings.push({ type: 'rate_limit', message: e.message, status: e.status || 429, stage: 'playlistItems' });
        break; // partial results
      }
      throw e;
    }

    const items = (data && data.items) || [];
    for (const it of items) {
      const vid = it && it.contentDetails && it.contentDetails.videoId;
      if (vid) videoIds.push(vid);
      if (videoIds.length >= maxVideos) break;
    }

    pageToken = data && data.nextPageToken ? data.nextPageToken : null;
    if (!pageToken) break;

    // tiny backoff to be nice
    await sleep(60);
  }

  // Fetch video stats in batches
  const videos = [];
  for (const batch of chunk(videoIds, 50)) {
    let data;
    try {
      data = await ytApiGet(
        'videos',
        { part: 'snippet,statistics', id: batch.join(',') },
        { apiKey, timeoutMs }
      );
    } catch (e) {
      if (e && e.isRateLimit) {
        warnings.push({ type: 'rate_limit', message: e.message, status: e.status || 429, stage: 'videos' });
        break; // partial
      }
      throw e;
    }

    const items = (data && data.items) || [];
    for (const v of items) {
      const viewCount = v && v.statistics && v.statistics.viewCount ? Number(v.statistics.viewCount) : 0;
      const likeCount = v && v.statistics && v.statistics.likeCount ? Number(v.statistics.likeCount) : 0;
      const title = v && v.snippet && v.snippet.title ? v.snippet.title : '';
      const publishedAt = v && v.snippet && v.snippet.publishedAt ? v.snippet.publishedAt : null;
      const description = v && v.snippet && v.snippet.description ? String(v.snippet.description) : '';
      const descriptionSnippet = description
        ? description.replace(/\s+/g, ' ').trim().slice(0, 240)
        : '';
      const isShort = v && v.snippet && v.snippet.categoryId === '42' ? false : false; // placeholder; API doesn't flag shorts directly

      if (!includeShorts && isShort) continue;
      videos.push({ id: v.id, title, views: viewCount, likes: likeCount, publishedAt, descriptionSnippet });
    }

    await sleep(60);
  }

  return {
    channel: {
      id: channelId,
      name: channelName,
      videoCount: channelVideoCount
    },
    videos,
    warnings
  };
}

module.exports = {
  fetchChannelVideos,
  resolveChannelId,
  extractChannelIdFromUrl
};
