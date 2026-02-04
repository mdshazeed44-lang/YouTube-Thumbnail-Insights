// Simple rule-based Named Entity Recognizer (NER)
// Goal: lightweight extractor for titles/topic enrichment.

function extractEntities(text) {
  if (!text) return [];
  // Normalize whitespace
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const entities = new Map();

  // 1) Capitalized sequences (naive proper-noun detection)
  // Match sequences of words starting with capital letter, allowing inner words like "iPhone" or "AI"
  const capSeqRegex = /(?:\b[A-Z][a-zA-Z0-9'\-]{1,}\b(?:\s+|$)){1,4}/g;
  let m;
  while ((m = capSeqRegex.exec(clean)) !== null) {
    const match = m[0].trim();
    // Exclude sentence-start single words that are common (a, The -> but those start uppercase only at sentences)
    if (match.length < 2) continue;
    // Filter out all-uppercase acronyms longer than 1 char? keep acronyms too
    entities.set(match, (entities.get(match) || 0) + 1);
  }

  // 2) Hashtag and @ mentions
  const tagRegex = /(?:#|@)([\w\-]{2,})/g;
  while ((m = tagRegex.exec(clean)) !== null) {
    entities.set(m[1], (entities.get(m[1]) || 0) + 1);
  }

  // 3) URLs hostnames (as brands)
  const urlRegex = /https?:\/\/([^\s/]+)|www\.([^\s/]+)/g;
  while ((m = urlRegex.exec(clean)) !== null) {
    const host = m[1] || m[2];
    if (host) {
      // strip common subdomains
      const h = host.replace(/^www\./i, '');
      entities.set(h, (entities.get(h) || 0) + 1);
    }
  }

  // 4) Simple known-entity hinting via capitalized single words (Apple, Google)
  // We'll keep any capitalized single-word tokens longer than 2 chars that appear >1 time or are in a small whitelist
  const whitelist = new Set(['Apple','Google','Microsoft','Amazon','Facebook','OpenAI','YouTube','Twitter','Meta','Tesla']);
  const tokenRegex = /\b([A-Z][a-zA-Z0-9\-]{2,})\b/g;
  const counts = {};
  while ((m = tokenRegex.exec(clean)) !== null) {
    const t = m[1];
    counts[t] = (counts[t] || 0) + 1;
  }
  Object.keys(counts).forEach(t => {
    if (counts[t] > 1 || whitelist.has(t)) entities.set(t, (entities.get(t) || 0) + counts[t]);
  });

  // Convert map to sorted array by score desc
  const results = Array.from(entities.entries())
    .map(([text, score]) => ({ text, score }))
    .sort((a,b) => b.score - a.score || a.text.localeCompare(b.text));

  return results.map(r => r.text);
}

module.exports = { extractEntities };
