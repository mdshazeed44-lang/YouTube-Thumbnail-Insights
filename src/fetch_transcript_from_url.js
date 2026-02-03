const transcriptCache = require('./transcriptCache');
const { extractVideoId } = require('./transcriptService');
const { fetchTranscriptForUrl } = require('./transcript_fetcher');

/**
 * End-to-end transcript fetch wrapper.
 *
 * Shape (intentionally similar to Python version):
 *   { video_id: string, transcript: Array<{start:number,dur:number,text:string}>, cached: boolean }
 */
async function fetch_transcript_from_url(url) {
  const videoId = extractVideoId(url);
  if (!videoId) throw new Error('Invalid YouTube URL');

  const cached = transcriptCache.get(url);
  if (cached) {
    return { video_id: videoId, transcript: cached, cached: true };
  }

  const transcript = await fetchTranscriptForUrl(url);
  transcriptCache.set(url, transcript);
  return { video_id: videoId, transcript, cached: false };
}

module.exports = { fetch_transcript_from_url };
