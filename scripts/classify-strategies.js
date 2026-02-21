#!/usr/bin/env node
/**
 * Classify outlier titles into psychological strategies using LLM.
 * 
 * Two passes:
 * 1. Regex-matched outliers: derive strategy from their formula category (instant, no API cost)
 * 2. Unmatched outliers: batch-classify via Claude Haiku (cheap + fast)
 * 
 * Usage: node scripts/classify-strategies.js [--dry-run] [--limit N] [--batch-size N]
 */

const path = require('path');
const Database = require('better-sqlite3');
const Anthropic = require('@anthropic-ai/sdk');

// Load env
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const { STRATEGIES, categoryToStrategy } = require('../server/titleStrategies');
const { TITLE_FORMULAS } = require('../server/formulaDetector');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
const db = new Database(DB_PATH);

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const LIMIT = parseInt(args.find(a => a.startsWith('--limit='))?.split('=')[1] || '0') || 0;
const BATCH_SIZE = parseInt(args.find(a => a.startsWith('--batch-size='))?.split('=')[1] || '50') || 50;

const STRATEGY_IDS = STRATEGIES.map(s => s.id);

// ─── Pass 1: Regex-matched titles → derive strategy from category ────────────

function pass1_regexDerived() {
  console.log('\n═══ Pass 1: Derive strategy from regex formula categories ═══');
  
  const outliers = db.prepare(`
    SELECT id, title FROM outliers WHERE lang = 'en' AND strategy IS NULL
  `).all();
  
  console.log(`Outliers needing classification: ${outliers.length}`);
  
  const update = db.prepare('UPDATE outliers SET strategy = ? WHERE id = ?');
  let classified = 0;
  let unmatched = 0;
  
  const txn = db.transaction(() => {
    for (const o of outliers) {
      // Try matching against TITLE_FORMULAS
      let strategy = null;
      for (const f of TITLE_FORMULAS) {
        if (f.pattern && f.pattern.test(o.title)) {
          strategy = categoryToStrategy(f.category);
          break;
        }
      }
      
      if (strategy) {
        if (!DRY_RUN) update.run(strategy, o.id);
        classified++;
      } else {
        unmatched++;
      }
    }
  });
  txn();
  
  console.log(`  Classified via regex: ${classified}`);
  console.log(`  Still unmatched: ${unmatched}`);
  return unmatched;
}

// ─── Pass 2: LLM classification for remaining titles ─────────────────────────

