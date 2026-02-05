// Simple transcript service stub for local development
// exports: fetchTranscript(videoUrlOrId) -> { ok, videoId, transcript: [{text, start, duration}], source }

const VIDEO_ID_RE = /(?:v=|youtu.be\/|v\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/;

function extractVideoId(input) {
  if (!input) return null;
  // if it's already 11-char id
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;
  const m = input.match(VIDEO_ID_RE);
  return m ? m[1] : null;
}

function fakeTranscript(videoId) {
  // deterministic but simple fake transcript for tests/dev
  const seed = videoId || 'unknown';
  const lines = [
    `This is a generated transcript for video ${seed}.`,
    'In this video we explore the top strategies for creating clickable YouTube titles.',
    'We cover numbers, curiosity, power words and truncation-safe phrasing.',
    'Try to include specifics and a strong opener in the first 20 characters.',
    'Thanks for watching, like and subscribe for more tips.'
  ];
  return lines.map((t, i) => ({ text: t, start: i * 5.0, duration: 4.0 }));
}

async function fetchTranscript(input) {
  const videoId = extractVideoId(input);
  if (!videoId) {
    return { ok: false, error: 'invalid_video_id', message: 'Could not extract YouTube video id from input' };
  }
  // In the future: call real transcript API. For now return fake transcript.
  return { ok: true, videoId, transcript: fakeTranscript(videoId), source: 'stub' };
}

module.exports = { fetchTranscript, extractVideoId };
