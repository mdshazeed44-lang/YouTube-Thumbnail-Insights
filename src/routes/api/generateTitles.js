const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();

const { extractTopics } = require('../../topicExtractor');
const { fetchTranscriptFromYouTube } = require('../../transcriptService');
const { generateTitlesFromExtractedTopics } = require('../../titleGenerator');

const YT_API_KEY = process.env.YOUTUBE_API_KEY || process.env.YT_API_KEY || process.env.GOOGLE_API_KEY || null;

async function getVideoStatus(videoId) {
  if (!YT_API_KEY || !videoId) return null;
  const url = `https://www.googleapis.com/youtube/v3/videos?part=status&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(YT_API_KEY)}`;
  const res = await fetch(url, { timeout: 10000 });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`YouTube Data API error (${res.status})`);
    err.status = res.status;
    err.details = text;
    throw err;
  }
  const data = await res.json();
  const item = data && Array.isArray(data.items) ? data.items[0] : null;
  return item && item.status ? item.status : (item ? item : null);
}

function segmentsToText(segments) {
  if (!Array.isArray(segments)) return '';
  return segments
    .map((s) => (s && s.text ? String(s.text) : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractVideoIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  // common YouTube URL formats
  // https://www.youtube.com/watch?v=VIDEOID
  // https://youtu.be/VIDEOID
  // https://www.youtube.com/shorts/VIDEOID
  try {
    const u = new URL(url, 'https://example.com');
    if (u.hostname && (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be'))) {
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.split('/').filter(Boolean)[0] || null;
      }
      if (u.pathname && u.pathname.startsWith('/shorts/')) {
        return u.pathname.split('/').pop() || null;
      }
      const v = u.searchParams.get('v');
      if (v) return v;
    }
  } catch (e) {
    // fallback regex
    const m = String(url).match(/(?:v=|youtu\.be\/|\/shorts\/)([A-Za-z0-9_-]{6,20})/);
    return m ? m[1] : null;
  }
  return null;
}

router.post('/api/generate-titles', express.json(), async (req, res) => {
  const { videoId, videoUrl, transcript, topics } = req.body || {};

  let extractedTopics = null;
  let transcriptText = '';
  let vid = null;

  if (topics && typeof topics === 'object') {
    extractedTopics = topics;
  } else if (typeof transcript === 'string' && transcript.trim()) {
    transcriptText = transcript;
    extractedTopics = extractTopics(transcriptText);
  } else {
    // accept videoId or videoUrl (UI currently posts videoUrl)
    vid = typeof videoId === 'string' && videoId.trim() ? videoId.trim() : null;
    if (!vid && typeof videoUrl === 'string' && videoUrl.trim()) {
      vid = extractVideoIdFromUrl(videoUrl.trim());
    }

    if (vid) {
      try {
        const url = `https://www.youtube.com/watch?v=${vid}`;
        const segments = await fetchTranscriptFromYouTube(url);
        transcriptText = segmentsToText(segments);
        extractedTopics = extractTopics(transcriptText);
      } catch (e) {
        const msg = (e && e.message) ? String(e.message) : String(e);
        const status = e && typeof e.status === 'number' ? e.status : null;

        if (/invalid youtube url|missing video id/i.test(msg)) {
          return res.status(400).json({ error: 'invalid_url', message: 'Please paste a valid YouTube video URL.' });
        }

        if (status === 429) {
          return res.status(503).json({
            error: 'rate_limited',
            message: 'Rate limited while fetching transcript. Please try again in a bit.',
            retryAfter: e && e.retryAfter != null ? e.retryAfter : undefined,
          });
        }

        // If transcript fetch failed, try to determine if the video exists and is public.
        // This improves UX for common failures: private/removed vs no captions.
        try {
          const videoStatus = await getVideoStatus(vid);
          if (!videoStatus) {
            return res.status(404).json({
              error: 'video_not_found',
              message: 'Video not found (it may be private, removed, or the URL is incorrect).',
              details: msg,
            });
          }

          if (videoStatus.privacyStatus && videoStatus.privacyStatus !== 'public') {
            return res.status(403).json({
              error: 'private_video',
              message: `Video is ${videoStatus.privacyStatus}. Captions/transcripts can’t be fetched without access.`,
              details: msg,
            });
          }

          // Video exists & public -> likely no captions
          return res.status(404).json({
            error: 'no_captions',
            message: 'No captions/transcript available for this video.',
            details: msg,
          });
        } catch (statusErr) {
          const st = statusErr && typeof statusErr.status === 'number' ? statusErr.status : null;
          return res.status(502).json({
            error: 'youtube_api_error',
            message: 'Transcript fetch failed and YouTube API status check also failed.',
            details: msg,
            youtubeApiStatus: st,
          });
        }
      }
    } else {
      if (typeof videoUrl === 'string' && videoUrl.trim()) {
        return res.status(400).json({ error: 'invalid_url', message: 'Please paste a valid YouTube video URL.' });
      }
      return res.status(400).json({ error: 'missing_input', message: 'Provide a YouTube URL or transcript text.' });
    }
  }

  const result = generateTitlesFromExtractedTopics(extractedTopics);

  // If server-level scoring function exists, re-score using it (keeps UI consistency)
  const scoreTitle = req.app && req.app.locals && req.app.locals.scoreTitle;
  if (typeof scoreTitle === 'function' && result && Array.isArray(result.titles)) {
    result.titles = result.titles
      .map((t) => {
        const scoreData = scoreTitle(String(t.title || ''));
        const score = scoreData && typeof scoreData.score === 'number' ? scoreData.score : t.score;
        return { ...t, score };
      })
      .sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  const payload = { status: 'ok', topics: extractedTopics, ...result };

  // Back-compat: older callers expect `suggestions` (string[])
  if (!payload.suggestions) {
    payload.suggestions = Array.isArray(payload.titles) ? payload.titles.map((t) => t.title) : [];
  }

  return res.json(payload);
});

module.exports = router;
