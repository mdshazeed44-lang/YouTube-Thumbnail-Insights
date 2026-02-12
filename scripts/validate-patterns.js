#!/usr/bin/env node
/**
 * Validation Script: Compare old regex patterns vs new discovery-based patterns
 * 
 * Outputs:
 * - Match count/rate comparison
 * - Side-by-side top formulas
 * - Top 20 still-unmatched titles (by multiplier)
 * - Archetype distribution
 */

const Database = require('better-sqlite3');
const path = require('path');
const { discoverPatterns } = require('../server/patternDiscovery');
const { detectFormulas, initializeTier1Patterns } = require('../server/formulaDetector');

const db = new Database(path.join(__dirname, '..', 'data', 'outlier-scanner.db'), { readonly: true });

// Load English outliers
const outliers = db.prepare(`
  SELECT o.title, o.video_id, o.multiplier, o.views, o.channel_id, o.tier,
         c.name as channel_name, c.niche_id, n.label as niche, c.subscriber_count
  FROM outliers o
  JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON c.niche_id = n.id
  WHERE c.pipeline_status = 'ready' AND o.lang = 'en'
  ORDER BY o.multiplier DESC
`).all();

console.log('\n' + '═'.repeat(80));
console.log('PATTERN MATCHING VALIDATION: OLD vs NEW');
console.log('═'.repeat(80) + '\n');

