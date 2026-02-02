const { words: stopwords } = require('./stopwords');

const STOP = new Set((stopwords || []).map(w => String(w).toLowerCase()));

// Extra structure tokens that often define reusable title formats
const STRUCTURE_WORDS = new Set([
  'how','why','what','when','where','who','which',
  'i','we','you','they','he','she','my','your','our',
  'vs','versus','review','tutorial','guide','tips','tricks','ways','things','reasons','mistakes','secrets',
  'best','worst','top','ranked','ranking',
  'tried','tested','spent','bought','built','made','quit','started',
  'for','in','on','at','to','from','with','without','and','or','but',
  'before','after','during','until','within',
  'day','days','week','weeks','month','months','year','years','hour','hours','minute','minutes',
  'here','heres',"here's",'here’s','this','that','these','those','now',
  'new','updated','update','finally'
]);

function stripEmoji(s) {
  return s.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '');
}

function normalizeWhitespace(s) {
  return s.replace(/\s+/g, ' ').trim();
}

function tokenize(title) {
  // Keep ? and ! as standalone markers; treat hyphens/dashes as spaces
  const clean = stripEmoji(String(title || ''))
    .replace(/[–—−]/g, '-')
    .replace(/\s*-\s*/g, ' ')
    .replace(/[^\w\s'?!$€£]/g, ' ');

  const tokens = [];
  // capture words and punctuation markers ? !
  const re = /\b[\w']+\b|[?!]/g;
  let m;
  while ((m = re.exec(clean)) !== null) tokens.push(m[0]);
  return tokens;
}

function isNumberToken(t) {
  return /^\d+$/.test(t);
}

function isYearToken(t) {
  return /^20\d{2}$/.test(t);
}

function isMoneyToken(t) {
  return /^[$€£]\d+(?:[.,]\d+)?$/.test(t);
}

function titleSignature(title) {
  const tokens = tokenize(title);

  const mapped = tokens.map(raw => {
    const t = raw.toLowerCase();
    if (t === '?' || t === '!') return t;

    if (isMoneyToken(raw)) return '{money}';
    if (isYearToken(raw)) return '{year}';
    if (isNumberToken(raw)) return '{#}';

    // normalize common numeric-ish tokens like "10x" or "3rd"
    if (/^\d+(x|th|st|nd|rd)$/i.test(raw)) return '{#}';

    if (STOP.has(t) || STRUCTURE_WORDS.has(t)) return t;

    // content word → placeholder
    return '{x}';
  });

  // Collapse repeated placeholders to keep templates readable
  const collapsed = [];
  for (const tok of mapped) {
    if (tok === '{x}' && collapsed[collapsed.length - 1] === '{x}') continue;
    collapsed.push(tok);
  }

  return normalizeWhitespace(collapsed.join(' '));
}

function computeViewsPerDay(video, now = Date.now()) {
  const published = new Date(video.publishedAt).getTime();
  const ageDays = Math.max(1, (now - published) / (1000 * 60 * 60 * 24));
  const v = Number(video.viewCount || 0);
  return v / ageDays;
}

function trimmedMean(values, trimPct = 0.1) {
  const arr = (values || []).filter(v => Number.isFinite(v)).sort((a, b) => a - b);
  if (arr.length === 0) return 0;

  const k = Math.floor(arr.length * trimPct);
  const slice = arr.slice(k, arr.length - k);
  const use = slice.length ? slice : arr;
  return use.reduce((s, v) => s + v, 0) / use.length;
}

function detectWinningFormats(videos, opts = {}) {
  const {
    minClusterSize = 3,
    trimPct = 0.1,
    outlierMultiplier = 1.5,
    minLift = 1.2,
    minOutlierHitRate = 0.34,
    now = Date.now()
  } = opts;

  const enriched = (videos || []).map(v => {
    const vpd = computeViewsPerDay(v, now);
    return {
      ...v,
      viewsPerDay: vpd,
      signature: titleSignature(v.title)
    };
  });

  const baseline = trimmedMean(enriched.map(v => v.viewsPerDay), trimPct) || 0;
  const outlierThreshold = baseline * outlierMultiplier;

  const clusters = new Map();
  for (const v of enriched) {
    const key = v.signature;
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key).push(v);
  }

  const formats = [];
  for (const [signature, items] of clusters.entries()) {
    if (items.length < minClusterSize) continue;

    const avgVpd = items.reduce((s, v) => s + v.viewsPerDay, 0) / items.length;
    const avgMultiplier = baseline > 0 ? avgVpd / baseline : 0;
    const outlierHits = items.filter(v => v.viewsPerDay >= outlierThreshold).length;
    const outlierHitRate = items.length ? outlierHits / items.length : 0;

    if (avgMultiplier < minLift) continue;
    if (outlierHitRate < minOutlierHitRate) continue;

    const examples = [...items]
      .sort((a, b) => b.viewsPerDay - a.viewsPerDay)
      .slice(0, 5)
      .map(v => ({
        id: v.id,
        title: v.title,
        publishedAt: v.publishedAt,
        viewCount: v.viewCount,
        viewsPerDay: Math.round(v.viewsPerDay)
      }));

    formats.push({
      signature,
      template: signature
        .replace(/\{x\}/g, '____')
        .replace(/\{#\}/g, 'N')
        .replace(/\{year\}/g, 'YYYY')
        .replace(/\{money\}/g, '$X'),
      count: items.length,
      baselineViewsPerDay: Math.round(baseline),
      avgViewsPerDay: Math.round(avgVpd),
      avgMultiplier: Math.round(avgMultiplier * 100) / 100,
      outlierHitRate: Math.round(outlierHitRate * 100) / 100,
      outlierHits,
      examples
    });
  }

  formats.sort((a, b) => (b.avgMultiplier - a.avgMultiplier) || (b.count - a.count));

  return {
    metric: 'viewsPerDay',
    baselineViewsPerDay: Math.round(baseline),
    outlierThresholdViewsPerDay: Math.round(outlierThreshold),
    winningFormats: formats
  };
}

module.exports = {
  titleSignature,
  detectWinningFormats,
  trimmedMean,
  computeViewsPerDay
};
