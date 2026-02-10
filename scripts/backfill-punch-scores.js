#!/usr/bin/env node
/**
 * Backfill punch scores for existing outliers
 * punch_score = views / channel.subscriber_count
 * Also stores subscriber_snapshot for historical reference
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/outlier-scanner.db');

function backfillPunchScores() {
  console.log('🥊 Starting punch score backfill...\n');
  const db = new Database(DB_PATH);

  try {
    // Get all outliers with their channel subscriber counts
    const outliers = db.prepare(`
      SELECT 
        o.id,
        o.video_id,
        o.title,
        o.views,
        o.channel_id,
        c.subscriber_count,
        c.name as channel_name
      FROM outliers o
      JOIN channels c ON o.channel_id = c.id
      WHERE o.punch_score IS NULL
      ORDER BY o.views DESC
    `).all();

    console.log(`📊 Found ${outliers.length} outliers to process\n`);

    let processed = 0;
    let skipped = 0;
    let updated = 0;

    const updateStmt = db.prepare(`
      UPDATE outliers 
      SET punch_score = ?, subscriber_snapshot = ?
      WHERE id = ?
    `);

    const updateMany = db.transaction((rows) => {
      for (const row of rows) {
        updateStmt.run(row.punch_score, row.subscriber_snapshot, row.id);
      }
    });

    const updates = [];

    for (const outlier of outliers) {
      processed++;
      
      if (!outlier.subscriber_count || outlier.subscriber_count === 0) {
        skipped++;
        if (skipped <= 5) {
          console.log(`⏭️  Skipped: "${outlier.title.substring(0, 50)}..." (channel: ${outlier.channel_name}) - no subscriber count`);
        }
        continue;
      }

      const punchScore = outlier.views / outlier.subscriber_count;
      updates.push({
        id: outlier.id,
        punch_score: punchScore,
        subscriber_snapshot: outlier.subscriber_count
      });

      updated++;
      
      // Log notable punch scores
      if (punchScore >= 10 && updated <= 10) {
        console.log(`🥊 KNOCKOUT (${punchScore.toFixed(1)}×): "${outlier.title.substring(0, 60)}..."`);
        console.log(`   ${outlier.views.toLocaleString()} views / ${outlier.subscriber_count.toLocaleString()} subs\n`);
      }
    }

    // Batch update
    if (updates.length > 0) {
      updateMany(updates);
    }

    console.log('\n📈 Backfill Summary:');
    console.log(`   Total processed: ${processed}`);
    console.log(`   Updated: ${updated}`);
    console.log(`   Skipped (no subs): ${skipped}`);

    if (skipped > 5) {
      console.log(`   (${skipped - 5} more skipped entries not shown)`);
    }

    // Show punch score distribution
    console.log('\n🎯 Punch Score Distribution:');
    const distribution = db.prepare(`
      SELECT 
        CASE
          WHEN punch_score >= 10 THEN '🥊 Knockout (10+)'
          WHEN punch_score >= 5 THEN '💪 Heavy Hitter (5-10)'
          WHEN punch_score >= 2 THEN '👊 Above Weight (2-5)'
          ELSE 'Below 2'
        END as tier,
        COUNT(*) as count,
        ROUND(AVG(punch_score), 2) as avg_punch
      FROM outliers
      WHERE punch_score IS NOT NULL
      GROUP BY tier
      ORDER BY avg_punch DESC
    `).all();

    distribution.forEach(row => {
      console.log(`   ${row.tier}: ${row.count} videos (avg: ${row.avg_punch}×)`);
    });

    console.log('\n🎉 Backfill completed successfully!');

  } catch (error) {
    console.error('❌ Backfill failed:', error.message);
    process.exit(1);
  } finally {
    db.close();
  }
}

if (require.main === module) {
  backfillPunchScores();
}

module.exports = { backfillPunchScores };
