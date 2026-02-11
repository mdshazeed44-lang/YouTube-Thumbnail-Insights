#!/usr/bin/env node
/**
 * Queue all expansion channels (except test channels already added)
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data/outlier-scanner.db');
const EXPANSION_FILE = path.join(__dirname, 'data/expansion-channels.json');
const TEST_FILE = path.join(__dirname, 'data/test-channels.json');

const NICHE_MAP = {
  'tech_ai': 'tech_ai',
  'ai_programming': 'ai_programming',
  'finance_investing': 'finance_investing',
  'business_finance': 'business_finance',
  'fitness': 'fitness',
  'cooking': 'cooking',
  'travel': 'travel',
  'self_improvement': 'self_improvement',
  'marketing_creator': 'marketing_creator',
  'science': 'science'
};

function main() {
  const expansionChannels = JSON.parse(fs.readFileSync(EXPANSION_FILE, 'utf8'));
  const testChannels = JSON.parse(fs.readFileSync(TEST_FILE, 'utf8'));
  
  // Get test channel IDs to exclude
  const testChannelIds = new Set(testChannels.map(c => c.channel_id));
  
  // Filter out test channels
  const channelsToQueue = expansionChannels.filter(c => !testChannelIds.has(c.channel_id));
  
  console.log(`Total expansion channels: ${expansionChannels.length}`);
  console.log(`Test channels (already added): ${testChannelIds.size}`);
  console.log(`Channels to queue: ${channelsToQueue.length}\n`);
  
  const db = new Database(DB_PATH);
  
  // Get existing channel IDs from DB
  const existingIds = new Set(
    db.prepare('SELECT id FROM channels').all().map(row => row.id)
  );
  
  console.log(`Existing channels in DB: ${existingIds.size}`);
  
  // Prepare insert statement
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO channels (id, name, niche_id, pipeline_status, pipeline_source, subscriber_count)
    VALUES (?, ?, ?, 'pending', 'expansion', ?)
  `);
  
  let inserted = 0;
  let skipped = 0;
  let byNiche = {};
  
  const transaction = db.transaction((channels) => {
    for (const channel of channels) {
      const nicheId = NICHE_MAP[channel.niche] || channel.niche;
      
      if (existingIds.has(channel.channel_id)) {
        skipped++;
        continue;
      }
      
      const result = insertStmt.run(
        channel.channel_id,
        channel.channel_name,
        nicheId,
        channel.subscriber_count
      );
      
      if (result.changes > 0) {
        inserted++;
        byNiche[nicheId] = (byNiche[nicheId] || 0) + 1;
      }
    }
  });
  
  console.log('\nInserting channels...');
  transaction(channelsToQueue);
  
  // Get pipeline status counts
  const statusCounts = db.prepare(`
    SELECT pipeline_status, COUNT(*) as count
    FROM channels
    GROUP BY pipeline_status
  `).all();
  
  const totalOutliers = db.prepare('SELECT COUNT(*) as count FROM outliers').get().count;
  
  db.close();
  
  console.log(`\n✅ Inserted ${inserted} new channels`);
  console.log(`⏭️  Skipped ${skipped} (already in DB)\n`);
  
  console.log('Channels queued by niche:');
  Object.entries(byNiche).sort((a, b) => b[1] - a[1]).forEach(([niche, count]) => {
    console.log(`  ${niche}: ${count}`);
  });
  
  console.log('\nCurrent pipeline status:');
  statusCounts.forEach(row => {
    console.log(`  ${row.pipeline_status}: ${row.count}`);
  });
  
  console.log(`\nTotal outliers in database: ${totalOutliers}`);
  
  // Calculate estimated completion
  const pending = statusCounts.find(r => r.pipeline_status === 'pending')?.count || 0;
  const channelsPerCycle = 10;
  const cycleMinutes = 5;
  const apiUnitsPerChannel = 101; // Average from Phase 3
  const dailyBudget = 9000;
  const currentUsage = 1037; // From Phase 3
  const remainingBudget = dailyBudget - currentUsage;
  
  const maxChannelsToday = Math.floor(remainingBudget / apiUnitsPerChannel);
  const estimatedCycles = Math.ceil(pending / channelsPerCycle);
  const estimatedMinutes = estimatedCycles * cycleMinutes;
  const estimatedHours = Math.floor(estimatedMinutes / 60);
  const estimatedDays = Math.ceil(pending / maxChannelsToday);
  
  console.log('\nEstimated completion:');
  console.log(`  Pending channels: ${pending}`);
  console.log(`  Channels per cycle: ${channelsPerCycle} (every ${cycleMinutes} minutes)`);
  console.log(`  API budget remaining today: ${remainingBudget} units`);
  console.log(`  Max channels processable today: ${maxChannelsToday}`);
  console.log(`  Estimated time (budget unlimited): ${estimatedHours}h ${estimatedMinutes % 60}m`);
  console.log(`  Estimated completion: ${estimatedDays} days (with daily budget constraints)`);
}

main();
