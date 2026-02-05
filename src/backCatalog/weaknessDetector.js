// Detect common title weaknesses and provide actionable suggestions.

const DEFAULT_POWER_WORDS = [
  'ultimate','best','worst','easy','simple','quick','fast','proven','secret','secrets','mistakes','avoid','fix',
  'new','surprising','shocking','truth','real','hidden','finally','beginner','advanced','complete'
];

const GENERIC_WORDS = [
  'vlog','video','stuff','things','update','thoughts','talking','chat','hangout','episode','part',
  'misc','random','day','days','week','weekly','my life','life update'
];

function clean(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function words(s) {
  return clean(s).toLowerCase().split(/[^a-z0-9']+/i).filter(Boolean);
}

function hasNumber(s) {
  return /\b\d+\b/.test(String(s || ''));
}

function hasPowerWord(s, powerWords = DEFAULT_POWER_WORDS) {
  const w = new Set(words(s));
  return powerWords.some((p) => w.has(p));
}

function isVague(s) {
  const t = clean(s).toLowerCase();
  if (!t) return true;
  // Very short / generic phrases are often vague
  if (t.length < 18) return true;
  const genericHits = GENERIC_WORDS.filter((g) => t.includes(g));
  return genericHits.length >= 1;
}

function guessMainKeyword(title) {
  const toks = words(title);
  // Remove very common stopwords
  const stop = new Set(['the','a','an','and','or','but','so','to','of','in','on','at','by','for','from','with','without','into','over','after','before','during','is','are','was','were','be','been','being','do','does','did','have','has','had','this','that','these','those','i','we','you','my','our','your','how','why','what','when','where','who','which','vs','versus']);
  const filtered = toks.filter((t) => !stop.has(t) && t.length >= 3);
  if (!filtered.length) return null;

  // Prefer earlier tokens and slightly longer ones
  const scored = filtered.map((t, i) => ({ t, score: (10 - Math.min(i, 10)) + Math.min(t.length, 10) / 5 }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].t;
}

function keywordEarly(title, keyword) {
  if (!keyword) return true;
  const t = clean(title).toLowerCase();
  const idx = t.indexOf(String(keyword).toLowerCase());
  if (idx < 0) return false;
  // Early = within first ~30 chars
  return idx <= 30;
}

function analyzeTitleWeakness(title, opts = {}) {
  const powerWords = Array.isArray(opts.powerWords) && opts.powerWords.length ? opts.powerWords : DEFAULT_POWER_WORDS;
  const t = clean(title);
  const flags = [];
  const suggestions = [];

  const len = t.length;
  if (len > 60) {
    flags.push('too_long');
    suggestions.push('Trim to ~45–60 characters; remove filler words and trailing clauses.');
  }
  if (len > 0 && len < 20) {
    flags.push('too_short');
    suggestions.push('Add specificity (who/what/why) so the viewer knows what they’ll get.');
  }

  if (!hasPowerWord(t, powerWords)) {
    flags.push('no_hook');
    suggestions.push('Add a hook/power word (e.g., “mistakes”, “secret”, “simple”, “fix”).');
  }

  if (!hasNumber(t)) {
    flags.push('no_number_or_specific_claim');
    suggestions.push('Consider a number or specific claim (e.g., “3 mistakes”, “in 10 minutes”, “$100 vs $1000”).');
  }

  if (isVague(t)) {
    flags.push('vague');
    suggestions.push('Replace generic words with concrete outcomes, constraints, or surprising details.');
  }

  const kw = guessMainKeyword(t);
  if (kw && !keywordEarly(t, kw)) {
    flags.push('keyword_not_early');
    suggestions.push('Move the main keyword/topic earlier in the title (first ~30 characters).');
  }

  return {
    title: t,
    length: len,
    mainKeyword: kw,
    flags: [...new Set(flags)],
    suggestions: [...new Set(suggestions)]
  };
}

module.exports = {
  analyzeTitleWeakness,
  guessMainKeyword,
  DEFAULT_POWER_WORDS
};
