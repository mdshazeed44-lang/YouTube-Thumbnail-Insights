// Shared retriever singleton helper
// Uses the factory from src/services/retriever.js (Redis → file → in-memory)
const { createRetriever } = require('./retriever');

let _instance = null;

function get(opts) {
  if (!_instance) _instance = createRetriever(opts || {});
  return _instance;
}

function set(inst) {
  _instance = inst;
}

function clear() {
  try {
    if (_instance && typeof _instance.clear === 'function') {
      // clear() may be async; fire-and-forget for test ergonomics
      const p = _instance.clear();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch (e) {
    // ignore
  }
  _instance = null;
}

module.exports = { get, set, clear };
