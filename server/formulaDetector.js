/**
 * Formula Detector - Three-Tier Pattern Detection System
 * 
 * Tier 1: Discovery-based patterns (hierarchical archetype clustering)
 * Tier 2: Per-channel similarity clustering for unmatched titles
 * Tier 3: Cross-channel formula merging
 * 
 * Quality bar: 2+ videos, at least one 3x+ outlier, 2+ structural elements
 */

const { discoverPatterns, getMediumFingerprint, getArchetype } = require('./patternDiscovery');

// Cache for discovered patterns (lazy-loaded)
let DISCOVERED_PATTERNS = null;
let DISCOVERED_PATTERNS_MAP = null; // Map of fingerprint -> pattern object for fast lookup

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 1: DISCOVERY-BASED PATTERNS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Initialize Tier 1 patterns from discovery system
 * @param {Array<Object>} outliers - All outliers for pattern discovery
 * @returns {Array<Object>} - Discovered patterns
 */
function initializeTier1Patterns(outliers) {
  if (DISCOVERED_PATTERNS) {
    // Already initialized
    return DISCOVERED_PATTERNS;
  }
  
  console.log('[formula-detector] Initializing Tier 1 patterns via discovery...');
  
  const discovered = discoverPatterns(outliers);
  console.log(`[formula-detector] Discovered ${discovered.length} patterns`);
  
  // Build lookup map for fast matching
  DISCOVERED_PATTERNS_MAP = new Map();
  for (const pattern of discovered) {
    DISCOVERED_PATTERNS_MAP.set(pattern.fingerprint, pattern);
  }
  
  DISCOVERED_PATTERNS = discovered;
  return discovered;
}

/**
 * Match a title against Tier 1 discovery-based patterns
 * @param {string} title
 * @returns {string|null} - Matched template or null
 */
