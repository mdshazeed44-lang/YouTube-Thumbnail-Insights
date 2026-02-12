#!/usr/bin/env node
/**
 * Test the new hierarchical pattern discovery system
 */

const Database = require('better-sqlite3');
const path = require('path');
const { discoverPatterns, detectArchetype, mediumFingerprint } = require('../server/patternDiscovery');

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

console.log(`\nTesting on ${outliers.length} English outliers\n`);

// Test a few examples
console.log('═'.repeat(70));
console.log('SAMPLE ARCHETYPE DETECTION');
console.log('═'.repeat(70));

const samples = outliers.slice(0, 20);
for (const o of samples) {
  const { archetype, opener, core, closer } = detectArchetype(o.title);
  const fp = mediumFingerprint(o.title);
  console.log(`\nTitle: "${o.title}"`);
  console.log(`  Archetype: ${archetype}`);
  console.log(`  (opener: ${opener}, core: ${core}, closer: ${closer})`);
  console.log(`  Medium FP: ${fp}`);
}

// Run full discovery
console.log('\n' + '═'.repeat(70));
console.log('RUNNING FULL PATTERN DISCOVERY');
console.log('═'.repeat(70) + '\n');

const patterns = discoverPatterns(outliers);

console.log(`\nDiscovered ${patterns.length} patterns\n`);

// Calculate match rate
const matchedVideoIds = new Set();
for (const p of patterns) {
  for (const v of p.videos) {
    matchedVideoIds.add(v.video_id);
  }
}

const matchRate = (matchedVideoIds.size / outliers.length * 100).toFixed(1);
console.log(`Match rate: ${matchedVideoIds.size}/${outliers.length} (${matchRate}%)\n`);

// Show top 50 patterns
console.log('═'.repeat(70));
console.log('TOP 50 PATTERNS BY SCORE');
console.log('═'.repeat(70) + '\n');

console.log(`${'Rank'.padStart(4)} | ${'Score'.padStart(7)} | ${'Avg ×'.padStart(7)} | ${'Vid'.padStart(4)} | ${'Ch'.padStart(3)} | ${'Niche'.padStart(5)} | Template`);
console.log('—'.repeat(110));

for (let i = 0; i < Math.min(50, patterns.length); i++) {
  const p = patterns[i];
  console.log(
    `${(i+1+'').padStart(4)} | ${p.score.toFixed(1).padStart(7)} | ${p.avg_multiplier.toFixed(1).padStart(6)}× | ${(p.video_count+'').padStart(4)} | ${(p.channel_count+'').padStart(3)} | ${(p.niche_count+'').padStart(5)} | ${p.fingerprint}`
  );
  console.log(`${''.padStart(8)}Archetype: ${p.archetype}`);
  console.log(`${''.padStart(8)}Best: "${p.videos[0].title}" (${p.videos[0].multiplier}×)`);
  
  if (p.niche_count >= 3) {
    console.log(`${''.padStart(8)}🌟 CROSS-NICHE: ${p.niches.join(', ')}`);
  }
}

// Archetype distribution
console.log('\n' + '═'.repeat(70));
console.log('ARCHETYPE DISTRIBUTION');
console.log('═'.repeat(70) + '\n');

const archetypeCounts = new Map();
for (const p of patterns) {
  archetypeCounts.set(p.archetype, (archetypeCounts.get(p.archetype) || 0) + 1);
}

const sortedArchetypes = Array.from(archetypeCounts.entries())
  .sort((a, b) => b[1] - a[1]);

for (const [arch, count] of sortedArchetypes.slice(0, 30)) {
  console.log(`${count.toString().padStart(4)} patterns | ${arch}`);
}

db.close();
