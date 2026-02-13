#!/usr/bin/env node
/**
 * Nightly Pipeline — runs overnight to:
 * 1. Refresh existing channels (re-scan stale ones for new outliers)
 * 2. Import a small batch of new channels (by ID, not handle)
 * 
 * Budget-aware: stops when approaching daily quota limit.
 * Designed to run via cron every night.
 * 
 * Usage: node scripts/nightly-pipeline.js [--dry-run] [--max-new=10] [--max-refresh=100]
 */

const fs = require('fs');
const path = require('path');

const SERVER = 'http://localhost:3847';
const QUOTA_FILE = path.join(__dirname, '..', 'data', 'api-quota.json');
const PENDING_FILE = path.join(__dirname, '..', 'data', 'pending-channels.json');
const LOG_DIR = path.join(__dirname, '..', 'data', 'nightly-logs');

// Cost per operation
const COST_REFRESH = 2;  // playlistItems.list + videos.list (channel already known)
const COST_IMPORT = 3;   // channels.list + playlistItems.list + videos.list
const QUOTA_LIMIT = 9000;
const QUOTA_RESERVE = 500; // keep 500 units in reserve for daytime use

// Parse CLI args
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const MAX_NEW = parseInt(args.find(a => a.startsWith('--max-new='))?.split('=')[1]) || 10;
const MAX_REFRESH = parseInt(args.find(a => a.startsWith('--max-refresh='))?.split('=')[1]) || 100;

// ── Helpers ──

function getQuotaUsed() {
  try {
    const data = JSON.parse(fs.readFileSync(QUOTA_FILE, 'utf8'));
    const today = new Date().toISOString().slice(0, 10);
    return data.date === today ? data.used : 0;
  } catch { return 0; }
}

function quotaRemaining() {
  return QUOTA_LIMIT - getQuotaUsed() - QUOTA_RESERVE;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  return res.json();
}

function log(msg) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${msg}`);
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/**
 * Scrape a YouTube @handle page to extract the channel ID (free, no API cost)
 */
async function resolveHandle(handle) {
  const cleanHandle = handle.replace(/^@/, '');
  const url = `https://www.youtube.com/@${cleanHandle}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
      redirect: 'follow',
    });
    const html = await res.text();
    
    // Look for channel ID in meta tags or page content
    const match = html.match(/\"channelId\":\"(UC[\w-]{22})\"/) 
               || html.match(/channel\/(UC[\w-]{22})/)
               || html.match(/\"externalId\":\"(UC[\w-]{22})\"/);
    
    if (match) return match[1];
    return null;
  } catch (err) {
    log(`  ⚠️  Scrape failed for @${cleanHandle}: ${err.message}`);
    return null;
  }
}

// ── Phase 1: Refresh existing channels ──

