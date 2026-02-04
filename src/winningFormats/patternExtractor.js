// Extract readable title "templates" / structural patterns.
// Lightweight heuristics (no ML): normalize punctuation, keep structural words, replace content words with placeholders.

const STOPWORDS = new Set(
  [
    'the','a','an','and','or','but','so','because','as','if','then',
    'to','of','in','on','at','by','for','from','with','without','into','over','after','before','during','under','within','between',
    'i','me','my','mine','we','us','our','you','your','yours','he','him','his','she','her','hers','they','them','their','theirs',
    'this','that','these','those','here','there','now','today',
    'is','are','was','were','be','been','being','do','does','did','doing','have','has','had',
    'what','why','how','when','where','who','which',
    'vs','versus'
  ].map((w) => w.toLowerCase())
);

const STRUCTURE_WORDS = new Set(
  [
    'how','why','what','when','where','who','which',
    'review','reviews','tutorial','guide','tips','tricks','ways','things','reasons','mistakes','secrets',
    'best','worst','top','ranked','ranking',
    'i','we','my','your','our',
    'tried','tested','spent','bought','built','made','quit','started','learned',
    'can','should','must','never','always','finally'
  ].map((w) => w.toLowerCase())
);

const DURATION_UNITS = new Set([
  'minute','minutes','min','mins',
  'hour','hours','hr','hrs',
  'day','days',
  'week','weeks',
  'month','months',
  'year','years'
]);

function stripEmoji(s) {
  return String(s || '').replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '');
}

function cleanTitle(s) {
  return stripEmoji(String(s || ''))
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/[–—−]/g, '-')
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(title) {
  const s = cleanTitle(title)
    .replace(/\$/g, ' $')
    .replace(/€/g, ' €')
    .replace(/£/g, ' £')
    .replace(/[%]/g, ' %')
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'")
    .replace(/[^\w\s'?!$€£%\-]/g, ' ');

  const re = /\b[\w']+\b|[?!]|\-|[$€£]|%/g;
  const out = [];
  let m;
  while ((m = re.exec(s)) !== null) out.push(m[0]);
  return out;
}

function isYear(t) {
  return /^20\d{2}$/.test(t);
}

function isNumber(t) {
  return /^\d+$/.test(t);
}

function isOrdinal(t) {
  return /^\d+(st|nd|rd|th)$/i.test(t);
}

function isPercent(t) {
  return /^\d+%$/.test(t);
}

function placeholderForToken(tokens, idx) {
  const raw = tokens[idx];
  const t = String(raw);

  if (t === '?' || t === '!' || t === '-') return t;

  if (isYear(t)) return '[Year]';

  // money
  if (/^[$€£]\d+(?:[.,]\d+)?$/.test(t)) return '[Money]';
  if ((t === '$' || t === '€' || t === '£') && /^\d+(?:[.,]\d+)?$/.test(tokens[idx + 1] || '')) return '[Money]';

  // percent
  if (isPercent(t)) return '[Percent]';

  // numeric
  if (isNumber(t) || isOrdinal(t) || /^\d+x$/i.test(t)) return '[Number]';

  const lower = t.toLowerCase();

  // duration: "30 days" / "3 months" (handled earlier in extractPattern too)
  if (DURATION_UNITS.has(lower)) return '[Duration]';

  if (STOPWORDS.has(lower) || STRUCTURE_WORDS.has(lower)) return lower;

  // Capitalized (not first word) → often person/thing
  if (t.length >= 2 && t[0] === t[0].toUpperCase() && t.slice(1).toLowerCase() === t.slice(1) && idx > 0) {
    return '[Proper]';
  }

  // gerund-ish
  if (lower.endsWith('ing') && lower.length > 5) return '[Action]';

  return '[X]';
}

function collapsePlaceholders(tokens) {
  const out = [];
  const isPH = (x) => x && x.startsWith('[') && x.endsWith(']');

  for (const tok of tokens) {
    const prev = out[out.length - 1];

    // collapse repeated placeholders to keep patterns readable
    if (isPH(tok) && isPH(prev) && tok === prev) continue;
    if (tok === '[X]' && prev === '[X]') continue;

    out.push(tok);
  }

  return out;
}

function tokensToPattern(tokens) {
  const s = (tokens || [])
    .filter(Boolean)
    .join(' ')
    .replace(/\s+\?/g, '?')
    .replace(/\s+!/g, '!')
    .replace(/\s+-\s+/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();

  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

function extractPattern(title) {
  const toks = tokenize(title);

  const mapped = [];
  for (let i = 0; i < toks.length; i++) {
    // swallow "$" + number as one [Money]
    if ((toks[i] === '$' || toks[i] === '€' || toks[i] === '£') && /^\d+(?:[.,]\d+)?$/.test(toks[i + 1] || '')) {
      mapped.push('[Money]');
      i += 1;
      continue;
    }

    // swallow number + duration unit as one [Duration]
    if ((isNumber(toks[i]) || isOrdinal(toks[i])) && DURATION_UNITS.has(String(toks[i + 1] || '').toLowerCase())) {
      mapped.push('[Duration]');
      i += 1;
      continue;
    }

    mapped.push(placeholderForToken(toks, i));
  }

  const collapsed = collapsePlaceholders(mapped);
  return tokensToPattern(collapsed);
}

function extractPatterns(videos) {
  const items = Array.isArray(videos) ? videos : [];
  return items.map((v) => ({
    ...v,
    pattern: extractPattern(v.title)
  }));
}

function suggestVariations(pattern) {
  const p = String(pattern || '').trim();
  if (!p) return [];

  const variations = [];

  if (/^How\b/i.test(p)) {
    variations.push(p.replace(/^How\b/i, 'How to'));
    variations.push(p.replace(/^How\b/i, 'How I'));
  } else if (/\bTop\b/i.test(p) || /^\[Number\]/.test(p)) {
    variations.push(p.replace(/\bTop\b/i, '[Number]'));
    variations.push(`The [Number] ${p.replace(/^\[Number\]\s*/i, '').replace(/^Top\s*\[Number\]\s*/i, '')}`.trim());
  } else if (/^I\b/i.test(p)) {
    variations.push(p.replace(/^I\b/i, 'We'));
    variations.push(p.replace(/^I\b/i, 'I tried'));
  } else {
    variations.push(`Why ${p}`);
    variations.push(`${p} (in [Niche])`);
  }

  return [...new Set(variations.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean))].slice(0, 3);
}

module.exports = {
  extractPattern,
  extractPatterns,
  suggestVariations
};
