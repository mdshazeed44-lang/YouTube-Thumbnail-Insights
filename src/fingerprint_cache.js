const fs = require('fs');
const path = require('path');
const creatorFingerprint = require('./creator_fingerprint');

// Simple per-channel cache keyed by channelId. Stores { ts, fingerprint, trackedMtime }
const cache = new Map();

function _statSafe(p) {
  try {
    return fs.statSync(p);
  } catch (e) {
    return null;
  }
}

function getCachedFingerprint(channelId, trackedPath, titlesForChannel, ttlMs = 10 * 60 * 1000) {
  const now = Date.now();
  const stat = _statSafe(trackedPath);
  const mtime = stat ? stat.mtimeMs : null;
  const existing = cache.get(channelId);
  if (existing) {
    // invalidate if tracked file changed since we cached
    if (existing.trackedMtime && mtime && existing.trackedMtime !== mtime) {
      cache.delete(channelId);
    } else if ((now - existing.ts) < ttlMs) {
      return { fingerprint: existing.fingerprint, fromCache: true };
    }
  }

  // compute fresh fingerprint using titles provided
  const { fingerprint } = creatorFingerprint.extractFingerprintWithCache(titlesForChannel, { ttlMs });
  cache.set(channelId, { ts: now, fingerprint, trackedMtime: mtime });
  return { fingerprint, fromCache: false };
}

function clearCache() {
  cache.clear();
}

module.exports = { getCachedFingerprint, clearCache };
