// Promise-friendly wrapper around the in-memory transcript cache used by src/ routes.
// This exists primarily for test determinism and to avoid shipping node_modules stubs.

const cache = require('../transcriptCache');

async function get(key) {
  return cache.get(key) || null;
}

async function set(key, value) {
  cache.set(key, value);
  return true;
}

async function clear() {
  cache.clear();
}

module.exports = { get, set, clear };
