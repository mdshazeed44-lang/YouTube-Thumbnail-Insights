#!/usr/bin/env node
/**
 * Bottom-Up Pattern Discovery v2 — COARSE Fingerprinting
 * Targets 60-120 clusters from 1,891 English outliers
 * Scores with multiplier + punch_score dominance
 */

const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
const db = new Database(dbPath);

console.log(`\n${'═'.repeat(80)}`);
console.log(`BOTTOM-UP PATTERN DISCOVERY v2 — COARSE Fingerprinting`);
console.log(`${'═'.repeat(80)}\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 0: Setup tables
// ═══════════════════════════════════════════════════════════════════════════════

db.exec(`DROP TABLE IF EXISTS discovered_patterns`);
db.exec(`DROP TABLE IF EXISTS pattern_signals`);

db.exec(`
  CREATE TABLE discovered_patterns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    score REAL NOT NULL,
    avg_multiplier REAL,
    avg_punch_score REAL,
    title_count INTEGER,
    channel_count INTEGER,
    niche_count INTEGER,
    niche_ids TEXT,
    example_titles TEXT,
    example_video_ids TEXT,
    confidence TEXT,
    boolean_signals TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE pattern_signals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    signal_name TEXT NOT NULL,
    signal_type TEXT NOT NULL,
    with_count INTEGER,
    without_count INTEGER,
    with_avg_multiplier REAL,
    without_avg_multiplier REAL,
    with_avg_punch REAL,
    without_avg_punch REAL,
    multiplier_lift REAL,
    punch_lift REAL,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

console.log('✓ Database tables created\n');

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 1: Load English outliers
// ═══════════════════════════════════════════════════════════════════════════════

const outliers = db.prepare(`
  SELECT 
    o.id,
    o.video_id,
    o.title,
    o.multiplier,
    o.punch_score,
    o.channel_id,
    o.niche_id,
    c.name as channel_name,
    n.label as niche_label
  FROM outliers o
  JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON o.niche_id = n.id
  WHERE o.lang = 'en'
  ORDER BY o.multiplier DESC
`).all();

console.log(`Loaded ${outliers.length} English outliers\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 2: Feature Extraction — COARSE fingerprinting
// ═══════════════════════════════════════════════════════════════════════════════

// Only the MOST common and distinctive openers - everything else goes to "other"
const OPENER_PATTERNS = [
  'how', 'why', 'what',  // Question words (most common)
  'i', 'we',             // First person
  'the', 'this',         // Articles/demonstratives
  'you', 'your',         // Second person
];

const SUPERLATIVES = new Set([
  'best', 'worst', 'most', 'least', 'biggest', 'smallest', 'greatest',
  'ultimate', 'perfect', 'top', 'number'
]);

function extractOpener(title) {
  const words = title.toLowerCase().split(/\s+/);
  const first = words[0] || '';
  
  // Check if starts with number
  if (/^\d+/.test(first)) return '[NUM]';
  
  // Check common openers (exact match only)
  for (const pattern of OPENER_PATTERNS) {
    if (first === pattern) return pattern;
  }
  
  // Use actual first word instead of "other"
  const lower = title.toLowerCase();
  const firstWord = lower.replace(/^[^a-z0-9]+/, '').split(/[\s:,!?\-]+/)[0];
  if (firstWord && firstWord.length > 1) {
    return firstWord;
  }
  
  // Fallback to "other" only if we couldn't extract a valid word
  return 'other';
}

function extractShapeTokens(title) {
  const tokens = [];
  
  // Numbers (but combine consecutive mentions into one signal)
  if (/\d/.test(title)) tokens.push('[NUM]');
  
  // Parentheses
  if (/\(.*?\)/.test(title)) tokens.push('[PAREN]');
  
  // Colon
  if (/:/.test(title)) tokens.push('[COLON]');
  
  // Dash/hyphen (em-dash or en-dash or hyphen between words)
  if (/\s[-–—]\s/.test(title)) tokens.push('[DASH]');
  
  // Question mark
  if (/\?/.test(title)) tokens.push('[QUESTION]');
  
  // Ellipsis
  if (/\.{2,}/.test(title)) tokens.push('[ELLIPSIS]');
  
  // Quotes
  if (/["'""]/.test(title)) tokens.push('[QUOTE]');
  
  // ALL CAPS words (3+ letters)
  if (/\b[A-Z]{3,}\b/.test(title)) tokens.push('[CAPS]');
  
  return tokens.join('+');
}

function extractBooleanSignals(title) {
  const lower = title.toLowerCase();
  
  return {
    has_number: /\d/.test(title),
    has_paren: /\(.*?\)/.test(title),
    has_colon: /:/.test(title),
    is_question: /\?/.test(title),
    has_you: /\b(you|your|you're)\b/i.test(title),
    has_superlative: Array.from(SUPERLATIVES).some(word => 
      new RegExp(`\\b${word}\\b`, 'i').test(title)
    )
  };
}

function getLengthBucket(title) {
  const len = title.length;
  if (len <= 40) return 'short';
  if (len <= 65) return 'medium';
  return 'long';
}

function generateCoarseFingerprint(opener, shapeTokens, booleanSignals) {
  // SUPER COARSE: Just use opener, with optional single major modifier
  // This groups titles much more aggressively
  
  // Primary clustering: just the opener
  let fingerprint = opener;
  
  // Add ONE major structural element if present (prioritize by distinctiveness)
  if (shapeTokens.includes('[QUESTION]')) {
    fingerprint += '|Q';
  } else if (shapeTokens.includes('[PAREN]')) {
    fingerprint += '|P';
  } else if (shapeTokens.includes('[COLON]')) {
    fingerprint += '|C';
  } else if (shapeTokens.includes('[NUM]')) {
    fingerprint += '|N';
  }
  
  return fingerprint;
}

// Process all outliers
const processed = outliers.map(row => {
  const opener = extractOpener(row.title);
  const shapeTokens = extractShapeTokens(row.title);
  const booleanSignals = extractBooleanSignals(row.title);
  const lengthBucket = getLengthBucket(row.title);
  const fingerprint = generateCoarseFingerprint(opener, shapeTokens, booleanSignals);
  
  return {
    ...row,
    opener,
    shapeTokens,
    booleanSignals,
    lengthBucket,
    fingerprint
  };
});

console.log(`✓ Extracted features from ${processed.length} titles\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 3: Clustering by coarse fingerprint
// ═══════════════════════════════════════════════════════════════════════════════

const clusters = new Map();

for (const item of processed) {
  if (!clusters.has(item.fingerprint)) {
    clusters.set(item.fingerprint, []);
  }
  clusters.get(item.fingerprint).push(item);
}

console.log(`✓ Created ${clusters.size} clusters from coarse fingerprints\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 4: Score clusters
// ═══════════════════════════════════════════════════════════════════════════════

const MIN_TITLES = 3;
const MIN_CHANNELS = 2;

const scoredPatterns = [];

for (const [fingerprint, titles] of clusters) {
  // Filter thresholds
  if (titles.length < MIN_TITLES) continue;
  
  const uniqueChannels = new Set(titles.map(t => t.channel_id));
  if (uniqueChannels.size < MIN_CHANNELS) continue;
  
  // Calculate averages
  const avgMultiplier = titles.reduce((sum, t) => sum + t.multiplier, 0) / titles.length;
  
  // Punch score: only average titles that HAVE punch_score
  const titlesWithPunch = titles.filter(t => t.punch_score !== null && t.punch_score !== undefined);
  const avgPunchScore = titlesWithPunch.length > 0
    ? titlesWithPunch.reduce((sum, t) => sum + t.punch_score, 0) / titlesWithPunch.length
    : 0;
  
  // Niche diversity
  const uniqueNiches = new Set(titles.map(t => t.niche_id).filter(Boolean));
  const nicheCount = uniqueNiches.size;
  const nicheIds = Array.from(uniqueNiches);
  
  // Composite score
  const score = 
    (avgMultiplier * 0.3) +
    (avgPunchScore * 0.3) +
    (uniqueChannels.size * 0.2 * 5) +
    (titles.length * 0.2 * 2);
  
  // Confidence level
  let confidence = 'low';
  if (titles.length >= 10 && uniqueChannels.size >= 3 && nicheCount >= 2) {
    confidence = 'high';
  } else if (titles.length >= 6 || uniqueChannels.size >= 3) {
    confidence = 'medium';
  }
  
  // Aggregate boolean signals for the pattern
  const signalCounts = {
    has_number: 0,
    has_paren: 0,
    has_colon: 0,
    is_question: 0,
    has_you: 0,
    has_superlative: 0
  };
  
  for (const title of titles) {
    for (const [key, value] of Object.entries(title.booleanSignals)) {
      if (value) signalCounts[key]++;
    }
  }
  
  const signalPercentages = {};
  for (const [key, count] of Object.entries(signalCounts)) {
    signalPercentages[key] = Math.round((count / titles.length) * 100);
  }
  
  // Generate human-readable label
  const opener = titles[0].opener;
  const fpParts = fingerprint.split('|');
  
  let label = opener === '[NUM]' ? 'Number Opener' : 
              opener.charAt(0).toUpperCase() + opener.slice(1);
  
  // Add the structural modifier if present in fingerprint
  if (fpParts.length > 1) {
    const modifier = fpParts[1];
    if (modifier === 'Q') label += ' + Question';
    else if (modifier === 'P') label += ' + Paren';
    else if (modifier === 'C') label += ' + Colon';
    else if (modifier === 'N') label += ' + Number';
  }
  
  // Add secondary signals if they're very dominant
  const secondaryHints = [];
  if (signalPercentages.has_you > 70) secondaryHints.push('You-focused');
  if (signalPercentages.has_superlative > 70) secondaryHints.push('Superlative');
  
  if (secondaryHints.length > 0) {
    label += ' (' + secondaryHints.join(', ') + ')';
  }
  
  // Example titles (top 5 by multiplier)
  const examples = titles
    .sort((a, b) => b.multiplier - a.multiplier)
    .slice(0, 5)
    .map(t => ({
      title: t.title,
      multiplier: t.multiplier,
      punch_score: t.punch_score,
      channel: t.channel_name,
      video_id: t.video_id
    }));
  
  const exampleVideoIds = examples.map(e => e.video_id);
  
  scoredPatterns.push({
    label,
    fingerprint,
    score,
    avgMultiplier,
    avgPunchScore,
    titleCount: titles.length,
    channelCount: uniqueChannels.size,
    nicheCount,
    nicheIds,
    examples,
    exampleVideoIds,
    confidence,
    booleanSignals: signalPercentages
  });
}

// Sort by score descending
scoredPatterns.sort((a, b) => b.score - a.score);

console.log(`✓ Scored ${scoredPatterns.length} patterns (filtered from ${clusters.size} clusters)\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 5: Cross-pattern signals
// ═══════════════════════════════════════════════════════════════════════════════

const signals = {};

// Boolean feature analysis
const booleanFeatures = [
  'has_number', 'has_paren', 'has_colon', 'is_question', 
  'has_you', 'has_superlative'
];

for (const feature of booleanFeatures) {
  const withFeature = processed.filter(p => p.booleanSignals[feature]);
  const withoutFeature = processed.filter(p => !p.booleanSignals[feature]);
  
  const withAvgMult = withFeature.length > 0
    ? withFeature.reduce((sum, p) => sum + p.multiplier, 0) / withFeature.length
    : 0;
  
  const withoutAvgMult = withoutFeature.length > 0
    ? withoutFeature.reduce((sum, p) => sum + p.multiplier, 0) / withoutFeature.length
    : 0;
  
  const withPunchItems = withFeature.filter(p => p.punch_score !== null && p.punch_score !== undefined);
  const withAvgPunch = withPunchItems.length > 0
    ? withPunchItems.reduce((sum, p) => sum + p.punch_score, 0) / withPunchItems.length
    : 0;
  
  const withoutPunchItems = withoutFeature.filter(p => p.punch_score !== null && p.punch_score !== undefined);
  const withoutAvgPunch = withoutPunchItems.length > 0
    ? withoutPunchItems.reduce((sum, p) => sum + p.punch_score, 0) / withoutPunchItems.length
    : 0;
  
  const multLift = withoutAvgMult > 0
    ? ((withAvgMult - withoutAvgMult) / withoutAvgMult) * 100
    : 0;
  
  const punchLift = withoutAvgPunch > 0
    ? ((withAvgPunch - withoutAvgPunch) / withoutAvgPunch) * 100
    : 0;
  
  signals[feature] = {
    signal_name: feature,
    signal_type: 'boolean',
    with_count: withFeature.length,
    without_count: withoutFeature.length,
    with_avg_multiplier: withAvgMult,
    without_avg_multiplier: withoutAvgMult,
    with_avg_punch: withAvgPunch,
    without_avg_punch: withoutAvgPunch,
    multiplier_lift: multLift,
    punch_lift: punchLift
  };
}

// Opener performance
const openerStats = new Map();
for (const item of processed) {
  if (!openerStats.has(item.opener)) {
    openerStats.set(item.opener, []);
  }
  openerStats.get(item.opener).push(item);
}

for (const [opener, items] of openerStats) {
  if (items.length < 10) continue; // Only analyze openers with 10+ examples
  
  const avgMult = items.reduce((sum, p) => sum + p.multiplier, 0) / items.length;
  const punchItems = items.filter(p => p.punch_score !== null && p.punch_score !== undefined);
  const avgPunch = punchItems.length > 0
    ? punchItems.reduce((sum, p) => sum + p.punch_score, 0) / punchItems.length
    : 0;
  
  signals[`opener:${opener}`] = {
    signal_name: `opener:${opener}`,
    signal_type: 'opener',
    with_count: items.length,
    without_count: processed.length - items.length,
    with_avg_multiplier: avgMult,
    without_avg_multiplier: 0, // Not calculated for openers
    with_avg_punch: avgPunch,
    without_avg_punch: 0,
    multiplier_lift: 0,
    punch_lift: 0
  };
}

// Length bucket analysis
const lengthStats = new Map();
for (const item of processed) {
  if (!lengthStats.has(item.lengthBucket)) {
    lengthStats.set(item.lengthBucket, []);
  }
  lengthStats.get(item.lengthBucket).push(item);
}

for (const [bucket, items] of lengthStats) {
  const avgMult = items.reduce((sum, p) => sum + p.multiplier, 0) / items.length;
  const punchItems = items.filter(p => p.punch_score !== null && p.punch_score !== undefined);
  const avgPunch = punchItems.length > 0
    ? punchItems.reduce((sum, p) => sum + p.punch_score, 0) / punchItems.length
    : 0;
  
  signals[`length:${bucket}`] = {
    signal_name: `length:${bucket}`,
    signal_type: 'length',
    with_count: items.length,
    without_count: processed.length - items.length,
    with_avg_multiplier: avgMult,
    without_avg_multiplier: 0,
    with_avg_punch: avgPunch,
    without_avg_punch: 0,
    multiplier_lift: 0,
    punch_lift: 0
  };
}

console.log(`✓ Calculated ${Object.keys(signals).length} cross-pattern signals\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 6: Store results in database
// ═══════════════════════════════════════════════════════════════════════════════

const insertPattern = db.prepare(`
  INSERT INTO discovered_patterns (
    label, fingerprint, score, avg_multiplier, avg_punch_score,
    title_count, channel_count, niche_count, niche_ids,
    example_titles, example_video_ids, confidence, boolean_signals
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const pattern of scoredPatterns) {
  insertPattern.run(
    pattern.label,
    pattern.fingerprint,
    pattern.score,
    pattern.avgMultiplier,
    pattern.avgPunchScore,
    pattern.titleCount,
    pattern.channelCount,
    pattern.nicheCount,
    JSON.stringify(pattern.nicheIds),
    JSON.stringify(pattern.examples),
    JSON.stringify(pattern.exampleVideoIds),
    pattern.confidence,
    JSON.stringify(pattern.booleanSignals)
  );
}

const insertSignal = db.prepare(`
  INSERT INTO pattern_signals (
    signal_name, signal_type, with_count, without_count,
    with_avg_multiplier, without_avg_multiplier,
    with_avg_punch, without_avg_punch,
    multiplier_lift, punch_lift
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const signal of Object.values(signals)) {
  insertSignal.run(
    signal.signal_name,
    signal.signal_type,
    signal.with_count,
    signal.without_count,
    signal.with_avg_multiplier,
    signal.without_avg_multiplier,
    signal.with_avg_punch,
    signal.without_avg_punch,
    signal.multiplier_lift,
    signal.punch_lift
  );
}

console.log(`✓ Stored ${scoredPatterns.length} patterns and ${Object.keys(signals).length} signals to database\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 7: Console Output
// ═══════════════════════════════════════════════════════════════════════════════

console.log(`\n${'═'.repeat(80)}`);
console.log(`TOP 20 DISCOVERED PATTERNS`);
console.log(`${'═'.repeat(80)}\n`);

const top20 = scoredPatterns.slice(0, 20);

for (let i = 0; i < top20.length; i++) {
  const p = top20[i];
  console.log(`${i + 1}. ${p.label}`);
  console.log(`   Fingerprint: ${p.fingerprint}`);
  console.log(`   Score: ${p.score.toFixed(2)} | Avg Multiplier: ${p.avgMultiplier.toFixed(2)}x | Avg Punch: ${p.avgPunchScore.toFixed(2)}`);
  console.log(`   Titles: ${p.titleCount} | Channels: ${p.channelCount} | Niches: ${p.nicheCount} | Confidence: ${p.confidence.toUpperCase()}`);
  console.log(`   Examples:`);
  
  for (let j = 0; j < Math.min(3, p.examples.length); j++) {
    const ex = p.examples[j];
    const punchDisplay = ex.punch_score !== null && ex.punch_score !== undefined 
      ? ex.punch_score.toFixed(2) 
      : 'N/A';
    console.log(`     - "${ex.title}"`);
    console.log(`       ${ex.multiplier.toFixed(1)}x | Punch: ${punchDisplay} | ${ex.channel}`);
  }
  console.log('');
}

// Match rate
const matchedTitles = scoredPatterns.reduce((sum, p) => sum + p.titleCount, 0);
const matchRate = ((matchedTitles / processed.length) * 100).toFixed(1);

console.log(`${'═'.repeat(80)}`);
console.log(`MATCH RATE: ${matchedTitles} of ${processed.length} titles matched (${matchRate}%)`);
console.log(`${'═'.repeat(80)}\n`);

// Top cross-pattern signals
console.log(`${'═'.repeat(80)}`);
console.log(`TOP 10 CROSS-PATTERN SIGNALS (by multiplier lift)`);
console.log(`${'═'.repeat(80)}\n`);

const booleanSignals = Object.values(signals)
  .filter(s => s.signal_type === 'boolean')
  .sort((a, b) => b.multiplier_lift - a.multiplier_lift)
  .slice(0, 10);

for (let i = 0; i < booleanSignals.length; i++) {
  const s = booleanSignals[i];
  console.log(`${i + 1}. ${s.signal_name}`);
  console.log(`   With: ${s.with_count} titles | Avg Mult: ${s.with_avg_multiplier.toFixed(2)}x | Avg Punch: ${s.with_avg_punch.toFixed(2)}`);
  console.log(`   Without: ${s.without_count} titles | Avg Mult: ${s.without_avg_multiplier.toFixed(2)}x | Avg Punch: ${s.without_avg_punch.toFixed(2)}`);
  console.log(`   Lift: ${s.multiplier_lift >= 0 ? '+' : ''}${s.multiplier_lift.toFixed(1)}% multiplier, ${s.punch_lift >= 0 ? '+' : ''}${s.punch_lift.toFixed(1)}% punch\n`);
}

// Opener performance
console.log(`${'═'.repeat(80)}`);
console.log(`TOP OPENER PERFORMANCE (10+ examples)`);
console.log(`${'═'.repeat(80)}\n`);

const openerSignals = Object.values(signals)
  .filter(s => s.signal_type === 'opener')
  .sort((a, b) => b.with_avg_multiplier - a.with_avg_multiplier)
  .slice(0, 10);

for (let i = 0; i < openerSignals.length; i++) {
  const s = openerSignals[i];
  const openerName = s.signal_name.replace('opener:', '');
  console.log(`${i + 1}. "${openerName}"`);
  console.log(`   Count: ${s.with_count} | Avg Mult: ${s.with_avg_multiplier.toFixed(2)}x | Avg Punch: ${s.with_avg_punch.toFixed(2)}\n`);
}

// Length performance
console.log(`${'═'.repeat(80)}`);
console.log(`LENGTH BUCKET PERFORMANCE`);
console.log(`${'═'.repeat(80)}\n`);

const lengthSignals = Object.values(signals)
  .filter(s => s.signal_type === 'length')
  .sort((a, b) => b.with_avg_multiplier - a.with_avg_multiplier);

for (const s of lengthSignals) {
  const bucketName = s.signal_name.replace('length:', '');
  console.log(`${bucketName.toUpperCase()}: ${s.with_count} titles | Avg Mult: ${s.with_avg_multiplier.toFixed(2)}x | Avg Punch: ${s.with_avg_punch.toFixed(2)}`);
}

// Niche gap analysis
console.log(`${'═'.repeat(80)}`);
console.log(`NICHE GAP ANALYSIS`);
console.log(`${'═'.repeat(80)}\n`);

// Get all niches
const allNiches = db.prepare(`
  SELECT DISTINCT n.id, n.label 
  FROM niches n
  JOIN channels c ON n.id = c.niche_id
  JOIN outliers o ON c.id = o.channel_id
  WHERE o.lang = 'en'
`).all();

// For each niche, find proven patterns (high confidence) that DON'T appear in that niche
const nicheGaps = new Map();

for (const niche of allNiches) {
  const gaps = [];
  
  // Get proven patterns (high confidence globally)
  const provenPatterns = scoredPatterns.filter(p => 
    p.confidence === 'high' && 
    p.titleCount >= 10 &&
    !p.nicheIds.includes(niche.id)
  );
  
  // Score gaps by pattern strength
  const scoredGaps = provenPatterns
    .map(p => ({
      pattern: p.label,
      fingerprint: p.fingerprint,
      globalTitles: p.titleCount,
      globalChannels: p.channelCount,
      avgMultiplier: p.avgMultiplier,
      avgPunchScore: p.avgPunchScore,
      gapScore: p.score // Use existing pattern score as gap score
    }))
    .sort((a, b) => b.gapScore - a.gapScore)
    .slice(0, 5);
  
  if (scoredGaps.length > 0) {
    nicheGaps.set(niche.id, {
      label: niche.label,
      gaps: scoredGaps
    });
  }
}

// Display top niche gaps
let gapCount = 0;
for (const [nicheId, data] of nicheGaps) {
  if (gapCount >= 5) break; // Limit to top 5 niches with most interesting gaps
  
  console.log(`${data.label.toUpperCase()}`);
  console.log(`  Top untapped patterns:`);
  
  for (let i = 0; i < Math.min(3, data.gaps.length); i++) {
    const gap = data.gaps[i];
    console.log(`    ${i + 1}. ${gap.pattern}`);
    console.log(`       Global: ${gap.globalTitles} titles, ${gap.globalChannels} channels | ${gap.avgMultiplier.toFixed(1)}x avg multiplier`);
  }
  console.log('');
  gapCount++;
}

if (nicheGaps.size === 0) {
  console.log('No significant gaps detected - patterns are well distributed across niches.\n');
}

console.log(`${'═'.repeat(80)}`);
console.log(`PATTERN DISCOVERY COMPLETE`);
console.log(`${'═'.repeat(80)}\n`);

db.close();
