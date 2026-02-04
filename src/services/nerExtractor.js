// Lightweight rule-based NER extractor.
// Returns an array of entity strings ordered by simple heuristics (capitalization frequency, regex matches).

function extractEntities(text, { topK = 6 } = {}) {
  if (!text) return [];
  const candidates = new Map();

  // 1) Regex for common entity patterns: dates, percentages, monetary, times, urls
  const patterns = [
    /\b(?:\d{1,2}[:/]\d{2}(?:[:/]\d{2})?)\b/g, // times/ratios
    /\b\d{1,3}(?:,\d{3})*(?:\.\d+)?%\b/g, // percentages
    /\b(?:\$|£|€)\s?\d+[\d,]*(?:\.\d+)?\b/g, // money
    /\b\d{4}\b/g, // year
  ];
  for (const p of patterns) {
    let m;
    while ((m = p.exec(text)) !== null) {
      const s = m[0].trim();
      candidates.set(s, (candidates.get(s)||0) + 3);
    }
  }

  // 2) Capitalized phrases heuristic (Proper nouns)
  // Find sequences of Title Case words (starting with capital letter, not at sentence start only)
  const capRegex = /(?:\b[A-Z][a-z0-9'\-]+(?:\s+|$)){1,4}/g;
  let m;
  while ((m = capRegex.exec(text)) !== null) {
    const s = m[0].trim();
    // ignore single-word sentence starts like "This"/"The" via small blacklist
    if (/^(The|A|An|This|That|These|Those|In|On|For|With|And|But|Or)$/.test(s)) continue;
    // stronger boost for capitalized phrases to prefer proper nouns
    candidates.set(s, (candidates.get(s)||0) + 4);
  }

  // 3) Frequent nouns: fallback to simple word frequency for longer words
  const words = text.replace(/[^a-zA-Z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
  const freq = {};
  for (const w of words) {
    if (w.length < 4) continue;
    const lw = w.toLowerCase();
    freq[lw] = (freq[lw]||0)+1;
  }
  for (const [w,c] of Object.entries(freq)) {
    if (c < 2) continue;
    candidates.set(w, (candidates.get(w)||0) + c);
  }

  // Sort candidates by score then by length (prefer longer, multi-word entities)
  const sorted = Array.from(candidates.entries()).sort((a,b)=>{
    if (b[1] !== a[1]) return b[1]-a[1];
    return b[0].length - a[0].length;
  }).map(x=>x[0]);

  return sorted.slice(0, topK);
}

module.exports = { extractEntities };
