const _cache = new Map();

function get(key) {
  // If caller passed a full YouTube URL, normalize to videoId fallback
  try {
    if (typeof key === 'string' && key.includes('youtube.com') && key.includes('v=')) {
      const m = key.match(/[?&]v=([A-Za-z0-9_-]+)/);
      if (m && m[1] && _cache.has(m[1])) return _cache.get(m[1]);
    }
  } catch (e) {
    // ignore
  }
  return _cache.get(key);
}
function set(key, val) { _cache.set(key, val); }
function clear() { _cache.clear(); }

module.exports = { get, set, clear };
