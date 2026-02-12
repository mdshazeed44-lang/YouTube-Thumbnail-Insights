/**
 * Dynamic Scanner Presets
 * Returns preset packs with LIVE channel counts from database
 */

const { db } = require('./outlierStore');

// Niche mapping: preset key → database niche_ids
const PRESET_NICHE_MAP = {
  finance: ['finance_investing', 'business_finance'],
  tech: ['tech_ai', 'ai_programming'],
  cooking: ['cooking'],
  fitness: ['fitness'],
  gaming: ['gaming'],
  marketing: ['marketing_creator'],
  selfImprovement: ['self_improvement'],
  travel: ['travel'],
  science: ['science'],
  cars: ['cars'],
  entertainment: ['entertainment'],
};

// Emoji + Label for each preset
const PRESET_META = {
  finance: { emoji: '💰', label: 'Finance & Business', description: 'Investing, business strategy, personal finance' },
  tech: { emoji: '🤖', label: 'Tech & AI', description: 'AI, programming, tech reviews' },
  cooking: { emoji: '🍳', label: 'Cooking', description: 'Recipes, cooking techniques, food' },
  fitness: { emoji: '💪', label: 'Fitness', description: 'Workouts, nutrition, health' },
  gaming: { emoji: '🎮', label: 'Gaming', description: 'Game reviews, gameplay, esports' },
  marketing: { emoji: '📈', label: 'Marketing & Creator', description: 'Content creation, social media, growth' },
  selfImprovement: { emoji: '🧠', label: 'Self Improvement', description: 'Productivity, mindset, personal growth' },
  travel: { emoji: '✈️', label: 'Travel', description: 'Travel vlogs, destinations, culture' },
  science: { emoji: '🔬', label: 'Science', description: 'Physics, chemistry, research' },
  cars: { emoji: '🚗', label: 'Cars & Automotive', description: 'Car reviews, racing, auto tech' },
  entertainment: { emoji: '🎬', label: 'Entertainment', description: 'Comedy, commentary, pop culture' },
};

/**
 * Get all dynamic presets with channel counts and examples from database
 */
function getDynamicPresets() {
  const presets = {};
  
  for (const [key, nicheIds] of Object.entries(PRESET_NICHE_MAP)) {
    const meta = PRESET_META[key];
    
    // Query channels for this niche
    const placeholders = nicheIds.map(() => '?').join(', ');
    const query = `
      SELECT id, name, subscriber_count, 
             (SELECT COUNT(*) FROM outliers WHERE channel_id = channels.id) as outlier_count
      FROM channels
      WHERE niche_id IN (${placeholders})
        AND pipeline_status = 'ready'
      ORDER BY outlier_count DESC, subscriber_count DESC
    `;
    
    const channels = db.prepare(query).all(...nicheIds);
    
    if (channels.length === 0) continue; // Skip empty presets
    
    // Get top 3 channels with most outliers as examples
    const exampleChannels = channels.slice(0, 3).map(c => c.name);
    
    // Total outliers across all channels in this preset
    const totalOutliers = channels.reduce((sum, c) => sum + (c.outlier_count || 0), 0);
    
    presets[key] = {
      ...meta,
      channelCount: channels.length,
      channelIds: channels.map(c => c.id),
      exampleChannels,
      totalOutliers,
      nicheIds,
    };
  }
  
  return presets;
}

/**
 * Get channels for a specific preset
 */
function getPresetChannels(presetKey) {
  const nicheIds = PRESET_NICHE_MAP[presetKey];
  if (!nicheIds) return [];
  
  const placeholders = nicheIds.map(() => '?').join(', ');
  const query = `
    SELECT id, name, subscriber_count
    FROM channels
    WHERE niche_id IN (${placeholders})
      AND pipeline_status = 'ready'
    ORDER BY subscriber_count DESC
  `;
  
  return db.prepare(query).all(...nicheIds);
}

module.exports = {
  getDynamicPresets,
  getPresetChannels,
  PRESET_NICHE_MAP,
  PRESET_META,
};
