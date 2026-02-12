#!/usr/bin/env node
/**
 * Test the new pattern discovery system
 */

const Database = require('better-sqlite3');
const path = require('path');
const { discoverPatterns, matchPattern, generateTemplate, generateRegex } = require('../server/patternDiscovery');

const db = new Database(path.join(__dirname, '..', 'data', 'outlier-scanner.db'), { readonly: true });

// Load all English outliers
const outliers = db.prepare(`
  SELECT o.title, o.video_id, o.multiplier, o.views, o.channel_id, o.tier, o.lang,
         c.name as channel_name, c.niche_id, n.label as niche, c.subscriber_count
  FROM outliers o
  JOIN channels c ON o.channel_id = c.id
  LEFT JOIN niches n ON c.niche_id = n.id
  WHERE c.pipeline_status = 'ready' AND o.lang = 'en'
  ORDER BY o.multiplier DESC
`).all();

console.log(`\n${'═'.repeat(70)}`);
console.log(`TESTING NEW PATTERN DISCOVERY — ${outliers.length} English outliers`);
console.log(`${'═'.repeat(70)}\n`);

// Discover patterns
const patterns = discoverPatterns(outliers);

console.log(`\nDiscovered ${patterns.length} patterns\n`);

// Calculate match rate
let matched = 0;
const matchedVideos = new Set();

for (const o of outliers) {
  const match = matchPattern(o.title, patterns);
  if (match) {
    matched++;
    matchedVideos.add(o.video_id);
  }
}

const matchRate = (matched / outliers.length * 100).toFixed(1);

console.log(`${'═'.repeat(70)}`);
console.log(`MATCH RATE: ${matched}/${outliers.length} = ${matchRate}%`);
console.log(`${'═'.repeat(70)}\n`);

// Top 30 patterns
console.log('TOP 30 PATTERNS BY SCORE:\n');
console.log(`${'Rank'.padStart(4)} | ${'Score'.padStart(7)} | ${'Avg ×'.padStart(7)} | ${'Vid'.padStart(4)} | ${'Ch'.padStart(3)} | ${'Nich'.padStart(4)} | Archetype`);
console.log(`${'—'.repeat(100)}`);

for (let i = 0; i < Math.min(30, patterns.length); i++) {
  const p = patterns[i];
  const archetypeParts = p.archetype.split('_');
  const archetypeLabel = `${archetypeParts[0]}→${archetypeParts[1]}→${archetypeParts[2]}`;
  
  console.log(
    `${(i+1+'').padStart(4)} | ${p.score.toFixed(1).padStart(7)} | ${p.avg_multiplier.toFixed(1).padStart(6)}× | ${(p.video_count+'').padStart(4)} | ${(p.channel_count+'').padStart(3)} | ${(p.niche_count+'').padStart(4)} | ${archetypeLabel}`
  );
  console.log(`${''.padStart(8)}Pattern: ${p.pattern}`);
  console.log(`${''.padStart(8)}Template: ${generateTemplate(p)}`);
  
  // Show best example
  const best = p.videos.sort((a, b) => b.multiplier - a.multiplier)[0];
  console.log(`${''.padStart(8)}Best: "${best.title}" (${Math.round(best.multiplier * 10) / 10}× — ${best.channel_name})`);
  console.log();
}

// Archetype breakdown
console.log(`\n${'═'.repeat(70)}`);
console.log('ARCHETYPE BREAKDOWN');
console.log(`${'═'.repeat(70)}\n`);

const archetypeStats = new Map();
for (const p of patterns) {
  if (!archetypeStats.has(p.archetype)) {
    archetypeStats.set(p.archetype, {
      pattern_count: 0,
      video_count: 0,
      channel_count: 0
    });
  }
  const stats = archetypeStats.get(p.archetype);
  stats.pattern_count++;
  stats.video_count += p.video_count;
  stats.channel_count = Math.max(stats.channel_count, p.channel_count);
}

const sortedArchetypes = Array.from(archetypeStats.entries())
  .sort((a, b) => b[1].video_count - a[1].video_count);

console.log(`${'Archetype'.padEnd(40)} | ${'Patterns'.padStart(8)} | ${'Videos'.padStart(7)} | ${'Best Ch'.padStart(8)}`);
console.log('—'.repeat(75));

for (const [arch, stats] of sortedArchetypes.slice(0, 20)) {
  console.log(`${arch.padEnd(40)} | ${(stats.pattern_count+'').padStart(8)} | ${(stats.video_count+'').padStart(7)} | ${(stats.channel_count+'').padStart(8)}`);
}

// Show unmatched high-multiplier titles
const unmatched = outliers
  .filter(o => !matchedVideos.has(o.video_id))
  .sort((a, b) => b.multiplier - a.multiplier);

console.log(`\n${'═'.repeat(70)}`);
console.log(`TOP 20 UNMATCHED TITLES (${unmatched.length} total unmatched)`);
console.log(`${'═'.repeat(70)}\n`);

for (const o of unmatched.slice(0, 20)) {
  console.log(`${Math.round(o.multiplier * 10) / 10}× | "${o.title}"`);
  console.log(`${''.padStart(8)}Channel: ${o.channel_name} | Niche: ${o.niche || 'Unknown'}`);
}
