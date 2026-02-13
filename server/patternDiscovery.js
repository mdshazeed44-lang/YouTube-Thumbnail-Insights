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
  'the', 'a', 'an', 'this', 'that', 'these', 'those',
  'is', 'are', 'was', 'were', 'be', 'am', 'been',
  'do', 'does', 'did', 'don\'t', 'doesn\'t', 'didn\'t',
  'have', 'has', 'had', 'haven\'t', 'hasn\'t',
  'will', 'would', 'can', 'could', 'should', 'must',
  'how', 'what', 'why', 'when', 'where', 'who', 'which',
  'to', 'for', 'with', 'from', 'in', 'on', 'at', 'by', 'of', 'about',
  'and', 'or', 'but', 'if', 'so', 'than', 'as',
  'no', 'not', 'never', 'stop', 'every', 'all', 'some',
  'vs', 'versus',
  'here\'s', 'it\'s', 'that\'s', 'what\'s',
  'secret', 'truth', 'actually', 'finally', 'really', 'just'
]);

const ACTION_VERBS = new Set([
  'tried', 'tested', 'built', 'made', 'spent', 'quit', 'survived',
  'bought', 'reviewed', 'asked', 'created', 'learned', 'lived',
  'turned', 'went', 'got', 'became', 'transformed', 'achieved', 'earned'
]);

const RESULT_PHRASES = [
  'here\'s what happened',
  'what happened',
  'it changed everything',
  'this happened',
  'the results',
  'what i learned',
  'here\'s the result'
];

/**
 * Create medium-grain fingerprint with semantic slot types
 * Preserves structural phrases and uses typed placeholders
 */