function matchTier1Pattern(title) {
  if (!DISCOVERED_PATTERNS || !DISCOVERED_PATTERNS_MAP) {
    console.warn('[formula-detector] Tier 1 patterns not initialized. Call initializeTier1Patterns() first.');
    return null;
  }
  
  // Try exact fingerprint match first (fastest)
  const fp = getMediumFingerprint(title);
  if (DISCOVERED_PATTERNS_MAP.has(fp)) {
    return DISCOVERED_PATTERNS_MAP.get(fp).fingerprint;
  }
  
  // Try archetype-level match
  const archetype = getArchetype(title);
  const archetypeKey = `[${archetype}]`;
  if (DISCOVERED_PATTERNS_MAP.has(archetypeKey)) {
    return archetypeKey;
  }
  
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 2: SIMILARITY CLUSTERING
// ═══════════════════════════════════════════════════════════════════════════════

// Structural phrases to preserve
const STRUCTURAL_PHRASES = new Set([
  'i tried', 'i tested', 'i asked', 'i quit', 'i spent', 'i built', 'i made',
  'we tried', 'we tested', 'we asked',
  'here\'s why', 'here\'s what', 'here\'s how',
  'this is why', 'this is what', 'this is how',
  'you need to', 'you should', 'you can',
  'stop doing', 'never do', 'don\'t do',
  'what happened', 'it changed', 'turned into',
  'the truth', 'the secret', 'the real reason',
  'vs', 'versus', 'compared to'
]);

const ACTION_VERBS = new Set([
  'tried', 'tested', 'built', 'made', 'spent', 'quit', 'survived',
  'bought', 'reviewed', 'asked', 'created', 'learned', 'lived',
  'turned', 'transformed', 'became', 'achieved', 'earned'
]);

const RESULT_PHRASES = new Set([
  'here\'s what happened', 'it changed everything', 'this happened',
  'the results', 'what i learned', 'here\'s the result'
]);

/**
 * Normalize a title for similarity comparison with semantic slot types
 * - Preserves structural phrases (the formula IS the structure)
 * - Uses typed slots instead of generic [X]
 * - Keeps verb phrases, connectors, hook words intact
 */
function normalizeTitle(title) {
  let normalized = title.toLowerCase();
  
  // Expanded structural word set - words that should NEVER become placeholders
  const EXPANDED_STRUCTURAL = new Set([
    // Pronouns
    'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'our', 'me', 'us', 'him', 'her', 'them',
    // Articles/determiners
    'the', 'a', 'an', 'this', 'that', 'these', 'those',
    // Prepositions
    'for', 'with', 'in', 'on', 'at', 'to', 'from', 'by', 'about', 'into', 'without',
    'before', 'after', 'between', 'through', 'during', 'against', 'among', 'under', 'over',
    // Conjunctions
    'and', 'but', 'or', 'so', 'yet', 'because', 'when', 'while', 'if', 'then', 'than', 'as',
    // Common verbs
    'is', 'are', 'was', 'were', 'be', 'am', 'been', 'being',
    'do', 'does', 'did', 'don\'t', 'doesn\'t', 'didn\'t', 'done', 'doing',
    'have', 'has', 'had', 'haven\'t', 'hasn\'t', 'hadn\'t', 'having',
    'will', 'would', 'can', 'could', 'should', 'must', 'might', 'may',
    'get', 'got', 'gets', 'getting', 'gotten',
    'make', 'made', 'makes', 'making',
    'need', 'needs', 'needed', 'needing',
    'want', 'wants', 'wanted', 'wanting',
    'try', 'tried', 'tries', 'trying',
    'use', 'used', 'uses', 'using',
    'stop', 'stopped', 'stops', 'stopping',
    'start', 'started', 'starts', 'starting',
    'never', 'always', 'ever', 'still', 'just', 'even', 'only', 'already', 'finally',
    // Hook words
    'why', 'how', 'what', 'who', 'which', 'where', 'when',
    'here', 'here\'s', 'heres', 'there', 'there\'s',
    'actually', 'really', 'literally', 'secretly', 'honestly',
    // Result/outcome phrases
    'happened', 'learned', 'changed', 'works', 'worked', 'working',
    'wrong', 'right', 'better', 'worse', 'best', 'worst',
    'instead', 'rather',
    // Common structural words
    'it', 'it\'s', 'its', 'that\'s', 'thats', 'what\'s', 'whats',
    'you\'re', 'youre', 'we\'re', 'were', 'they\'re', 'theyre',
    'here\'s', 'heres', 'there\'s', 'theres',
    'every', 'all', 'some', 'any', 'no', 'not', 'none',
    'vs', 'versus',
    // Single letters that are part of contractions
    's', 're', 've', 'll', 'd', 't', 'm',
    // Keep key action verbs that define structure
    'tested', 'asked', 'built', 'spent', 'quit', 'survived',
    'bought', 'reviewed', 'created', 'lived', 'turned', 'became',
    // Common action verbs (these define the formula)
    'build', 'building', 'create', 'creating', 'grow', 'grew', 'growing',
    'learn', 'learned', 'learning', 'sell', 'sold', 'selling',
    'eat', 'ate', 'eating', 'watch', 'watched', 'watching',
    'play', 'played', 'playing', 'read', 'run', 'running',
    'write', 'wrote', 'writing', 'live', 'living',
    'work', 'worked', 'working', 'give', 'gave',
    'take', 'took', 'go', 'went', 'going', 'come', 'came',
    'find', 'found', 'keep', 'tell', 'told', 'say', 'said',
    'think', 'thought', 'know', 'knew', 'see', 'saw',
    'show', 'showed', 'turn', 'change', 'lose', 'lost', 'win', 'won',
    'buy', 'buying',
    // Common adjectives/descriptors
    'biggest', 'smallest', 'fastest', 'slowest', 'cheapest',
    'most', 'least', 'first', 'last', 'new', 'old',
    'easy', 'hard', 'simple', 'free', 'full', 'real', 'secret',
    'true', 'bad', 'good', 'great', 'amazing', 'insane', 'crazy',
    'impossible', 'perfect', 'complete', 'ultimate', 'entire',
    'single',
    // Result/outcome words
    'happens', 'result', 'results', 'ruined', 'destroyed',
    'saved', 'fixed', 'broke', 'failed',
  ]);
  
  // Step 1: Replace time periods/duration FIRST (before tokenization)
  normalized = normalized.replace(/\d+\s*(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?)/gi, '[DURATION]');
  
  // Step 2: Replace currency amounts ($100, 10k, $5M)
  normalized = normalized.replace(/\$[\d,.]+[kmb]?/gi, '[AMOUNT]');
  
  // Step 3: Replace standalone numbers
  normalized = normalized.replace(/\b\d+\b/g, '[NUMBER]');
  
  // Step 4: Detect and replace parenthetical content (asides)
  normalized = normalized.replace(/\([^)]{3,}\)/g, '[ASIDE]');
  
  // Step 5: Now split the normalized string and process remaining content words
  const words = normalized.split(/\s+/);
  const processedWords = words.map((word, idx) => {
    // If already a placeholder, keep it
    if (word.startsWith('[')) return word;
    
    // If it's a structural word, keep it
    if (EXPANDED_STRUCTURAL.has(word)) return word;
    
    // Otherwise it's a content word - replace with [THING]
    if (word.length > 0 && /^[a-z]/.test(word)) {
      return '[THING]';
    }
    
    return word;
  });
  
  normalized = processedWords.join(' ');
  
  // Clean up punctuation
  normalized = normalized.replace(/[^\w\s\[\]]/g, ' ');
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  return normalized;
}

/**
 * Calculate word overlap between two normalized titles
 * @param {string} norm1
 * @param {string} norm2
 * @returns {number} - Percentage overlap (0-100)
 */
function calculateOverlap(norm1, norm2) {
  const words1 = new Set(norm1.split(/\s+/));
  const words2 = new Set(norm2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(w => words2.has(w)));
  const union = new Set([...words1, ...words2]);
  
  if (union.size === 0) return 0;
  
  return (intersection.size / union.size) * 100;
}

