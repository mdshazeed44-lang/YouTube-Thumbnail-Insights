// Simple in-memory transcript cache with TTL for dev/testing
const CACHE = new Map();

function put(key, value, ttlMs = 24 * 60 * 60 * 1000) { // default 24h
  const expires = Date.now() + ttlMs;
  CACHE.set(key, { value, expires });
}

function get(key) {
  const item = CACHE.get(key);
  if (!item) return null;
  if (Date.now() > item.expires) {
    CACHE.delete(key);
    return null;
  }
  return item.value;
}

function clear() {
  CACHE.clear();
}

module.exports = { put, get, clear };
