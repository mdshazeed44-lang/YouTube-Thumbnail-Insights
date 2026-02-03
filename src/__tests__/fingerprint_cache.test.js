const fs = require('fs');
const path = require('path');

jest.mock('../creator_fingerprint', () => ({
  extractFingerprintWithCache: jest.fn((titles) => ({ fingerprint: `fp:${titles.join('|')}` }))
}));

const { getCachedFingerprint, clearCache } = require('../fingerprint_cache');
const creatorFingerprint = require('../creator_fingerprint');

const tmpTrackedPath = path.join(__dirname, 'tmp-tracked.json');

beforeEach(() => {
  clearCache();
  if (fs.existsSync(tmpTrackedPath)) fs.unlinkSync(tmpTrackedPath);
});

afterAll(() => {
  if (fs.existsSync(tmpTrackedPath)) fs.unlinkSync(tmpTrackedPath);
});

test('returns fresh fingerprint when cache empty', () => {
  const titles = ['One', 'Two'];
  fs.writeFileSync(tmpTrackedPath, JSON.stringify({ channels: [] }));
  const res = getCachedFingerprint('chan1', tmpTrackedPath, titles, 10000);
  expect(res.fromCache).toBe(false);
  expect(res.fingerprint).toBe('fp:One|Two');
  expect(creatorFingerprint.extractFingerprintWithCache).toHaveBeenCalledWith(titles, { ttlMs: 10000 });
});

test('returns cached fingerprint within TTL', () => {
  const titles = ['A', 'B'];
  fs.writeFileSync(tmpTrackedPath, JSON.stringify({ channels: [] }));
  const first = getCachedFingerprint('chan2', tmpTrackedPath, titles, 10000);
  expect(first.fromCache).toBe(false);

  // call again with different titles; should still return cached fingerprint for chan2
  const second = getCachedFingerprint('chan2', tmpTrackedPath, ['X', 'Y'], 10000);
  expect(second.fromCache).toBe(true);
  expect(second.fingerprint).toBe(first.fingerprint);
});

test('invalidates cache when tracked file mtime changes', (done) => {
  const titles = ['One'];
  fs.writeFileSync(tmpTrackedPath, JSON.stringify({ channels: [] }));
  const first = getCachedFingerprint('chan3', tmpTrackedPath, titles, 10000);
  expect(first.fromCache).toBe(false);

  // touch the tracked file to change mtime
  setTimeout(() => {
    fs.writeFileSync(tmpTrackedPath, JSON.stringify({ channels: ['changed'] }));
    const second = getCachedFingerprint('chan3', tmpTrackedPath, ['Other'], 10000);
    expect(second.fromCache).toBe(false);
    // fingerprint should reflect new call (creatorFingerprint called again)
    expect(second.fingerprint).toBe('fp:Other');
    done();
  }, 10);
});
