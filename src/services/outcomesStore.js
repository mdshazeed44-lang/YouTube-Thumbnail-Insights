/**
 * outcomesStore.js
 *
 * Minimal persistence layer for the "Outcomes Loop".
 *
 * Goal (Track C): provide clean scaffolding (architecture + stubs) without
 * shipping brittle OAuth/analytics code.
 *
 * Storage:
 * - Append-only JSONL file in /data to keep it simple and debuggable.
 * - Each record represents a snapshot of performance for a given videoId at a time.
 *
 * This is intentionally small; replace with a real DB later.
 */

const fs = require('fs');
const path = require('path');

const OUTCOMES_FILE = process.env.OUTCOMES_FILE_PATH || path.join(process.cwd(), 'data', 'outcomes.jsonl');

function ensureDir() {
  const dir = path.dirname(OUTCOMES_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function appendOutcome(record) {
  if (!record || !record.videoId) throw new Error('videoId is required');
  ensureDir();

  const row = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    ts: new Date().toISOString(),
    ...record,
  };

  fs.appendFileSync(OUTCOMES_FILE, JSON.stringify(row) + '\n', 'utf8');
  return row;
}

function readAllOutcomes() {
  try {
    if (!fs.existsSync(OUTCOMES_FILE)) return [];
    const raw = fs.readFileSync(OUTCOMES_FILE, 'utf8');
    return raw
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(l => {
        try { return JSON.parse(l); } catch { return null; }
      })
      .filter(Boolean);
  } catch (err) {
    // Don't crash the app on corrupted local files.
    console.error('outcomesStore: failed to read outcomes file:', err.message);
    return [];
  }
}

function listOutcomes({ videoId, limit = 50 } = {}) {
  const all = readAllOutcomes();
  const filtered = videoId ? all.filter(r => r.videoId === videoId) : all;
  return filtered.slice(-limit).reverse();
}

module.exports = {
  appendOutcome,
  listOutcomes,
  _OUTCOMES_FILE: OUTCOMES_FILE,
};
