#!/usr/bin/env node
/**
 * Channel Expansion Search Script
 * Systematically searches YouTube for channels across 10 niches
 * Budget: Max 3,000 API units
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const YOUTUBE_API_KEY = 'AIzaSyAh7yoZZeqEQdySlOe-ctund1YMKjUMw3Y';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const EXISTING_IDS_FILE = path.join(__dirname, 'data/existing-channel-ids.txt');
const OUTPUT_FILE = path.join(__dirname, 'data/expansion-channels.json');
const MAX_BUDGET = 3000;
const SEARCH_COST = 100;
const CHANNELS_LIST_COST = 1; // per channel, can batch 50

// Search terms for each niche
const NICHE_SEARCHES = {
  'tech_ai': [
    'tech review', 'technology news', 'gadget review', 'smartphone review',
    'laptop review', 'tech explained'
  ],
  'ai_programming': [
    'coding tutorial', 'programming tutorial', 'web development', 
    'javascript tutorial', 'python tutorial', 'machine learning'
  ],
  'finance_investing': [
    'investing tips', 'stock market', 'personal finance', 'dividend investing',
    'financial freedom'
  ],
  'business_finance': [
    'business tips', 'entrepreneurship', 'startup advice', 'business strategy',
    'how to start business'
  ],
  'fitness': [
    'workout routine', 'fitness motivation', 'gym workout', 'home workout'
  ],
  'cooking': [
    'cooking recipes', 'easy recipes', 'quick meals', 'cooking tutorial',
    'food recipes', 'healthy recipes'
  ],
  'travel': [
    'travel vlog', 'travel guide', 'travel tips', 'budget travel',
    'travel destinations'
  ],
  'self_improvement': [
    'productivity tips', 'self improvement', 'personal development',
    'motivation'
  ],
  'marketing_creator': [
    'youtube tips', 'content creation', 'social media marketing', 'youtube growth',
    'digital marketing'
  ],
  'science': [
    'science explained', 'physics explained', 'space science', 'biology explained',
    'chemistry tutorial', 'astronomy'
  ]
};

let usedBudget = 0;
let existingChannelIds = new Set();
let discoveredChannels = [];

// Promisified https.get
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

// Load existing channels from file
function loadExistingChannels() {
  try {
    const data = fs.readFileSync(EXISTING_IDS_FILE, 'utf8');
    const ids = data.trim().split('\n').filter(id => id.length > 0);
    existingChannelIds = new Set(ids);
    console.log(`Loaded ${existingChannelIds.size} existing channels`);
  } catch (error) {
    console.log('No existing channels file found, starting fresh');
  }
}

// Search for channels
async function searchChannels(query, niche) {
  if (usedBudget + SEARCH_COST > MAX_BUDGET) {
    console.log(`⚠️  Budget limit reached (${usedBudget}/${MAX_BUDGET})`);
    return [];
  }

  const url = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=50&key=${YOUTUBE_API_KEY}`;
  
  try {
    console.log(`Searching: "${query}" for ${niche}...`);
    const data = await httpsGet(url);
    usedBudget += SEARCH_COST;
    
    if (!data.items || data.items.length === 0) {
      console.log(`  No results`);
      return [];
    }
    
    const channelIds = data.items
      .map(item => item.snippet.channelId)
      .filter(id => !existingChannelIds.has(id) && !discoveredChannels.find(c => c.channel_id === id));
    
    console.log(`  Found ${channelIds.length} new channels`);
    return channelIds.map(id => ({ id, niche, source: 'youtube_search', query }));
    
  } catch (error) {
    console.error(`  Error searching: ${error.message}`);
    return [];
  }
}

// Get channel details (batch up to 50)
async function getChannelDetails(channelBatch) {
  if (usedBudget + CHANNELS_LIST_COST > MAX_BUDGET) {
    console.log(`⚠️  Budget limit reached (${usedBudget}/${MAX_BUDGET})`);
    return [];
  }

  const ids = channelBatch.map(c => c.id).join(',');
  const url = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&id=${ids}&key=${YOUTUBE_API_KEY}`;
  
  try {
    const data = await httpsGet(url);
    usedBudget += CHANNELS_LIST_COST;
    
    if (!data.items) return [];
    
    const results = [];
    for (const item of data.items) {
      const subCount = parseInt(item.statistics.subscriberCount) || 0;
      
      // Filter: 50K to 2M subscribers
      if (subCount >= 50000 && subCount <= 2000000) {
        const channel = channelBatch.find(c => c.id === item.id);
        results.push({
          channel_id: item.id,
          channel_name: item.snippet.title,
          subscriber_count: subCount,
          niche: channel.niche,
          source: channel.source
        });
      }
    }
    
    return results;
    
  } catch (error) {
    console.error(`Error fetching channel details: ${error.message}`);
    return [];
  }
}

// Main execution
async function main() {
  console.log('=== YouTube Channel Expansion Search ===\n');
  console.log(`Budget: ${MAX_BUDGET} API units`);
  console.log(`Search cost: ${SEARCH_COST} units each`);
  console.log(`Max searches: ${Math.floor(MAX_BUDGET / SEARCH_COST)}\n`);
  
  loadExistingChannels();
  
  let pendingChannelBatches = [];
  
  // Search each niche
  for (const [niche, searchTerms] of Object.entries(NICHE_SEARCHES)) {
    console.log(`\n--- ${niche.toUpperCase()} ---`);
    
    for (const term of searchTerms) {
      if (usedBudget + SEARCH_COST > MAX_BUDGET) break;
      
      const channels = await searchChannels(term, niche);
      if (channels.length > 0) {
        pendingChannelBatches.push(...channels);
      }
      
      // Batch fetch details every 50 channels
      if (pendingChannelBatches.length >= 50) {
        const batch = pendingChannelBatches.splice(0, 50);
        const details = await getChannelDetails(batch);
        discoveredChannels.push(...details);
        console.log(`  💾 Saved ${details.length} qualifying channels (${discoveredChannels.length} total)`);
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    if (usedBudget + SEARCH_COST > MAX_BUDGET) {
      console.log(`\n⚠️  Budget exhausted at ${usedBudget}/${MAX_BUDGET} units`);
      break;
    }
  }
  
  // Fetch remaining batches
  while (pendingChannelBatches.length > 0) {
    if (usedBudget + CHANNELS_LIST_COST > MAX_BUDGET) break;
    const batch = pendingChannelBatches.splice(0, 50);
    const details = await getChannelDetails(batch);
    discoveredChannels.push(...details);
    console.log(`💾 Saved ${details.length} qualifying channels (${discoveredChannels.length} total)`);
  }
  
  // Save to file
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(discoveredChannels, null, 2));
  
  console.log('\n=== SUMMARY ===');
  console.log(`Total channels found: ${discoveredChannels.length}`);
  console.log(`API units used: ${usedBudget} / ${MAX_BUDGET}`);
  console.log(`Saved to: ${OUTPUT_FILE}`);
  
  // Breakdown by niche
  console.log('\nChannels by niche:');
  const byNiche = {};
  discoveredChannels.forEach(c => {
    byNiche[c.niche] = (byNiche[c.niche] || 0) + 1;
  });
  Object.entries(byNiche).sort((a, b) => b[1] - a[1]).forEach(([niche, count]) => {
    console.log(`  ${niche}: ${count}`);
  });
}

main().catch(console.error);
