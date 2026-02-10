/**
 * Test Niche Detection Accuracy
 * 
 * Run this script to:
 * 1. Test automated niche detection against current manual assignments
 * 2. Report accuracy metrics
 * 3. Optionally update detected_niche column for all channels
 * 
 * Usage:
 *   node server/migrations/testNicheDetection.js [--update]
 */

const { db } = require('../outlierStore');
const { detectNiche, calculateAccuracy } = require('../nicheDetector');

async function testNicheDetection(updateDatabase = false) {
  console.log('='.repeat(60));
  console.log('NICHE DETECTION ACCURACY TEST');
  console.log('='.repeat(60));
  
  // Fetch all channels
  const channels = db.prepare(`
    SELECT 
      c.id,
      c.name,
      c.niche_id,
      n.label as niche_label
    FROM channels c
    LEFT JOIN niches n ON c.niche_id = n.id
    WHERE c.is_active = 1
  `).all();
  
  console.log(`\nTesting ${channels.length} active channels...\n`);
  
  // For each channel, get recent titles to help with detection
  const results = [];
  
  for (const channel of channels) {
    // Get recent outlier titles from this channel
    const recentTitles = db.prepare(`
      SELECT title FROM outliers
      WHERE channel_id = ?
      ORDER BY published_at DESC
      LIMIT 20
    `).all(channel.id).map(row => row.title);
    
    // Note: We don't have channel description/keywords in the DB
    // In real usage, these would come from the YouTube API
    const detection = detectNiche('', '', recentTitles);
    
    results.push({
      channelId: channel.id,
      channelName: channel.name,
      currentNiche: channel.niche_label || channel.niche_id,
      detectedNiche: detection.niche,
      confidence: detection.confidence,
      topScore: detection.topScore,
      secondScore: detection.secondScore,
    });
    
    // Update database if requested
    if (updateDatabase) {
      db.prepare(`
        UPDATE channels 
        SET detected_niche = ?, niche_confidence = ?
        WHERE id = ?
      `).run(detection.niche, detection.confidence, channel.id);
    }
  }
  
  // Calculate accuracy
  const accuracy = calculateAccuracy(results);
  
  console.log('ACCURACY REPORT');
  console.log('-'.repeat(60));
  console.log(`Total channels tested: ${accuracy.total}`);
  console.log(`Correct matches: ${accuracy.correct}`);
  console.log(`Accuracy: ${accuracy.accuracy}%\n`);
  
  if (accuracy.mismatches.length > 0) {
    console.log('MISMATCHES (showing first 20):');
    console.log('-'.repeat(60));
    
    const displayMismatches = accuracy.mismatches.slice(0, 20);
    for (const mismatch of displayMismatches) {
      console.log(`\n${mismatch.channelName}`);
      console.log(`  Expected: ${mismatch.expected}`);
      console.log(`  Detected: ${mismatch.detectedNiche} (${mismatch.confidence} confidence, score: ${mismatch.topScore})`);
    }
    
    if (accuracy.mismatches.length > 20) {
      console.log(`\n... and ${accuracy.mismatches.length - 20} more mismatches`);
    }
  }
  
  // Show confidence distribution
  const confidenceBreakdown = {
    high: results.filter(r => r.confidence === 'high').length,
    medium: results.filter(r => r.confidence === 'medium').length,
    low: results.filter(r => r.confidence === 'low').length,
  };
  
  console.log('\n\nCONFIDENCE DISTRIBUTION');
  console.log('-'.repeat(60));
  console.log(`High:   ${confidenceBreakdown.high} (${(confidenceBreakdown.high / results.length * 100).toFixed(1)}%)`);
  console.log(`Medium: ${confidenceBreakdown.medium} (${(confidenceBreakdown.medium / results.length * 100).toFixed(1)}%)`);
  console.log(`Low:    ${confidenceBreakdown.low} (${(confidenceBreakdown.low / results.length * 100).toFixed(1)}%)`);
  
  // Show detected niche distribution
  const nicheDistribution = {};
  for (const result of results) {
    nicheDistribution[result.detectedNiche] = (nicheDistribution[result.detectedNiche] || 0) + 1;
  }
  
  console.log('\n\nDETECTED NICHE DISTRIBUTION');
  console.log('-'.repeat(60));
  const sortedNiches = Object.entries(nicheDistribution).sort((a, b) => b[1] - a[1]);
  for (const [niche, count] of sortedNiches) {
    console.log(`${niche}: ${count} channels (${(count / results.length * 100).toFixed(1)}%)`);
  }
  
  if (updateDatabase) {
    console.log('\n✅ Database updated with detected niches');
  } else {
    console.log('\n💡 Run with --update flag to write detected_niche to database');
  }
  
  console.log('\n' + '='.repeat(60));
}

// Run the test
const updateFlag = process.argv.includes('--update');
testNicheDetection(updateFlag)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
