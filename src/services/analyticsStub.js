// analyticsStub.js - simple analytics stub for development

const events = [];

function trackEvent(eventName, payload = {}) {
  const e = {
    id: events.length + 1,
    event: eventName,
    payload,
    ts: new Date().toISOString(),
  };
  events.push(e);
  return e;
}

function getEvents(limit = 50) {
  return events.slice(-limit).reverse();
}

function clearEvents() {
  events.length = 0;
}

module.exports = {
  trackEvent,
  getEvents,
  clearEvents,
};
