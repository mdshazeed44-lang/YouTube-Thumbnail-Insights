#!/usr/bin/env node
/**
 * Final supplement for low-count niches
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const YOUTUBE_API_KEY = 'AIzaSyAh7yoZZeqEQdySlOe-ctund1YMKjUMw3Y';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const FILE = path.join(__dirname, 'data/expansion-channels.json');

const SEARCHES = [
  ['self_improvement', 'productivity tips'],
  ['self_improvement', 'personal development'],
  ['science', 'physics explained'],
  ['science', 'biology explained'],
  ['cooking', 'meal prep'],
  ['travel', 'budget travel']
];

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function main() {
  let channels = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  let existingIds = new Set(channels.map(c => c.channel_id));
  
  console.log(`Starting with ${channels.length} channels\n`);
  
  for (const [niche, query] of SEARCHES) {
    console.log(`Searching: "${query}" for ${niche}...`);
    
    const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=50&key=${YOUTUBE_API_KEY}`;
    const searchData = await httpsGet(searchUrl);
    
    if (!searchData.items) continue;
    
    const newIds = searchData.items
      .map(item => item.snippet.channelId)
      .filter(id => !existingIds.has(id))
      .slice(0, 20);
    
    if (newIds.length === 0) continue;
    
    const detailsUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics&id=${newIds.join(',')}&key=${YOUTUBE_API_KEY}`;
    const detailsData = await httpsGet(detailsUrl);
    
    if (!detailsData.items) continue;
    
    let added = 0;
    for (const item of detailsData.items) {
      const subCount = parseInt(item.statistics.subscriberCount) || 0;
      if (subCount >= 50000 && subCount <= 2000000) {
        channels.push({
          channel_id: item.id,
          channel_name: item.snippet.title,
          subscriber_count: subCount,
          niche: niche,
          source: 'youtube_search_final'
        });
        existingIds.add(item.id);
        added++;
      }
    }
    console.log(`  Added ${added} channels`);
    
    await new Promise(resolve => setTimeout(resolve, 800));
  }
  
  fs.writeFileSync(FILE, JSON.stringify(channels, null, 2));
  
  const byNiche = {};
  channels.forEach(c => byNiche[c.niche] = (byNiche[c.niche] || 0) + 1);
  
  console.log(`\nFinal total: ${channels.length} channels\n`);
  Object.entries(byNiche).sort((a, b) => b[1] - a[1]).forEach(([n, c]) => {
    console.log(`  ${n}: ${c}`);
  });
}

main().catch(console.error);
