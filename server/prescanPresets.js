/**
 * Pre-scan all preset pack channels into the outlier database.
 * Run: node server/prescanPresets.js
 * 
 * UPDATED: Now uses the Channel Ingestion Pipeline instead of direct scanning.
 * Imports channels into pipeline, which will process them in background.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pipeline = require('./channelPipeline');
const store = require('./outlierStore');

async function getPresetChannels() {
  const res = await fetch('http://localhost:3847/api/presets');
  const data = await res.json();
  const allChannels = new Map();
  for (const [pack, packData] of Object.entries(data)) {
    for (const ch of packData.channels) {
      if (!allChannels.has(ch.id)) {
        allChannels.set(ch.id, { id: ch.id, title: ch.title, pack });
      }
    }
  }
  return [...allChannels.values()];
}

// Auto-detect niche from pack name
function packToNicheId(pack) {
  const mapping = {
    ai: 'ai_programming',
    tech: 'tech_ai', 
    finance: 'finance_investing',
    business: 'business_finance',
    science: 'tech_ai',
    gaming: 'gaming',
    fitness: 'fitness',
    cooking: 'cooking',
    travel: 'travel',
    cars: 'cars',
    crypto: 'finance_investing',
    realestate: 'business_finance',
    comedy: 'entertainment',
  };
  return mapping[pack] || 'other';
}

function getNicheIdFromDb(pack) {
  // Try to find a matching niche in the DB
  const nicheId = packToNicheId(pack);
  const labelMap = {
    ai: 'AI & Programming',
    tech: 'Tech & AI',
    finance: 'Finance & Investing', 
    business: 'Business & Finance',
    gaming: 'Gaming',
    fitness: 'Fitness',
    cooking: 'Cooking',
    science: 'Tech & AI',
    travel: 'Travel',
    cars: 'Cars',
    crypto: 'Finance & Investing',
    realestate: 'Business & Finance',
    comedy: 'Entertainment',
  };
  const label = labelMap[pack] || pack;
  // Seed niche (upserts) and return id
  try {
    store.seedNiche(nicheId, label);
  } catch (e) { /* ignore */ }
  return nicheId;
}

async function main() {
  console.log('[prescan] Starting preset pack channel import into pipeline...\n');
  
  const channels = await getPresetChannels();
  console.log(`[prescan] Found ${channels.length} unique channels across all preset packs\n`);
  
  const { db } = require('./outlierStore');
  const needImport = [];
  const alreadyExists = [];
  
  for (const ch of channels) {
    // Check if channel exists in DB
    const existing = db.prepare('SELECT id, pipeline_status FROM channels WHERE id = ?').get(ch.id);
    if (existing) {
      alreadyExists.push(ch);
    } else {
      needImport.push(ch);
    }
  }
  
  console.log(`[prescan] Already in DB: ${alreadyExists.length}`);
  console.log(`[prescan] Need import: ${needImport.length}\n`);
  
  if (needImport.length === 0) {
    console.log('[prescan] All preset pack channels already in database! ✅');
    console.log('[prescan] Pipeline will process any pending channels automatically.\n');
    
    const pipelineStatus = pipeline.getPipelineStatus();
    console.log('Pipeline status:');
    console.log(`  - Pending: ${pipelineStatus.counts.pending}`);
    console.log(`  - Fetched: ${pipelineStatus.counts.fetched}`);
    console.log(`  - Analyzed: ${pipelineStatus.counts.analyzed}`);
    console.log(`  - Ready: ${pipelineStatus.counts.ready}`);
    console.log(`  - Failed: ${pipelineStatus.counts.failed}`);
    
    process.exit(0);
  }
  
  let imported = 0;
  let failed = 0;
  const failures = [];
  
  for (const ch of needImport) {
    try {
      console.log(`[prescan] Importing ${ch.title} (${ch.id}) [${ch.pack}]...`);
      
      // Get niche for this pack
      const nicheId = getNicheIdFromDb(ch.pack);
      
      // Import into pipeline
      const result = await pipeline.importChannel(ch.id, ch.title, nicheId, 'preset');
      
      if (result.status === 'imported' || result.status === 'exists') {
        imported++;
        console.log(`  ✅ ${ch.title}: Added to pipeline (status: ${result.pipeline_status})`);
      } else {
        failed++;
        failures.push(`${ch.title}: ${result.status}`);
        console.log(`  ❌ Failed: ${result.status}`);
      }
      
    } catch (err) {
      failed++;
      failures.push(`${ch.title}: ${err.message}`);
      console.error(`  ❌ Failed: ${err.message}`);
    }
  }
  
  console.log(`\n[prescan] Import complete: ${imported} imported, ${failed} failed\n`);
  
  // Show pipeline status
  const pipelineStatus = pipeline.getPipelineStatus();
  const totalChannels = db.prepare('SELECT COUNT(*) as c FROM channels').get().c;
  const totalOutliers = db.prepare('SELECT COUNT(*) as c FROM outliers').get().c;
  
  console.log('========================================');
  console.log(`[prescan] COMPLETE`);
  console.log(`  Channels imported: ${imported}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Total channels in DB: ${totalChannels}`);
  console.log(`  Total outliers in DB: ${totalOutliers}`);
  console.log('\nPipeline Status:');
  console.log(`  - Pending: ${pipelineStatus.counts.pending}`);
  console.log(`  - Fetched: ${pipelineStatus.counts.fetched}`);
  console.log(`  - Analyzed: ${pipelineStatus.counts.analyzed}`);
  console.log(`  - Ready: ${pipelineStatus.counts.ready}`);
  console.log(`  - Failed: ${pipelineStatus.counts.failed}`);
  console.log(`\n  Estimated completion: ~${pipelineStatus.estimatedCompletionMinutes} minutes`);
  console.log(`  API quota used today: ${pipelineStatus.dailyApiUnits} / ${pipelineStatus.apiUnitLimit}`);
  if (failures.length > 0) {
    console.log(`\n  Failures: ${failures.join(', ')}`);
  }
  console.log('========================================\n');
  console.log('Note: Pipeline processor runs every 5 minutes and will process these channels automatically.');
  
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('[prescan] Fatal error:', err);
  process.exit(1);
});
