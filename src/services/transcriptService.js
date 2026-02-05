const url = require('url');
const { execSync } = require('child_process');

function extractVideoId(youtubeUrl) {
  if (!youtubeUrl) return null;
  try {
    const u = new URL(youtubeUrl);
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1);
    if (u.hostname.includes('youtube.com')) return u.searchParams.get('v');
  } catch (e) {
    return null;
  }
  return null;
}

async function fetchTranscriptFromUrl(rawUrl) {
  const vid = extractVideoId(rawUrl);
  if (!vid) throw new Error('invalid YouTube url');

  // Try to call local python helper youtube_transcript_api.py via child process
  // If transcripts are disabled, that module raises and script exits non-zero.
  try {
    // Node child process to run a small python snippet that imports module
    const out = execSync(`python3 -c "from youtube_transcript_api import YouTubeTranscriptApi; print('__OK__')"`, { encoding: 'utf8' });
    // if we get here, transcripts module exists but may still be disabled; attempt to call a helper script if present
  } catch (e) {
    throw new Error('transcripts not available in this environment');
  }

  // For now, return a stubbed transcript structure to allow downstream work
  return [
    { text: 'Transcript not enabled in this environment - stubbed result.', start: 0.0, duration: 5.0 }
  ];
}

module.exports = { fetchTranscriptFromUrl, extractVideoId };
