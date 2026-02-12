#!/usr/bin/env node
/**
 * Bottom-Up Pattern Discovery — No predefined templates.
 * Discovers what's actually working from 1,500+ outlier titles.
 */

const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'data', 'outlier-scanner.db'), { readonly: true });

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 0: Load all outliers
// ═══════════════════════════════════════════════════════════════════════════════

const outliers = db.prepare(`
  SELECT o.title, o.video_id, o.multiplier, o.views, o.channel_id, o.tier,
         c.name as channel_name, c.niche_id, n.label as niche, c.subscriber_count
  FROM outliers o
  JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON c.niche_id = n.id
  WHERE c.pipeline_status = 'ready'
  ORDER BY o.multiplier DESC
`).all();

console.log(`\n${'═'.repeat(70)}`);
console.log(`BOTTOM-UP PATTERN DISCOVERY — ${outliers.length} outliers`);
console.log(`${'═'.repeat(70)}\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1: Structural Fingerprinting
// ═══════════════════════════════════════════════════════════════════════════════

// Common English stop words to keep as structural
const STRUCTURAL = new Set([
  'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'his', 'her', 'our', 'their',
  'the', 'a', 'an', 'this', 'that', 'these', 'those',
  'is', 'are', 'was', 'were', 'be', 'been', 'am',
  'do', 'does', 'did', 'don\'t', 'doesn\'t', 'didn\'t',
  'have', 'has', 'had', 'haven\'t', 'hasn\'t',
  'will', 'won\'t', 'would', 'wouldn\'t', 'can', 'can\'t', 'could', 'couldn\'t',
  'should', 'shouldn\'t', 'must', 'need', 'might',
  'how', 'what', 'why', 'when', 'where', 'who', 'which',
  'to', 'for', 'with', 'from', 'in', 'on', 'at', 'by', 'of', 'about',
  'and', 'or', 'but', 'not', 'no', 'if', 'so', 'than', 'just',
  'all', 'every', 'any', 'some', 'most', 'many', 'few', 'more', 'less',
  'never', 'always', 'still', 'already', 'now', 'then', 'here', 'there',
  'only', 'even', 'also', 'too', 'very', 'really', 'actually',
  'up', 'out', 'off', 'over', 'into', 'after', 'before',
  'new', 'old', 'best', 'worst', 'first', 'last', 'next',
  'big', 'small', 'good', 'bad', 'free', 'full', 'real',
  'stop', 'start', 'get', 'got', 'make', 'made', 'take', 'took',
  'try', 'tried', 'buy', 'bought', 'use', 'used', 'build', 'built',
  'learn', 'know', 'think', 'want', 'like', 'said', 'says',
  'way', 'thing', 'things', 'time', 'day', 'days', 'year', 'years',
  'week', 'weeks', 'month', 'months', 'hour', 'hours', 'minute', 'minutes',
  'vs', 'versus',
]);

// High-signal action verbs to preserve
const ACTION_VERBS = new Set([
  'tried', 'built', 'made', 'spent', 'quit', 'survived', 'tested',
  'bought', 'replaced', 'reviewed', 'explained', 'reacts', 'reveals',
  'asked', 'created', 'designed', 'destroyed', 'discovered', 'exposed',
  'hacked', 'invented', 'launched', 'learned', 'lived', 'lost',
  'mastered', 'ranked', 'rebuilt', 'recovered', 'started', 'stopped',
  'switched', 'transformed', 'turned', 'upgraded', 'went',
]);

// Superlatives to tag
const SUPERLATIVES = new Set([
  'best', 'worst', 'most', 'least', 'biggest', 'smallest', 'cheapest',
  'fastest', 'slowest', 'easiest', 'hardest', 'craziest', 'weirdest',
  'ultimate', 'complete', 'perfect', 'insane', 'incredible', 'amazing',
]);

// Emotional/power words
const POWER_WORDS = new Set([
  'shocking', 'insane', 'incredible', 'unbelievable', 'secret', 'hidden',
  'truth', 'real', 'actually', 'finally', 'never', 'always', 'wrong',
  'dead', 'dying', 'over', 'broke', 'ruined', 'destroyed', 'exposed',
  'scam', 'hack', 'cheat', 'illegal', 'banned', 'controversial',
]);

function fingerprint(title) {
  // Strip emojis and special unicode
  let clean = title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim();
  // Strip leading/trailing punctuation noise
  clean = clean.replace(/^[^a-zA-Z0-9]+/, '').replace(/[^a-zA-Z0-9)!?]+$/, '');
  
  if (!clean || clean.length < 5) return null;
  
  // Check if title is primarily non-Latin (skip for fingerprinting)
  const latinChars = (clean.match(/[a-zA-Z]/g) || []).length;
  if (latinChars / clean.length < 0.5) return null;
  
  const tokens = clean.split(/\s+/);
  const fp = [];
  
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const lower = tok.toLowerCase().replace(/[^a-z']/g, '');
    
    // Replace dollar amounts → [AMOUNT]
    if (/^\$[\d,.]+[KkMmBb]?$/.test(tok) || /^[\d,.]+[KkMmBb]?\+?$/.test(tok) && tok.length > 3) {
      fp.push('[AMOUNT]');
      continue;
    }
    
    // Replace pure numbers → [NUMBER]
    if (/^\d+[\d,.]*%?$/.test(tok)) {
      fp.push('[NUMBER]');
      continue;
    }
    
    // Replace years → [YEAR]
    if (/^(?:19|20)\d{2}[)!,.:;]?$/.test(tok)) {
      fp.push('[YEAR]');
      continue;
    }
    
    // Replace time durations → [DURATION]  
    if (/^\d+\s*(?:days?|weeks?|months?|years?|hours?|mins?|minutes?|seconds?)$/i.test(tok)) {
      fp.push('[DURATION]');
      continue;
    }
    // Also catch "30" followed by "days" etc
    if (/^\d+$/.test(tok) && i + 1 < tokens.length && 
        /^(?:days?|weeks?|months?|years?|hours?|mins?|minutes?|seconds?)$/i.test(tokens[i+1])) {
      fp.push('[DURATION]');
      i++; // skip next
      continue;
    }
    
    // Keep structural/stop words as-is (lowercase)
    if (STRUCTURAL.has(lower)) {
      // Check if it's ALL CAPS (emphasis signal)
      if (tok === tok.toUpperCase() && tok.length > 2) {
        fp.push(lower.toUpperCase());
      } else {
        fp.push(lower);
      }
      continue;
    }
    
    // Keep action verbs
    if (ACTION_VERBS.has(lower)) {
      fp.push(lower);
      continue;
    }
    
    // Tag superlatives
    if (SUPERLATIVES.has(lower)) {
      fp.push('[SUPERLATIVE]');
      continue;
    }
    
    // Replace separator patterns
    if (/^[—–\-:|]$/.test(tok) || tok === '|' || tok === '-' || tok === '—') {
      fp.push('—');
      continue;
    }
    
    // Strip parenthetical content
    if (tok.startsWith('(')) {
      // Skip until closing paren
      while (i < tokens.length && !tokens[i].endsWith(')')) i++;
      fp.push('[ASIDE]');
      continue;
    }
    
    // Everything else → [X] (but collapse consecutive [X]s)
    if (fp.length === 0 || fp[fp.length - 1] !== '[X]') {
      fp.push('[X]');
    }
  }
  
  // Collapse adjacent [X] [X] → [X]
  const collapsed = [];
  for (const t of fp) {
    if (t === '[X]' && collapsed.length > 0 && collapsed[collapsed.length - 1] === '[X]') continue;
    collapsed.push(t);
  }
  
  const result = collapsed.join(' ');
  
  // Must have at least 1 structural word and not be all placeholders
  const structCount = collapsed.filter(t => !t.startsWith('[') && t !== '—').length;
  if (structCount < 1) return null;
  if (result.length < 3) return null;
  
  return result;
}

// Generate fingerprints for all outliers
const fingerprinted = [];
const skipped = [];

for (const o of outliers) {
  const fp = fingerprint(o.title);
  if (fp) {
    fingerprinted.push({ ...o, fingerprint: fp });
  } else {
    skipped.push(o);
  }
}

console.log(`Fingerprinted: ${fingerprinted.length} / ${outliers.length} (${skipped.length} skipped — non-Latin/too short)`);

// Group by fingerprint
const groups = new Map();
for (const o of fingerprinted) {
  if (!groups.has(o.fingerprint)) {
    groups.set(o.fingerprint, []);
  }
  groups.get(o.fingerprint).push(o);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1b: Fuzzy grouping — merge fingerprints that differ by only 1 token
// ═══════════════════════════════════════════════════════════════════════════════

function fpTokens(fp) { return fp.split(' '); }

function fpSimilarity(fp1, fp2) {
  const t1 = fpTokens(fp1);
  const t2 = fpTokens(fp2);
  // Must be same length ± 1
  if (Math.abs(t1.length - t2.length) > 1) return 0;
  
  // Use shorter as base
  const shorter = t1.length <= t2.length ? t1 : t2;
  const longer = t1.length <= t2.length ? t2 : t1;
  
  if (shorter.length === longer.length) {
    // Same length — count differing positions
    let diffs = 0;
    for (let i = 0; i < shorter.length; i++) {
      if (shorter[i] !== longer[i]) diffs++;
    }
    return diffs <= 1 ? (shorter.length - diffs) / shorter.length : 0;
  }
  
  // Different length by 1 — check if it's just an extra [X]
  let matches = 0;
  let si = 0, li = 0;
  while (si < shorter.length && li < longer.length) {
    if (shorter[si] === longer[li]) {
      matches++;
      si++;
      li++;
    } else {
      li++; // skip the extra token in longer
    }
  }
  return matches >= shorter.length - 1 ? matches / longer.length : 0;
}

// Merge small groups into larger similar ones
const sortedGroups = Array.from(groups.entries())
  .sort((a, b) => b[1].length - a[1].length);

const mergedGroups = new Map();
const fpMapping = new Map(); // maps fingerprint -> canonical fingerprint

for (const [fp, videos] of sortedGroups) {
  // Check if this fp can merge into an existing group
  let merged = false;
  for (const [canonFp, canonVideos] of mergedGroups) {
    if (fpSimilarity(fp, canonFp) >= 0.8) {
      canonVideos.push(...videos);
      fpMapping.set(fp, canonFp);
      merged = true;
      break;
    }
  }
  if (!merged) {
    mergedGroups.set(fp, [...videos]);
    fpMapping.set(fp, fp);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 2: Performance Ranking
// ═══════════════════════════════════════════════════════════════════════════════

const patterns = [];

for (const [fp, videos] of mergedGroups) {
  if (videos.length < 2) continue; // Need 2+ matches
  
  const multipliers = videos.map(v => v.multiplier);
  const avgMult = multipliers.reduce((s, m) => s + m, 0) / multipliers.length;
  const medianMult = multipliers.sort((a, b) => a - b)[Math.floor(multipliers.length / 2)];
  const channels = new Set(videos.map(v => v.channel_id));
  const niches = new Set(videos.map(v => v.niche).filter(Boolean));
  
  // Performance score: weights multiplier heavily
  const score = (avgMult * 0.6) + (channels.size * 0.2 * 5) + (videos.length * 0.2 * 2);
  
  // Best example = highest multiplier
  const bestExample = videos.reduce((best, v) => v.multiplier > best.multiplier ? v : best);
  
  patterns.push({
    fingerprint: fp,
    video_count: videos.length,
    channel_count: channels.size,
    niche_count: niches.size,
    niches: Array.from(niches),
    avg_multiplier: Math.round(avgMult * 100) / 100,
    median_multiplier: Math.round(medianMult * 100) / 100,
    score: Math.round(score * 100) / 100,
    best_example: bestExample.title,
    best_multiplier: Math.round(bestExample.multiplier * 100) / 100,
    best_channel: bestExample.channel_name,
    all_titles: videos.map(v => ({ title: v.title, multiplier: Math.round(v.multiplier * 10) / 10, channel: v.channel_name }))
      .sort((a, b) => b.multiplier - a.multiplier),
  });
}

patterns.sort((a, b) => b.score - a.score);

// Report
const totalMatched = patterns.reduce((s, p) => s + p.video_count, 0);

console.log(`\n${'═'.repeat(70)}`);
console.log(`PHASE 2: DISCOVERED PATTERNS — ${patterns.length} patterns, ${totalMatched}/${fingerprinted.length} matched (${Math.round(totalMatched/fingerprinted.length*100)}%)`);
console.log(`${'═'.repeat(70)}\n`);

console.log('TOP 40 PATTERNS BY PERFORMANCE SCORE:\n');
console.log(`${'Rank'.padStart(4)} | ${'Score'.padStart(7)} | ${'Avg ×'.padStart(7)} | ${'Vid'.padStart(4)} | ${'Ch'.padStart(3)} | ${'Nich'.padStart(4)} | Fingerprint`);
console.log(`${'—'.repeat(100)}`);

for (let i = 0; i < Math.min(40, patterns.length); i++) {
  const p = patterns[i];
  console.log(
    `${(i+1+'').padStart(4)} | ${p.score.toFixed(1).padStart(7)} | ${p.avg_multiplier.toFixed(1).padStart(6)}× | ${(p.video_count+'').padStart(4)} | ${(p.channel_count+'').padStart(3)} | ${(p.niche_count+'').padStart(4)} | ${p.fingerprint}`
  );
  console.log(`${''.padStart(8)}Best: "${p.best_example}" (${p.best_multiplier}× — ${p.best_channel})`);
  if (p.video_count <= 5) {
    for (const t of p.all_titles.slice(0, 3)) {
      console.log(`${''.padStart(8)}  • "${t.title}" (${t.multiplier}× — ${t.channel})`);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 3: Cross-Pattern Signals
// ═══════════════════════════════════════════════════════════════════════════════

console.log(`\n${'═'.repeat(70)}`);
console.log('PHASE 3: CROSS-PATTERN SIGNALS');
console.log(`${'═'.repeat(70)}\n`);

// 3a: Opening words analysis
const byFirstWord = new Map();
for (const o of fingerprinted) {
  const firstWord = o.title.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');
  if (!firstWord) continue;
  if (!byFirstWord.has(firstWord)) byFirstWord.set(firstWord, []);
  byFirstWord.get(firstWord).push(o.multiplier);
}

const firstWordStats = Array.from(byFirstWord.entries())
  .filter(([_, mults]) => mults.length >= 5)
  .map(([word, mults]) => ({
    word,
    count: mults.length,
    avg: mults.reduce((s, m) => s + m, 0) / mults.length,
    median: mults.sort((a, b) => a - b)[Math.floor(mults.length / 2)],
  }))
  .sort((a, b) => b.avg - a.avg);

const overallAvg = fingerprinted.reduce((s, o) => s + o.multiplier, 0) / fingerprinted.length;

console.log('3a) OPENING WORDS (5+ titles, sorted by avg multiplier):\n');
console.log(`Overall average: ${overallAvg.toFixed(1)}×\n`);
console.log(`${'Word'.padEnd(15)} | ${'Count'.padStart(5)} | ${'Avg ×'.padStart(7)} | ${'Med ×'.padStart(7)} | vs Avg`);
console.log('—'.repeat(60));
for (const s of firstWordStats.slice(0, 25)) {
  const delta = ((s.avg / overallAvg - 1) * 100).toFixed(0);
  console.log(`${s.word.padEnd(15)} | ${(s.count+'').padStart(5)} | ${s.avg.toFixed(1).padStart(6)}× | ${s.median.toFixed(1).padStart(6)}× | ${delta > 0 ? '+' : ''}${delta}%`);
}

// 3b: Title features
console.log('\n3b) TITLE FEATURES (with vs without):\n');

const features = [
  { name: 'Contains number', test: t => /\d/.test(t) },
  { name: 'Contains question mark', test: t => t.includes('?') },
  { name: 'Contains ALL CAPS word (3+ chars)', test: t => /\b[A-Z]{3,}\b/.test(t) },
  { name: 'Contains colon', test: t => t.includes(':') },
  { name: 'Contains dash/em-dash', test: t => /[—–-]/.test(t) },
  { name: 'Contains pipe |', test: t => t.includes('|') },
  { name: 'Contains dollar amount', test: t => /\$\d/.test(t) },
  { name: 'Contains time duration', test: t => /\d+\s*(?:days?|weeks?|months?|years?|hours?|minutes?)/i.test(t) },
  { name: 'Contains parenthetical', test: t => /\(.*\)/.test(t) },
  { name: 'Contains emoji', test: t => /[\u{1F000}-\u{1FFFF}]/u.test(t) },
  { name: 'Starts with "I"', test: t => /^I\s/i.test(t) },
  { name: 'Starts with "How"', test: t => /^How\s/i.test(t) },
  { name: 'Starts with "Why"', test: t => /^Why\s/i.test(t) },
  { name: 'Starts with "The"', test: t => /^The\s/i.test(t) },
  { name: 'Starts with number', test: t => /^\d/.test(t) },
  { name: 'Contains superlative', test: t => /\b(?:best|worst|most|biggest|smallest|cheapest|fastest|ultimate|insane|incredible)\b/i.test(t) },
  { name: 'Contains power word', test: t => /\b(?:shocking|secret|hidden|truth|actually|finally|never|wrong|dead|exposed|scam|hack)\b/i.test(t) },
  { name: 'Contains "you"/"your"', test: t => /\b(?:you|your|you\'re)\b/i.test(t) },
];

console.log(`${'Feature'.padEnd(35)} | ${'With'.padStart(6)} | ${'Avg ×'.padStart(7)} | ${'Without'.padStart(7)} | ${'Avg ×'.padStart(7)} | Delta`);
console.log('—'.repeat(85));

for (const f of features) {
  const withF = fingerprinted.filter(o => f.test(o.title));
  const withoutF = fingerprinted.filter(o => !f.test(o.title));
  const avgWith = withF.length ? withF.reduce((s, o) => s + o.multiplier, 0) / withF.length : 0;
  const avgWithout = withoutF.length ? withoutF.reduce((s, o) => s + o.multiplier, 0) / withoutF.length : 0;
  const delta = avgWithout > 0 ? ((avgWith / avgWithout - 1) * 100).toFixed(0) : 'N/A';
  console.log(
    `${f.name.padEnd(35)} | ${(withF.length+'').padStart(6)} | ${avgWith.toFixed(1).padStart(6)}× | ${(withoutF.length+'').padStart(7)} | ${avgWithout.toFixed(1).padStart(6)}× | ${delta > 0 ? '+' : ''}${delta}%`
  );
}

// 3c: Title length
console.log('\n3c) TITLE LENGTH:\n');
const buckets = [
  { name: 'Short (<30 chars)', min: 0, max: 30 },
  { name: 'Medium-short (30-50)', min: 30, max: 50 },
  { name: 'Medium (50-70)', min: 50, max: 70 },
  { name: 'Long (70-100)', min: 70, max: 100 },
  { name: 'Very long (100+)', min: 100, max: 999 },
];

for (const b of buckets) {
  const inBucket = fingerprinted.filter(o => o.title.length >= b.min && o.title.length < b.max);
  if (inBucket.length === 0) continue;
  const avg = inBucket.reduce((s, o) => s + o.multiplier, 0) / inBucket.length;
  console.log(`${b.name.padEnd(25)} | ${(inBucket.length+'').padStart(5)} titles | avg ${avg.toFixed(1)}×`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 4: Niche-Specific Discovery
// ═══════════════════════════════════════════════════════════════════════════════

console.log(`\n${'═'.repeat(70)}`);
console.log('PHASE 4: TOP PATTERN BY NICHE');
console.log(`${'═'.repeat(70)}\n`);

const byNiche = new Map();
for (const o of fingerprinted) {
  const niche = o.niche || 'Unknown';
  if (!byNiche.has(niche)) byNiche.set(niche, []);
  byNiche.get(niche).push(o);
}

for (const [niche, videos] of Array.from(byNiche.entries()).sort((a, b) => b[1].length - a[1].length)) {
  // Group by fingerprint within this niche
  const nicheGroups = new Map();
  for (const v of videos) {
    if (!nicheGroups.has(v.fingerprint)) nicheGroups.set(v.fingerprint, []);
    nicheGroups.get(v.fingerprint).push(v);
  }
  
  const nichePatterns = Array.from(nicheGroups.entries())
    .filter(([_, vids]) => vids.length >= 2)
    .map(([fp, vids]) => {
      const avg = vids.reduce((s, v) => s + v.multiplier, 0) / vids.length;
      const chs = new Set(vids.map(v => v.channel_id)).size;
      return { fp, count: vids.length, avg, channels: chs, best: vids[0].title };
    })
    .sort((a, b) => (b.avg * 0.6 + b.channels * 0.2 * 5 + b.count * 0.2 * 2) - (a.avg * 0.6 + a.channels * 0.2 * 5 + a.count * 0.2 * 2));
  
  const nicheAvg = videos.reduce((s, v) => s + v.multiplier, 0) / videos.length;
  console.log(`📁 ${niche} (${videos.length} outliers, avg ${nicheAvg.toFixed(1)}×)`);
  
  for (const p of nichePatterns.slice(0, 3)) {
    console.log(`   #${nichePatterns.indexOf(p)+1}: ${p.fp} — ${p.count} vid, ${p.channels} ch, ${p.avg.toFixed(1)}×`);
    console.log(`       Best: "${p.best}"`);
  }
  console.log();
}

