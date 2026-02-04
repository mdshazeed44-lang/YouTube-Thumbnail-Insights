// Minimal transcript service wrapper.
// Attempts to fetch captions via youtube-transcript-api (server-side) if available.

const { getTranscript } = require('youtube-transcript'); // optional dependency

async function getTranscriptByVideoId(videoId) {
  try {
    // youtube-transcript returns array of { text, duration, offset }
    const res = await getTranscript(videoId);
    return res;
  } catch (err) {
    // if package not present or transcript unavailable, return null
    console.warn('transcriptService: failed to fetch transcript for', videoId, err && err.message);
    return null;
  }
}

module.exports = { getTranscriptByVideoId };
