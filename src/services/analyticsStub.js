// analyticsStub.js
// Simple analytics stub for local/dev: records events in memory and exposes basic query interface.

const events = [];

function recordEvent(event) {
  const e = {
    id: events.length + 1,
    timestamp: new Date().toISOString(),
    ...event,
  };
  events.push(e);
  return e;
}

function listEvents({ limit = 50, since } = {}) {
  let res = events.slice().reverse();
  if (since) {
    res = res.filter(e => new Date(e.timestamp) >= new Date(since));
  }
  return res.slice(0, limit);
}

function clearEvents() {
  events.length = 0;
}

module.exports = {
  recordEvent,
  listEvents,
  clearEvents,
};
