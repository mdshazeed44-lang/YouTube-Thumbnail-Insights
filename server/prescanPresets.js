/**
 * Pre-scan all preset pack channels into the outlier database.
 * Run: node server/prescanPresets.js
 * 
 * For each channel not in DB: inserts channel record, scans videos, stores outliers.
 * Uses existing scanning pipeline but ensures channel records are created first.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { scanChannelForOutliers, getChannelInfo } = require('./outlierEngine');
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
  console.log('[prescan] Starting preset pack channel pre-scan...\n');
  
  const channels = await getPresetChannels();
  console.log(`[prescan] Found ${channels.length} unique channels across all preset packs\n`);
  
  const needScan = [];
  const alreadyScanned = [];
  
  for (const ch of channels) {
    const info = getChannelInfo(ch.id);
    if (info?.last_scanned_at) {
      alreadyScanned.push(ch);
    } else {
      needScan.push(ch);
    }
  }
  
  console.log(`[prescan] Already in DB with scan data: ${alreadyScanned.length}`);
  console.log(`[prescan] Need scanning: ${needScan.length}\n`);
  
  if (needScan.length === 0) {
    console.log('[prescan] All preset pack channels already scanned! ✅');
    process.exit(0);
  }
  
  let scanned = 0;
  let failed = 0;
  const failures = [];
  
  const BATCH_SIZE = 3;
  const DELAY_MS = 2000;
  
  for (let i = 0; i < needScan.length; i += BATCH_SIZE) {
    const batch = needScan.slice(i, i + BATCH_SIZE);
    
    const results = await Promise.allSettled(
      batch.map(async (ch) => {
        console.log(`[prescan] Scanning ${ch.title} (${ch.id}) [${ch.pack}]...`);
        
        // STEP 1: Ensure channel + niche exist in DB
        const nicheId = getNicheIdFromDb(ch.pack);
        try {
          store.seedChannel(ch.id, ch.title, nicheId, 0, `Auto-imported from ${ch.pack} preset`);
        } catch (e) {
          console.log(`[prescan] Channel seed note: ${e.message}`);
        }
        
        // STEP 2: Scan for outliers
        const result = await scanChannelForOutliers(ch.id, true);
        
        // STEP 3: Store outliers in DB
        if (result.outliers && result.outliers.length > 0) {
          let stored = 0;
          for (const outlier of result.outliers) {
            try {
              store.storeOutlier(outlier);
              stored++;
            } catch (e) {
              // Duplicate video_id — skip
            }
          }
          if (stored > 0) {
            console.log(`  [prescan] Stored ${stored} outliers for ${ch.title}`);
          }
        }
        
        // STEP 4: Update median views
        if (result.median > 0) {
          try {
            store.updateChannelScan(ch.id, result.median, result.outliers?.length || 0);
          } catch (e) {
            console.log(`[prescan] Update scan note: ${e.message}`);
          }
        }
        
        return { ch, result };
      })
    );
    
    for (const r of results) {
      if (r.status === 'fulfilled') {
        const { ch, result } = r.value;
        scanned++;
        const outlierCount = result.outliers?.length || 0;
        console.log(`  ✅ ${ch.title}: ${outlierCount} outliers (median: ${result.median})`);
      } else {
        failed++;
        failures.push(r.reason?.message || 'unknown error');
        console.log(`  ❌ Failed: ${r.reason?.message || 'unknown'}`);
      }
    }
    
    const total = scanned + failed;
    console.log(`\n[prescan] Progress: ${total}/${needScan.length} (${scanned} OK, ${failed} failed)\n`);
    
    if (i + BATCH_SIZE < needScan.length) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
  }
  
  // Final count  
  const { db } = require('./outlierStore');
  const totalChannels = db.prepare('SELECT COUNT(*) as c FROM channels').get().c;
  const totalOutliers = db.prepare('SELECT COUNT(*) as c FROM outliers').get().c;
  
  console.log('\n========================================');
  console.log(`[prescan] COMPLETE`);
  console.log(`  New channels scanned: ${scanned}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Total channels in DB: ${totalChannels}`);
  console.log(`  Total outliers in DB: ${totalOutliers}`);
  if (failures.length > 0) {
    console.log(`  Failure reasons: ${[...new Set(failures)].join(', ')}`);
  }
  console.log('========================================\n');
  
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('[prescan] Fatal error:', err);
  process.exit(1);
});
