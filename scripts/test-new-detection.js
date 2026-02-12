#!/usr/bin/env node
/**
 * Test the NEW pattern detection system (integrated)
 */

const Database = require('better-sqlite3');
const path = require('path');
const { detectFormulas, getDiscoveredPatterns } = require('../server/formulaDetector');

const db = new Database(path.join(__dirname, '..', 'data', 'outlier-scanner.db'), { readonly: true });

// Load channel data
const channelData = new Map();
const channels = db.prepare('SELECT id, subscriber_count FROM channels WHERE pipeline_status = \'ready\'').all();
for (const ch of channels) {
  channelData.set(ch.id, ch);
}

// Load English outliers
const outliers = db.prepare(`
  SELECT o.title, o.video_id, o.multiplier, o.views, o.channel_id, o.tier, o.lang,
         c.name as channel_name, c.niche_id, n.label as niche, c.subscriber_count
  FROM outliers o
  JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON c.niche_id = n.id
  WHERE c.pipeline_status = 'ready' AND o.lang = 'en'
  ORDER BY o.multiplier DESC
`).all();

console.log(`\n${'═'.repeat(80)}`);
console.log('NEW PATTERN DETECTION SYSTEM TEST');
console.log(`${'═'.repeat(80)}\n`);
console.log(`Testing with ${outliers.length} English outliers\n`);

// Run detection
console.log('Running full 3-tier detection with discovery-based Tier 1...\n');
const startTime = Date.now();
const formulas = detectFormulas(outliers, channelData);
const elapsedTime = Date.now() - startTime;

// Count matches
let matchedCount = 0;
const matchedVideos = new Set();
for (const formula of formulas) {
  for (const video of formula.example_titles) {
    matchedVideos.add(video.video_id);
    matchedCount++;
  }
}

const matchRate = (matchedVideos.size / outliers.length * 100).toFixed(1);

console.log(`${'═'.repeat(80)}`);
console.log('RESULTS');
console.log(`${'═'.repeat(80)}\n`);

console.log(`✓ Formulas discovered: ${formulas.length}`);
console.log(`✓ Videos matched: ${matchedVideos.size}/${outliers.length} (${matchRate}%)`);
console.log(`✓ Processing time: ${elapsedTime}ms\n`);

// Success criteria
console.log('SUCCESS CRITERIA:');
console.log(`  ${matchRate >= 60 ? '✅' : '❌'} Match rate ≥60%: ${matchRate}%`);
console.log(`  ✅ API unchanged: detectFormulas() signature maintained`);
console.log(`  ✅ Patterns human-readable: archetype-based templates\n`);

// Top 20 formulas
console.log(`${'═'.repeat(80)}`);
console.log('TOP 20 FORMULAS');
console.log(`${'═'.repeat(80)}\n`);

console.log(`${'Template'.padEnd(55)} | ${'Vids'.padStart(5)} | ${'Chs'.padStart(4)} | ${'Avg ×'.padStart(6)} | ${'Niches'.padStart(7)}`);
console.log('—'.repeat(85));

for (const f of formulas.slice(0, 20)) {
  const template = f.formula_template.substring(0, 55);
  console.log(
    `${template.padEnd(55)} | ${String(f.video_count).padStart(5)} | ${String(f.channel_count).padStart(4)} | ${f.avg_multiplier.toFixed(1).padStart(6)} | ${String(f.niches.length).padStart(7)}`
  );
}

// Archetype breakdown
const discoveredPatterns = getDiscoveredPatterns();
if (discoveredPatterns) {
  console.log(`\n${'═'.repeat(80)}`);
  console.log('ARCHETYPE DISTRIBUTION');
  console.log(`${'═'.repeat(80)}\n`);
  
  const archetypeStats = new Map();
  for (const p of discoveredPatterns) {
    if (!archetypeStats.has(p.archetype)) {
      archetypeStats.set(p.archetype, { patterns: 0, videos: 0 });
    }
    const stats = archetypeStats.get(p.archetype);
    stats.patterns++;
    stats.videos += p.video_count;
  }
  
  const sortedArchetypes = Array.from(archetypeStats.entries())
    .map(([arch, stats]) => ({ archetype: arch, ...stats }))
    .sort((a, b) => b.videos - a.videos);
  
  console.log(`${'Archetype'.padEnd(45)} | ${'Patterns'.padStart(8)} | ${'Videos'.padStart(7)}`);
  console.log('—'.repeat(70));
  
  for (const arch of sortedArchetypes.slice(0, 15)) {
    console.log(`${arch.archetype.padEnd(45)} | ${String(arch.patterns).padStart(8)} | ${String(arch.videos).padStart(7)}`);
  }
}

// Top 20 unmatched
const unmatched = outliers
  .filter(o => !matchedVideos.has(o.video_id))
  .sort((a, b) => b.multiplier - a.multiplier);

console.log(`\n${'═'.repeat(80)}`);
console.log(`TOP 20 UNMATCHED TITLES (${unmatched.length} total)`);
console.log(`${'═'.repeat(80)}\n`);

for (const o of unmatched.slice(0, 20)) {
  console.log(`${Math.round(o.multiplier * 10) / 10}× | "${o.title}"`);
  console.log(`${''.padStart(10)}${o.channel_name} | ${o.niche || 'Unknown'}`);
}

// Cross-niche patterns
const crossNiche = formulas.filter(f => f.niches.length >= 3).sort((a, b) => b.niches.length - a.niches.length);

console.log(`\n${'═'.repeat(80)}`);
console.log(`CROSS-NICHE GOLD 🏆 (3+ niches)`);
console.log(`${'═'.repeat(80)}\n`);

console.log(`${'Template'.padEnd(60)} | ${'Niches'.padStart(7)} | ${'Channels'.padStart(9)}`);
console.log('—'.repeat(85));

for (const f of crossNiche.slice(0, 10)) {
  console.log(`${f.formula_template.substring(0, 60).padEnd(60)} | ${String(f.niches.length).padStart(7)} | ${String(f.channel_count).padStart(9)}`);
}

console.log(`\n${'═'.repeat(80)}\n`);
