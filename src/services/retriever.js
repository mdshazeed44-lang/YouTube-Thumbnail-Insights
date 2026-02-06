// Retriever factory: prefer Redis (if configured), fallback to file-backed store, then in-memory.
// Exposes addTitle, getTitles, scoreAgainstCreator, clear

const DEFAULT_MAX_TITLES = 200;
const path = require('path');

// file-based store
let fileStore = null;
try {
  fileStore = require('./fileRetriever');
} catch (err) {
  // not available
}

class InMemoryRetriever {
  constructor(opts = {}) {
    this.maxPerCreator = opts.maxPerCreator || DEFAULT_MAX_TITLES;
    // Map creatorId -> [{title, date, tokens, tf}]
    this.store = new Map();
  }

  _tokenize(title) {
    return title
      .toLowerCase()
      .replace(/["'`“”‘’]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  _tf(tokens) {
    const tf = {};
    for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
    return tf;
  }

  async addTitle(creatorId, title, meta = {}) {
    const tokens = this._tokenize(title);
    const tf = this._tf(tokens);
    const entry = { title, date: meta.date || Date.now(), tokens, tf };
    const arr = this.store.get(creatorId) || [];
    arr.unshift(entry);
    if (arr.length > this.maxPerCreator) arr.pop();
    this.store.set(creatorId, arr);
    return entry;
  }

  async getTitles(creatorId, opts = {}) {
    const arr = this.store.get(creatorId) || [];
    if (opts.limit) return arr.slice(0, opts.limit);
    return arr.slice();
  }

  // Simple similarity: cosine on TF vectors (intersection only)
  async scoreAgainstCreator(creatorId, title) {
    const tokens = this._tokenize(title);
    const tf = this._tf(tokens);
    const creatorTitles = await this.getTitles(creatorId);
    if (creatorTitles.length === 0) return { score: 0, matches: [] };

    const dot = (a, b) => {
      let s = 0;
      for (const k in a) if (b[k]) s += a[k] * b[k];
      return s;
    };
    const norm = a => Math.sqrt(Object.values(a).reduce((s,v)=>s+v*v,0));

    const scores = creatorTitles.map(e => {
      const d = dot(tf, e.tf);
      const sc = d / (norm(tf) * norm(e.tf) || 1);
      return { title: e.title, date: e.date, score: sc };
    });

    // Aggregate: average top 5 scores
    scores.sort((a,b)=>b.score-a.score);
    const top = scores.slice(0,5);
    const avg = top.reduce((s,x)=>s+x.score,0)/ (top.length||1);
    return { score: avg, matches: top };
  }

  async clear() {
    this.store.clear();
  }
}

// Redis-backed simple JSON list per creator
class RedisRetriever {
  constructor(client, opts = {}) {
    this.client = client;
    this.maxPerCreator = opts.maxPerCreator || DEFAULT_MAX_TITLES;
    this.prefix = opts.prefix || 'retriever:';
  }

  _key(creatorId) { return this.prefix + creatorId; }

  async addTitle(creatorId, title, meta = {}) {
    const entry = { title, date: meta.date || Date.now() };
    const key = this._key(creatorId);
    const v = JSON.stringify(entry);
    // use LPUSH + LTRIM
    await this.client.lPush(key, v);
    await this.client.lTrim(key, 0, this.maxPerCreator - 1);
    return entry;
  }

  async getTitles(creatorId, opts = {}) {
    const key = this._key(creatorId);
    const end = opts.limit ? opts.limit - 1 : -1;
    const list = await this.client.lRange(key, 0, end);
    return list.map(x => JSON.parse(x));
  }

  async scoreAgainstCreator(creatorId, title) {
    // naive: load titles and reuse InMemory scoring logic
    const list = await this.getTitles(creatorId, { limit: this.maxPerCreator });
    // convert into TF vectors using same logic as InMemoryRetriever
    const mem = new InMemoryRetriever({ maxPerCreator: this.maxPerCreator });
    // add entries
    for (const e of list) {
      mem.addTitle(creatorId, e.title, { date: e.date });
    }
    return mem.scoreAgainstCreator(creatorId, title);
  }

  async clear() {
    // not implemented for safety
  }
}

// File-backed retriever wrapper
class FileRetrieverWrapper {
  constructor(opts = {}) { this.maxPerCreator = opts.maxPerCreator || DEFAULT_MAX_TITLES; }

  async addTitle(creatorId, title, meta = {}) {
    const entry = { title, date: meta.date || Date.now() };
    if (!fileStore) throw new Error('file retriever not available');
    await fileStore.append(creatorId, entry);
    return entry;
  }

  async getTitles(creatorId, opts = {}) {
    if (!fileStore) return [];
    const list = await fileStore.load(creatorId);
    // newest last in file; return reversed so newest first
    const arr = Array.isArray(list) ? list.slice().reverse() : [];
    if (opts.limit) return arr.slice(0, opts.limit);
    return arr;
  }

  async scoreAgainstCreator(creatorId, title) {
    const list = await this.getTitles(creatorId, { limit: this.maxPerCreator });
    const mem = new InMemoryRetriever({ maxPerCreator: this.maxPerCreator });
    for (const e of list) mem.addTitle(creatorId, e.title, { date: e.date });
    return mem.scoreAgainstCreator(creatorId, title);
  }

  async clear() {
    // no-op for file
  }
}

// Factory
function createRetriever(opts = {}) {
  // Try Redis if REDIS_URL is set and redis package is available
  const redisUrl = process.env.REDIS_URL || process.env.REDIS || null;
  if (redisUrl) {
    try {
      const { createClient } = require('redis');
      const client = createClient({ url: redisUrl });
      // connect lazily
      client.connect().catch(()=>{});
      return new RedisRetriever(client, opts);
    } catch (err) {
      // fall through
    }
  }

  if (fileStore) return new FileRetrieverWrapper(opts);
  return new InMemoryRetriever(opts);
}

module.exports = { createRetriever, InMemoryRetriever, default: InMemoryRetriever };