async function pass2_llmClassify() {
  console.log('\n═══ Pass 2: LLM classification for unmatched titles ═══');
  
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('No ANTHROPIC_API_KEY found in .env.local');
    process.exit(1);
  }
  
  const anthropic = new Anthropic({ apiKey });
  
  let query = `
    SELECT id, title, multiplier, niche_id FROM outliers 
    WHERE lang = 'en' AND strategy IS NULL
    ORDER BY multiplier DESC
  `;
  if (LIMIT > 0) query += ` LIMIT ${LIMIT}`;
  
  const unmatched = db.prepare(query).all();
  console.log(`Titles to classify: ${unmatched.length}`);
  
  if (unmatched.length === 0) {
    console.log('Nothing to classify!');
    return;
  }
  
  const strategyList = STRATEGIES.map(s => `- ${s.id}: ${s.name} — ${s.description}`).join('\n');
  
  const update = db.prepare('UPDATE outliers SET strategy = ? WHERE id = ?');
  let totalClassified = 0;
  let totalFailed = 0;
  
  // Process in batches
  for (let i = 0; i < unmatched.length; i += BATCH_SIZE) {
    const batch = unmatched.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(unmatched.length / BATCH_SIZE);
    
    console.log(`\n  Batch ${batchNum}/${totalBatches} (${batch.length} titles)...`);
    
    const titleList = batch.map((o, idx) => `${idx + 1}. ${o.title}`).join('\n');
    
    const prompt = `Classify each YouTube title into exactly ONE psychological click-strategy. Reply with ONLY a JSON array of strategy IDs in the same order as the titles. No explanations.

Strategies:
${strategyList}

If a title genuinely doesn't fit any strategy (e.g., it's a song name, non-English, or random text), use "none".

Titles:
${titleList}

Reply format: ["strategy_id", "strategy_id", ...]`;
    
    if (DRY_RUN) {
      console.log(`  [DRY RUN] Would classify ${batch.length} titles`);
      continue;
    }
    
    try {
      const message = await anthropic.messages.create({
        model: 'claude-haiku-4-5',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      });
      
      const text = message.content[0]?.text?.trim();
      let results;
      
      try {
        // Extract JSON array from response
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (!jsonMatch) throw new Error('No JSON array found');
        results = JSON.parse(jsonMatch[0]);
      } catch (e) {
        console.error(`  Parse error: ${e.message}`);
        console.error(`  Raw response: ${text.slice(0, 200)}`);
        totalFailed += batch.length;
        continue;
      }
      
      if (results.length !== batch.length) {
        console.warn(`  Length mismatch: got ${results.length}, expected ${batch.length}`);
      }
      
      const txn = db.transaction(() => {
        for (let j = 0; j < Math.min(results.length, batch.length); j++) {
          const strategyId = results[j];
          if (strategyId && strategyId !== 'none' && STRATEGY_IDS.includes(strategyId)) {
            update.run(strategyId, batch[j].id);
            totalClassified++;
          } else if (strategyId === 'none') {
            // Mark as classified but uncategorizable
            update.run('uncategorized', batch[j].id);
            totalClassified++;
          } else {
            totalFailed++;
          }
        }
      });
      txn();
      
      console.log(`  ✓ Classified ${Math.min(results.length, batch.length)} titles`);
      
      // Rate limit: ~1 request per second for Haiku
      if (i + BATCH_SIZE < unmatched.length) {
        await new Promise(r => setTimeout(r, 500));
      }
      
    } catch (e) {
      console.error(`  API error: ${e.message}`);
      totalFailed += batch.length;
      // Back off on errors
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  
  console.log(`\n  Total LLM-classified: ${totalClassified}`);
  console.log(`  Total failed: ${totalFailed}`);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('Title Strategy Classifier');
  console.log('========================');
  if (DRY_RUN) console.log('[DRY RUN MODE]');
  
  // Stats before
  const before = db.prepare(`
    SELECT 
      count(*) as total,
      count(CASE WHEN strategy IS NOT NULL THEN 1 END) as classified
    FROM outliers WHERE lang = 'en'
  `).get();
  console.log(`Before: ${before.classified}/${before.total} classified (${(before.classified/before.total*100).toFixed(1)}%)`);
  
  // Pass 1: regex-derived
  const remaining = pass1_regexDerived();
  
  // Pass 2: LLM for the rest (skip with --pass1-only)
  if (remaining > 0 && !args.includes('--pass1-only')) {
    await pass2_llmClassify();
  } else if (args.includes('--pass1-only')) {
    console.log('\n[--pass1-only] Skipping LLM classification');
  }
  
  // Stats after
  const after = db.prepare(`
    SELECT 
      count(*) as total,
      count(CASE WHEN strategy IS NOT NULL THEN 1 END) as classified,
      count(CASE WHEN strategy = 'uncategorized' THEN 1 END) as uncategorized
    FROM outliers WHERE lang = 'en'
  `).get();
  console.log(`\n═══ Final Stats ═══`);
  console.log(`Classified: ${after.classified}/${after.total} (${(after.classified/after.total*100).toFixed(1)}%)`);
  console.log(`Uncategorized: ${after.uncategorized}`);
  
  // Distribution
  const dist = db.prepare(`
    SELECT strategy, count(*) as cnt 
    FROM outliers WHERE lang = 'en' AND strategy IS NOT NULL 
    GROUP BY strategy ORDER BY cnt DESC
  `).all();
  console.log('\nStrategy Distribution:');
  dist.forEach(d => console.log(`  ${d.cnt} - ${d.strategy}`));
}

main().catch(e => { console.error(e); process.exit(1); });