console.log(`Total English outliers: ${outliers.length}\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// OLD DETECTION (Discovery-based patterns)
// ═══════════════════════════════════════════════════════════════════════════════

console.log('Running OLD detection (discovery patterns)...');
const oldPatterns = discoverPatterns(outliers);

const oldMatchedIds = new Set();
for (const p of oldPatterns) {
  for (const v of p.videos) {
    oldMatchedIds.add(v.video_id);
  }
}

const oldMatchRate = (oldMatchedIds.size / outliers.length * 100).toFixed(1);

console.log(`✓ OLD: ${oldPatterns.length} patterns, ${oldMatchedIds.size}/${outliers.length} matched (${oldMatchRate}%)\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// NEW DETECTION (Full 3-tier system with discovery Tier 1)
// ═══════════════════════════════════════════════════════════════════════════════

console.log('Running NEW detection (3-tier with discovery Tier 1)...');

// Initialize Tier 1 patterns
initializeTier1Patterns(outliers);

// Run full detection
const newFormulas = detectFormulas(outliers);

const newMatchedIds = new Set();
for (const f of newFormulas) {
  for (const v of f.example_titles) {
    newMatchedIds.add(v.video_id);
  }
}

const newMatchRate = (newMatchedIds.size / outliers.length * 100).toFixed(1);

console.log(`✓ NEW: ${newFormulas.length} formulas, ${newMatchedIds.size}/${outliers.length} matched (${newMatchRate}%)\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// COMPARISON
// ═══════════════════════════════════════════════════════════════════════════════

console.log('═'.repeat(80));
console.log('MATCH RATE COMPARISON');
console.log('═'.repeat(80) + '\n');

console.log(`OLD (Discovery only):     ${oldMatchedIds.size.toString().padStart(4)} / ${outliers.length} (${oldMatchRate.padStart(5)}%)`);
console.log(`NEW (3-Tier Discovery):   ${newMatchedIds.size.toString().padStart(4)} / ${outliers.length} (${newMatchRate.padStart(5)}%)`);
console.log(`Improvement:              ${((newMatchedIds.size - oldMatchedIds.size) > 0 ? '+' : '')}${(newMatchedIds.size - oldMatchedIds.size).toString().padStart(3)} videos (+${((newMatchedIds.size / oldMatchedIds.size - 1) * 100).toFixed(1)}%)\n`);

// ═══════════════════════════════════════════════════════════════════════════════
// TOP FORMULAS SIDE-BY-SIDE
// ═══════════════════════════════════════════════════════════════════════════════

console.log('═'.repeat(80));
console.log('TOP 20 FORMULAS (SIDE BY SIDE)');
console.log('═'.repeat(80) + '\n');

console.log('OLD DISCOVERY PATTERNS:\n');
console.log(`${'Rank'.padStart(4)} | ${'Score'.padStart(7)} | ${'Vid'.padStart(4)} | ${'Ch'.padStart(3)} | ${'Nich'.padStart(4)} | Template`);
console.log('—'.repeat(80));

for (let i = 0; i < Math.min(20, oldPatterns.length); i++) {
  const p = oldPatterns[i];
  console.log(
    `${(i+1+'').padStart(4)} | ${p.score.toFixed(1).padStart(7)} | ${(p.video_count+'').padStart(4)} | ${(p.channel_count+'').padStart(3)} | ${(p.niche_count+'').padStart(4)} | ${p.fingerprint}`
  );
}

console.log('\n' + '—'.repeat(80) + '\n');
console.log('NEW 3-TIER FORMULAS:\n');
console.log(`${'Rank'.padStart(4)} | ${'Conf'.padStart(7)} | ${'Vid'.padStart(4)} | ${'Ch'.padStart(3)} | ${'Nich'.padStart(4)} | Template`);
console.log('—'.repeat(80));

for (let i = 0; i < Math.min(20, newFormulas.length); i++) {
  const f = newFormulas[i];
  const nicheCount = f.niches.length;
  console.log(
    `${(i+1+'').padStart(4)} | ${f.confidence_score.toFixed(1).padStart(7)} | ${(f.video_count+'').padStart(4)} | ${(f.channel_count+'').padStart(3)} | ${(nicheCount+'').padStart(4)} | ${f.formula_template}`
  );
  
  if (nicheCount >= 3) {
    console.log(`${''.padStart(8)}🌟 CROSS-NICHE: ${f.niches.slice(0, 5).join(', ')}${nicheCount > 5 ? ' + more' : ''}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// UNMATCHED TITLES
// ═══════════════════════════════════════════════════════════════════════════════

console.log('\n' + '═'.repeat(80));
console.log('TOP 20 STILL-UNMATCHED TITLES (by multiplier)');
console.log('═'.repeat(80) + '\n');

const unmatched = outliers.filter(o => !newMatchedIds.has(o.video_id));

console.log(`Total unmatched: ${unmatched.length}\n`);

for (let i = 0; i < Math.min(20, unmatched.length); i++) {
  const o = unmatched[i];
  console.log(`${(i+1).toString().padStart(3)}. ${o.multiplier.toFixed(1).padStart(6)}× | "${o.title}"`);
  console.log(`     ${o.channel_name} (${o.niche || 'Unknown'})\n`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// ARCHETYPE DISTRIBUTION
// ═══════════════════════════════════════════════════════════════════════════════

console.log('═'.repeat(80));
console.log('ARCHETYPE DISTRIBUTION (from discovery patterns)');
console.log('═'.repeat(80) + '\n');

const archetypeCounts = new Map();
const archetypeVideos = new Map();

for (const p of oldPatterns) {
  archetypeCounts.set(p.archetype, (archetypeCounts.get(p.archetype) || 0) + 1);
  archetypeVideos.set(p.archetype, (archetypeVideos.get(p.archetype) || 0) + p.video_count);
}

const sortedArchetypes = Array.from(archetypeCounts.entries())
  .sort((a, b) => archetypeVideos.get(b[0]) - archetypeVideos.get(a[0]));

console.log(`${'Archetype'.padEnd(45)} | ${'Patterns'.padStart(8)} | ${'Videos'.padStart(7)}`);
console.log('—'.repeat(80));

for (const [arch, count] of sortedArchetypes.slice(0, 25)) {
  const videoCount = archetypeVideos.get(arch);
  console.log(`${arch.padEnd(45)} | ${count.toString().padStart(8)} | ${videoCount.toString().padStart(7)}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CROSS-NICHE GOLD PATTERNS
// ═══════════════════════════════════════════════════════════════════════════════

console.log('\n' + '═'.repeat(80));
console.log('🌟 CROSS-NICHE GOLD PATTERNS (3+ niches)');
console.log('═'.repeat(80) + '\n');

const crossNiche = newFormulas.filter(f => f.niches.length >= 3);

console.log(`Found ${crossNiche.length} cross-niche patterns\n`);

for (const f of crossNiche.slice(0, 15)) {
  console.log(`📌 ${f.formula_template}`);
  console.log(`   ${f.video_count} videos, ${f.channel_count} channels, ${f.niches.length} niches (${f.confidence_label})`);
  console.log(`   Niches: ${f.niches.join(', ')}`);
  console.log(`   Best: "${f.example_titles[0].title}" (${f.example_titles[0].multiplier}×)\n`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════

console.log('═'.repeat(80));
console.log('SUMMARY');
console.log('═'.repeat(80));

console.log(`
✓ Match rate: ${newMatchRate}% (${newMatchedIds.size}/${outliers.length} outliers)
✓ Formulas discovered: ${newFormulas.length}
✓ Cross-niche patterns (3+ niches): ${crossNiche.length}
✓ Unmatched high-performers: ${unmatched.length} (opportunity for manual pattern creation)

${newMatchedIds.size >= outliers.length * 0.6 ? '✅ SUCCESS: 60%+ match rate achieved!' : '⚠️  WARNING: Match rate below 60% target'}
`);

db.close();