// ═══════════════════════════════════════════════════════════════════════════════
// UNMATCHED HIGH-MULTIPLIER TITLES
// ═══════════════════════════════════════════════════════════════════════════════

const matchedVideoIds = new Set();
for (const p of patterns) {
  for (const t of p.all_titles) {
    // Find original video
    const found = fingerprinted.find(o => o.title === t.title);
    if (found) matchedVideoIds.add(found.video_id);
  }
}

const unmatchedHigh = fingerprinted
  .filter(o => !matchedVideoIds.has(o.video_id))
  .sort((a, b) => b.multiplier - a.multiplier);

console.log(`${'═'.repeat(70)}`);
console.log(`UNMATCHED HIGH-MULTIPLIER TITLES (${unmatchedHigh.length} unmatched, top 30):`);
console.log(`${'═'.repeat(70)}\n`);

for (const o of unmatchedHigh.slice(0, 30)) {
  console.log(`${o.multiplier.toFixed(1).padStart(7)}× | ${o.fingerprint || 'NO FP'}`);
  console.log(`         "${o.title}" — ${o.channel_name}`);
}

console.log(`\n${'═'.repeat(70)}`);
console.log('SUMMARY');
console.log(`${'═'.repeat(70)}`);
console.log(`Total outliers: ${outliers.length}`);
console.log(`Fingerprinted: ${fingerprinted.length}`);
console.log(`Skipped (non-Latin/short): ${skipped.length}`);
console.log(`Patterns discovered (2+ match): ${patterns.length}`);
console.log(`Videos in patterns: ${totalMatched} (${Math.round(totalMatched/fingerprinted.length*100)}%)`);
console.log(`Unique patterns with 3+ videos: ${patterns.filter(p => p.video_count >= 3).length}`);
console.log(`Unique patterns with 5+ videos: ${patterns.filter(p => p.video_count >= 5).length}`);
console.log(`Unique patterns with 10+ videos: ${patterns.filter(p => p.video_count >= 10).length}`);