/**
 * Extract template from a group of similar titles
 * @param {Array<Object>} titles - Array of {original, normalized}
 * @returns {string} - Template string with semantic slots
 */
function extractTemplate(titles) {
  if (titles.length === 0) return '';
  if (titles.length === 1) return titles[0].normalized;
  
  // Split all normalized titles into words
  const allWords = titles.map(t => t.normalized.split(/\s+/));
  
  // Find max length
  const maxLen = Math.max(...allWords.map(w => w.length));
  
  // Build template word by word, preserving structure
  const template = [];
  
  for (let i = 0; i < maxLen; i++) {
    // Get word at position i from all titles
    const wordsAtPos = allWords.map(words => words[i]).filter(w => w !== undefined);
    
    if (wordsAtPos.length === 0) break;
    
    // Count occurrences of each word at this position
    const wordCounts = new Map();
    for (const word of wordsAtPos) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
    
    // If >70% of titles have the same word at this position, it's structural
    // (lowered from 80% to preserve more structure)
    const mostCommonWord = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    const threshold = wordsAtPos.length * 0.7;
    
    if (mostCommonWord[1] >= threshold) {
      // This word appears in most titles - keep it
      template.push(mostCommonWord[0]);
    } else {
      // Variable word - check if it's a placeholder already
      const placeholders = wordsAtPos.filter(w => w.startsWith('['));
      
      if (placeholders.length >= wordsAtPos.length * 0.5) {
        // Most are placeholders - use the most common placeholder type
        const placeholderCounts = new Map();
        for (const ph of placeholders) {
          placeholderCounts.set(ph, (placeholderCounts.get(ph) || 0) + 1);
        }
        const mostCommonPlaceholder = Array.from(placeholderCounts.entries())
          .sort((a, b) => b[1] - a[1])[0][0];
        template.push(mostCommonPlaceholder);
      } else {
        // Variable content word - use [THING] as generic placeholder
        template.push('[THING]');
      }
    }
  }
  
  // Second pass: collapse consecutive identical placeholders
  const collapsed = [];
  let lastToken = null;
  
  for (const token of template) {
    // If it's a different token, or not a placeholder, add it
    if (token !== lastToken || !token.startsWith('[')) {
      collapsed.push(token);
      lastToken = token;
    }
    // Skip if same placeholder repeated
  }
  
  // Fix 2: Additional cleanup pass
  // Add spaces between different adjacent placeholder types
  let cleaned = [];
  for (let i = 0; i < collapsed.length; i++) {
    cleaned.push(collapsed[i]);
  }
  
  // Join and fix adjacent placeholders missing spaces (from normalization artifacts)
  let templateStr = cleaned.join(' ');
  // Collapse consecutive same-type placeholders: [THING] [THING] -> [THING]
  templateStr = templateStr.replace(/(\[\w+\])(\s+\1)+/g, '$1');
  // Ensure space between different placeholder types
  templateStr = templateStr.replace(/\](\[)/g, '] $1');
  // Limit consecutive placeholders to max 2
  const tokens = templateStr.split(/\s+/);
  const limited = [];
  let consecutivePlaceholders = 0;
  for (const tok of tokens) {
    if (tok.startsWith('[')) {
      consecutivePlaceholders++;
      if (consecutivePlaceholders <= 2) {
        limited.push(tok);
      }
    } else {
      consecutivePlaceholders = 0;
      limited.push(tok);
    }
  }
  
  // Convert back to title case for structural words
  const formatted = limited
    .map((word, idx) => {
      // Normalize placeholder names
      if (word === '[person]') return '[PERSON]';
      if (word === '[thing]') return '[THING]';
      if (word === '[number]') return '[NUMBER]';
      if (word === '[duration]') return '[DURATION]';
      if (word === '[amount]') return '[AMOUNT]';
      if (word === '[action]') return '[ACTION]';
      if (word === '[result]') return '[RESULT]';
      if (word === '[aside]') return '[ASIDE]';
      
      // Capitalize first word if it's structural
      if (idx === 0 && !word.startsWith('[')) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word;
    })
    .join(' ');
  
  return formatted;
}

/**
 * Cluster similar titles within a channel
 * @param {Array<Object>} titles - Array of {title, video_id, multiplier, etc.}
 * @returns {Array<Object>} - Array of formula clusters
 */
