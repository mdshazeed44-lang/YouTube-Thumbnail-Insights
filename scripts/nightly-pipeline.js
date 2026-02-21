#!/usr/bin/env node
/**
 * Nightly Pipeline — runs overnight to:
 * 0. Ensure server is running
 * 1. Auto-queue channels from gap analysis reports → pending-channels.json
 * 2. Refresh existing channels (re-scan stale ones for new outliers)
 * 3. Import new channels from pending queue
 * 
 * Budget-aware: stops when approaching daily quota limit.
 * Designed to run via cron every night.
 * 
 * Usage: node scripts/nightly-pipeline.js [--dry-run] [--max-new=500] [--max-refresh=100]
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const Database = require('better-sqlite3');

const SERVER = 'http://localhost:3847';
const PROJECT_DIR = path.join(__dirname, '..');
const QUOTA_FILE = path.join(PROJECT_DIR, 'data', 'api-quota.json');
const PENDING_FILE = path.join(PROJECT_DIR, 'data', 'pending-channels.json');
const LOG_DIR = path.join(PROJECT_DIR, 'data', 'nightly-logs');
const REPORTS_DIR = path.join(PROJECT_DIR, 'reports');
const DB_PATH = path.join(PROJECT_DIR, 'data', 'outlier-scanner.db');

// Cost per operation
const COST_REFRESH = 2;  // playlistItems.list + videos.list (channel already known)
const COST_IMPORT = 3;   // channels.list + playlistItems.list + videos.list
const QUOTA_LIMIT = 9000;
const QUOTA_RESERVE = 500; // keep 500 units in reserve for daytime use

// Parse CLI args
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const MAX_NEW = parseInt(args.find(a => a.startsWith('--max-new='))?.split('=')[1]) || 500;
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
    
    const match = html.match(/"channelId":"(UC[\w-]{22})"/) 
               || html.match(/channel\/(UC[\w-]{22})/)
               || html.match(/"externalId":"(UC[\w-]{22})"/);
    
    if (match) return match[1];
    return null;
  } catch (err) {
    log(`  ⚠️  Scrape failed for @${cleanHandle}: ${err.message}`);
    return null;
  }
}

// ── Phase 0: Ensure server is running ──

async function ensureServerRunning() {
  log('═══ Phase 0: Ensure Server is Running ═══');
  
  try {
    const res = await fetch(`${SERVER}/api/outliers/stats`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      log('  ✅ Server is running');
      return true;
    }
  } catch {}
  
  log('  ⚠️  Server not running — starting it...');
  try {
    execSync(`cd "${PROJECT_DIR}" && node server.js &`, { 
      stdio: 'ignore',
      detached: true,
      shell: true
    });
    
    // Wait for it to come up
    for (let i = 0; i < 10; i++) {
      await sleep(3000);
      try {
        const res = await fetch(`${SERVER}/api/outliers/stats`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          log('  ✅ Server started successfully');
          return true;
        }
      } catch {}
      log(`  ⏳ Waiting for server... (attempt ${i + 1}/10)`);
    }
    
    log('  ❌ Server failed to start after 30 seconds');
    return false;
  } catch (err) {
    log(`  ❌ Failed to start server: ${err.message}`);
    return false;
  }
}

// ── Phase 1: Auto-queue channels from gap analysis reports ──

function autoQueueFromGapReports() {
  log('═══ Phase 1: Auto-Queue Channels from Gap Reports ═══');
  
  if (!fs.existsSync(REPORTS_DIR)) {
    log('  ℹ️  No reports directory — skipping auto-queue');
    return 0;
  }
  
  // Find the latest gap report
  const reports = fs.readdirSync(REPORTS_DIR)
    .filter(f => f.startsWith('channel-gaps-') && f.endsWith('.md'))
    .sort()
    .reverse();
  
  if (reports.length === 0) {
    log('  ℹ️  No gap reports found — skipping auto-queue');
    return 0;
  }
  
  const latestReport = reports[0];
  log(`  📄 Reading: ${latestReport}`);
  
  const content = fs.readFileSync(path.join(REPORTS_DIR, latestReport), 'utf8');
  
  // Parse channels from the report
  // Format: sections with niche headers, then bullet points with @handles
  const newChannels = [];
  let currentNiche = null;
  
  for (const line of content.split('\n')) {
    // Match section headers like "### 1. Entertainment (1 channel, 0 outliers)"
    // or "### Entertainment" or "## Entertainment"
    const nicheMatch = line.match(/^#{2,4}\s*\d*\.?\s*(.+?)\s*(?:\(|$)/);
    if (nicheMatch) {
      const label = nicheMatch[1].trim();
      // Skip non-niche headers
      if (!label.match(/Recommended|Summary|Overview|Priority|Strategic|Report|Analysis|Coverage|Channel Count/i)) {
        currentNiche = label;
      }
    }
    
    // Match channel handles: "- **@Channel Name** (274M) - description" or "- @ChannelName"
    const handleMatch = line.match(/[-*]\s+\*?\*?@([^*\n(]+?)\*?\*?\s*(?:\(|$|-)/);
    if (handleMatch) handleMatch[1] = handleMatch[1].trim();
    if (handleMatch && currentNiche) {
      newChannels.push({
        handle: `@${handleMatch[1]}`,
        niche: currentNiche,
        source: latestReport
      });
    }
  }
  
  if (newChannels.length === 0) {
    log('  ℹ️  No channels parsed from report');
    return 0;
  }
  
  // Load existing pending channels
  let existing = [];
  try {
    existing = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
    if (!Array.isArray(existing)) existing = [];
  } catch { existing = []; }
  
  // Also check what's already in the database to avoid duplicates
  let knownHandles = new Set();
  try {
    const db = new Database(DB_PATH, { readonly: true });
    const rows = db.prepare('SELECT name FROM channels').all();
    knownHandles = new Set(rows.map(r => r.name?.toLowerCase()));
    db.close();
  } catch {}
  
  const existingHandles = new Set(existing.map(e => (e.handle || e).toLowerCase()));
  
  // Deduplicate: skip channels already pending or already in DB
  let added = 0;
  for (const ch of newChannels) {
    const handleLower = ch.handle.toLowerCase();
    const nameLower = ch.handle.replace(/^@/, '').toLowerCase();
    
    if (existingHandles.has(handleLower)) continue;
    if (knownHandles.has(nameLower) || knownHandles.has(ch.handle)) continue;
    
    existing.push(ch);
    existingHandles.add(handleLower);
    added++;
  }
  
  // Save updated pending list
  fs.writeFileSync(PENDING_FILE, JSON.stringify(existing, null, 2));
  log(`  📝 Parsed ${newChannels.length} channels from report, ${added} new (${existing.length} total pending)`);
  
  return added;
}

// ── Phase 2: Refresh existing channels (query DB directly for stale ones) ──

async function refreshExistingChannels() {
  log('═══ Phase 2: Refresh Existing Channels ═══');
  
  let db;
  try {
    db = new Database(DB_PATH, { readonly: true });
  } catch (err) {
    log(`  ❌ Cannot open database: ${err.message}`);
    return { refreshed: 0, newOutliers: 0 };
  }
  
  // Get stale channels: active channels not scanned in 7+ days, oldest first
  const staleChannels = db.prepare(`
    SELECT id, name 
    FROM channels 
    WHERE is_active = 1 
      AND (last_scanned IS NULL OR last_scanned < datetime('now', '-7 days'))
      AND (last_scanned_at IS NULL OR last_scanned_at < datetime('now', '-7 days'))
    ORDER BY COALESCE(last_scanned, last_scanned_at, '2000-01-01') ASC
    LIMIT ?
  `).all(MAX_REFRESH);
  
  db.close();
  
  if (staleChannels.length === 0) {
    log('  ✅ All channels are fresh (scanned within 7 days)');
    return { refreshed: 0, newOutliers: 0 };
  }
  
  let budget = quotaRemaining();
  const canRefresh = Math.min(staleChannels.length, Math.floor(budget / COST_REFRESH));
  log(`  Found ${staleChannels.length} stale channels, budget for ${canRefresh} refreshes (${budget} units available)`);
  
  if (DRY_RUN) {
    log(`  [DRY RUN] Would refresh ${canRefresh} channels`);
    return { refreshed: 0, newOutliers: 0 };
  }
  
  let refreshed = 0;
  let newOutliers = 0;
  
  for (let i = 0; i < canRefresh; i++) {
    const channel = staleChannels[i];
    
    if (quotaRemaining() < COST_REFRESH) {
      log(`  ⚠️  Quota limit reached — stopping refresh`);
      break;
    }
    
    try {
      const result = await fetchJson(`${SERVER}/api/channels/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: channel.id }),
      });
      
      if (result.success) {
        refreshed++;
        newOutliers += result.outliers_found || 0;
        if (result.outliers_found > 0) {
          log(`  🔄 ${channel.name || channel.id} → ${result.outliers_found} new outliers`);
        }
      } else {
        log(`  ⚠️  ${channel.name || channel.id} → ${result.error || 'unknown error'}`);
      }
    } catch (err) {
      log(`  ❌ ${channel.name || channel.id} → ${err.message}`);
    }
    
    await sleep(2000); // 2s between refreshes
  }
  
  return { refreshed, newOutliers };
}

// ── Phase 3: Import new channels ──

async function importNewChannels() {
  log('═══ Phase 3: Import New Channels ═══');
  
  if (!fs.existsSync(PENDING_FILE)) {
    log('  ℹ️  No pending-channels.json found — skipping new imports');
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
  log(`  ${pending.length} pending channels, budget for ${canImport} imports (${budget} units available)`);
  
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
      remaining.unshift(entry);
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
    try {
      const result = await fetchJson(`${SERVER}/api/channels/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: channelId }),
      });
      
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
    } catch (err) {
      log(`  ❌ ${handle} → ${err.message}`);
      failed++;
      processed.push({ ...entry, status: 'import_failed', error: err.message });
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
  
  // Phase 0: Ensure server is running
  const serverOk = await ensureServerRunning();
  if (!serverOk) {
    log('\n❌ Cannot proceed without server. Exiting.');
    const summary = { date: dateStr, elapsed_seconds: 0, error: 'server_unreachable', quota_used: 0, autoQueue: { added: 0 }, refresh: { refreshed: 0, newOutliers: 0 }, imports: { imported: 0, skipped: 0, failed: 0 } };
    fs.writeFileSync(path.join(LOG_DIR, `${dateStr}.json`), JSON.stringify(summary, null, 2));
    process.exit(1);
  }
  
  // Phase 1: Auto-queue channels from gap analysis reports
  const queued = autoQueueFromGapReports();
  log(`\n  📊 Auto-queue complete: ${queued} new channels added to pending\n`);
  
  // Phase 2: Refresh existing stale channels
  const refresh = await refreshExistingChannels();
  log(`\n  📊 Refresh complete: ${refresh.refreshed} channels refreshed, ${refresh.newOutliers} new outliers\n`);
  
  // Phase 3: Import new channels from pending queue
  const imports = await importNewChannels();
  log(`\n  📊 Import complete: ${imports.imported} imported, ${imports.skipped} skipped, ${imports.failed} failed\n`);
  
  // Summary
  const elapsed = Math.round((Date.now() - startTime) / 1000);
  const quotaUsed = getQuotaUsed();
  
  const summary = {
    date: dateStr,
    elapsed_seconds: elapsed,
    quota_used: quotaUsed,
    autoQueue: { added: queued },
    refresh: refresh,
    imports: imports,
  };
  
  // Save log
  const logFile = path.join(LOG_DIR, `${dateStr}.json`);
  fs.writeFileSync(logFile, JSON.stringify(summary, null, 2));
  
  log('═══════════════════════════════════════════');
  log(`✅ Pipeline complete in ${elapsed}s`);
  log(`   Quota: ${quotaUsed} / ${QUOTA_LIMIT} used`);
  log(`   Auto-queued: ${queued} new channels from gap reports`);
  log(`   Refreshed: ${refresh.refreshed} channels (${refresh.newOutliers} new outliers)`);
  log(`   Imported: ${imports.imported} new, ${imports.skipped} existing, ${imports.failed} failed`);
  log('═══════════════════════════════════════════\n');
}

main().catch(err => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
