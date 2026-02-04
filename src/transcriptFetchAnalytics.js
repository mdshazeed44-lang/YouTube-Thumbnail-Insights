const fs = require('fs');
const path = require('path');

// Keep a small in-memory buffer for quick inspection in-process.
const transcriptFetchAttempts = [];

// Append-only local log for later analysis/debug.
const analyticsPath = path.join(process.cwd(), 'data', 'analytics.jsonl');

function logTranscriptFetchAttempt(evt) {
  const event = {
    success: !!evt.success,
    method: evt.method || 'failed',
    videoId: evt.videoId || null,
    timestamp: evt.timestamp || new Date().toISOString()
  };

  transcriptFetchAttempts.push(event);
  try {
    fs.mkdirSync(path.dirname(analyticsPath), { recursive: true });
    fs.appendFileSync(analyticsPath, JSON.stringify(event) + '\n');
  } catch (e) {
    // Best-effort only; never fail the request due to analytics.
  }

  return event;
}

module.exports = {
  transcriptFetchAttempts,
  logTranscriptFetchAttempt,
  analyticsPath
};
