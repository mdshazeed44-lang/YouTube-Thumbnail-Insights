const { analyzeTitleWeakness, guessMainKeyword, DEFAULT_POWER_WORDS } = require('./weaknessDetector');

function clamp01(x) {
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

function clean(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function titleCase(s) {
  const t = clean(s);
  if (!t) return '';
  return t[0].toUpperCase() + t.slice(1);
}

function hasNumber(s) {
  return /\b\d+\b/.test(String(s || ''));
}

function scoreTitleCandidate(title, { keyword } = {}) {
  const t = clean(title);
  if (!t) return 0;

  // Heuristic scoring focused on CTR-ish features.
  let score = 0.45;

  // length sweet spot
  if (t.length >= 28 && t.length <= 60) score += 0.18;
  else if (t.length > 60 && t.length <= 75) score -= 0.05;
  else if (t.length < 20) score -= 0.12;

  // keyword early
  if (keyword) {
    const idx = t.toLowerCase().indexOf(String(keyword).toLowerCase());
    if (idx >= 0 && idx <= 28) score += 0.14;
    else if (idx >= 0) score += 0.06;
    else score -= 0.08;
  }

  // numbers help
  if (hasNumber(t)) score += 0.10;

  // hook/power word
  const lower = t.toLowerCase();
  if (DEFAULT_POWER_WORDS.some((w) => lower.includes(w))) score += 0.10;

  // question mark often helps (not always)
  if (/\?$/.test(t)) score += 0.05;

  // avoid all-caps yelling
  if (/\b[A-Z]{4,}\b/.test(t)) score -= 0.06;

  return clamp01(score);
}

function extractTopicPhrase({ title, descriptionSnippet } = {}) {
  // Best-effort topic phrase for filling templates.
  const t = clean(title);
  const kw = guessMainKeyword(t);

  // Try to capture a short phrase around the keyword from the title.
  if (kw) {
    const tokens = t.split(/\s+/);
    const i = tokens.findIndex((x) => x.toLowerCase().includes(kw.toLowerCase()));
    if (i >= 0) {
      const start = Math.max(0, i - 1);
      const end = Math.min(tokens.length, i + 3);
      const phrase = tokens.slice(start, end).join(' ');
      return { keyword: kw, phrase: clean(phrase) };
    }
  }

  // Fallback to first meaningful words from description
  const d = clean(descriptionSnippet);
  if (d) {
    const first = d.split(/\.|\!|\?/)[0];
    const phrase = first.split(/\s+/).slice(0, 6).join(' ');
    const kw2 = guessMainKeyword(phrase);
    return { keyword: kw2 || null, phrase: clean(phrase) };
  }

  return { keyword: kw || null, phrase: kw || t.split(/\s+/).slice(0, 4).join(' ') };
}

function fillPattern(pattern, { phrase, keyword } = {}) {
  // Convert a channel pattern into a plausible title candidate.
  // Replace placeholders with the topic phrase / keyword.
  const p = clean(pattern);
  if (!p) return null;

  const kw = keyword || guessMainKeyword(phrase) || null;
  const topic = clean(phrase || kw || '');
  const n = 7;

  let out = p
    .replace(/\[Number\]/gi, String(n))
    .replace(/\[Year\]/gi, String(new Date().getFullYear()))
    .replace(/\[Duration\]/gi, '30 days')
    .replace(/\[Money\]/gi, '$100')
    .replace(/\[Proper\]/gi, titleCase(kw || topic))
    .replace(/\[Action\]/gi, 'doing')
    .replace(/\[Percent\]/gi, '50%')
    .replace(/\[X\]/gi, topic || (kw ? titleCase(kw) : 'this'));

  out = out.replace(/\s+/g, ' ').trim();

  // If we ended up with a very generic line, add the keyword.
  if (kw && !out.toLowerCase().includes(kw.toLowerCase())) {
    out = `${titleCase(kw)}: ${out}`;
  }

  return clean(out);
}

function generateTitleAlternatives(originalTitle, meta = {}, opts = {}) {
  const title = clean(originalTitle);
  const { descriptionSnippet = '' } = meta || {};
  const winningPatterns = Array.isArray(opts.winningPatterns) ? opts.winningPatterns : [];
  const maxSuggestions = typeof opts.maxSuggestions === 'number' ? opts.maxSuggestions : 5;

  const weak = analyzeTitleWeakness(title);
  const { keyword, phrase } = extractTopicPhrase({ title, descriptionSnippet });

  const candidates = [];

  // 1) Pattern-based candidates (if available)
  for (const p of winningPatterns.slice(0, 5)) {
    const pat = typeof p === 'string' ? p : (p && p.pattern ? p.pattern : '');
    const filled = fillPattern(pat, { phrase, keyword });
    if (filled) candidates.push(filled);

    // include variations if present
    const vars = (p && Array.isArray(p.variations)) ? p.variations : [];
    for (const v of vars.slice(0, 2)) {
      const filledVar = fillPattern(v, { phrase, keyword });
      if (filledVar) candidates.push(filledVar);
    }
  }

  // 2) Generic high-performing templates
  if (keyword) {
    candidates.push(`${titleCase(keyword)}: The 7 Mistakes Everyone Makes`);
    candidates.push(`How to ${titleCase(keyword)} (The Simple Way)`);
    candidates.push(`I Tried ${titleCase(keyword)} for 30 Days — Here’s What Happened`);
    candidates.push(`Stop Doing This If You Want Better ${titleCase(keyword)}`);
  } else {
    candidates.push('The 7 Mistakes Everyone Makes (And How to Fix Them)');
    candidates.push('How to Get Better Results (Simple, Proven Steps)');
  }

  // 3) If original lacks number/hook, push specific variants
  if (weak.flags.includes('no_number_or_specific_claim') && keyword) {
    candidates.push(`3 ${titleCase(keyword)} Tricks That Actually Work`);
  }
  if (weak.flags.includes('no_hook') && keyword) {
    candidates.push(`The Hidden Truth About ${titleCase(keyword)}`);
  }

  const uniq = [];
  const seen = new Set();
  for (const c of candidates.map(clean)) {
    if (!c) continue;
    const key = c.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    // avoid returning the exact original
    if (key === title.toLowerCase()) continue;
    uniq.push(c);
  }

  const scored = uniq
    .map((t) => ({ title: t, score: scoreTitleCandidate(t, { keyword }) }))
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, Math.max(3, Math.min(maxSuggestions, 7)));
}

module.exports = {
  generateTitleAlternatives,
  scoreTitleCandidate
};
