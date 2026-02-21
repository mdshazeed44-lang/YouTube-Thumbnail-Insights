#!/usr/bin/env node
/**
 * Bulk Re-Scan — Re-imports all active channels to pick up outliers
 * missed by the old 50-video limit (now 200).
 * 
 * Usage: node scripts/bulk-rescan.js [--max=900] [--delay=2000] [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const SERVER = 'http://localhost:3847';
const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');
const QUOTA_FILE = path.join(__dirname, '..', 'data', 'api-quota.json');
const QUOTA_LIMIT = 9000;
const QUOTA_RESERVE = 500;
const COST_PER_CHANNEL = 7; // worst case: 1 (channels.list) + 4 (playlistItems pages) + 2 (videos.list batches)

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const MAX = parseInt(args.find(a => a.startsWith('--max='))?.split('=')[1]) || 9999;
const DELAY = parseInt(args.find(a => a.startsWith('--delay='))?.split('=')[1]) || 2000;

function getQuotaUsed() {
  try {
    const data = JSON.parse(fs.readFileSync(QUOTA_FILE, 'utf8'));
    const today = new Date().toISOString().slice(0, 10);
    return data.date === today ? data.used : 0;
  } catch { return 0; }
}

function quotaRemaining() { return QUOTA_LIMIT - getQuotaUsed() - QUOTA_RESERVE; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function log(msg) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${msg}`);
}

async function main() {
  const db = new Database(DB_PATH, { readonly: true });
  
  // Get all active channels, ordered by fewest videos scanned (most to gain)
  const channels = db.prepare(`
    SELECT id, name, total_videos_scanned, median_views,
      (SELECT COUNT(*) FROM outliers WHERE channel_id = channels.id) as outlier_count
    FROM channels 
    WHERE is_active = 1
    ORDER BY COALESCE(total_videos_scanned, 0) ASC
  `).all();
  
  db.close();
  
  const budget = quotaRemaining();
  const canScan = Math.min(MAX, channels.length, Math.floor(budget / COST_PER_CHANNEL));
  
  log(`🔄 Bulk Re-Scan`);
  log(`   ${channels.length} active channels`);
  log(`   Budget: ${budget} units → can scan ${canScan} channels`);
  log(`   Delay: ${DELAY}ms between channels`);
  log(`   Dry run: ${DRY_RUN}\n`);
  
  // Stats on channels that had ≤50 videos scanned (most to gain from re-scan)
  const under50 = channels.filter(c => (c.total_videos_scanned || 0) <= 50);
  log(`   ${under50.length} channels had ≤50 videos scanned (will benefit most)\n`);
  
  if (DRY_RUN) {
    log('[DRY RUN] Would scan these first 10:');
    channels.slice(0, 10).forEach(c => 
      log(`  ${c.name} — ${c.total_videos_scanned || 0} videos, ${c.outlier_count} outliers`)
    );
    return;
  }
  
  let scanned = 0, totalNewOutliers = 0, totalNewVideos = 0, errors = 0, deactivated = 0;
  const startTime = Date.now();
  const writeDb = new Database(DB_PATH);
  
  for (let i = 0; i < channels.length && scanned < canScan; i++) {
    const ch = channels[i];
    
    if (quotaRemaining() < COST_PER_CHANNEL) {
      log(`⚠️  Quota limit reached after ${scanned} channels`);
      break;
    }
    
    try {
      const res = await fetch(`${SERVER}/api/channels/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: ch.id }),
      });
      const data = await res.json();
      
      if (data.success) {
        const newVids = (data.videos_scanned || 0) - (ch.total_videos_scanned || 0);
        const newOut = data.new_outliers || 0;
        
        scanned++;
        totalNewOutliers += newOut;
        if (newVids > 0) totalNewVideos += newVids;
        
        if (newOut > 0) {
          log(`✅ ${ch.name} — ${data.videos_scanned} vids (was ${ch.total_videos_scanned || 0}), +${newOut} new outliers`);
        } else if (i % 50 === 0) {
          // Progress update every 50 channels
          const elapsed = Math.round((Date.now() - startTime) / 1000);
          const quota = getQuotaUsed();
          log(`📊 Progress: ${scanned}/${canScan} scanned, ${totalNewOutliers} new outliers, ${quota}/${QUOTA_LIMIT} quota, ${elapsed}s elapsed`);
        }
      } else {
        errors++;
        // Mark dead channels as inactive so we don't retry them
        if (data.error === 'Channel not found' || data.error?.includes('not found')) {
          writeDb.prepare('UPDATE channels SET is_active = 0, notes = ? WHERE id = ?')
            .run(`Deactivated by bulk-rescan: ${data.error}`, ch.id);
          deactivated++;
          if (deactivated <= 20) log(`💀 ${ch.name} — deactivated (not found on YouTube)`);
        } else {
          if (errors <= 20) log(`❌ ${ch.name} — ${data.error}`);
        }
      }
    } catch (err) {
      errors++;
      if (errors <= 20) log(`❌ ${ch.name} — ${err.message}`);
    }
    
    await sleep(DELAY);
  }
  
  const elapsed = Math.round((Date.now() - startTime) / 1000);
  const quotaUsed = getQuotaUsed();
  
  log('\n═══════════════════════════════════════════');
  log(`✅ Bulk re-scan complete in ${Math.round(elapsed / 60)}m ${elapsed % 60}s`);
  log(`   Channels scanned: ${scanned}`);
  log(`   New outliers found: ${totalNewOutliers}`);
  log(`   Additional videos discovered: ${totalNewVideos}`);
  log(`   Errors: ${errors} (${deactivated} channels deactivated)`);
  log(`   Quota used: ${quotaUsed} / ${QUOTA_LIMIT}`);
  try { writeDb.close(); } catch {}
  log('═══════════════════════════════════════════');
}

main().catch(err => { console.error('Bulk re-scan failed:', err); process.exit(1); });
