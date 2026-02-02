// ytUtils.js - YouTube helpers

function extractVideoId(input) {
  if (!input) return null;
  // If input is already an ID (11-12 chars, typical), return it
  const idOnly = /^[A-Za-z0-9_-]{11,}$/;
  if (idOnly.test(input)) return input;

  try {
    const url = new URL(input);
    // Common patterns
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.slice(1);
    }
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v) return v;
      // /shorts/ID
      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.indexOf('shorts');
      if (idx !== -1 && parts[idx+1]) return parts[idx+1];
      // /watch?v= handled, fallback to last path segment
      if (parts.length) return parts[parts.length-1];
    }
  } catch (e) {
    // not a URL, try to extract id-like substring
    const m = input.match(/[A-Za-z0-9_-]{11}/);
    if (m) return m[0];
  }
  return null;
}

module.exports = { extractVideoId };
