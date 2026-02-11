#!/usr/bin/env node
/**
 * Supplement Search - Fill missing niches
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const YOUTUBE_API_KEY = 'AIzaSyAh7yoZZeqEQdySlOe-ctund1YMKjUMw3Y';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const EXISTING_FILE = path.join(__dirname, 'data/expansion-channels.json');
const EXISTING_IDS_FILE = path.join(__dirname, 'data/existing-channel-ids.txt');
const OUTPUT_FILE = path.join(__dirname, 'data/expansion-channels.json');

// Missing niches - just 1 search per niche
const SEARCHES = {
  'travel': 'travel vlog',
  'self_improvement': 'self improvement',
  'marketing_creator': 'youtube tips',
  'science': 'science explained'
};

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function main() {
  // Load existing channels
  let existingChannels = [];
  try {
    existingChannels = JSON.parse(fs.readFileSync(EXISTING_FILE, 'utf8'));
  } catch (e) {
    console.log('No existing file');
  }
  
  // Load existing IDs
  let existingIds = new Set();
  try {
    const data = fs.readFileSync(EXISTING_IDS_FILE, 'utf8');
    existingIds = new Set(data.trim().split('\n'));
    existingChannels.forEach(c => existingIds.add(c.channel_id));
  } catch (e) {}
  
  console.log(`Starting with ${existingChannels.length} channels`);
  
  let newChannels = 0;
  let apiCalls = 0;
  
  for (const [niche, query] of Object.entries(SEARCHES)) {
    console.log(`\nSearching: "${query}" for ${niche}...`);
    
    // Search
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    const searchData = await httpsGet(searchUrl);
    apiCalls += 100; // search.list cost
    
    if (!searchData.items || searchData.items.length === 0) {
      console.log('  No results');
      continue;
    }
    
    const channelIds = searchData.items
      .map(item => item.snippet.channelId)
      .filter(id => !existingIds.has(id))
      .slice(0, 30); // Get up to 30 new channels
    
    if (channelIds.length === 0) {
      console.log('  No new channels');
      continue;
    }
    
    console.log(`  Found ${channelIds.length} new channels, fetching details...`);
    
    // Get details
    const detailsUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&id=${channelIds.join(',')}&key=${YOUTUBE_API_KEY}`;
    const detailsData = await httpsGet(detailsUrl);
    apiCalls += 1; // channels.list cost
    
    if (!detailsData.items) continue;
    
    for (const item of detailsData.items) {
      const subCount = parseInt(item.statistics.subscriberCount) || 0;
      
      // Filter: 50K to 2M subscribers
      if (subCount >= 50000 && subCount <= 2000000) {
        existingChannels.push({
          channel_id: item.id,
          channel_name: item.snippet.title,
          subscriber_count: subCount,
          niche: niche,
          source: 'youtube_search_supplement'
        });
        existingIds.add(item.id);
        newChannels++;
      }
    }
    
    console.log(`  Added ${detailsData.items.filter(i => {
      const sc = parseInt(i.statistics.subscriberCount) || 0;
      return sc >= 50000 && sc <= 2000000;
    }).length} qualifying channels`);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Save
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(existingChannels, null, 2));
  
  console.log(`\n=== SUMMARY ===`);
  console.log(`Total channels: ${existingChannels.length}`);
  console.log(`New channels added: ${newChannels}`);
  console.log(`API calls: ${apiCalls} units`);
  
  // Breakdown
  const byNiche = {};
  existingChannels.forEach(c => {
    byNiche[c.niche] = (byNiche[c.niche] || 0) + 1;
  });
  console.log('\nChannels by niche:');
  Object.entries(byNiche).sort((a, b) => b[1] - a[1]).forEach(([niche, count]) => {
    console.log(`  ${niche}: ${count}`);
  });
}

main().catch(console.error);