function clusterSimilarTitles(titles) {
  if (titles.length < 2) return [];
  
  // Normalize all titles
  const normalized = titles.map(t => ({
    ...t,
    normalized: normalizeTitle(t.title)
  }));
  
  // Group by similarity (greedy clustering)
  const clusters = [];
  const used = new Set();
  
  for (let i = 0; i < normalized.length; i++) {
    if (used.has(i)) continue;
    
    const cluster = [normalized[i]];
    used.add(i);
    
    for (let j = i + 1; j < normalized.length; j++) {
      if (used.has(j)) continue;
      
      const overlap = calculateOverlap(normalized[i].normalized, normalized[j].normalized);
      if (overlap >= 60) {
        cluster.push(normalized[j]);
        used.add(j);
      }
    }
    
    // Only keep clusters with 2+ titles
    if (cluster.length >= 2) {
      const template = extractTemplate(cluster);
      
      // Filter out single-word prefixes (not specific enough)
      const templateWords = template.split(/\s+/);
      const structuralWords = templateWords.filter(w => w !== '[X]' && w !== '[Person/Thing]');
      
      if (structuralWords.length >= 2) {
        clusters.push({
          template,
          videos: cluster,
          count: cluster.length
        });
      }
    }
  }
  
  return clusters;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 3: CROSS-CHANNEL MERGING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extract structural words from a template (ignore placeholders)
 * @param {string} template
 * @returns {Array<string>}
 */
function getStructuralWords(template) {
  return template
    .toLowerCase()
    .replace(/\[.*?\]/g, '') // Remove placeholders
    .replace(/[^\w\s]/g, ' ') // Remove punctuation
    .split(/\s+/)
    .filter(w => w.length > 0);
}

/**
 * Check if template has a consecutive sequence of structural words
 * @param {string} template
 * @param {number} minLength - Minimum consecutive structural words needed
 * @returns {boolean}
 */
function hasConsecutiveStructuralWords(template, minLength) {
  const tokens = template.split(/\s+/);
  let consecutiveCount = 0;
  let maxConsecutive = 0;
  
  for (const token of tokens) {
    if (!token.startsWith('[')) {
      consecutiveCount++;
      maxConsecutive = Math.max(maxConsecutive, consecutiveCount);
    } else {
      consecutiveCount = 0;
    }
  }
  
  return maxConsecutive >= minLength;
}

/**
 * Check if two templates share the same structural words
 * @param {string} t1
 * @param {string} t2
 * @returns {boolean}
 */
function hasSameStructure(t1, t2) {
  const words1 = getStructuralWords(t1);
  const words2 = getStructuralWords(t2);
  
  if (words1.length !== words2.length) return false;
  if (words1.length === 0) return false;
  
  // Check if structural words match in order
  return words1.every((word, idx) => word === words2[idx]);
}

/**
 * Normalize template by replacing specific slots with generic ones
 * @param {string} template
 * @returns {string}
 */
function normalizeTemplate(template) {
  return template
    .replace(/\[Time Period\]/gi, '[Time]')
    .replace(/\[Timeframe\]/gi, '[Time]')
    .replace(/\[Person\/Thing\]/gi, '[X]')
    .replace(/\[Authority\]/gi, '[Person]')
    .replace(/\[Achievement\]/gi, '[Result]');
}

/**
 * Merge formulas with the same structural pattern across channels
 * @param {Array<Object>} formulas - Array of formula objects with templates
 * @returns {Array<Object>} - Merged formulas
 */
function mergeCrossChannel(formulas) {
  const merged = [];
  const used = new Set();
  
  for (let i = 0; i < formulas.length; i++) {
    if (used.has(i)) continue;
    
    const base = formulas[i];
    const group = [base];
    used.add(i);
    
    for (let j = i + 1; j < formulas.length; j++) {
      if (used.has(j)) continue;
      
      if (hasSameStructure(base.template, formulas[j].template)) {
        group.push(formulas[j]);
        used.add(j);
      }
    }
    
    // Merge the group
    if (group.length > 1) {
      // Use normalized template
      const normalizedTemplate = normalizeTemplate(base.template);
      
      // Combine all videos
      const allVideos = group.flatMap(f => f.videos);
      const allChannels = new Set(group.flatMap(f => Array.from(f.channels)));
      const allNiches = new Set(group.flatMap(f => Array.from(f.niches)));
      
      // Preserve source if any in the group is from tier1_discovery
      const source = group.some(f => f.source === 'tier1_discovery') ? 'tier1_discovery' : base.source;
      
      merged.push({
        template: normalizedTemplate,
        videos: allVideos,
        channels: allChannels,
        niches: allNiches,
        merged_from: group.length,
        source
      });
    } else {
      merged.push({
        template: base.template,
        videos: base.videos,
        channels: base.channels,
        niches: base.niches,
        merged_from: 1,
        source: base.source
      });
    }
  }
  
  return merged;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN DETECTION PIPELINE
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Bucket a subscriber count into size tiers
 * @param {number} subCount - Subscriber count
 * @returns {string} - Size tier label
 */
function getChannelSizeTier(subCount) {
  if (subCount >= 1000000) return '1M+';
  if (subCount >= 500000) return '500K-1M';
  if (subCount >= 100000) return '100K-500K';
  if (subCount >= 10000) return '10K-100K';
  return 'Under 10K';
}

/**
 * Categorize a formula based on its template structure using pattern discovery archetypes
 * @param {string} template - Formula template
 * @param {Array<Object>} videos - Videos matching this formula (for archetype voting)
 * @returns {string} - Category label
 */
function categorizeFormula(template, videos = []) {
  const { detectOpener, detectCore } = require('./patternDiscovery');
  
  // If we have video titles, use archetype voting for more accuracy
  if (videos && videos.length > 0) {
    const archetypes = new Map();
    
    for (const video of videos) {
      const opener = detectOpener(video.title);
      const core = detectCore(video.title);
      const key = `${opener}_${core}`;
      archetypes.set(key, (archetypes.get(key) || 0) + 1);
    }
    
    // Get most common archetype combination
    const mostCommon = Array.from(archetypes.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    if (mostCommon) {
      const [opener, core] = mostCommon[0].split('_');
      
      // Map opener + core combinations to categories
      if (opener === 'personal' && (core === 'action_timeframe' || core === 'challenge')) {
        return 'Challenge/Experiment';
      }
      if (opener === 'howto' || core === 'tutorial') {
        return 'How-To';
      }
      if (opener === 'list') {
        return 'Listicle';
      }
      if (opener === 'declaration' && core === 'revelation') {
        return 'Curiosity Gap';
      }
      if (opener === 'imperative') {
        return 'Contrarian';
      }
      if (core === 'comparison') {
        return 'Comparison';
      }
      if (opener === 'authority') {
        return 'Authority';
      }
      if (opener === 'question') {
        return 'Question';
      }
      if (core === 'achievement') {
        return 'Achievement';
      }
    }
  }
  
  // Fallback: analyze template structure directly
  const lower = template.toLowerCase();
  
  // Challenge/Experiment: "I tried", "I tested", etc. with duration
  if (/^i (?:tried|tested|spent|quit|lived|survived).*\[duration\]/i.test(template)) {
    return 'Challenge/Experiment';
  }
  
  // Listicle: Starts with [NUMBER]
  if (/^\[number\]/i.test(template)) {
    return 'Listicle';
  }
  
  // How-To: "how to"
  if (/^how to/i.test(template)) {
    return 'How-To';
  }
  
  // Curiosity Gap: revelation keywords
  if (/(?:real reason|truth|secret|revelation)/i.test(template)) {
    return 'Curiosity Gap';
  }
  
  // Contrarian: "stop", "never", "don't"
  if (/^(?:stop|never|don't)/i.test(template)) {
    return 'Contrarian';
  }
  
  // Comparison: "vs", "versus"
  if (/\svs\s|versus/i.test(template)) {
    return 'Comparison';
  }
  
  // Authority: [PERSON] + authority verbs
  if (/\[person\].*(?:says?|reveals?|claims?|predicts?|warns?)/i.test(template)) {
    return 'Authority';
  }
  
  // Question: ends with "?"
  if (template.endsWith('?')) {
    return 'Question';
  }
  
  // Achievement: money, built, made, earned
  if (/(?:\[amount\]|made|built|earned|achieved)/i.test(template)) {
    return 'Achievement';
  }
  
  return 'General';
}

/**
 * Extract slot types used in a template
 * @param {string} template - Formula template
 * @returns {Array<string>} - Array of unique slot types used
 */
function extractSlotTypes(template) {
  const slots = new Set();
  const placeholderRegex = /\[([A-Z]+)\]/g;
  let match;
  
  while ((match = placeholderRegex.exec(template)) !== null) {
    slots.add(match[1]);
  }
  
  return Array.from(slots);
}

/**
 * Run full formula detection pipeline
 * @param {Array<Object>} outliers - Array of outlier objects from DB
 * @param {Map<string, Object>} channelData - Optional map of channel_id -> { subscriber_count, ... }
 * @returns {Array<Object>} - Final formula catalog
 */
function detectFormulas(outliers, channelData = null) {
  console.log(`[formula-detector] Starting detection on ${outliers.length} outliers`);
  
  // Initialize Tier 1 patterns if not already done
  if (!DISCOVERED_PATTERNS) {
    initializeTier1Patterns(outliers);
  }
  
  // Track matched and unmatched
  const tier1Matched = new Map(); // template -> videos
  const unmatchedByChannel = new Map(); // channel_id -> videos
  const tier1MatchedIds = new Set(); // video_id set for quick lookup
  
  // TIER 1: Use discovered patterns directly (they already contain matched videos)
  for (const pattern of DISCOVERED_PATTERNS) {
    const template = pattern.fingerprint;
    tier1Matched.set(template, {
      template,
      videos: pattern.videos,
      channels: new Set(pattern.videos.map(v => v.channel_id)),
      niches: new Set(pattern.videos.map(v => v.niche).filter(Boolean)),
      source: 'tier1_discovery'
    });
    
    // Track matched video IDs
    for (const video of pattern.videos) {
      tier1MatchedIds.add(video.video_id);
    }
  }
  
  // Collect unmatched for Tier 2
  for (const video of outliers) {
    if (!tier1MatchedIds.has(video.video_id)) {
      if (!unmatchedByChannel.has(video.channel_id)) {
        unmatchedByChannel.set(video.channel_id, []);
      }
      unmatchedByChannel.get(video.channel_id).push(video);
    }
  }
  
  console.log(`[formula-detector] Tier 1: ${tier1Matched.size} patterns matched`);
  console.log(`[formula-detector] Tier 1: ${unmatchedByChannel.size} channels with unmatched titles`);
  
  // TIER 2: Per-channel similarity clustering
  const tier2Formulas = [];
  
  for (const [channelId, videos] of unmatchedByChannel.entries()) {
    if (videos.length < 3) continue; // Need 3+ outliers to cluster
    
    const clusters = clusterSimilarTitles(videos);
    
    for (const cluster of clusters) {
      // Get channel and niche info from first video
      const firstVideo = cluster.videos[0];
      
      tier2Formulas.push({
        template: cluster.template,
        videos: cluster.videos,
        channels: new Set([channelId]),
        niches: new Set([firstVideo.niche || 'Unknown']),
        source: 'tier2'
      });
    }
  }
  
  console.log(`[formula-detector] Tier 2: ${tier2Formulas.length} patterns discovered via clustering`);
  
  // Combine Tier 1 and Tier 2
  const allFormulas = [
    ...Array.from(tier1Matched.values()),
    ...tier2Formulas
  ];
  
  // TIER 3: Cross-channel merging
  const merged = mergeCrossChannel(allFormulas);
  
  console.log(`[formula-detector] Tier 3: ${merged.length} patterns after merging`);
  
  // Apply quality bar
  console.log(`[formula-detector] PRE-FILTER: ${merged.length} candidate formulas`);
  const filtered = merged.filter(formula => {
    const allWords = formula.template.split(/\s+/);
    const placeholderCount = allWords.filter(w => w.startsWith('[')).length;
    const placeholderRatio = placeholderCount / allWords.length;
    const reject = (reason) => {
      console.log(`[formula-detector] REJECTED: "${formula.template}" (${formula.videos.length} vids, ${placeholderRatio.toFixed(2)} ratio, ${formula.channels.size} ch) — reason: ${reason}`);
      return false;
    };

    // HIGH PERFORMANCE OVERRIDE: If a formula has strong data, keep it regardless
    // 3+ videos with avg multiplier above 5x earns the right to exist
    const avgMult = formula.videos.reduce((sum, v) => sum + v.multiplier, 0) / formula.videos.length;
    if (formula.videos.length >= 3 && avgMult >= 5) {
      return true;
    }

    // Must have 2+ videos
    if (formula.videos.length < 2) {
      return reject('fewer than 2 videos');
    }
    
    // Must have at least one 3x+ outlier (skip for Tier 1 discovery - already filtered)
    if (formula.source !== 'tier1_discovery') {
      const has3x = formula.videos.some(v => v.multiplier >= 3);
      if (!has3x) {
        return reject('no 3x+ outlier');
      }
    }
    
    // Must have 1+ structural elements (not just placeholders)
    const structuralWords = getStructuralWords(formula.template);
    if (structuralWords.length < 1) {
      return reject('no structural words');
    }
    
    // STRUCTURAL DENSITY: structural words must >= placeholders
    if (structuralWords.length < placeholderCount) {
      return reject(`structural density too low: ${structuralWords.length} structural < ${placeholderCount} placeholders`);
    }
    
    // SPECIFICITY FILTER: Reject if >70% placeholders
    if (placeholderRatio > 0.7) {
      return reject(`placeholder ratio ${placeholderRatio.toFixed(2)} > 0.7`);
    }
    
    // Reject formulas with too many placeholder slots (even if ratio is OK)
    // More than 4 placeholders = the formula is too vague to be actionable
    if (placeholderCount > 4) {
      return reject(`${placeholderCount} placeholders > 4`);
    }
    
    // Prefer cross-channel formulas but allow single-channel if 2+ videos
    if (formula.channels.size < 2 && formula.videos.length < 2) {
      return reject('single channel with fewer than 2 videos');
    }
    
    // Trivial pattern filter: Only block pure placeholder formulas
    if (/^\[\w+\](\s+\[\w+\])*$/i.test(formula.template)) {
      return reject('pure placeholder formula');
    }
    
    return true;
  });
  
  console.log(`[formula-detector] Quality filter: ${filtered.length} formulas passed`);
  
  // Calculate stats and format output
  const formulas = filtered.map(formula => {
    const totalMultiplier = formula.videos.reduce((sum, v) => sum + v.multiplier, 0);
    const avgMultiplier = totalMultiplier / formula.videos.length;
    
    // Calculate average punch score
    const videosWithPunch = formula.videos.filter(v => v.punch_score != null && v.punch_score > 0);
    const avgPunchScore = videosWithPunch.length > 0
      ? videosWithPunch.reduce((sum, v) => sum + v.punch_score, 0) / videosWithPunch.length
      : null;
    
    // Get top examples (keep ALL examples for proof section, not just top 5)
    const examples = formula.videos
      .sort((a, b) => b.multiplier - a.multiplier)
      .map(v => ({
        title: v.title,
        video_id: v.video_id,
        channel_name: v.channel_name,
        channel_id: v.channel_id,
        multiplier: Math.round(v.multiplier * 10) / 10,
        views: v.views,
        published_at: v.published_at,
        subscriber_count: v.subscriber_count || null,
        punch_score: v.punch_score != null ? Math.round(v.punch_score * 10) / 10 : null
      }));
    
    // Calculate confidence score
    const confidence = calculateConfidenceScore(
      formula.niches.size,
      formula.channels.size,
      formula.videos.length,
      formula.videos.map(v => v.multiplier)
    );
    
    // Categorize formula by intent/structure (pass videos for archetype voting)
    const category = categorizeFormula(formula.template, formula.videos);
    
    // Extract slot types used in template
    const slotTypes = extractSlotTypes(formula.template);
    
    // Calculate size breakdown if channel data is available
    let sizeBreakdown = null;
    if (channelData) {
      const tierStats = new Map(); // tier -> { videos: [], totalMultiplier: 0 }
      
      for (const video of formula.videos) {
        const channelInfo = channelData.get(video.channel_id);
        if (!channelInfo || typeof channelInfo.subscriber_count !== 'number') continue;
        
        const tier = getChannelSizeTier(channelInfo.subscriber_count);
        
        if (!tierStats.has(tier)) {
          tierStats.set(tier, { videos: [], totalMultiplier: 0 });
        }
        
        const stats = tierStats.get(tier);
        stats.videos.push(video);
        stats.totalMultiplier += video.multiplier;
      }
      
      // Convert to array and sort by tier order
      const tierOrder = ['Under 10K', '10K-100K', '100K-500K', '500K-1M', '1M+'];
      sizeBreakdown = tierOrder
        .filter(tier => tierStats.has(tier))
        .map(tier => {
          const stats = tierStats.get(tier);
          return {
            tier,
            video_count: stats.videos.length,
            avg_multiplier: Math.round((stats.totalMultiplier / stats.videos.length) * 100) / 100
          };
        });
    }
    
    // BEST SCORE — normalized composite ranking
    const videoCount = formula.videos.length;
    const channelCount = formula.channels.size;
    const nicheCount = formula.niches.size;

    const multNorm = Math.min(avgMultiplier / 50, 1) * 100;
    const videoNorm = Math.min(videoCount / 20, 1) * 100;
    const channelNorm = Math.min(channelCount / 10, 1) * 100;
    const nicheNorm = Math.min(nicheCount / 5, 1) * 100;

    const bestScore = (multNorm * 0.4) + (videoNorm * 0.3) + (channelNorm * 0.2) + (nicheNorm * 0.1);

    // Single-channel penalty
    const channelCounts = {};
    formula.videos.forEach(v => {
      channelCounts[v.channel_id] = (channelCounts[v.channel_id] || 0) + 1;
    });
    const maxChannelShare = Math.max(...Object.values(channelCounts)) / formula.videos.length;
    const singleChannelPenalty = maxChannelShare >= 0.8 ? 0.7 : 1.0;

    let finalBestScore = Math.round(bestScore * singleChannelPenalty * 10) / 10;

    // Legacy ranking score (kept for compatibility)
    let rankingScore = avgMultiplier;
    if (maxChannelShare >= 0.8) {
      rankingScore *= 0.5;
    }

    // FLUKE FILTER: Flag formulas where one video is 50x+ above the rest
    let flukeFlag = null;
    if (formula.videos.length < 3) {
      const mults = formula.videos.map(v => v.multiplier).sort((a, b) => b - a);
      if (mults.length >= 2 && mults[0] >= 50 && mults[0] > mults[1] * 50) {
        flukeFlag = '⚡ Viral fluke';
        rankingScore *= 0.3;
        finalBestScore = Math.round(finalBestScore * 0.3 * 10) / 10;
      }
    }

    return {
      formula_template: formula.template,
      category: category,
      slot_types: slotTypes,
      channel_count: formula.channels.size,
      video_count: formula.videos.length,
      avg_multiplier: Math.round(avgMultiplier * 100) / 100,
      ranking_score: Math.round(rankingScore * 100) / 100,
      best_score: finalBestScore,
      fluke_flag: flukeFlag,
      avg_punch_score: avgPunchScore != null ? Math.round(avgPunchScore * 100) / 100 : null,
      niches: Array.from(formula.niches),
      example_titles: examples,
      confidence_score: confidence.score,
      confidence_label: confidence.label,
      size_breakdown: sizeBreakdown
    };
  });
  
  // Sort by ranking_score descending (incorporates single-channel penalty + fluke demotion)
  formulas.sort((a, b) => b.ranking_score - a.ranking_score);
  
  return formulas;
}

/**
 * Calculate confidence score for a formula based on:
 * - Cross-niche reach (niches.length): 1 = low, 2-3 = moderate, 4+ = high
 * - Channel count: 1-2 = low, 3-5 = moderate, 6+ = high
 * - Video count: 2-3 = low, 4-8 = moderate, 9+ = high
 * - Multiplier consistency: low std deviation = more reliable
 * 
 * @param {number} nicheCount - Number of niches this formula appears in
 * @param {number} channelCount - Number of channels using this formula
 * @param {number} videoCount - Number of videos matching this formula
 * @param {Array<number>} multipliers - Array of multiplier values
 * @returns {Object} - { score: number, label: string }
 */
function calculateConfidenceScore(nicheCount, channelCount, videoCount, multipliers) {
  // Component scores (0-3 scale each)
  let nicheScore = 0;
  if (nicheCount >= 4) nicheScore = 3;
  else if (nicheCount >= 2) nicheScore = 2;
  else nicheScore = 1;
  
  let channelScore = 0;
  if (channelCount >= 6) channelScore = 3;
  else if (channelCount >= 3) channelScore = 2;
  else channelScore = 1;
  
  let videoScore = 0;
  if (videoCount >= 9) videoScore = 3;
  else if (videoCount >= 4) videoScore = 2;
  else videoScore = 1;
  
  // Consistency score (0-3 scale based on coefficient of variation)
  let consistencyScore = 0;
  if (multipliers.length >= 2) {
    const mean = multipliers.reduce((sum, val) => sum + val, 0) / multipliers.length;
    const variance = multipliers.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / multipliers.length;
    const stdDev = Math.sqrt(variance);
    const coefficientOfVariation = mean > 0 ? stdDev / mean : 1;
    
    // Lower CV = more consistent = higher score
    if (coefficientOfVariation < 0.3) consistencyScore = 3;      // Very consistent
    else if (coefficientOfVariation < 0.5) consistencyScore = 2; // Moderate consistency
    else if (coefficientOfVariation < 0.7) consistencyScore = 1; // Some consistency
    else consistencyScore = 0;                                    // High variance
  } else {
    consistencyScore = 1; // Default for single video
  }
  
  // Weighted average: niches and channels matter most, then videos, then consistency
  const weights = {
    niche: 0.35,
    channel: 0.35,
    video: 0.20,
    consistency: 0.10
  };
  
  const weightedScore = 
    (nicheScore * weights.niche) +
    (channelScore * weights.channel) +
    (videoScore * weights.video) +
    (consistencyScore * weights.consistency);
  
  // Scale to 0-10
  const finalScore = Math.round((weightedScore / 3) * 10 * 10) / 10;
  
  // Map to label
  let label = '🧪 Emerging';
  let emoji = '🧪';
  if (finalScore >= 7) {
    label = 'High Confidence';
    emoji = '⭐';
  } else if (finalScore >= 4) {
    label = 'Moderate';
    emoji = '📊';
  } else {
    label = 'Emerging';
    emoji = '🧪';
  }
  
  return {
    score: finalScore,
    label: `${emoji} ${label}`
  };
}

/**
 * Save formula snapshot data for trend tracking
 * @param {Array} formulas - Array of formula objects from detectFormulas
 */
function saveFormulaSnapshot(formulas) {
  const { getScannerDb } = require('./outlierEngine');
  const db = getScannerDb();
  
  if (!db) {
    console.error('[formulaDetector] Cannot save snapshot: outlier-scanner.db not available');
    return;
  }
  
  const stmt = db.prepare(`
    INSERT INTO formula_snapshots (
      formula_template, 
      video_count, 
      channel_count, 
      avg_multiplier, 
      avg_punch_score
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(formula_template, snapshot_date) DO NOTHING
  `);
  
  const saveMany = db.transaction((items) => {
    for (const formula of items) {
      try {
        stmt.run(
          formula.formula_template || formula.template,
          formula.video_count || 0,
          formula.channel_count || 0,
          formula.avg_multiplier || 0,
          formula.avg_punch_score || 0
        );
      } catch (err) {
        // Ignore duplicate entries (same formula on same day)
        if (!err.message.includes('UNIQUE constraint')) {
          console.error(`[formulaDetector] Error saving snapshot for ${formula.template}:`, err.message);
        }
      }
    }
  });
  
  try {
    saveMany(formulas);
    console.log(`[formulaDetector] Saved ${formulas.length} formula snapshots`);
  } catch (err) {
    console.error('[formulaDetector] Error saving formula snapshots:', err.message);
  }
}

module.exports = {
  detectFormulas,
  initializeTier1Patterns,
  matchTier1Pattern,
  normalizeTitle,
  clusterSimilarTitles,
  mergeCrossChannel,
  calculateConfidenceScore,
  getChannelSizeTier,
  categorizeFormula,
  extractSlotTypes,
  saveFormulaSnapshot,
};
