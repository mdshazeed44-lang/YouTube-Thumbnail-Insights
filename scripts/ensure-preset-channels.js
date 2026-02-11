#!/usr/bin/env node

/**
 * Ensure all preset pack channels are in the database with is_active=1
 * This is part of FIX A - ensures preset packs load instantly from DB
 */

const Database = require('better-sqlite3');
const path = require('path');
const { getAllPresetChannelIds, PRESET_PACKS } = require('../server/presets');

const DB_PATH = path.join(__dirname, '../data/outlier-scanner.db');

function main() {
  console.log('🔍 Checking preset pack channels in database...');
  
  const db = new Database(DB_PATH);
  
  // Get all unique channel IDs from preset packs
  const allChannelIds = getAllPresetChannelIds();
  console.log(`📦 Total unique preset pack channels: ${allChannelIds.length}`);
  
  // Build a map of channel ID to channel info
  const channelMap = new Map();
  for (const [packId, pack] of Object.entries(PRESET_PACKS)) {
    for (const channel of pack.channels) {
      if (!channelMap.has(channel.id)) {
        channelMap.set(channel.id, {
          id: channel.id,
          name: channel.title,
          packs: [packId],
        });
      } else {
        channelMap.get(channel.id).packs.push(packId);
      }
    }
  }
  
  // Check which channels are in the database
  const existingChannels = db.prepare(`
    SELECT id, name, is_active, last_scanned_at
    FROM channels
    WHERE id IN (${allChannelIds.map(() => '?').join(',')})
  `).all(...allChannelIds);
  
  const existingIds = new Set(existingChannels.map(c => c.id));
  const missingChannels = allChannelIds.filter(id => !existingIds.has(id));
  const inactiveChannels = existingChannels.filter(c => !c.is_active);
  
  console.log(`✅ Found in database: ${existingChannels.length}`);
  console.log(`❌ Missing from database: ${missingChannels.length}`);
  console.log(`⏸  Inactive channels: ${inactiveChannels.length}`);
  
  // Insert missing channels
  if (missingChannels.length > 0) {
    console.log('\n📥 Adding missing channels to database...');
    const insertStmt = db.prepare(`
      INSERT INTO channels (id, name, is_active, added_at)
      VALUES (?, ?, 1, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        is_active = 1,
        name = COALESCE(excluded.name, name)
    `);
    
    let added = 0;
    for (const channelId of missingChannels) {
      const info = channelMap.get(channelId);
      try {
        insertStmt.run(channelId, info.name);
        console.log(`  ✓ Added: ${info.name} (${channelId}) - in packs: ${info.packs.join(', ')}`);
        added++;
      } catch (err) {
        console.error(`  ✗ Failed to add ${channelId}:`, err.message);
      }
    }
    console.log(`✅ Added ${added} channels to database`);
  }
  
  // Activate inactive channels
  if (inactiveChannels.length > 0) {
    console.log('\n🔄 Activating inactive channels...');
    const updateStmt = db.prepare(`
      UPDATE channels
      SET is_active = 1
      WHERE id = ?
    `);
    
    let activated = 0;
    for (const channel of inactiveChannels) {
      try {
        updateStmt.run(channel.id);
        console.log(`  ✓ Activated: ${channel.name} (${channel.id})`);
        activated++;
      } catch (err) {
        console.error(`  ✗ Failed to activate ${channel.id}:`, err.message);
      }
    }
    console.log(`✅ Activated ${activated} channels`);
  }
  
  // Show summary
  console.log('\n📊 Final Summary:');
  const finalCount = db.prepare(`
    SELECT COUNT(*) as count
    FROM channels
    WHERE id IN (${allChannelIds.map(() => '?').join(',')})
      AND is_active = 1
  `).get(...allChannelIds);
  
  console.log(`  Total preset pack channels: ${allChannelIds.length}`);
  console.log(`  Active in database: ${finalCount.count}`);
  console.log(`  Coverage: ${Math.round((finalCount.count / allChannelIds.length) * 100)}%`);
  
  // Show channels that have never been scanned
  const neverScanned = db.prepare(`
    SELECT id, name
    FROM channels
    WHERE id IN (${allChannelIds.map(() => '?').join(',')})
      AND is_active = 1
      AND (last_scanned_at IS NULL OR last_scanned_at = '')
  `).all(...allChannelIds);
  
  if (neverScanned.length > 0) {
    console.log(`\n⚠️  ${neverScanned.length} channels have never been scanned:`);
    for (const channel of neverScanned.slice(0, 10)) {
      console.log(`  - ${channel.name} (${channel.id})`);
    }
    if (neverScanned.length > 10) {
      console.log(`  ... and ${neverScanned.length - 10} more`);
    }
    console.log('\n💡 Run the outlier scanner to scan these channels:');
    console.log('   node scripts/scan-outliers.js');
  } else {
    console.log('\n✅ All preset pack channels have been scanned!');
  }
  
  db.close();
  console.log('\n✨ Done!');
}

if (require.main === module) {
  main();
}

module.exports = { main };
