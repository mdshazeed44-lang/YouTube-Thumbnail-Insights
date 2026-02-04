// src/topicExtractor.js
// Lightweight topic extraction from transcript text.
// No external NLP libs: uses token frequency + n-gram phrases + simple entity heuristics.

const DEFAULT_STOPWORDS = new Set([
  // articles/conjunctions/prepositions
  'a','an','the','and','or','but','if','then','so','to','of','in','on','for','with','is','are','was','were','be','been','being',
  'by','that','this','it','as','at','from','into','about','than','too','very','just','not','no','yes',
  // pronouns/common verbs
  'i','you','he','she','we','they','me','my','your','our','their','him','her','them',
  'do','does','did','doing','done','have','has','had','having','can','could','will','would','should','may','might','must',
  // filler
  'um','uh','like','okay','ok','right','really','basically','actually','literally','kind','kinda','sort','sorta',
  'here','there','today','now','gonna','wanna','gotta','let','lets',
]);

function normalizeText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function tokenize(text) {
  // Lowercase tokens with digits allowed.
  // Keep words like "chatgpt"; split on non-alphanumerics.
  return normalizeText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function rankEntries(countMap, { minCount = 1 } = {}) {
  return Object.entries(countMap)
    .filter(([, c]) => c >= minCount)
    .sort((a, b) => {
      const cd = b[1] - a[1];
      if (cd !== 0) return cd;
      // deterministic tie-break
      return a[0].localeCompare(b[0]);
    });
}

function extractEntities(originalText) {
  const text = String(originalText || '');
  if (!text.trim()) return [];

  const entities = new Map(); // entity -> score

  // Multi-word proper nouns: "Elon Musk", "New York"
  // Keep up to 4 words; ignore phrases starting with common sentence openers.
  const forbiddenPhraseStarts = new Set(['Today','Now','Okay','Ok','So','And','But','Then','Well','We','I']);
  const properPhraseRe = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/g;
  for (const m of text.matchAll(properPhraseRe)) {
    const ent = m[1].trim();
    if (ent.length < 3) continue;
    const parts = ent.split(/\s+/);
    const first = parts[0];
    if (forbiddenPhraseStarts.has(first)) {
      // Salvage: "Today Elon Musk" -> "Elon Musk"
      if (parts.length >= 3) {
        const rest = parts.slice(1).join(' ');
        entities.set(rest, (entities.get(rest) || 0) + 3);
      }
      continue;
    }
    entities.set(ent, (entities.get(ent) || 0) + 3);
  }

  // Acronyms: "NASA", "AI", "GPU", allow digits at end.
  const acronymRe = /\b([A-Z]{2,}(?:\d+)?)\b/g;
  for (const m of text.matchAll(acronymRe)) {
    const ent = m[1].trim();
    if (ent.length < 2) continue;
    entities.set(ent, (entities.get(ent) || 0) + 2);
  }

  // CamelCase-ish product names: "iPhone", "ChatGPT", "YouTube"
  // Allow trailing capital (e.g. SpaceX)
  const camelRe = /\b([A-Za-z]+[A-Z][A-Za-z0-9]*)\b/g;
  for (const m of text.matchAll(camelRe)) {
    const ent = m[1].trim();
    if (ent.length < 3) continue;
    entities.set(ent, (entities.get(ent) || 0) + 2);
  }

  // Single capitalized words that aren't just sentence starts are hard.
  // We include them at low score but de-emphasize common ones.
  const commonCaps = new Set(['I', 'Today', 'Now', 'Okay', 'Ok', 'Yes', 'No']);
  const singleCapRe = /(^|[.!?]\s+)([A-Z][a-z]{2,})\b/g;
  // sentence-start capture; we do NOT add these.
  // Instead, look for capitalized tokens preceded by a word char/space (not start of sentence).
  const midCapRe = /\b([A-Z][a-z]{2,})\b/g;
  for (const m of text.matchAll(midCapRe)) {
    const ent = m[1];
    if (commonCaps.has(ent)) continue;
    // if it's part of a longer proper phrase we already captured, skip
    // (we'll keep longer entities preferentially)
    entities.set(ent, (entities.get(ent) || 0) + 1);
  }

  // Remove sentence-start-only caps by subtracting occurrences captured by singleCapRe.
  for (const m of text.matchAll(singleCapRe)) {
    const ent = m[2];
    if (entities.has(ent)) entities.set(ent, Math.max(0, entities.get(ent) - 1));
  }

  // Prefer longer entities and higher score.
  return Array.from(entities.entries())
    .filter(([e, s]) => s > 0 && e.length >= 2)
    .sort((a, b) => {
      const sd = b[1] - a[1];
      if (sd !== 0) return sd;
      const ld = b[0].length - a[0].length;
      if (ld !== 0) return ld;
      return a[0].localeCompare(b[0]);
    })
    .map(([e]) => e)
    .filter((e, idx, arr) => {
      // Remove single-word entities that are contained in a multi-word entity.
      if (!e.includes(' ')) {
        return !arr.some((other) => other !== e && other.includes(' ') && other.split(/\s+/).includes(e));
      }
      return true;
    })
    .slice(0, 20);
}

function extractTopics(transcriptText, opts = {}) {
  const stopwords = opts.stopwords || DEFAULT_STOPWORDS;
  const maxKeywords = opts.maxKeywords || 15;
  const maxSubtopics = opts.maxSubtopics || 8;
  const maxEntities = opts.maxEntities || 12;

  const original = normalizeText(transcriptText);
  if (!original) {
    return { mainTopic: '', subtopics: [], entities: [], keywords: [] };
  }

  const tokens = tokenize(original);

  const unigram = Object.create(null);
  for (const t of tokens) {
    if (t.length < 3) continue;
    if (stopwords.has(t)) continue;
    unigram[t] = (unigram[t] || 0) + 1;
  }

  const filtered = tokens.filter((t) => t.length >= 3 && !stopwords.has(t));

  const bigram = Object.create(null);
  const trigram = Object.create(null);
  for (let i = 0; i < filtered.length - 1; i++) {
    const bg = `${filtered[i]} ${filtered[i + 1]}`;
    bigram[bg] = (bigram[bg] || 0) + 1;

    if (i < filtered.length - 2) {
      const tg = `${filtered[i]} ${filtered[i + 1]} ${filtered[i + 2]}`;
      trigram[tg] = (trigram[tg] || 0) + 1;
    }
  }

  const rankedUni = rankEntries(unigram, { minCount: 1 });
  const rankedBi = rankEntries(bigram, { minCount: 2 });
  const rankedTri = rankEntries(trigram, { minCount: 2 });

  const keywords = rankedUni.slice(0, maxKeywords).map(([t]) => t);

  // Build subtopics from a mix of strong phrases and remaining keywords.
  const subtopics = [];
  const pushUnique = (s) => {
    const v = String(s || '').trim();
    if (!v) return;
    if (subtopics.includes(v)) return;
    subtopics.push(v);
  };

  for (const [p] of rankedTri.slice(0, 3)) pushUnique(p);
  for (const [p] of rankedBi.slice(0, 5)) pushUnique(p);
  for (const k of keywords) pushUnique(k);

  const mainTopic = keywords[0] || (subtopics[0] || '');

  const cleanSubtopics = subtopics
    .filter((s) => s !== mainTopic)
    .slice(0, maxSubtopics);

  const entities = extractEntities(transcriptText).slice(0, maxEntities);

  return {
    mainTopic,
    subtopics: cleanSubtopics,
    entities,
    keywords,
  };
}

module.exports = { extractTopics, DEFAULT_STOPWORDS, tokenize, extractEntities };
