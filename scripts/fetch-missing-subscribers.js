#!/usr/bin/env node
/**
 * Fetch missing subscriber counts for channels
 * Uses YouTube API to get current subscriber counts for channels with NULL or 0 values
 */

const Database = require('better-sqlite3');
const path = require('path');
const fetch = require('node-fetch');

const DB_PATH = path.join(__dirname, '../data/outlier-scanner.db');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

async function fetchChannelSubscribers(channelId) {
  try {
    const url = `${YOUTUBE_API_BASE}/channels?part=statistics&id=${channelId}&key=${YOUTUBE_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      return parseInt(data.items[0].statistics.subscriberCount, 10);
    }
    return null;
  } catch (error) {
    console.error(`Error fetching channel ${channelId}:`, error.message);
    return null;
  }
}

async function fetchMissingSubscribers() {
  console.log('🔍 Fetching missing subscriber counts...\n');

  if (!YOUTUBE_API_KEY) {
    console.error('❌ YOUTUBE_API_KEY not found in .env.local');
    process.exit(1);
  }

  const db = new Database(DB_PATH);

  try {
    // Get channels with missing subscriber counts
    const channels = db.prepare(`
      SELECT id, name
      FROM channels
      WHERE subscriber_count IS NULL OR subscriber_count = 0
      ORDER BY name
    `).all();

    console.log(`📊 Found ${channels.length} channels with missing subscriber counts\n`);

    if (channels.length === 0) {
      console.log('✅ All channels have subscriber counts!');
      return;
    }

    const updateStmt = db.prepare(`
      UPDATE channels 
      SET subscriber_count = ?, last_scanned_at = datetime('now')
      WHERE id = ?
    `);

    let updated = 0;
    let failed = 0;

    for (const channel of channels) {
      process.stdout.write(`Fetching ${channel.name}... `);
      
      const subscriberCount = await fetchChannelSubscribers(channel.id);
      
      if (subscriberCount !== null) {
        updateStmt.run(subscriberCount, channel.id);
        console.log(`✅ ${subscriberCount.toLocaleString()} subscribers`);
        updated++;
      } else {
        console.log(`❌ Failed`);
        failed++;
      }

      // Rate limiting: wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log('\n📈 Summary:');
    console.log(`   Updated: ${updated}`);
    console.log(`   Failed: ${failed}`);

    // Now backfill punch scores for the newly updated channels
    if (updated > 0) {
      console.log('\n🥊 Backfilling punch scores for updated channels...');
      
      const outliers = db.prepare(`
        SELECT 
          o.id,
          o.views,
          c.subscriber_count
        FROM outliers o
        JOIN channels c ON o.channel_id = c.id
        WHERE o.punch_score IS NULL
          AND c.subscriber_count IS NOT NULL
          AND c.subscriber_count > 0
      `).all();

      const punchUpdateStmt = db.prepare(`
        UPDATE outliers 
        SET punch_score = ?, subscriber_snapshot = ?
        WHERE id = ?
      `);

      const updateMany = db.transaction((rows) => {
        for (const row of rows) {
          punchUpdateStmt.run(row.punch_score, row.subscriber_snapshot, row.id);
        }
      });

      const updates = outliers.map(o => ({
        id: o.id,
        punch_score: o.views / o.subscriber_count,
        subscriber_snapshot: o.subscriber_count
      }));

      if (updates.length > 0) {
        updateMany(updates);
        console.log(`✅ Updated punch scores for ${updates.length} outliers`);
      }
    }

    console.log('\n🎉 Fetch completed!');

  } catch (error) {
    console.error('❌ Fetch failed:', error.message);
    process.exit(1);
  } finally {
    db.close();
  }
}

if (require.main === module) {
  fetchMissingSubscribers();
}

module.exports = { fetchMissingSubscribers };
