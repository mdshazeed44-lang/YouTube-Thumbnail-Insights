#!/usr/bin/env node
/**
 * Insert test channels into database for Phase 3 dry run
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Note: The script uses niche mapping from the file to DB niche IDs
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
  'science': 'science' // May need to create this niche
};

const DB_PATH = path.join(__dirname, 'data/outlier-scanner.db');
const TEST_CHANNELS_FILE = path.join(__dirname, 'data/test-channels.json');

async function main() {
  const testChannels = JSON.parse(fs.readFileSync(TEST_CHANNELS_FILE, 'utf8'));
  
  const db = new Database(DB_PATH);
  
  // Check if science niche exists, create if not
  const scienceNiche = db.prepare("SELECT id FROM niches WHERE id = 'science'").get();
  if (!scienceNiche) {
    console.log("Creating 'science' niche...");
    db.prepare("INSERT INTO niches (id, label) VALUES ('science', 'Science')").run();
  }
  
  // Insert test channels
  console.log('Inserting test channels...\n');
  
  const insertStmt = db.prepare(`
    INSERT INTO channels (id, name, niche_id, pipeline_status, pipeline_source, subscriber_count)
    VALUES (?, ?, ?, 'pending', 'expansion_test', ?)
  `);
  
  for (const channel of testChannels) {
    const nicheId = NICHE_MAP[channel.niche] || channel.niche;
    
    try {
      insertStmt.run(channel.channel_id, channel.channel_name, nicheId, channel.subscriber_count);
      console.log(`✅ ${channel.channel_name} (${channel.subscriber_count.toLocaleString()} subs) - ${nicheId}`);
    } catch (err) {
      if (err.message.includes('UNIQUE')) {
        console.log(`⚠️  ${channel.channel_name} already exists`);
      } else {
        throw err;
      }
    }
  }
  
  // Get pipeline status
  const statusRows = db.prepare("SELECT pipeline_status, COUNT(*) as count FROM channels GROUP BY pipeline_status").all();
  console.log('\nPipeline status:');
  statusRows.forEach(row => {
    console.log(`  ${row.pipeline_status}: ${row.count}`);
  });
  
  db.close();
  console.log('\nTest channels inserted successfully!');
}

main().catch(console.error);
