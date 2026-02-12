/**
 * Pattern Discovery - Hierarchical Archetype-Based Title Clustering
 * 
 * Three-level granularity:
 * - Coarse: Structural archetype (opener + core + closer)
 * - Medium: Semi-abstract fingerprint with key structural words
 * - Fine: Word-level fingerprints (from discover-patterns.js)
 * 
 * Goal: Match 60%+ of outliers with human-readable patterns
 */

// ═══════════════════════════════════════════════════════════════════════════════
// OPENER DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

const OPENER_PATTERNS = [
  { type: 'personal_i', pattern: /^I\s+(?:tried|built|made|spent|quit|survived|tested|bought|went|learned|turned|asked|was|have|did|got)\b/i },
  { type: 'personal_we', pattern: /^We\s+(?:tried|built|made|tested|asked|don't)\b/i },
  { type: 'personal_my', pattern: /^My\s+(?:family|experience|journey|strategy|portfolio|income)\b/i },
  { type: 'how_to', pattern: /^How\s+to\s+/i },
  { type: 'how_i', pattern: /^How\s+I\s+/i },
  { type: 'question_what', pattern: /^What\s+(?:is|are|was|were|if|happens|happened)\b/i },
  { type: 'question_why', pattern: /^Why\s+/i },
  { type: 'question_when', pattern: /^When\s+/i },
  { type: 'list_number', pattern: /^(?:Top\s+)?(\d+)\s+/i },
  { type: 'imperative_stop', pattern: /^(?:Stop|Don't|Never|Avoid)\s+/i },
  { type: 'imperative_action', pattern: /^(?:Learn|Master|Build|Create|Discover|Try|Get|Start|Use)\s+/i },
  { type: 'authority_says', pattern: /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(?:says?|claims?|predicts?|warns?|believes?|reveals?|shares?|explains?)\s+/i },
  { type: 'authority_name', pattern: /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}):\s+["'\u201c]/i },
  { type: 'meet', pattern: /^Meet\s+(?:the|The)\s+/i },
  { type: 'asking', pattern: /^(?:Asking|I\s+Asked)\s+/i },
  { type: 'declarative_the', pattern: /^The\s+(?:Truth|Secret|Reality|Best|Worst|Real|Complete|Ultimate|New|Next)\b/i },
  { type: 'declarative_this', pattern: /^(?:This|These|That)\s+/i },
  { type: 'comparison', pattern: /^(.+?)\s+vs\.?\s+/i },
  { type: 'news_company', pattern: /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\s+(?:Just|Finally|Now|Announced|Released|Launched|Dropped)\b/i },
  { type: 'declaration', pattern: /^/ } // Fallback
];

function detectOpener(title) {
  for (const { type, pattern } of OPENER_PATTERNS) {
    const match = pattern.exec(title);
    if (match) {
      return { type, match: match[0] };
    }
  }
  return { type: 'declaration', match: '' };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CORE PATTERN DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

const CORE_PATTERNS = [
  { type: 'action_timeframe', pattern: /\b(?:for|in)\s+(\d+\s*(?:days?|weeks?|months?|years?|hours?|minutes?))\b/i },
  { type: 'transformation', pattern: /\b(?:from|turned)\s+(.+?)\s+(?:to|into)\s+(.+)/i },
  { type: 'comparison', pattern: /\bvs\.?\s+/i },
  { type: 'revelation', pattern: /\b(?:secret|truth|reality|actually|really|hidden)\b/i },
  { type: 'challenge_experiment', pattern: /\b(?:tried|tested|quit|survived|experiment|challenge)\b/i },
  { type: 'ranking', pattern: /\b(?:best|worst|top|bottom|most|least|biggest|smallest)\s+\d+\b/i },
  { type: 'tutorial', pattern: /\b(?:tutorial|guide|course|learn|how\s+to)\b/i },
  { type: 'review', pattern: /\b(?:review|unboxing|hands[-\s]on|vs|worth\s+it)\b/i },
  { type: 'money', pattern: /\$\d|passive\s+income|side\s+hustle|make\s+money/i },
  { type: 'warning', pattern: /\b(?:don't|never|stop|avoid|mistake|wrong|fail)\b/i },
  { type: 'authority_claim', pattern: /\b(?:says?|claims?|predicts?|warns?|reveals?)\b/i },
  { type: 'narrative', pattern: /\b(?:happened|story|journey|experience|day\s+in\s+(?:the\s+)?life)\b/i },
  { type: 'generic', pattern: /./ } // Fallback
];

function detectCorePattern(title) {
  const detected = [];
  for (const { type, pattern } of CORE_PATTERNS) {
    if (pattern.test(title)) {
      detected.push(type);
    }
  }
  return detected.length > 0 ? detected[0] : 'generic'; // Return first match
}

// ═══════════════════════════════════════════════════════════════════════════════
// CLOSER DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

const CLOSER_PATTERNS = [
  { type: 'parenthetical', pattern: /\([^)]{3,}\)$/ },
  { type: 'outcome_happened', pattern: /\b(?:here'?s\s+what\s+happened|here'?s\s+the\s+result|here'?s\s+what\s+I\s+learned)\s*[.!?]*$/i },
  { type: 'outcome_result', pattern: /\b(?:result|outcome|it\s+works?|success)\s*[.!?]*$/i },
  { type: 'ellipsis', pattern: /\.{2,}$/ },
  { type: 'question', pattern: /\?$/ },
  { type: 'exclamation', pattern: /!+$/ },
  { type: 'emoji', pattern: /[\u{1F000}-\u{1FFFF}]\s*$/u },
  { type: 'none', pattern: /[.;,]?\s*$/ }
];

function detectCloser(title) {
  for (const { type, pattern } of CLOSER_PATTERNS) {
    if (pattern.test(title)) {
      return type;
    }
  }
  return 'none';
}

// ═══════════════════════════════════════════════════════════════════════════════
// ARCHETYPE CONSTRUCTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Build archetype label from opener + core + closer
 * @param {Object} opener - { type, match }
 * @param {string} core - Core pattern type
 * @param {string} closer - Closer type
 * @returns {string} - Archetype label (e.g., "personal_i_challenge_experiment_outcome")
 */
function buildArchetype(opener, core, closer) {
  // Simplify closer for archetype (only keep meaningful closers)
  const meaningfulClosers = ['parenthetical', 'outcome_happened', 'outcome_result', 'question'];
  const closerPart = meaningfulClosers.includes(closer) ? `_${closer}` : '';
  
  return `${opener.type}_${core}${closerPart}`;
}

/**
 * Detect full archetype for a title
 * @param {string} title
 * @returns {Object} - { archetype, opener, core, closer }
 */
function detectArchetype(title) {
  const opener = detectOpener(title);
  const core = detectCorePattern(title);
  const closer = detectCloser(title);
  const archetype = buildArchetype(opener, core, closer);
  
  return { archetype, opener: opener.type, core, closer };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEDIUM FINGERPRINT - Semi-Abstract Structural Pattern
// ═══════════════════════════════════════════════════════════════════════════════

const STRUCTURAL_WORDS = new Set([
  'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'his', 'her', 'our', 'their',
  'the', 'a', 'an', 'this', 'that', 'these', 'those',
  'is', 'are', 'was', 'were', 'be', 'been', 'am',
  'do', 'does', 'did', 'don\'t', 'doesn\'t', 'didn\'t',
  'have', 'has', 'had', 'haven\'t', 'hasn\'t',
  'will', 'won\'t', 'would', 'wouldn\'t', 'can', 'can\'t', 'could', 'couldn\'t',
  'should', 'shouldn\'t', 'must', 'need', 'might',
  'how', 'what', 'why', 'when', 'where', 'who', 'which',
  'to', 'for', 'with', 'from', 'in', 'on', 'at', 'by', 'of', 'about',
  'and', 'or', 'but', 'not', 'no', 'if', 'so', 'than', 'just',
  'all', 'every', 'any', 'some', 'most', 'many', 'few', 'more', 'less',
  'never', 'always', 'still', 'already', 'now', 'then', 'here', 'there',
  'only', 'even', 'also', 'too', 'very', 'really', 'actually',
  'up', 'out', 'off', 'over', 'into', 'after', 'before',
  'vs', 'versus',
  // High-value action verbs
  'tried', 'built', 'made', 'spent', 'quit', 'survived', 'tested',
  'bought', 'replaced', 'reviewed', 'explained', 'reacts', 'reveals',
  'asked', 'created', 'designed', 'destroyed', 'discovered', 'exposed',
  'turned', 'went', 'learned', 'stopped', 'started',
  // Result/time indicators
  'happened', 'result', 'day', 'days', 'week', 'weeks', 'month', 'months', 'year', 'years',
  'hour', 'hours', 'minute', 'minutes',
]);

/**
 * Generate medium-level fingerprint: keep 2-3 key structural words + placeholders
 * More general than word-level fingerprints, more specific than archetypes
 * @param {string} title
 * @returns {string} - Medium fingerprint
 */
function mediumFingerprint(title) {
  // Clean title
  let clean = title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim();
  clean = clean.replace(/^[^a-zA-Z0-9]+/, '').replace(/[^a-zA-Z0-9)!?]+$/, '');
  
  const tokens = clean.split(/\s+/);
  const fp = [];
  let placeholderCount = 0;
  let structuralWordCount = 0;
  
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i];
    const lower = tok.toLowerCase().replace(/[^a-z']/g, '');
    
    // Replace amounts
    if (/^\$[\d,.]+[KkMmBb]?$/.test(tok) || (/^[\d,.]+[KkMmBb]?\+?$/.test(tok) && tok.length > 3)) {
      fp.push('[AMOUNT]');
      placeholderCount = 0;
      continue;
    }
    
    // Replace numbers
    if (/^\d+[\d,.]*%?$/.test(tok)) {
      fp.push('[NUMBER]');
      placeholderCount = 0;
      continue;
    }
    
    // Replace time durations
    if (/^\d+\s*(?:days?|weeks?|months?|years?|hours?|mins?|minutes?)$/i.test(tok)) {
      fp.push('[TIME]');
      placeholderCount = 0;
      continue;
    }
    if (/^\d+$/.test(tok) && i + 1 < tokens.length && 
        /^(?:days?|weeks?|months?|years?|hours?|mins?|minutes?)$/i.test(tokens[i+1])) {
      fp.push('[TIME]');
      placeholderCount = 0;
      i++; // skip next
      continue;
    }
    
    // Keep structural words - but limit to first 6 to avoid over-specificity
    if (STRUCTURAL_WORDS.has(lower) && structuralWordCount < 6) {
      fp.push(lower);
      structuralWordCount++;
      placeholderCount = 0;
      continue;
    }
    
    // Replace separators
    if (/^[—–\-:|]$/.test(tok) || tok === '|') {
      fp.push('—');
      placeholderCount = 0;
      continue;
    }
    
    // Everything else → [X] (collapse consecutive)
    if (placeholderCount === 0) {
      fp.push('[X]');
      placeholderCount = 1;
    } else {
      // Skip - already have consecutive placeholder
    }
  }
  
  // Trim leading/trailing placeholders
  while (fp.length > 0 && fp[0] === '[X]') fp.shift();
  while (fp.length > 0 && fp[fp.length - 1] === '[X]') fp.pop();
  
  return fp.join(' ');
}

// ═══════════════════════════════════════════════════════════════════════════════
// HIERARCHICAL CLUSTERING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Score a pattern based on performance metrics
 * Formula: (avg_multiplier * 0.6) + (unique_channels * 0.2 * 5) + (video_count * 0.2 * 2)
 * Bonus for cross-niche reach
 * @param {Array} videos - Video objects
 * @returns {number} - Score
 */
function scorePattern(videos) {
  const multipliers = videos.map(v => v.multiplier);
  const avgMultiplier = multipliers.reduce((s, m) => s + m, 0) / multipliers.length;
  const uniqueChannels = new Set(videos.map(v => v.channel_id)).size;
  const videoCount = videos.length;
  const uniqueNiches = new Set(videos.map(v => v.niche).filter(Boolean)).size;
  
  let score = (avgMultiplier * 0.6) + (uniqueChannels * 0.2 * 5) + (videoCount * 0.2 * 2);
  
  // Bonus for cross-niche patterns (3+ niches = gold)
  if (uniqueNiches >= 3) score *= 1.3;
  else if (uniqueNiches >= 2) score *= 1.1;
  
  return score;
}

/**
 * Cluster titles hierarchically: archetype → medium fingerprint → fine patterns
 * @param {Array<Object>} outliers - Outlier objects with { title, video_id, multiplier, channel_id, niche, ... }
 * @returns {Array<Object>} - Discovered patterns sorted by score
 */
function discoverPatterns(outliers) {
  console.log(`[patternDiscovery] Starting hierarchical clustering on ${outliers.length} outliers`);
  
  // Skip non-Latin or very short titles
  const validOutliers = outliers.filter(o => {
    const latinChars = (o.title.match(/[a-zA-Z]/g) || []).length;
    return latinChars / o.title.length >= 0.5 && o.title.length >= 5;
  });
  
  console.log(`[patternDiscovery] Filtered to ${validOutliers.length} valid titles`);
  
  // PHASE 1: Group by archetype
  const archetypeGroups = new Map();
  
  for (const outlier of validOutliers) {
    const { archetype } = detectArchetype(outlier.title);
    
    if (!archetypeGroups.has(archetype)) {
      archetypeGroups.set(archetype, []);
    }
    archetypeGroups.get(archetype).push(outlier);
  }
  
  console.log(`[patternDiscovery] Phase 1: ${archetypeGroups.size} archetypes discovered`);
  
  // PHASE 2: Within each archetype, cluster by medium fingerprint
  const patterns = [];
  
  for (const [archetype, videos] of archetypeGroups) {
    if (videos.length < 2) continue; // Need 2+ videos
    
    // Group by medium fingerprint
    const mediumGroups = new Map();
    
    for (const video of videos) {
      const fp = mediumFingerprint(video.title);
      if (!fp || fp.length < 3) continue;
      
      if (!mediumGroups.has(fp)) {
        mediumGroups.set(fp, []);
      }
      mediumGroups.get(fp).push(video);
    }
    
    // Score and filter each medium pattern
    for (const [fingerprint, vids] of mediumGroups) {
      if (vids.length < 2) continue; // Need 2+ videos
      
      const channels = new Set(vids.map(v => v.channel_id));
      const niches = new Set(vids.map(v => v.niche).filter(Boolean));
      
      // Require 2+ channels preferred (but allow single-channel if 5+ videos and high multiplier)
      if (channels.size === 1 && vids.length < 5) continue;
      
      const score = scorePattern(vids);
      const multipliers = vids.map(v => v.multiplier);
      const avgMultiplier = multipliers.reduce((s, m) => s + m, 0) / multipliers.length;
      
      patterns.push({
        archetype,
        fingerprint,
        video_count: vids.length,
        channel_count: channels.size,
        niche_count: niches.size,
        niches: Array.from(niches),
        avg_multiplier: Math.round(avgMultiplier * 100) / 100,
        score: Math.round(score * 100) / 100,
        videos: vids.map(v => ({
          title: v.title,
          video_id: v.video_id,
          channel_id: v.channel_id,
          channel_name: v.channel_name,
          multiplier: Math.round(v.multiplier * 10) / 10,
          niche: v.niche,
        })).sort((a, b) => b.multiplier - a.multiplier),
      });
    }
  }
  
  // Sort by score (cross-niche patterns rise to top)
  patterns.sort((a, b) => b.score - a.score);
  
  console.log(`[patternDiscovery] Phase 2: ${patterns.length} medium patterns discovered`);
  
  return patterns;
}

/**
 * Convert discovered patterns into regex-based formula patterns
 * @param {Array<Object>} patterns - Discovered patterns from discoverPatterns()
 * @returns {Array<Object>} - Array of { pattern: RegExp, template: string, archetype: string }
 */
function patternsToRegex(patterns) {
  const regexPatterns = [];
  
  for (const p of patterns) {
    // Convert fingerprint to regex
    // Replace placeholders with non-greedy capture groups
    let regexStr = p.fingerprint
      .replace(/\[AMOUNT\]/g, '\\$?[\\d,.]+[KkMmBb]?|[\\d,.]+[KkMmBb]?')
      .replace(/\[NUMBER\]/g, '\\d+')
      .replace(/\[TIME\]/g, '\\d+\\s*(?:days?|weeks?|months?|years?|hours?|minutes?)')
      .replace(/\[X\]/g, '.+?')
      .replace(/—/g, '[—–\\-:|]')
      .replace(/\s+/g, '\\s+');
    
    // Anchor to start (fingerprints start from beginning)
    regexStr = '^' + regexStr;
    
    // Create template from fingerprint (capitalize first word)
    const templateWords = p.fingerprint.split(/\s+/);
    if (templateWords.length > 0 && !templateWords[0].startsWith('[')) {
      templateWords[0] = templateWords[0].charAt(0).toUpperCase() + templateWords[0].slice(1);
    }
    const template = templateWords.join(' ');
    
    try {
      const pattern = new RegExp(regexStr, 'i');
      regexPatterns.push({
        pattern,
        template,
        archetype: p.archetype,
        score: p.score,
        video_count: p.video_count,
        channel_count: p.channel_count,
      });
    } catch (err) {
      console.warn(`[patternDiscovery] Failed to create regex for "${p.fingerprint}": ${err.message}`);
    }
  }
  
  return regexPatterns;
}

module.exports = {
  detectArchetype,
  mediumFingerprint,
  discoverPatterns,
  patternsToRegex,
  scorePattern,
};
