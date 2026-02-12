/**
 * Formula Detector - Three-Tier Pattern Detection System
 * 
 * Tier 1: Discovery-based patterns (hierarchical archetype clustering)
 * Tier 2: Per-channel similarity clustering for unmatched titles
 * Tier 3: Cross-channel formula merging
 * 
 * Quality bar: 2+ videos, at least one 3x+ outlier, 2+ structural elements
 */

const { discoverPatterns, matchPattern, generateTemplate, generateRegex } = require('./patternDiscovery');

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 1: DISCOVERY-BASED PATTERNS (Replaced static regex with dynamic discovery)
// ═══════════════════════════════════════════════════════════════════════════════

// OLD STATIC PATTERNS - Kept for reference (commented out)
const FORMULA_PATTERNS_OLD = [
  // === EXPERIMENT/CHALLENGE FORMULAS ===
  // "I Tried Living As A 1990's Man For A Week, Here's What Happened"
  { pattern: /^I Tried (.+) for (.+?)[\s,—–-]+(Here'?s? What Happened|and .+|Results)$/i, template: 'I Tried [X] for [Time Period], Here\'s What Happened' },
  { pattern: /^I Tried (.+) for (\d+\s*(?:Days?|Weeks?|Months?|Years?|Hours?))(.*)$/i, template: 'I Tried [X] for [Time Period]' },
  { pattern: /^We (.+) for (.+?)[\s,—–-]+(Here'?s? What Happened|and .+)$/i, template: 'We [Action] for [Time Period], Here\'s What Happened' },
  { pattern: /^I (.+) for (\d+\s*(?:Days?|Weeks?|Months?|Years?|Hours?))(.*)$/i, template: 'I [Action] for [Time Period]' },
  { pattern: /^I Quit (.+) for (.+)$/i, template: 'I Quit [X] for [Time Period]' },
  { pattern: /^(?:I Tested|Testing|We Tested) (.+) (?:for|to See|So You Don't Have To) (.*)$/i, template: 'I Tested [X] [Purpose]' },

  // === INTERVIEW/AUTHORITY FORMULAS ===
  // "Meet the Man Who Solved YouTube" / "Meet The Billionaire that Works a Normal Job"
  { pattern: /^Meet the (.+) Who (.+)$/i, template: 'Meet the [Person] Who [Achievement]' },
  { pattern: /^Meet The (.+) (?:that|who|behind) (.+)$/i, template: 'Meet the [Person] Who [Achievement]' },
  // "Asking A Billionaire How To Make $1,000,000" / "Asking Monaco Millionaires How To Make $1,000,000"
  { pattern: /^Asking (.+) How To (.+)$/i, template: 'Asking [Authority] How To [Achievement]' },
  { pattern: /^Asking (.+) (?:If|About|Why|What|Whether) (.+)$/i, template: 'Asking [Authority] [Question]' },
  { pattern: /^I Asked (.+) (?:About|How|Why|What|If|Whether) (.+)$/i, template: 'Asking [Authority] [Question]' },

  // === CELEBRITY/AUTHORITY CLAIM FORMULAS ===
  // "Warren Buffett says a REAL ESTATE STORM is COMING"
  // Only match when first part is 1-4 words (likely a name, not a sentence)
  // "Warren Buffett says a REAL ESTATE STORM is COMING" / "Russia Says U.S. Planning..."
  { pattern: /^(\S+(?:\s+\S+){0,3})\s+(?:says?|claims?|predicts?|warns?|believes?)\s+(.{10,})$/i, template: '[Celebrity] Says [Prediction]' },
  // "Eric Trump: 'Bitcoin Will Replace Gold'" — only match Name: "quoted claim" pattern
  // First part must be 1-3 words with NO numbers (to avoid "Top 10 Lessons:")
  { pattern: /^([a-zA-Z]+(?:\s+[a-zA-Z]+){0,2}):\s*["'\u201c\u201d\u2018\u2019](.{10,})["'\u201c\u201d\u2018\u2019](.*)$/i, template: '[Celebrity] Says [Prediction]' },

  // === TRANSFORMATION/ACHIEVEMENT FORMULAS ===  
  // "How I Turned $5,000 Into $2.6 Billion"
  { pattern: /^How I (?:Turned|Grew|Went from) (.+) (?:Into|to|into) (.+)$/i, template: 'How I Turned [X] Into [Y]' },
  { pattern: /^How I (.+) in (.+)$/i, template: 'How I [Achievement] in [Timeframe]' },
  { pattern: /^How I (?:Made|Earned|Lost|Gained|Built) (.+)$/i, template: 'How I [Achievement]' },
  // "I Was Homeless... Now I've got $250 Million"
  { pattern: /^I Was (.+?)[\s.…—–-]+Now (.+)$/i, template: 'I Was [Bad State]... Now [Achievement]' },

  // === TRUTH/REVELATION FORMULAS ===
  { pattern: /^The (?:Truth|Reality|Secret) About (.+)$/i, template: 'The Truth About [X]' },
  { pattern: /^What (.+) (?:Doesn't|Won't|Can't) (?:Tell|Show|Want) You (?:About )?(.*)$/i, template: 'What [Authority] Won\'t Tell You [About X]' },
  { pattern: /^The (?:Real|Actual) (?:Reason|Way) (.+)$/i, template: 'The Real Reason [Why X]' },
  { pattern: /^How (.+) (?:Actually|Really) (.+)$/i, template: 'How [Entity] Actually [Works]' },

  // === COMPARISON FORMULAS ===
  { pattern: /^(.+) vs\.?\s+(.+?)[\s:—–-]+(.+)$/i, template: '[X] vs [Y]: [Question/Result]' },
  { pattern: /^(.+) vs\.?\s+(.+)$/i, template: '[X] vs [Y]' },
  
  // === LIST/NUMBER FORMULAS (must have qualifier) ===
  { pattern: /^(\d+)\s+(.+?)\s+(That|Which|You|Every|To|For|About|Of)\s+(.+)$/i, template: '[Number] [Things] That [Outcome]' },
  { pattern: /^The\s+(\d+)\s+(.+?)\s+(?:of|for|to)\s+(.+)$/i, template: 'The [Number] [Rules/Secrets] of [Domain]' },
  
  // === QUESTION FORMULAS ===
  { pattern: /^What Happens (?:When|If) (.+)$/i, template: 'What Happens When [Scenario]' },
  { pattern: /^Why (.+) (?:Is|Are|Was|Were|Will|Won't|Can't|Doesn't|Don't|Isn't|Aren't) (.+)$/i, template: 'Why [Subject] [Controversial Claim]' },
  
  // === ACTION/ADVICE FORMULAS ===
  { pattern: /^Stop (.+) \(Do THIS Instead\)$/i, template: 'Stop [Action] (Do THIS Instead)' },
  { pattern: /^Stop (.+)[,—–-]\s*(?:Do|Try|Use) (.+) Instead$/i, template: 'Stop [Action], [Alternative] Instead' },
  { pattern: /^(?:Never|Don't|Stop) (.+)\s*[—–-]\s*(.+)$/i, template: 'Don\'t [Action] — [Reason/Alternative]' },
  
  // === SHOCKING/REACTIVE FORMULAS ===
  // Only match "[Person/Company] Just [X]" when first part is 1-4 words
  { pattern: /^(\S+(?:\s+\S+){0,3})\s+(?:Just|Finally)\s+(.{10,})$/i, template: '[Person/Company] Just [Shocking Action]' },
  
  // How-to (only if substantial - 15+ chars)
  { pattern: /^How to (.{15,})$/i, template: 'How to [Detailed Action]' },
  
  // === SPENDING/MONEY FORMULAS ===
  { pattern: /^I Spent (\$[\d,]+|[\d,]+) (?:on|to) (.+)$/i, template: 'I Spent [Amount] on [X]' },

  // ═══════════════════════════════════════════════════════════════════════════
  // STRUCTURAL PATTERNS — Broader categories for higher match rate
  // ═══════════════════════════════════════════════════════════════════════════

  // === TUTORIAL/EDUCATIONAL ===
  { pattern: /^(?:The\s+)?(?:Complete|Full|Ultimate|Definitive)\s+(?:Guide\s+to|.+\s+Tutorial)/i, template: 'Complete [Topic] Tutorial/Guide' },
  { pattern: /^(.+)\s+Tutorial\s+(?:for\s+)?Beginners?/i, template: '[Topic] Tutorial for Beginners' },
  { pattern: /^Learn\s+(.+)\s+in\s+(\d+\s*(?:Minutes?|Mins?|Hours?|Days?|Weeks?))/i, template: 'Learn [Topic] in [Timeframe]' },
  { pattern: /^(.+)\s+Crash\s+Course/i, template: '[Topic] Crash Course' },
  { pattern: /^(.+)\s+Explained\s+(?:Simply|in\s+\d+|—|:|\|)/i, template: '[Topic] Explained [Simply/Quickly]' },
  { pattern: /^(?:A\s+)?Beginner'?s?\s+Guide\s+to\s+(.+)/i, template: "Beginner's Guide to [Topic]" },
  { pattern: /^(.{8,})\s+Tutorial(?:\s*[:|—–-]|\s*$)/i, template: '[Topic] Tutorial' },
  { pattern: /^(?:The\s+)?(?:Complete|Full|Ultimate)\s+(.+)\s+Course/i, template: 'Complete [Topic] Course' },

  // === REVIEW/OPINION ===
  { pattern: /^(.+)\s+Review\s*[:|—–-]\s*(.+)/i, template: '[Product] Review — [Verdict]' },
  { pattern: /^The\s+(?:BEST|Best)\s+(.+)\s+(?:in|of|for)\s+(\d{4})/i, template: 'The BEST [Category] in [Year]' },
  { pattern: /^The\s+(?:WORST|Worst)\s+(.+)/i, template: 'The WORST [Category] [Statement]' },
  { pattern: /^(.+)\s*[—–-]\s*Worth\s+It\??/i, template: '[Product] — Worth It?' },
  { pattern: /^Is\s+(.+)\s+Worth\s+(?:It|the|buying|\$)/i, template: 'Is [Thing] Worth [Price/Hype]?' },
  { pattern: /^I\s+Bought\s+(?:the\s+)?(?:Most|Cheapest|Best|Worst|Biggest|Smallest)\s+(.+)/i, template: 'I Bought the [Superlative] [Product]' },
  { pattern: /^(.+)\s+(?:Review|Unboxing)\s*(?:\(|$|\!)/i, template: '[Product] Review' },

  // === BUILD/PROJECT ===
  { pattern: /^I\s+Built\s+(?:a\s+|an?\s+)?(.+)\s+(?:with|using|in|from)/i, template: 'I Built [Project] [with Tool/in Time]' },
  { pattern: /^Building\s+(?:a\s+|an?\s+)?(.+)\s+(?:from\s+Scratch|from\s+Zero)/i, template: 'Building [Project] from Scratch' },
  { pattern: /^I\s+Made\s+(?:a\s+|an?\s+)?(.{10,})/i, template: 'I Made [Thing]' },
  { pattern: /^(?:Making|Creating|Building)\s+(?:a\s+|an?\s+)?(.+)\s+(?:with|using)\s+(.+)/i, template: 'Making [Thing] with [Tool]' },
  { pattern: /^(?:How\s+to\s+)?(?:Build|Create|Make)\s+(?:a\s+|an?\s+|your\s+(?:own\s+)?)?(.+)\s+(?:with|using|in)\s+(.+)/i, template: 'Build [Project] with [Tool]' },

  // === REACTION/RESPONSE ===
  { pattern: /^(?:A\s+)?(.+)\s+Reacts?\s+(?:to|To)\s+(.+)/i, template: '[Professional] Reacts to [Thing]' },
  { pattern: /^Responding\s+to\s+(.+)/i, template: 'Responding to [Person/Topic]' },
  { pattern: /^(.+)\s+(?:Was|Is|Were)\s+(?:Wrong|Right)\s+About\s+(.+)/i, template: '[Person] Was [Wrong/Right] About [Topic]' },

  // === NEWS/UPDATE ===
  { pattern: /^(.{3,})\s+Just\s+(?:Changed|Happened|Broke|Dropped|Launched|Released|Announced)/i, template: '[Topic] Just [Changed/Happened]' },
  { pattern: /^(.{3,})\s+Just\s+(?:Announced|Released|Revealed|Dropped)\s+(.+)/i, template: '[Company] Just [Announced] [Thing]' },
  { pattern: /^The\s+(?:New|Next|Latest)\s+(.+)\s+is\s+(?:Here|Insane|Incredible|Amazing|Finally)/i, template: 'The New [Product] is [Here/Insane]' },
  { pattern: /^(.+)\s+is\s+(?:Dead|Over|Back|Dying|Doomed|Finished)/i, template: '[Topic] is [Dead/Over/Back]' },

  // === STORY/EXPERIENCE ===
  { pattern: /^I\s+(?:Went|Traveled|Moved|Flew)\s+to\s+(.+)/i, template: 'I Went to [Place/Event]' },
  { pattern: /^What\s+Happened\s+When\s+I\s+(.+)/i, template: 'What Happened When I [Action]' },
  { pattern: /^I\s+Quit\s+(.+)\s+(\d+\s*(?:Days?|Weeks?|Months?|Years?))\s+Ago/i, template: 'I Quit [Thing] [Duration] Ago' },
  { pattern: /^(?:A\s+)?Day\s+in\s+(?:the\s+)?Life\s+(?:of\s+)?(.+)/i, template: 'Day in the Life of [Person/Role]' },

  // === MONEY/CAREER ===
  { pattern: /^How\s+(?:to\s+)?(?:Make|Earn|Save)\s+(?:Money|Income|\$)\s+(?:with|from|using|online)/i, template: 'How to Make Money with [Method]' },
  { pattern: /^(?:\$[\d,.]+[KkMm]?|[\d,.]+[KkMm]?)\s+(?:\/\s*(?:Month|Day|Year|Week)|Passive\s+Income|Side\s+Hustle)/i, template: '[Amount] [Passive Income/Side Hustle]' },
  { pattern: /^My\s+(?:Income|Portfolio|Budget|Salary|Net\s+Worth)\s+(?:Breakdown|Report|Reveal|Update)/i, template: 'My [Income/Portfolio] Breakdown' },

  // === WARNING/URGENCY ===
  { pattern: /^Stop\s+(.{5,})(?:\s*[—–-]\s*|\s+\()/i, template: 'Stop [Doing Thing]' },
  { pattern: /^(?:Don'?t|Never)\s+(?:Buy|Use|Do|Start|Try)\s+(.+)\s+(?:Until|Before|Without|Unless)/i, template: "Don't [Buy/Use] [Thing] [Until/Before]" },
  { pattern: /^You'?re?\s+(.+)\s+Wrong/i, template: "You're [Doing Thing] Wrong" },
  { pattern: /^(\d+)\s+(?:Mistakes?|Errors?|Traps?|Pitfalls?)\s+(.+)\s+(?:Make|Do|Fall)/i, template: '[Number] Mistakes [Audience] Make' },
  { pattern: /^Why\s+You\s+(?:Should|Shouldn'?t|Must|Need\s+to)\s+(.+)/i, template: 'Why You [Should/Shouldn\'t] [Action]' },

  // === SECRET/REVEAL ===
  { pattern: /^The\s+Secret\s+to\s+(.+)/i, template: 'The Secret to [Achievement]' },
  { pattern: /^(\d+)\s+(?:Hidden|Secret)\s+(?:Features?|Tips?|Tricks?|Hacks?|Settings?)\s+(.+)/i, template: '[Number] Hidden [Features/Tips]' },
  { pattern: /^(.+)\s+(?:Doesn'?t|Don'?t)\s+Want\s+You\s+(?:to\s+)?Know/i, template: "[Authority] Doesn't Want You to Know" },

  // === LISTICLE (more specific) ===
  { pattern: /^(\d+)\s+(?:Things?|Items?|Products?)\s+Every\s+(.+)\s+(?:Needs?|Should|Must)/i, template: '[Number] Things Every [Person] Needs' },
  { pattern: /^(\d+)\s+(?:Things?)\s+I\s+Wish\s+I\s+(?:Knew|Had|Did)/i, template: '[Number] Things I Wish I Knew' },
  { pattern: /^(?:Top\s+)?(\d+)\s+(?:Best|Worst|Most|Biggest|Craziest)\s+(.+)\s+(?:of|in|for)\s+(\d{4})/i, template: '[Number] [Superlative] [Category] of [Year]' },
  { pattern: /^Top\s+(\d+)\s+(.{5,})/i, template: 'Top [Number] [Category]' },

  // === CHALLENGE/EXTREME ===
  { pattern: /^I\s+Survived\s+(.+)/i, template: 'I Survived [Duration/Challenge]' },
  { pattern: /^Living\s+(?:on|with)\s+(.+)\s+for\s+(.+)/i, template: 'Living on [Constraint] for [Duration]' },
  { pattern: /^Can\s+(?:You|I|We|a)\s+(.+)\s+(?:with|using|in|on)\s+(.+)\??/i, template: 'Can You [Achievement] with [Limitation]?' },

  // === GAME DEV TUTORIAL (specific before general) ===
  { pattern: /\b(?:game|gameplay)\b.*\b(?:tutorial|course)\b|\b(?:tutorial|course)\b.*\b(?:game|gameplay)\b/i, template: 'Game Dev Tutorial' },

  // === FULL COURSE / COMPLETE COURSE ===
  { pattern: /(?:Full|Complete)\s+Course/i, template: '[Topic] Full Course' },
  
  // === FREE/BEST TOOL/APP ===
  { pattern: /^(?:The\s+)?(?:Best|Free|Top)\s+(?:Free\s+)?(?:AI|App|Tool|Software|Website|Extension|Resource)/i, template: 'Best/Free [Tool/App] for [Purpose]' },
  
  // === EXPLAINED/DEMYSTIFIED ===
  { pattern: /(?:Explained|Demystified|Simplified|Made\s+(?:Simple|Easy))(?:\s*[!.?])*$/i, template: '[Complex Topic] Explained' },
  
  // === MOTIVATION/MINDSET ===
  { pattern: /\b(?:Motivation|Motivational|Mindset|Discipline|Success)\b.*\b(?:Speech|Compilation|Video|\|)\b/i, template: '[Topic] Motivation/Mindset' },
  
  // === THE EASIEST/SIMPLEST/FASTEST WAY ===
  { pattern: /^The\s+(?:EASIEST|Easiest|Simplest|Fastest|Quickest|Best)\s+(?:Way|Method|Strategy|Approach)\s+(?:to|for)\s+(.+)/i, template: 'The Easiest Way to [Achievement]' },
  
  // === WHAT WAS/IS [THING] LIKE ===
  { pattern: /^What\s+(?:Was|Is|Are|Were)\s+(.+)\s+(?:Like|Really\s+Like)/i, template: 'What Was [Thing] Like?' },
  
  // === [PERSON] INTERVIEW / SHARES / REVEALS ===
  { pattern: /^(.+)\s+(?:Shares?|Reveals?|Explains?)\s+(?:Everything|All|His|Her|Their)\s+(.+)/i, template: '[Expert] Shares [Knowledge/Secrets]' },
  
  // === HOW TO GET / HOW TO GO FROM ===
  { pattern: /^How\s+to\s+(?:Get|Go)\s+(?:From|from)\s+(.+)\s+(?:to|To)\s+(.+)/i, template: 'How to Get From [Start] to [Goal]' },
  
  // === [YEAR] CHANGES / WHAT YOU MUST KNOW ===
  { pattern: /(?:\d{4})\s*:?\s*(?:What\s+You\s+(?:MUST|Need\s+to|Should)\s+Know|Changes|Updates|Guide)/i, template: '[Year] Changes: What You Must Know' },
  
  // === UNBOXING ===
  { pattern: /\bUnboxing\b/i, template: '[Product] Unboxing' },
  
  // === [X] FOR BEGINNERS / BEGINNERS GUIDE ===
  { pattern: /^(.{5,})\s+(?:for|For)\s+Beginners?(?:\s|$|!|\?|:)/i, template: '[Topic] for Beginners' },
];

// Global cache for discovered patterns (initialized on first run)
let DISCOVERED_PATTERNS_CACHE = null;

/**
 * Match a title against Tier 1 discovered patterns
 * @param {string} title
 * @param {Array} outliers - All outliers (used to discover patterns on first call)
 * @returns {string|null} - Matched template or null
 */
function matchTier1Pattern(title, outliers = null) {
  // Initialize patterns on first call
  if (!DISCOVERED_PATTERNS_CACHE && outliers) {
    console.log('[formulaDetector] Discovering patterns from outliers...');
    DISCOVERED_PATTERNS_CACHE = discoverPatterns(outliers);
    console.log(`[formulaDetector] Cached ${DISCOVERED_PATTERNS_CACHE.length} discovered patterns`);
  }
  
  if (!DISCOVERED_PATTERNS_CACHE) {
    // Fallback: no patterns available
    return null;
  }
  
  // Match title against discovered patterns
  const match = matchPattern(title, DISCOVERED_PATTERNS_CACHE);
  if (match) {
    return generateTemplate(match);
  }
  
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIER 2: SIMILARITY CLUSTERING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Normalize a title for similarity comparison
 * - Lowercase
 * - Replace proper nouns (capitalized non-sentence-start words) with [NOUN]
 * - Replace numbers with [NUMBER]
 * - Replace time periods with [TIME]
 * - Keep structural words
 */
function normalizeTitle(title) {
  let normalized = title.toLowerCase();
  
  // Replace time periods first (e.g., "30 days", "2 weeks")
  normalized = normalized.replace(/\d+\s*(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?)/gi, '[TIME]');
  
  // Replace currency amounts ($100, 10k, $5M)
  normalized = normalized.replace(/\$?[\d,.]+[kmb]?/gi, '[NUMBER]');
  
  // Replace standalone numbers
  normalized = normalized.replace(/\b\d+\b/g, '[NUMBER]');
  
  // Replace proper nouns (capitalized words that aren't sentence start)
  // Split into words, check capitalization
  const words = title.split(/\s+/);
  const normalizedWords = words.map((word, idx) => {
    // Skip first word (sentence start)
    if (idx === 0) return word.toLowerCase();
    
    // If word starts with capital and isn't a structural word, replace with [NOUN]
    if (/^[A-Z]/.test(word)) {
      const lower = word.toLowerCase();
      const structuralWords = new Set([
        'i', 'the', 'a', 'for', 'with', 'how', 'why', 'what', 'who', 'this', 'that'
      ]);
      if (!structuralWords.has(lower)) {
        return '[NOUN]';
      }
    }
    return word.toLowerCase();
  });
  
  normalized = normalizedWords.join(' ');
  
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
 * @returns {string} - Template string
 */
function extractTemplate(titles) {
  if (titles.length === 0) return '';
  if (titles.length === 1) return titles[0].original;
  
  // Split all normalized titles into words
  const allWords = titles.map(t => t.normalized.split(/\s+/));
  
  // Find max length
  const maxLen = Math.max(...allWords.map(w => w.length));
  
  // Build template word by word
  const template = [];
  let consecutivePlaceholders = 0;
  
  for (let i = 0; i < maxLen; i++) {
    // Get word at position i from all titles
    const wordsAtPos = allWords.map(words => words[i]).filter(w => w !== undefined);
    
    if (wordsAtPos.length === 0) break;
    
    // Count occurrences of each word at this position
    const wordCounts = new Map();
    for (const word of wordsAtPos) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
    
    // If >80% of titles have the same word at this position, it's structural
    const mostCommonWord = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    const threshold = wordsAtPos.length * 0.8;
    
    if (mostCommonWord[1] >= threshold) {
      // This word appears in most titles - keep it
      template.push(mostCommonWord[0]);
      consecutivePlaceholders = 0;
    } else {
      // Variable word - use placeholder
      // But collapse consecutive placeholders into one
      if (consecutivePlaceholders === 0) {
        template.push('[X]');
        consecutivePlaceholders = 1;
      } else {
        // Skip - already have a placeholder
        consecutivePlaceholders++;
      }
    }
  }
  
  // Convert back to title case for structural words
  const formatted = template
    .map((word, idx) => {
      if (word === '[x]') return '[X]';
      if (word === '[noun]') return '[Person/Thing]';
      if (word === '[number]') return '[Number]';
      if (word === '[time]') return '[Time Period]';
      if (idx === 0 && word !== '[X]') {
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
      
      merged.push({
        template: normalizedTemplate,
        videos: allVideos,
        channels: allChannels,
        niches: allNiches,
        merged_from: group.length
      });
    } else {
      merged.push({
        template: base.template,
        videos: base.videos,
        channels: base.channels,
        niches: base.niches,
        merged_from: 1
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
 * Run full formula detection pipeline
 * @param {Array<Object>} outliers - Array of outlier objects from DB
 * @param {Map<string, Object>} channelData - Optional map of channel_id -> { subscriber_count, ... }
 * @returns {Array<Object>} - Final formula catalog
 */
function detectFormulas(outliers, channelData = null) {
  console.log(`[formula-detector] Starting detection on ${outliers.length} outliers`);
  
  // Track matched and unmatched
  const tier1Matched = new Map(); // template -> videos
  const unmatchedByChannel = new Map(); // channel_id -> videos
  
  // TIER 1: Discovery-based pattern matching
  // First call will discover patterns from all outliers
  let firstCall = true;
  for (const video of outliers) {
    const matched = matchTier1Pattern(video.title, firstCall ? outliers : null);
    firstCall = false; // Only pass outliers on first call
    
    if (matched) {
      if (!tier1Matched.has(matched)) {
        tier1Matched.set(matched, {
          template: matched,
          videos: [],
          channels: new Set(),
          niches: new Set()
        });
      }
      const formula = tier1Matched.get(matched);
      formula.videos.push(video);
      formula.channels.add(video.channel_id);
      formula.niches.add(video.niche || 'Unknown');
    } else {
      // Unmatched - add to per-channel bucket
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
  const filtered = merged.filter(formula => {
    // Must have 2+ videos
    if (formula.videos.length < 2) return false;
    
    // Must have at least one 3x+ outlier
    const has3x = formula.videos.some(v => v.multiplier >= 3);
    if (!has3x) return false;
    
    // Must have 2+ structural elements, OR 1 structural element with 3+ videos
    const structuralWords = getStructuralWords(formula.template);
    if (structuralWords.length < 1) return false;
    if (structuralWords.length < 2 && formula.videos.length < 3) return false;
    
    // Reject if template is >50% placeholders (too vague)
    // Exception: short templates (3-4 words) with a strong structural verb are OK at higher ratios
    const allWords = formula.template.split(/\s+/);
    const placeholderCount = allWords.filter(w => w.startsWith('[')).length;
    const placeholderRatio = placeholderCount / allWords.length;
    const maxRatio = allWords.length <= 4 ? 0.75 : 0.5;
    if (placeholderRatio > maxRatio) return false;
    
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
    
    return {
      formula_template: formula.template,
      channel_count: formula.channels.size,
      video_count: formula.videos.length,
      avg_multiplier: Math.round(avgMultiplier * 100) / 100,
      avg_punch_score: avgPunchScore != null ? Math.round(avgPunchScore * 100) / 100 : null,
      niches: Array.from(formula.niches),
      example_titles: examples,
      confidence_score: confidence.score,
      confidence_label: confidence.label,
      size_breakdown: sizeBreakdown
    };
  });
  
  // Sort by cross-niche appeal (channel count), then multiplier
  formulas.sort((a, b) => {
    if (b.channel_count !== a.channel_count) {
      return b.channel_count - a.channel_count;
    }
    return b.avg_multiplier - a.avg_multiplier;
  });
  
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

/**
 * Get the cached discovered patterns (for reporting/debugging)
 */
function getDiscoveredPatterns() {
  return DISCOVERED_PATTERNS_CACHE;
}

module.exports = {
  detectFormulas,
  matchTier1Pattern,
  normalizeTitle,
  clusterSimilarTitles,
  mergeCrossChannel,
  calculateConfidenceScore,
  getChannelSizeTier,
  saveFormulaSnapshot,
  getDiscoveredPatterns,
  FORMULA_PATTERNS: FORMULA_PATTERNS_OLD // Keep old patterns for reference
};
