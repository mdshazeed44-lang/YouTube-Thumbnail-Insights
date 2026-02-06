// Creator fingerprinting service
// Computes a style "fingerprint" from a creator's title history.
//
// TODO(analytics): Track which fingerprint features correlate with CTR in real channel data.
// TODO(OAuth): Replace raw channelId input with an authenticated channel context to avoid spoofing.

const DEFAULT_STOPWORDS = new Set([
  'the','a','an','and','or','but','to','of','in','on','at','for','from','with','without','vs','versus',
  'is','are','was','were','be','been','being','i','you','we','they','my','your','our','their',
  'this','that','these','those','it','its','as','by','how','what','why','when','where','who',
]);

const TONE_LEXICON = {
  positive: [
    'best','better','easy','simple','proven','ultimate','amazing','incredible','love','win','winning',
    'success','secret','secrets','hack','hacks','tips','tricks','guide','free','fast','quick','perfect',
  ],
  negative: [
    'worst','mistake','mistakes','wrong','never','stop','fail','failed','failure','scam','avoid',
    'problem','problems','hate','dont','don\'t','warning','broken','ruined'
  ],
  hype: [
    'shocking','insane','crazy','unbelievable','mindblowing','mind-blowing','epic','wild','brutal'
  ]
};

function normalizeTitle(t) {
  return String(t || '').replace(/\s+/g, ' ').trim();
}

function tokenize(title) {
  return normalizeTitle(title)
    .toLowerCase()
    .replace(/["'`“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function isQuestion(title) {
  const t = normalizeTitle(title);
  return /\?$/.test(t) || /^\s*(why|how|what|when|where|who)\b/i.test(t);
}

function isListicle(title) {
  const t = normalizeTitle(title);
  return /^\s*(top\s+)?\d+\b/.test(t) || /\b(ways|things|tips|tricks|reasons|secrets|mistakes)\b/i.test(t);
}

function isHowTo(title) {
  return /^\s*how\s+to\b/i.test(normalizeTitle(title));
}

function isVs(title) {
  return /\bvs\.?\b/i.test(normalizeTitle(title)) || /\bversus\b/i.test(normalizeTitle(title));
}

function isStoryHook(title) {
  return /^\s*(i\s+(tried|tested|spent|bought|made|built|quit|started)|my\s)\b/i.test(normalizeTitle(title));
}

function capitalizationStyle(title) {
  const t = normalizeTitle(title);
  if (!t) return 'unknown';

  const letters = t.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 6) {
    const upper = (letters.match(/[A-Z]/g) || []).length;
    if (upper / letters.length >= 0.85) return 'all_caps';
  }

  const words = t.split(/\s+/).filter(Boolean);
  const alphaWords = words.filter(w => /[A-Za-z]/.test(w));
  if (alphaWords.length === 0) return 'unknown';

  const capInitial = alphaWords.filter(w => /^[A-Z]/.test(w)).length;
  const capRatio = capInitial / alphaWords.length;
  if (capRatio >= 0.7) return 'title_case';
  if (capRatio <= 0.25) return 'sentence_case';
  return 'mixed';
}

function countPunctuation(title) {
  const t = String(title || '');
  return {
    hasQuestion: /\?/.test(t),
    hasExclamation: /!/.test(t),
    hasColon: /:/.test(t),
    hasDash: /[-–—]/.test(t),
    hasQuotes: /["“”'‘’]/.test(t),
    hasParens: /[()\[\]]/.test(t)
  };
}

function topNFromCounts(counts, n) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([key, count]) => ({ key, count }));
}

function computeNgrams(titles, { n = 2, topK = 12, stopwords = DEFAULT_STOPWORDS } = {}) {
  const counts = {};

  for (const title of titles) {
    const toks = tokenize(title).filter(w => !stopwords.has(w));
    for (let i = 0; i <= toks.length - n; i++) {
      const gram = toks.slice(i, i + n).join(' ');
      if (gram.length < 3) continue;
      counts[gram] = (counts[gram] || 0) + 1;
    }
  }

  return topNFromCounts(counts, topK);
}

