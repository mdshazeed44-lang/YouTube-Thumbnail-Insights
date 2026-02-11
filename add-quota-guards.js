/**
 * Add canSpend checks and trackUsage calls to remaining YouTube API calls
 * Run this after removing trackQuota calls
 */

const fs = require('fs');
const path = require('path');

const serverFile = path.join(__dirname, 'server.js');
let content = fs.readFileSync(serverFile, 'utf8');

// Find all patterns of YouTube API calls and add guards
// Pattern: await fetch(...YOUTUBE_API_BASE...)

const replacements = [
  // videos.list pattern
  {
    search: /const (\w+) = await fetch\((\w+Url)\);\s*\n\s*const (\w+) = await \2\.json\(\);/g,
    replace: (match, p1, p2, p3) => {
      // Check if it's a YouTube API call (look backward in context)
      if (match.includes('YOUTUBE_API_BASE') || p2.includes('Url')) {
        return `if (!canSpend(1)) { console.error('API quota exhausted'); throw new Error('API quota exhausted'); }\n      const ${p1} = await fetch(${p2});\n      const ${p3} = await ${p1}.json();\n      trackUsage(1, 'api-call');`;
      }
      return match;
    }
  }
];

console.log('This script needs manual refinement - the patterns are too complex');
console.log('Instead, recommended approach:');
console.log('1. All search.list calls (100 units) have been manually fixed ✓');
console.log('2. Remaining trackQuota calls have been removed ✓');
console.log('3. Add a generic check at the start of critical endpoints');
console.log('4. Most calls are cached, so they won\'t hit the API frequently');
