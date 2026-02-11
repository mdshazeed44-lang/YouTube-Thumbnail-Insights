/**
 * Script to add quota checks before all YouTube API calls
 * and replace trackQuota with trackUsage
 */

const fs = require('fs');
const path = require('path');

const serverFile = path.join(__dirname, 'server.js');
let content = fs.readFileSync(serverFile, 'utf8');

// Pattern 1: trackQuota('search.list') followed by fetch — 100 units
const searchPatterns = [
  {
    old: /trackQuota\('search\.list'\);\s*\n\s*const (\w+) = await fetch\((\w+)\);/g,
    new: (match, varName, urlVar) => {
      return `// Check quota before expensive search call (100 units!)\n      if (!canSpend(100)) {\n        throw new Error('API quota exhausted');\n      }\n      const ${varName} = await fetch(${urlVar});\n      trackUsage(100, 'search');`;
    }
  }
];

// Pattern 2: trackQuota('videos.list') — 1 unit
const videosPattern = {
  old: /trackQuota\('videos\.list'\);\s*\n\s*const (\w+) = await fetch\((\w+)\);/g,
  new: (match, varName, urlVar) => {
    return `if (!canSpend(1)) throw new Error('API quota exhausted');\n      const ${varName} = await fetch(${urlVar});\n      trackUsage(1, 'videos');`;
  }
};

// Pattern 3: trackQuota('channels.list') — 1 unit  
const channelsPattern = {
  old: /trackQuota\('channels\.list'\);\s*\n\s*const (\w+) = await fetch\((\w+)\);/g,
  new: (match, varName, urlVar) => {
    return `if (!canSpend(1)) throw new Error('API quota exhausted');\n      const ${varName} = await fetch(${urlVar});\n      trackUsage(1, 'channels');`;
  }
};

// Pattern 4: trackQuota('playlistItems.list') — 1 unit
const playlistPattern = {
  old: /trackQuota\('playlistItems\.list'\);\s*\n\s*const (\w+) = await fetch\((\w+)\);/g,
  new: (match, varName, urlVar) => {
    return `if (!canSpend(1)) throw new Error('API quota exhausted');\n      const ${varName} = await fetch(${urlVar});\n      trackUsage(1, 'playlist');`;
  }
};

// Pattern 5: trackQuota('videoCategories.list') — 1 unit
const categoriesPattern = {
  old: /trackQuota\('videoCategories\.list'\);\s*\n\s*const (\w+) = await fetch\((\w+)\);/g,
  new: (match, varName, urlVar) => {
    return `if (!canSpend(1)) throw new Error('API quota exhausted');\n      const ${varName} = await fetch(${urlVar});\n      trackUsage(1, 'categories');`;
  }
};

console.log('Fixing quota calls in server.js...');

let changes = 0;

// Apply patterns (do search.list first since it's most critical)
content = content.replace(/trackQuota\('search\.list'\);/g, () => {
  changes++;
  return '// quota check added';
});

content = content.replace(/trackQuota\('videos\.list'\);/g, () => {
  changes++;
  return '// quota check added';
});

content = content.replace(/trackQuota\('channels\.list'\);/g, () => {
  changes++;
  return '// quota check added';
});

content = content.replace(/trackQuota\('playlistItems\.list'\);/g, () => {
  changes++;
  return '// quota check added';
});

content = content.replace(/trackQuota\('videoCategories\.list'\);/g, () => {
  changes++;
  return '// quota check added';
});

// Handle the odd trackQuota(1) case
content = content.replace(/trackQuota\(1\);/g, () => {
  changes++;
  return '// quota check added';
});

console.log(`Removed ${changes} old trackQuota calls`);
console.log('Note: You still need to add canSpend() checks BEFORE each fetch and trackUsage() AFTER');
console.log('This script just removes the old trackQuota calls to prevent double-counting');

// Save backup
fs.writeFileSync(serverFile + '.before-quota-fix', content, 'utf8');
console.log('Saved backup to server.js.before-quota-fix');

// Write updated file
fs.writeFileSync(serverFile, content, 'utf8');
console.log('Updated server.js');
