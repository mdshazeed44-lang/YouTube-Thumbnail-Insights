/**
 * BUGFIX #5: Clean existing non-English videos from outlier database
 * Run once to remove videos with non-Latin script titles
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'outlier-scanner.db');

// Same regex as outlierEngine.js
const NON_LATIN_REGEX = /[\u3000-\u9fff\u{1f300}-\u{1f9ff}\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f\u1100-\u11ff\u0590-\u05ff\u0900-\u097f]/u;

function isNonEnglish(title) {
  if (!title) return false;
  return NON_LATIN_REGEX.test(title);
}

try {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  // Fetch all outliers
  const outliers = db.prepare('SELECT id, title FROM outliers').all();
  
  console.log(`Checking ${outliers.length} outliers for non-English titles...`);
  
  const nonEnglishIds = [];
  for (const row of outliers) {
    if (isNonEnglish(row.title)) {
      nonEnglishIds.push(row.id);
      console.log(`  [${row.id}] Non-English: ${row.title.substring(0, 80)}`);
    }
  }

  if (nonEnglishIds.length === 0) {
    console.log('✅ No non-English videos found. Database is clean!');
  } else {
    console.log(`\n🧹 Deleting ${nonEnglishIds.length} non-English videos...`);
    
    const deleteStmt = db.prepare('DELETE FROM outliers WHERE id = ?');
    const deleteTxn = db.transaction((ids) => {
      for (const id of ids) {
        deleteStmt.run(id);
      }
    });
    
    deleteTxn(nonEnglishIds);
    
    console.log(`✅ Deleted ${nonEnglishIds.length} non-English videos from database`);
  }

  db.close();
} catch (error) {
  console.error('❌ Error cleaning database:', error.message);
  process.exit(1);
}
