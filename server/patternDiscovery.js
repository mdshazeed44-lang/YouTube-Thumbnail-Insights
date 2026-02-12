/**
 * Pattern Discovery - Hierarchical Archetype-Based Detection
 * 
 * Three-level granularity:
 * - Coarse: Structural archetype (opener + core + closer)
 * - Medium: Key structural words + placeholders  
 * - Fine: Word-level fingerprints (existing approach)
 * 
 * Goal: 60%+ match rate on English outliers with human-readable patterns
 */

const Database = require('better-sqlite3');
const path = require('path');

// ═══════════════════════════════════════════════════════════════════════════════
// ARCHETYPE DETECTION — Coarse Level
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Detect opener archetype
 */
function detectOpener(title) {
  const lower = title.toLowerCase();
  const firstWords = title.split(/\s+/).slice(0, 4).join(' ').toLowerCase();
  
  // Order matters - more specific first
  if (/^(i|we)\s/i.test(title)) return 'personal';
  if (/^how\s+to\s/i.test(title)) return 'howto';
  if (/^(why|what|when|where|who)\s/i.test(title)) return 'question';
  if (/^\d+\s/i.test(title)) return 'list';
  if (/^(stop|don't|never|don\'t)\s/i.test(title)) return 'imperative';
  if (/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(says?|claims?|predicts?|warns?|reveals?)\s/i.test(title)) return 'authority';
  if (/^(the|this|that)\s/i.test(title)) return 'declaration';
  if (/^(meet|ask|interview)/i.test(title)) return 'interview';
  
  return 'other';
}

/**
 * Detect core pattern archetype
 */
function detectCore(title) {
  const lower = title.toLowerCase();
  
  // Action + timeframe (I tried X for Y days)
  if (/(?:tried|tested|did|quit|lived|survived|spent|used).*?(?:for|during)\s+(?:\d+\s*)?(?:days?|weeks?|months?|years?|hours?)/i.test(title)) {
    return 'action_timeframe';
  }
  
  // Transformation X→Y
  if (/(?:turned|transformed|went\s+from|grew).*?(?:into|to)\s/i.test(title)) {
    return 'transformation';
  }
  
  // Comparison (vs)
  if (/\svs\.?\s/i.test(title)) {
    return 'comparison';
  }
  
  // Revelation/truth
  if (/(?:truth|secret|reality|real\s+reason|what.*(?:doesn\'t|won\'t|don\'t)\s+(?:tell|want|show))/i.test(title)) {
    return 'revelation';
  }
  
  // Challenge/experiment
  if (/(?:challenge|experiment|test|try|attempt)/i.test(title)) {
    return 'challenge';
  }
  
  // Ranking/superlative
  if (/(?:best|worst|top|biggest|smallest|cheapest|fastest|ultimate)/i.test(title)) {
    return 'ranking';
  }
  
  // Tutorial/educational
  if (/(?:tutorial|guide|course|learn|explained|how\s+to)/i.test(title)) {
    return 'tutorial';
  }
  
  // Achievement/result
  if (/(?:made|earned|built|created|achieved|reached|\$[\d,]+)/i.test(title)) {
    return 'achievement';
  }
  
  return 'general';
}

/**
 * Detect closer archetype
 */
function detectCloser(title) {
  const lastPart = title.slice(-50).toLowerCase();
  
  // Parenthetical aside
  if (/\([^)]{3,}\)[!?.]?$/.test(title)) {
    return 'aside';
  }
  
  // "here's what happened"
  if (/here'?s?\s+what\s+(?:happened|i\s+learned)/i.test(lastPart)) {
    return 'revelation';
  }
  
  // Ellipsis
  if (/\.{2,}[!?]?$/.test(title)) {
    return 'ellipsis';
  }
  
  // Question
  if (/\?$/.test(title)) {
    return 'question';
  }
  
  // Exclamation
  if (/!+$/.test(title)) {
    return 'exclamation';
  }
  
  return 'none';
}

/**
 * Generate archetype signature (coarse fingerprint)
 */
function getArchetype(title) {
  const opener = detectOpener(title);
  const core = detectCore(title);
  const closer = detectCloser(title);
  
  return `${opener}_${core}_${closer}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEDIUM FINGERPRINT — Structural Pattern Extraction
// ═══════════════════════════════════════════════════════════════════════════════

const STRUCTURAL_WORDS = new Set([
  'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'our',
  'the', 'a', 'an', 'this', 'that',
  'is', 'are', 'was', 'were', 'be', 'am',
  'do', 'does', 'did', 'don\'t', 'doesn\'t',
  'have', 'has', 'had',
  'will', 'would', 'can', 'could', 'should', 'must',
  'how', 'what', 'why', 'when', 'where', 'who',
  'to', 'for', 'with', 'from', 'in', 'on', 'at', 'by', 'of', 'about',
  'and', 'or', 'but', 'if', 'so', 'than',
  'no', 'not', 'never', 'stop', 'every', 'all',
  'vs', 'versus',
]);

const ACTION_VERBS = new Set([
  'tried', 'tested', 'built', 'made', 'spent', 'quit', 'survived',
  'bought', 'reviewed', 'asked', 'created', 'learned', 'lived',
  'turned', 'went', 'got', 'became',
]);

/**
 * Create medium-grain fingerprint (structural words + placeholders)
 * Keep more content words for better specificity
 */
function getMediumFingerprint(title) {
  let clean = title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim();
  // Remove leading/trailing punctuation
  clean = clean.replace(/^[^a-zA-Z0-9]+/, '').replace(/[^a-zA-Z0-9)!?]+$/, '');
  
  const tokens = clean.split(/\s+/);
  const fp = [];
  let consecutiveX = 0;
  
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const lower = tok.toLowerCase().replace(/[^a-z']/g, '');
    
    // Replace amounts
    if (/^\$[\d,.]+[KkMmBb]?$/.test(tok) || /^[\d,.]+[KkMmBb]?\+?$/.test(tok)) {
      fp.push('[AMOUNT]');
      consecutiveX = 0;
      continue;
    }
    
    // Replace numbers
    if (/^\d+/.test(tok)) {
      fp.push('[NUM]');
      consecutiveX = 0;
      continue;
    }
    
    // Replace time expressions
    if (/(?:days?|weeks?|months?|years?|hours?|minutes?)/i.test(tok)) {
      fp.push('[TIME]');
      consecutiveX = 0;
      i++; // Skip next if it's part of duration
      continue;
    }
    
    // Keep structural words
    if (STRUCTURAL_WORDS.has(lower)) {
      fp.push(lower);
      consecutiveX = 0;
      continue;
    }
    
    // Keep action verbs
    if (ACTION_VERBS.has(lower)) {
      fp.push(lower);
      consecutiveX = 0;
      continue;
    }
    
    // Replace separators
    if (/^[—–\-:|]$/.test(tok)) {
      fp.push('—');
      consecutiveX = 0;
      continue;
    }
    
    // Handle parentheticals
    if (tok.startsWith('(')) {
      while (i < tokens.length && !tokens[i].endsWith(')')) i++;
      fp.push('[ASIDE]');
      consecutiveX = 0;
      continue;
    }
    
    // Everything else → [X], but limit consecutive [X] to 2
    if (consecutiveX < 2) {
      fp.push('[X]');
      consecutiveX++;
    }
  }
  
  // Don't collapse [X] - keep them to preserve structure length
  return fp.join(' ');
}

// ═══════════════════════════════════════════════════════════════════════════════
// FINE FINGERPRINT — Word-level (existing approach)
// ═══════════════════════════════════════════════════════════════════════════════

const SUPERLATIVES = new Set([
  'best', 'worst', 'most', 'biggest', 'smallest', 'ultimate',
]);

function getFineFingerprint(title) {
  let clean = title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim();
  const tokens = clean.split(/\s+/);
  const fp = [];
  
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const lower = tok.toLowerCase().replace(/[^a-z']/g, '');
    
    if (/^\$[\d,.]+[KkMmBb]?$/.test(tok) || /^[\d,.]+[KkMmBb]?\+?$/.test(tok)) {
      fp.push('[AMOUNT]');
      continue;
    }
    
    if (/^\d+/.test(tok)) {
      fp.push('[NUMBER]');
      continue;
    }
    
    if (/(?:days?|weeks?|months?|years?|hours?|minutes?)/i.test(tok)) {
      fp.push('[DURATION]');
      i++;
      continue;
    }
    
    if (STRUCTURAL_WORDS.has(lower)) {
      fp.push(lower);
      continue;
    }
    
    if (ACTION_VERBS.has(lower)) {
      fp.push(lower);
      continue;
    }
    
    if (SUPERLATIVES.has(lower)) {
      fp.push('[SUPERLATIVE]');
      continue;
    }
    
    if (/^[—–\-:|]$/.test(tok)) {
      fp.push('—');
      continue;
    }
    
    if (tok.startsWith('(')) {
      while (i < tokens.length && !tokens[i].endsWith(')')) i++;
      fp.push('[ASIDE]');
      continue;
    }
    
    if (fp.length === 0 || fp[fp.length - 1] !== '[X]') {
      fp.push('[X]');
    }
  }
  
  const collapsed = [];
  for (const t of fp) {
    if (t === '[X]' && collapsed.length > 0 && collapsed[collapsed.length - 1] === '[X]') continue;
    collapsed.push(t);
  }
  
  return collapsed.join(' ');
}

// ═══════════════════════════════════════════════════════════════════════════════
// PATTERN DISCOVERY PIPELINE
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Discover patterns from outliers using hierarchical clustering
 * @param {Array} outliers - Array of outlier objects from DB
 * @returns {Array} - Discovered patterns sorted by score
 */
function discoverPatterns(outliers) {
  console.log(`[patternDiscovery] Starting discovery on ${outliers.length} outliers`);
  
  // Filter to English only
  const english = outliers.filter(o => {
    const latinChars = (o.title.match(/[a-zA-Z]/g) || []).length;
    return latinChars / o.title.length >= 0.5 && o.title.length >= 5;
  });
  
  console.log(`[patternDiscovery] ${english.length} English titles`);
  
  // Phase 1: Generate hierarchical fingerprints
  const fingerprinted = english.map(o => ({
    ...o,
    archetype: getArchetype(o.title),
    medium: getMediumFingerprint(o.title),
    fine: getFineFingerprint(o.title)
  }));
  
  // Phase 2: Group by archetype (coarse clustering)
  const byArchetype = new Map();
  for (const o of fingerprinted) {
    if (!byArchetype.has(o.archetype)) {
      byArchetype.set(o.archetype, []);
    }
    byArchetype.get(o.archetype).push(o);
  }
  
  console.log(`[patternDiscovery] ${byArchetype.size} unique archetypes`);
  
  // Phase 3: Within each archetype, cluster by medium fingerprint WITH fuzzy merging
  const patterns = [];
  
  for (const [archetype, videos] of byArchetype) {
    if (videos.length < 2) continue; // Need at least 2 videos
    
    // Group by exact medium fingerprint first
    const byMedium = new Map();
    for (const v of videos) {
      if (!byMedium.has(v.medium)) {
        byMedium.set(v.medium, []);
      }
      byMedium.get(v.medium).push(v);
    }
    
    // Fuzzy merge similar fingerprints
    const merged = new Map();
    const used = new Set();
    
    for (const [fp1, vids1] of byMedium) {
      if (used.has(fp1)) continue;
      
      let combined = [...vids1];
      used.add(fp1);
      
      for (const [fp2, vids2] of byMedium) {
        if (used.has(fp2)) continue;
        
        // Check if fingerprints are similar (allow 1-2 token differences)
        const sim = calculateSimilarity(fp1, fp2);
        if (sim >= 0.75) {
          combined.push(...vids2);
          used.add(fp2);
        }
      }
      
      merged.set(fp1, combined);
    }
    
    // Create patterns from merged clusters
    for (const [medium, vids] of merged) {
      if (vids.length < 2) continue;
      
      const channels = new Set(vids.map(v => v.channel_id));
      const niches = new Set(vids.map(v => v.niche).filter(Boolean));
      
      // More lenient: allow single-channel if 3+ videos
      if (channels.size === 1 && vids.length < 3) continue;
      
      // Filter out patterns that are TOO generic (all [X])
      const tokenCount = medium.split(' ').length;
      const xCount = (medium.match(/\[X\]/g) || []).length;
      if (xCount === tokenCount && tokenCount > 1) continue; // Skip all-[X] patterns
      
      const multipliers = vids.map(v => v.multiplier);
      const avgMult = multipliers.reduce((s, m) => s + m, 0) / multipliers.length;
      
      // Score: (avg_multiplier * 0.6) + (unique_channels * 0.2 * 5) + (video_count * 0.2 * 2)
      const score = (avgMult * 0.6) + (channels.size * 0.2 * 5) + (vids.length * 0.2 * 2);
      
      patterns.push({
        archetype,
        pattern: medium,
        video_count: vids.length,
        channel_count: channels.size,
        niche_count: niches.size,
        niches: Array.from(niches),
        avg_multiplier: Math.round(avgMult * 100) / 100,
        score: Math.round(score * 100) / 100,
        videos: vids
      });
    }
  }
  
  // Sort by score
  patterns.sort((a, b) => b.score - a.score);
  
  console.log(`[patternDiscovery] Discovered ${patterns.length} patterns`);
  
  return patterns;
}

/**
 * Match a title against discovered patterns
 * @param {string} title - Title to match
 * @param {Array} patterns - Array of pattern objects
 * @returns {Object|null} - Matched pattern or null
 */
function matchPattern(title, patterns) {
  const archetype = getArchetype(title);
  const medium = getMediumFingerprint(title);
  
  // Try exact medium match first
  for (const p of patterns) {
    if (p.pattern === medium) {
      return p;
    }
  }
  
  // Try archetype + fuzzy medium match (high threshold)
  for (const p of patterns) {
    if (p.archetype === archetype) {
      const sim = calculateSimilarity(medium, p.pattern);
      if (sim >= 0.85) {
        return p;
      }
    }
  }
  
  // Try fuzzy medium match across all patterns (medium threshold)
  for (const p of patterns) {
    const sim = calculateSimilarity(medium, p.pattern);
    if (sim >= 0.9) {
      return p;
    }
  }
  
  // Try regex-based matching for high-scoring patterns
  const topPatterns = patterns.slice(0, 50); // Only top 50
  for (const p of topPatterns) {
    if (p.score < 10) continue; // Skip low-scoring patterns
    
    try {
      const regex = generateRegex(p.pattern);
      if (regex.test(title)) {
        return p;
      }
    } catch (err) {
      // Skip if regex generation fails
      continue;
    }
  }
  
  return null;
}

/**
 * Calculate similarity between two fingerprints
 */
function calculateSimilarity(fp1, fp2) {
  const tokens1 = fp1.split(' ');
  const tokens2 = fp2.split(' ');
  
  // Must be similar length
  if (Math.abs(tokens1.length - tokens2.length) > 3) return 0;
  
  // For very short patterns, require exact match
  if (tokens1.length <= 2 || tokens2.length <= 2) {
    return fp1 === fp2 ? 1.0 : 0;
  }
  
  // Count position matches
  let positionMatches = 0;
  const minLen = Math.min(tokens1.length, tokens2.length);
  
  for (let i = 0; i < minLen; i++) {
    if (tokens1[i] === tokens2[i]) {
      positionMatches++;
    } else if (tokens1[i] === '[X]' || tokens2[i] === '[X]') {
      // [X] is a wildcard - partial match
      positionMatches += 0.5;
    }
  }
  
  // Also check set intersection (unordered)
  const set1 = new Set(tokens1.filter(t => t !== '[X]'));
  const set2 = new Set(tokens2.filter(t => t !== '[X]'));
  const intersection = new Set([...set1].filter(t => set2.has(t)));
  const union = new Set([...set1, ...set2]);
  
  const jaccardSim = union.size > 0 ? intersection.size / union.size : 0;
  const posSim = positionMatches / Math.max(tokens1.length, tokens2.length);
  
  // Combine: 70% position-based, 30% jaccard
  return (posSim * 0.7) + (jaccardSim * 0.3);
}

/**
 * Generate human-readable template from pattern
 */
function generateTemplate(pattern) {
  // Use the most representative title (highest multiplier) + medium fingerprint
  const bestVideo = pattern.videos.sort((a, b) => b.multiplier - a.multiplier)[0];
  
  // Start with medium fingerprint
  let template = pattern.pattern;
  
  // Capitalize first word
  const words = template.split(' ');
  if (words.length > 0 && words[0] !== '[X]' && words[0] !== '[NUM]' && words[0] !== '[AMOUNT]') {
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  }
  
  // Clean up placeholder names
  template = words.join(' ')
    .replace(/\[NUM\]/g, '[Number]')
    .replace(/\[AMOUNT\]/g, '[Amount]')
    .replace(/\[TIME\]/g, '[Time]')
    .replace(/\[X\]/g, '[Topic]');
  
  return template;
}

/**
 * Generate regex pattern from medium fingerprint
 */
function generateRegex(mediumFp) {
  const tokens = mediumFp.split(' ');
  const regexParts = [];
  
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    
    if (tok === '[X]') {
      // [X] matches one or more words (non-greedy)
      regexParts.push('[^—–\\-:|]+?');
    } else if (tok === '[NUM]') {
      regexParts.push('\\d+');
    } else if (tok === '[AMOUNT]') {
      regexParts.push('(?:\\$?[\\d,.]+[KkMmBb]?|\\d+)');
    } else if (tok === '[TIME]') {
      regexParts.push('(?:\\d+\\s*)?(?:days?|weeks?|months?|years?|hours?|minutes?)');
    } else if (tok === '[ASIDE]') {
      regexParts.push('\\([^)]+\\)');
    } else if (tok === '—') {
      regexParts.push('[—–\\-:|]');
    } else {
      // Escape special regex chars
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      regexParts.push(escaped);
    }
  }
  
  // Allow some flexibility at the end
  const pattern = `^${regexParts.join('\\s+')}(?:\\s+.+)?$`;
  
  return new RegExp(pattern, 'i');
}

module.exports = {
  discoverPatterns,
  matchPattern,
  generateTemplate,
  generateRegex,
  getArchetype,
  getMediumFingerprint,
  getFineFingerprint,
  detectOpener,
  detectCore,
  detectCloser
};
