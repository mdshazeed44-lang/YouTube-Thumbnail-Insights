const _cache = new Map();

function get(key) { return _cache.get(key); }
function set(key, val) { _cache.set(key, val); }
function clear() { _cache.clear(); }

module.exports = { get, set, clear };