function computeTone(titles) {
  const pos = new Set(TONE_LEXICON.positive);
  const neg = new Set(TONE_LEXICON.negative);
  const hype = new Set(TONE_LEXICON.hype);

  let posHits = 0;
  let negHits = 0;
  let hypeHits = 0;
  let tokenCount = 0;

  for (const title of titles) {
    const toks = tokenize(title);
    tokenCount += toks.length;
    for (const w of toks) {
      if (pos.has(w)) posHits++;
      if (neg.has(w)) negHits++;
      if (hype.has(w)) hypeHits++;
    }
  }

  const denom = Math.max(1, tokenCount);
  const raw = (posHits - negHits) / denom; // [-1..1] small
  const score01 = Math.max(0, Math.min(1, 0.5 + raw * 2));

  return {
    score01: +score01.toFixed(3),
    positiveHits: posHits,
    negativeHits: negHits,
    hypeHits
  };
}

function computeFingerprint(titles, opts = {}) {
  if (!Array.isArray(titles)) throw new TypeError('titles must be an array');
  const cleaned = titles.map(normalizeTitle).filter(Boolean);

  const fp = {
    count: cleaned.length,
    avgTitleLength: 0,
    length: {
      avgChars: 0,
      minChars: 0,
      maxChars: 0,
      p50Chars: 0,
      p75Chars: 0,
    },
    formats: {
      questionRate: 0,
      listicleRate: 0,
      howToRate: 0,
      vsRate: 0,
      storyHookRate: 0,
    },
    punctuation: {
      questionRate: 0,
      exclamationRate: 0,
      colonRate: 0,
      dashRate: 0,
      quotesRate: 0,
      parensRate: 0,
    },
    capitalization: {
      dominant: 'unknown',
      distribution: {
        all_caps: 0,
        title_case: 0,
        sentence_case: 0,
        mixed: 0,
        unknown: 0,
      },
    },
    tone: computeTone(cleaned),
    commonNgrams: {
      bigrams: [],
      trigrams: [],
    },
  };

  if (cleaned.length === 0) return fp;

  // length stats
  const lengths = cleaned.map(t => t.length).sort((a, b) => a - b);
  const sum = lengths.reduce((s, v) => s + v, 0);
  const pct = (p) => {
    const idx = Math.floor((lengths.length - 1) * p);
    return lengths[idx];
  };

  fp.avgTitleLength = +(sum / cleaned.length).toFixed(1);
  fp.length.avgChars = fp.avgTitleLength;
  fp.length.minChars = lengths[0];
  fp.length.maxChars = lengths[lengths.length - 1];
  fp.length.p50Chars = pct(0.5);
  fp.length.p75Chars = pct(0.75);

  // formats + punctuation + capitalization
  let q = 0, l = 0, h = 0, v = 0, s = 0;
  const pCounts = { q: 0, e: 0, c: 0, d: 0, qu: 0, pa: 0 };
  const capCounts = { all_caps: 0, title_case: 0, sentence_case: 0, mixed: 0, unknown: 0 };

  for (const t of cleaned) {
    if (isQuestion(t)) q++;
    if (isListicle(t)) l++;
    if (isHowTo(t)) h++;
    if (isVs(t)) v++;
    if (isStoryHook(t)) s++;

    const pc = countPunctuation(t);
    if (pc.hasQuestion) pCounts.q++;
    if (pc.hasExclamation) pCounts.e++;
    if (pc.hasColon) pCounts.c++;
    if (pc.hasDash) pCounts.d++;
    if (pc.hasQuotes) pCounts.qu++;
    if (pc.hasParens) pCounts.pa++;

    const cs = capitalizationStyle(t);
    capCounts[cs] = (capCounts[cs] || 0) + 1;
  }

  const rate = (x) => +(x / cleaned.length).toFixed(3);
  fp.formats.questionRate = rate(q);
  fp.formats.listicleRate = rate(l);
  fp.formats.howToRate = rate(h);
  fp.formats.vsRate = rate(v);
  fp.formats.storyHookRate = rate(s);

  fp.punctuation.questionRate = rate(pCounts.q);
  fp.punctuation.exclamationRate = rate(pCounts.e);
  fp.punctuation.colonRate = rate(pCounts.c);
  fp.punctuation.dashRate = rate(pCounts.d);
  fp.punctuation.quotesRate = rate(pCounts.qu);
  fp.punctuation.parensRate = rate(pCounts.pa);

  fp.capitalization.distribution = {
    all_caps: rate(capCounts.all_caps),
    title_case: rate(capCounts.title_case),
    sentence_case: rate(capCounts.sentence_case),
    mixed: rate(capCounts.mixed),
    unknown: rate(capCounts.unknown),
  };
  fp.capitalization.dominant = Object.entries(fp.capitalization.distribution)
    .sort((a, b) => b[1] - a[1])[0][0];

  // n-grams
  fp.commonNgrams.bigrams = computeNgrams(cleaned, { n: 2, topK: 12 });
  fp.commonNgrams.trigrams = computeNgrams(cleaned, { n: 3, topK: 12 });

  return fp;
}