async function refreshExistingChannels() {
  log('═══ Phase 1: Refresh Existing Channels ═══');
  
  // Get channels ordered by staleness (oldest scan first)
  const data = await fetchJson(`${SERVER}/api/outliers/stats`).catch(() => null);
  if (!data) {
    log('  ❌ Could not reach server');
    return { refreshed: 0, newOutliers: 0 };
  }

  // Fetch all channels sorted by last_scanned_at
  const channels = await fetchJson(`${SERVER}/api/repeat-winners?min=0&limit=500`).catch(() => ({ channels: [] }));
  
  let refreshed = 0;
  let newOutliers = 0;
  let budget = quotaRemaining();
  
  // Use the scanner's scan endpoint for each channel
  const toRefresh = Math.min(MAX_REFRESH, Math.floor(budget / COST_REFRESH));
  log(`  Budget: ${budget} units → can refresh up to ${toRefresh} channels`);
  
  if (DRY_RUN) {
    log(`  [DRY RUN] Would refresh up to ${toRefresh} channels`);
    return { refreshed: 0, newOutliers: 0 };
  }

  // Get stale channels via direct DB query through an API
  const staleRes = await fetchJson(`${SERVER}/api/channels/stale?limit=${toRefresh}`).catch(() => null);
  
  if (!staleRes || !staleRes.channels) {
    log('  ℹ️  No stale channels endpoint — falling back to scan-all approach');
    // Use the existing scan mechanism: hit the scanner for each niche
    const niches = await fetchJson(`${SERVER}/api/niches`).catch(() => ({ niches: [] }));
    
    for (const niche of (niches.niches || [])) {
      if (quotaRemaining() < COST_REFRESH * 5) {
        log(`  ⚠️  Low quota (${quotaRemaining()} remaining) — stopping refresh`);
        break;
      }
      
      // Trigger a preset scan for this niche (uses cached data, refreshes stale channels)
      const presets = await fetchJson(`${SERVER}/api/scanner/presets`).catch(() => []);
      const nichePreset = (Array.isArray(presets) ? presets : []).find(p => 
        p.label?.toLowerCase().includes(niche.toLowerCase())
      );
      
      if (nichePreset) {
        log(`  🔄 Scanning preset: ${nichePreset.label}...`);
        const result = await fetchJson(
          `${SERVER}/api/presets/${nichePreset.key || nichePreset.id}/outliers?threshold=3&days=90`
        ).catch(() => null);
        
        if (result) {
          refreshed += result.channels_queried || 0;
          newOutliers += result.outliers_found || 0;
          log(`    → ${result.channels_queried || 0} channels, ${result.outliers_found || 0} outliers`);
        }
        
        await sleep(2000); // 2s between niche scans
      }
    }
    
    return { refreshed, newOutliers };
  }
  
  // If stale endpoint exists, use it
  for (const channel of staleRes.channels) {
    if (quotaRemaining() < COST_REFRESH) {
      log(`  ⚠️  Quota limit reached — stopping refresh`);
      break;
    }
    
    const result = await fetchJson(`${SERVER}/api/channels/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: channel.id }),
    }).catch(() => ({ success: false }));
    
    if (result.success) {
      refreshed++;
      newOutliers += result.outliers_found || 0;
    }
    
    await sleep(2000);
  }
  
  return { refreshed, newOutliers };
}

// ── Phase 2: Import new channels ──

async function importNewChannels() {
  log('═══ Phase 2: Import New Channels ═══');
  
  // Load pending channels list
  if (!fs.existsSync(PENDING_FILE)) {
    log('  ℹ️  No pending-channels.json found — skipping new imports');
    log('  💡 Add channels to data/pending-channels.json as: [{"handle":"@example","niche":"Tech & AI"}, ...]');
    return { imported: 0, skipped: 0, failed: 0 };
  }
  
  let pending;
  try {
    pending = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
  } catch (err) {
    log(`  ❌ Failed to parse pending-channels.json: ${err.message}`);
    return { imported: 0, skipped: 0, failed: 0 };
  }
  
  if (!Array.isArray(pending) || pending.length === 0) {
    log('  ✅ No pending channels to import');
    return { imported: 0, skipped: 0, failed: 0 };
  }
  
  const budget = quotaRemaining();
  const canImport = Math.min(MAX_NEW, pending.length, Math.floor(budget / COST_IMPORT));
  log(`  ${pending.length} pending channels, budget for ${canImport} imports`);
  
  if (DRY_RUN) {
    log(`  [DRY RUN] Would import ${canImport} channels`);
    return { imported: 0, skipped: 0, failed: 0 };
  }
  
  let imported = 0, skipped = 0, failed = 0;
  const remaining = [...pending];
  const processed = [];
  
  for (let i = 0; i < canImport && remaining.length > 0; i++) {
    const entry = remaining.shift();
    const handle = entry.handle || entry;
    
    if (quotaRemaining() < COST_IMPORT) {
      log(`  ⚠️  Quota limit reached — stopping imports`);
      remaining.unshift(entry); // put it back
      break;
    }
    
    // Step 1: Resolve handle to channel ID via scraping (FREE)
    log(`  🔍 Resolving ${handle}...`);
    const channelId = await resolveHandle(handle);
    
    if (!channelId) {
      log(`  ❌ Could not resolve ${handle} — skipping`);
      failed++;
      processed.push({ ...entry, status: 'resolve_failed' });
      await sleep(1000);
      continue;
    }
    
    log(`  📥 Importing ${handle} (${channelId})...`);
    
    // Step 2: Import by channel ID (3 API units, no search.list!)
    const result = await fetchJson(`${SERVER}/api/channels/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: channelId }),
    }).catch(err => ({ success: false, error: err.message }));
    
    if (result.success) {
      if (result.already_existed) {
        log(`  ⏭️  ${handle} → already exists`);
        skipped++;
      } else {
        log(`  ✅ ${handle} → ${result.channel?.name} (${result.channel?.subscribers} subs, ${result.outliers_found} outliers)`);
        imported++;
      }
      processed.push({ ...entry, status: result.already_existed ? 'exists' : 'imported', channelId });
    } else {
      log(`  ❌ ${handle} → ${result.error}`);
      failed++;
      processed.push({ ...entry, status: 'import_failed', error: result.error });
    }
    
    await sleep(3000); // 3s between imports — gentle
  }
  
  // Save remaining channels back to pending file
  fs.writeFileSync(PENDING_FILE, JSON.stringify(remaining, null, 2));
  log(`  📝 ${remaining.length} channels still pending`);
  
  return { imported, skipped, failed };
}

// ── Main ──

async function main() {
  const startTime = Date.now();
  ensureDir(LOG_DIR);
  
  const dateStr = new Date().toISOString().slice(0, 10);
  log(`\n🌙 Nightly Pipeline — ${dateStr}`);
  log(`   Quota used: ${getQuotaUsed()} / ${QUOTA_LIMIT} (${quotaRemaining()} available after reserve)`);
  log(`   Max refresh: ${MAX_REFRESH} | Max new: ${MAX_NEW} | Dry run: ${DRY_RUN}\n`);
  
  // Phase 1: Refresh existing
  const refresh = await refreshExistingChannels();
  log(`\n  📊 Refresh complete: ${refresh.refreshed} channels refreshed, ${refresh.newOutliers} new outliers\n`);
  
  // Phase 2: Import new
  const imports = await importNewChannels();
  log(`\n  📊 Import complete: ${imports.imported} imported, ${imports.skipped} skipped, ${imports.failed} failed\n`);
  
  // Summary
  const elapsed = Math.round((Date.now() - startTime) / 1000);
  const quotaUsed = getQuotaUsed();
  
  const summary = {
    date: dateStr,
    elapsed_seconds: elapsed,
    quota_used: quotaUsed,
    refresh: refresh,
    imports: imports,
  };
  
  // Save log
  const logFile = path.join(LOG_DIR, `${dateStr}.json`);
  fs.writeFileSync(logFile, JSON.stringify(summary, null, 2));
  
  log('═══════════════════════════════════════════');
  log(`✅ Pipeline complete in ${elapsed}s`);
  log(`   Quota: ${quotaUsed} / ${QUOTA_LIMIT} used`);
  log(`   Refreshed: ${refresh.refreshed} channels (${refresh.newOutliers} new outliers)`);
  log(`   Imported: ${imports.imported} new, ${imports.skipped} existing, ${imports.failed} failed`);
  log('═══════════════════════════════════════════\n');
}

main().catch(err => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
