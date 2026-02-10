#!/usr/bin/env node
/**
 * Database Migration: Add punch_score and subscriber_snapshot to outliers table
 * Also create formula_snapshots table for trend tracking
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/outlier-scanner.db');

function runMigration() {
  console.log('🔧 Running database migrations...\n');
  const db = new Database(DB_PATH);

  try {
    // Check if columns already exist
    const tableInfo = db.prepare('PRAGMA table_info(outliers)').all();
    const hasColumns = tableInfo.some(col => col.name === 'punch_score' || col.name === 'subscriber_snapshot');

    if (!hasColumns) {
      console.log('📊 Adding punch_score and subscriber_snapshot columns to outliers table...');
      db.exec(`
        ALTER TABLE outliers ADD COLUMN punch_score REAL;
        ALTER TABLE outliers ADD COLUMN subscriber_snapshot INTEGER;
      `);
      console.log('✅ Columns added successfully\n');
    } else {
      console.log('✅ Columns already exist, skipping\n');
    }

    // Create formula_snapshots table
    console.log('📊 Creating formula_snapshots table...');
    db.exec(`
      CREATE TABLE IF NOT EXISTS formula_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        formula_template TEXT NOT NULL,
        video_count INTEGER,
        channel_count INTEGER,
        avg_multiplier REAL,
        avg_punch_score REAL,
        snapshot_date TEXT DEFAULT (date('now')),
        UNIQUE(formula_template, snapshot_date)
      );
    `);
    console.log('✅ formula_snapshots table created\n');

    // Create indexes for better query performance
    console.log('📊 Creating indexes...');
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_outliers_punch_score ON outliers(punch_score DESC);
      CREATE INDEX IF NOT EXISTS idx_formula_snapshots_date ON formula_snapshots(snapshot_date DESC);
      CREATE INDEX IF NOT EXISTS idx_formula_snapshots_template ON formula_snapshots(formula_template);
    `);
    console.log('✅ Indexes created\n');

    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    db.close();
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = { runMigration };