function suggestTitlesForCreator(topic, fingerprint, { count = 8 } = {}) {
  const t = normalizeTitle(topic);
  if (!t) throw new Error('topic required');
  const fp = fingerprint || {};

  // choose preferred format by highest rate
  const formats = fp.formats || {};
  const formatOrder = [
    { key: 'listicleRate', label: 'listicle' },
    { key: 'questionRate', label: 'question' },
    { key: 'howToRate', label: 'howto' },
    { key: 'storyHookRate', label: 'story' },
    { key: 'vsRate', label: 'vs' },
  ].sort((a, b) => (formats[b.key] || 0) - (formats[a.key] || 0));

  const preferred = formatOrder[0]?.label || 'howto';

  const len = fp.length || {};
  const target = {
    min: Math.max(20, (len.p50Chars || 45) - 10),
    max: Math.min(85, (len.p75Chars || 60) + 10)
  };

  const base = [];
  base.push({ title: `How to ${t} (Step-by-Step)`, reason: 'How-to template' });
  base.push({ title: `The Truth About ${t}`, reason: 'Contrarian/curiosity' });
  base.push({ title: `${t}: What Nobody Tells You`, reason: 'Curiosity gap' });
  base.push({ title: `I Tried ${t} for 7 Days — Here’s What Happened`, reason: 'Story hook' });
  base.push({ title: `${t} vs ${t} — Which Should You Choose?`, reason: 'Comparison hook' });
  base.push({ title: `Stop Doing This When You ${t}`, reason: 'Negative hook' });
  base.push({ title: `The Fastest Way to ${t}`, reason: 'Speed promise' });

  const specialized = [];
  if (preferred === 'listicle') {
    specialized.push({ title: `7 Ways to ${t} That Actually Work`, reason: 'Matches creator listicle preference' });
    specialized.push({ title: `Top 10 ${t} Mistakes (And How to Fix Them)`, reason: 'Matches creator listicle preference' });
  } else if (preferred === 'question') {
    specialized.push({ title: `Why Is ${t} So Hard? (And What to Do Instead)`, reason: 'Matches creator question preference' });
    specialized.push({ title: `Is ${t} Worth It? Here’s the Real Answer`, reason: 'Matches creator question preference' });
  } else if (preferred === 'story') {
    specialized.push({ title: `I Spent 30 Days on ${t} — The Results Surprised Me`, reason: 'Matches creator story-hook preference' });
  } else if (preferred === 'vs') {
    specialized.push({ title: `${t} vs The Old Way — The Difference Is Huge`, reason: 'Matches creator comparison preference' });
  } else {
    specialized.push({ title: `How to ${t} in 10 Minutes`, reason: 'Matches creator how-to preference' });
  }

  // Light length filter
  const all = [...specialized, ...base];
  const dedup = Array.from(new Map(all.map(x => [x.title, x])).values());

  const filtered = dedup.filter(x => x.title.length >= target.min && x.title.length <= target.max);
  const final = (filtered.length ? filtered : dedup).slice(0, count);

  return final;
}

module.exports = {
  computeFingerprint,
  suggestTitlesForCreator,
  // export helpers for unit tests
  _private: {
    tokenize,
    isQuestion,
    isListicle,
    isHowTo,
    computeNgrams,
  }
};
