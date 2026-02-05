const { stopwords } = require('./stopwords');

const CLICKBAIT_WORDS = new Set([
  'shocking', 'surprising', 'unbelievable', 'secret', 'revealed', 'truth',
  'finally', 'insane', 'crazy', 'must', 'see', 'now', 'today', 'ever',
  'here', "here's", 'happened', 'reason', 'nobody', 'everyone'
]);

function normalizeText(s) {
  return String(s || '')
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ') // remove bracketed/parenthetical
    .replace(/[“”"'’]/g, '')
    .replace(/[^a-zA-Z0-9\s:-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(title) {
  const cleaned = normalizeText(title).toLowerCase();
  return cleaned.split(/\s+/).filter(Boolean);
}

function pickPrimaryPhrase(title, niche) {
  const cleaned = normalizeText(title);

  // Prefer the first clause before separators (often contains the core topic)
  const firstClause = cleaned.split(/\s[-:|]\s/)[0] || cleaned;

  const words = tokenize(firstClause)
    .filter(w => !stopwords.includes(w))
    .filter(w => !CLICKBAIT_WORDS.has(w))
    .filter(w => w.length > 1);

  // If we have very few words, fall back to full title tokens
  const fallbackWords = tokenize(cleaned)
    .filter(w => !stopwords.includes(w))
    .filter(w => !CLICKBAIT_WORDS.has(w))
    .filter(w => w.length > 1);

  const pool = words.length >= 2 ? words : fallbackWords;

  // Simple phrase: up to first 3 meaningful words
  const phrase = pool.slice(0, Math.min(3, pool.length)).join(' ').trim();

  const nicheClean = typeof niche === 'string' ? niche.trim() : '';
  if (nicheClean) {
    const nicheLower = nicheClean.toLowerCase();
    const phraseLower = phrase.toLowerCase();
    // If phrase already mentions niche, don't duplicate.
    if (phrase && !phraseLower.includes(nicheLower)) {
      return `${phrase} ${nicheClean}`.trim();
    }
  }

  return phrase || (nicheClean ? nicheClean : 'youtube');
}

function estimateSearchPotential(keyword, type) {
  const k = String(keyword || '').toLowerCase();
  const intentBoost = /(how to|tutorial|guide|tips|best|checklist|template|step by step)/.test(k);

  if (intentBoost) return 'high';
  if (type === 'question' || /^what|^why|^when|^where|^who/.test(k)) return 'medium';
  if (type === 'how-to') return 'high';
  if (type === 'long-tail') return k.split(/\s+/).length >= 4 ? 'medium' : 'low';
  return 'low';
}

function uniq(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const key = String(item).trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(String(item).trim());
  }
  return out;
}

function buildTitleWithKeywords(title, primaryKeyword, suggestions) {
  const t = String(title || '').trim();
  const pk = String(primaryKeyword || '').trim();
  if (!t) return pk;
  if (!pk) return t;

  const tLower = t.toLowerCase();
  const pkLower = pk.toLowerCase();
  if (tLower.includes(pkLower)) return t;

  // Prefer adding one high-intent phrase if available
  const best = Array.isArray(suggestions)
    ? suggestions.find(s => s && s.searchPotential === 'high')
    : null;

  const add = best && best.keyword ? best.keyword : pk;
  return `${t} | ${add}`;
}

function generateSeoKeywords({ title, niche, limit } = {}) {
  if (!title || typeof title !== 'string' || !title.trim()) {
    throw new Error('title string is required');
  }

  const max = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(50, Number(limit))) : 12;
  const primaryKeyword = pickPrimaryPhrase(title, niche);

  const base = primaryKeyword;
  const nicheClean = typeof niche === 'string' ? niche.trim() : '';

  const longTail = [
    `${base} for beginners`,
    `best ${base} tips`,
    `${base} step by step`,
    `${base} mistakes to avoid`,
    nicheClean ? `${base} in ${nicheClean}` : null
  ].filter(Boolean);

  const questions = [
    `What is ${base}?`,
    `Why ${base} matters`,
    `Is ${base} worth it?`,
    `How does ${base} work?`
  ];

  const howTo = [
    `How to ${base}`,
    `How to learn ${base}`,
    `How to improve ${base}`
  ];

  const related = [
    `${base} tutorial`,
    `${base} guide`,
    `${base} tips`,
    `${base} checklist`,
    `${base} 2026`,
    nicheClean && !String(base).toLowerCase().includes(nicheClean.toLowerCase()) ? `${nicheClean} ${base}` : null
  ].filter(Boolean);

  const merged = [
    ...longTail.map(k => ({ keyword: k, type: 'long-tail' })),
    ...questions.map(k => ({ keyword: k, type: 'question' })),
    ...howTo.map(k => ({ keyword: k, type: 'how-to' })),
    ...related.map(k => ({ keyword: k, type: 'related' }))
  ];

  // De-duplicate by keyword
  const uniqueKeywords = uniq(merged.map(m => m.keyword));
  const byKeyword = new Map(merged.map(m => [String(m.keyword).trim().toLowerCase(), m.type]));

  const suggestions = uniqueKeywords
    .map(k => {
      const type = byKeyword.get(String(k).trim().toLowerCase()) || 'related';
      return {
        keyword: k,
        type,
        searchPotential: estimateSearchPotential(k, type)
      };
    })
    // simple ranking: high > medium > low, then shorter phrases first
    .sort((a, b) => {
      const score = p => (p === 'high' ? 3 : p === 'medium' ? 2 : 1);
      const d = score(b.searchPotential) - score(a.searchPotential);
      if (d !== 0) return d;
      return a.keyword.split(/\s+/).length - b.keyword.split(/\s+/).length;
    })
    .slice(0, max);

  const titleWithKeywords = buildTitleWithKeywords(title, primaryKeyword, suggestions);

  return { primaryKeyword, suggestions, titleWithKeywords };
}

module.exports = {
  generateSeoKeywords,
  // exported for tests
  pickPrimaryPhrase,
  estimateSearchPotential
};