function getMediumFingerprint(title) {
  let clean = title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim();
  // Remove leading/trailing punctuation
  clean = clean.replace(/^[^a-zA-Z0-9]+/, '').replace(/[^a-zA-Z0-9)!?]+$/, '');
  
  const tokens = clean.split(/\s+/);
  const fp = [];
  
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const lower = tok.toLowerCase().replace(/[^a-z']/g, '');
    
    // Check for result phrases (multi-word)
    const remaining = tokens.slice(i).join(' ').toLowerCase();
    let foundPhrase = false;
    for (const phrase of RESULT_PHRASES) {
      if (remaining.startsWith(phrase)) {
        fp.push('[RESULT]');
        i += phrase.split(' ').length - 1;
        foundPhrase = true;
        break;
      }
    }
    if (foundPhrase) continue;
    
    // Replace currency amounts
    if (/^\$[\d,.]+[KkMmBb]?$/.test(tok)) {
      fp.push('[AMOUNT]');
      continue;
    }
    
    // Replace duration expressions (e.g., "30 days", "2 weeks")
    if (/^\d+$/.test(tok) && i + 1 < tokens.length) {
      const nextTok = tokens[i + 1].toLowerCase();
      if (/^(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?)$/i.test(nextTok)) {
        fp.push('[DURATION]');
        i++; // Skip next token
        continue;
      }
    }
    
    // Replace standalone numbers
    if (/^\d+/.test(tok)) {
      fp.push('[NUMBER]');
      continue;
    }
    
    // Handle parentheticals (asides)
    if (tok.startsWith('(')) {
      while (i < tokens.length && !tokens[i].endsWith(')')) i++;
      fp.push('[ASIDE]');
      continue;
    }
    
    // Keep structural words
    if (STRUCTURAL_WORDS.has(lower)) {
      fp.push(lower);
      continue;
    }
    
    // Keep action verbs
    if (ACTION_VERBS.has(lower)) {
      fp.push(lower);
      continue;
    }
    
    // Replace separators
    if (/^[—–\-:|]$/.test(tok)) {
      fp.push('—');
      continue;
    }
    
    // Check if it's a proper noun (capitalized, not sentence start)
    // For now, treat ALL mid-title capitalized words as [THING], not [PERSON]
    // This is more conservative and produces better formulas
    if (i > 0 && /^[A-Z]/.test(tok)) {
      fp.push('[THING]');
      continue;
    }
    
    // Everything else is a content word → [THING]
    fp.push('[THING]');
  }
  
  // Collapse consecutive identical placeholders
  const collapsed = [];
  let lastToken = null;
  
  for (const token of fp) {
    if (token !== lastToken || !token.startsWith('[')) {
      collapsed.push(token);
      lastToken = token;
    }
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
    medium: getMediumFingerprint(o.title)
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
      
      // SPECIFICITY FILTER: Reject if >40% placeholders
      const tokens = medium.split(' ');
      const placeholderCount = tokens.filter(t => t.startsWith('[')).length;
      const placeholderRatio = placeholderCount / tokens.length;
      
      if (placeholderRatio > 0.4) continue;
      
      // Filter out trivial patterns
      const trivialPatterns = [
        /^how \[/i,
        /^the \[\w+\] of \[\w+\]$/i,
        /^i \[\w+\] \[\w+\]$/i,
        /^\[\w+\] the \[\w+\]$/i,
        /^not \[\w+\] this/i,
        /^no \[\w+\]/i,
        /^\[\w+\] you \[\w+\]/i,
        /the \[\w+\] the \[\w+\]/i,
        /\[\w+\] don't \[\w+\]/i,
        /will be \[\w+\] at/i
      ];
      
      let isTrivial = false;
      for (const pattern of trivialPatterns) {
        if (pattern.test(medium)) {
          isTrivial = true;
          break;
        }
      }
      if (isTrivial) continue;
      
      // Must have at least 2 structural words
      const structuralWords = tokens.filter(t => !t.startsWith('['));
      if (structuralWords.length < 2) continue;
      
      const multipliers = vids.map(v => v.multiplier);
      const avgMult = multipliers.reduce((s, m) => s + m, 0) / multipliers.length;
      
      // Score: (avg_multiplier * 0.6) + (unique_channels * 0.2 * 5) + (video_count * 0.2 * 2)
      const score = (avgMult * 0.6) + (channels.size * 0.2 * 5) + (vids.length * 0.2 * 2);
      
      patterns.push({
        archetype,
        fingerprint: medium, // Use 'fingerprint' to match expected field name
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
 * Calculate similarity between two fingerprints
 */
function calculateSimilarity(fp1, fp2) {
  const tokens1 = fp1.split(' ');
  const tokens2 = fp2.split(' ');
  
  // Must be similar length
  if (Math.abs(tokens1.length - tokens2.length) > 4) return 0;
  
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
      positionMatches += 0.6;
    }
  }
  
  // Also check unordered similarity (set intersection)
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
 * Match a title against discovered patterns
 * @param {string} title - Title to match
 * @param {Array} patterns - Array of pattern objects
 * @returns {Object|null} - Matched pattern or null
 */
function matchPattern(title, patterns) {
  if (!patterns || patterns.length === 0) return null;
  
  const archetype = getArchetype(title);
  const medium = getMediumFingerprint(title);
  
  // Try exact medium match first
  for (const p of patterns) {
    if (p.fingerprint === medium || p.pattern === medium) {
      return p;
    }
  }
  
  // Try archetype + fuzzy medium match (high threshold)
  for (const p of patterns) {
    if (p.archetype === archetype) {
      const sim = calculateSimilarity(medium, p.fingerprint || p.pattern);
      if (sim >= 0.75) { // Lowered threshold
        return p;
      }
    }
  }
  
  // Try fuzzy medium match across all patterns (medium threshold)
  for (const p of patterns) {
    const sim = calculateSimilarity(medium, p.fingerprint || p.pattern);
    if (sim >= 0.85) {
      return p;
    }
  }
  
  // Try regex matching for top patterns
  const topPatterns = patterns.slice(0, 80).filter(p => p.score >= 15);
  for (const p of topPatterns) {
    try {
      const regex = generateRegex(p.fingerprint || p.pattern);
      if (regex.test(title)) {
        return p;
      }
    } catch (err) {
      // Skip invalid regex
      continue;
    }
  }
  
  return null;
}

/**
 * Generate human-readable template from pattern
 */
function generateTemplate(pattern) {
  // Start with medium fingerprint
  let template = pattern.fingerprint || pattern.pattern;
  
  // Capitalize first word if it's structural
  const words = template.split(' ');
  if (words.length > 0 && !words[0].startsWith('[')) {
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  }
  
  // Normalize placeholder names to match formulaDetector
  template = words.join(' ')
    .replace(/\[NUM\]/gi, '[NUMBER]')
    .replace(/\[AMOUNT\]/gi, '[AMOUNT]')
    .replace(/\[TIME\]/gi, '[DURATION]')
    .replace(/\[THING\]/gi, '[THING]')
    .replace(/\[PERSON\]/gi, '[PERSON]')
    .replace(/\[ACTION\]/gi, '[ACTION]')
    .replace(/\[RESULT\]/gi, '[RESULT]')
    .replace(/\[ASIDE\]/gi, '[ASIDE]')
    .replace(/\[X\]/gi, '[THING]'); // Convert legacy [X] to [THING]
  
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
  detectOpener,
  detectCore,
  detectCloser,
  calculateSimilarity
};
