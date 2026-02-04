// Shared retriever singleton helper
const InMemoryRetriever = require('./retriever');

let _instance = null;

function get(opts) {
  if (!_instance) _instance = new InMemoryRetriever(opts || {});
  return _instance;
}

function set(inst) {
  _instance = inst;
}

function clear() {
  if (_instance && typeof _instance.clear === 'function') _instance.clear();
  _instance = null;
}

module.exports = { get, set, clear };
