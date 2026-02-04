// Simple in-memory retriever for creator-specific scoring
// Stores recent titles per creator and provides retrieval + TF vector helpers

const DEFAULT_MAX_TITLES = 200;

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

  addTitle(creatorId, title, meta = {}) {
    const tokens = this._tokenize(title);
    const tf = this._tf(tokens);
    const entry = { title, date: meta.date || Date.now(), tokens, tf };
    const arr = this.store.get(creatorId) || [];
    arr.unshift(entry);
    if (arr.length > this.maxPerCreator) arr.pop();
    this.store.set(creatorId, arr);
    return entry;
  }

  getTitles(creatorId, opts = {}) {
    const arr = this.store.get(creatorId) || [];
    if (opts.limit) return arr.slice(0, opts.limit);
    return arr.slice();
  }

  // Simple similarity: cosine on TF vectors (intersection only)
  scoreAgainstCreator(creatorId, title) {
    const tokens = this._tokenize(title);
    const tf = this._tf(tokens);
    const creatorTitles = this.getTitles(creatorId);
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

  clear() {
    this.store.clear();
  }
}

module.exports = InMemoryRetriever;
