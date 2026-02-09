/**
 * Detects viral title patterns in YouTube video titles
 * Focused on cross-niche structures that consistently produce outliers
 */

const EMOTIONAL_POWER_WORDS = [
  'secret', 'banned', 'shocking', 'finally', 'nobody', 'impossible',
  'changed my life', 'insane', 'crazy', 'terrifying', 'unbelievable',
  'never', 'always', 'worst', 'dangerous', 'illegal', 'hidden',
  'exposed', 'ruined', 'destroyed', 'life-changing', 'mind-blowing',
  'controversial', 'forbidden', 'legendary', 'ultimate'
]

const POWER_WORD_REGEX = new RegExp(
  '\\b(' + EMOTIONAL_POWER_WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i'
)

const PATTERN_DEFINITIONS = {
  curiosityGap: {
    name: 'Curiosity Gap',
    icon: '🧲',
    description: 'Withholds key info to create an open loop',
    test: (title) => {
      const lower = title.toLowerCase()
      return (
        /\b(i tried|i tested|i did|i went|i spent|i used)\b.*\b(and|but)\b/i.test(title) ||
        /\bwhat happens (when|if)\b/i.test(title) ||
        /\bthe truth about\b/i.test(title) ||
        /\bhere'?s (what|why|how)\b/i.test(title) ||
        /\bthis is (why|what|how)\b/i.test(title) ||
        /\bno one (tells|knows|talks|warned)\b/i.test(title) ||
        /\bnobody (tells|knows|talks|warned)\b/i.test(title) ||
        /\byou won'?t believe\b/i.test(title) ||
        /\.\.\.\s*$/i.test(title.trim()) ||
        /—\s*$/i.test(title.trim()) ||
        /\bwhat (happened|i found|i learned|i discovered)\b/i.test(title)
      )
    }
  },
  authorityShock: {
    name: 'Authority + Shock',
    icon: '🎓',
    description: 'Credibility marker paired with unexpected outcome',
    test: (title) => {
      return (
        /\b(professor|doctor|dr\.|scientist|engineer|expert|ceo|founder|billionaire|olympian|champion|master|pro|professional)\b.*\b(explains|reveals|exposes|shows|warns|admits|confesses|reacts|breaks down)\b/i.test(title) ||
        /\b(explains|reveals|exposes|shows|warns|admits)\b.*\b(professor|doctor|dr\.|scientist|engineer|expert|ceo|founder)\b/i.test(title) ||
        /\b(harvard|mit|stanford|nasa|fbi|cia|military|navy seal|special forces)\b.*\b(explains|reveals|shows|warns|trained|taught)\b/i.test(title) ||
        /\b\d+\s*years?\s*(of experience|expert|veteran|professional)\b/i.test(title)
      )
    }
  },
  numberSuperlative: {
    name: 'Number + Superlative',
    icon: '🔥',
    description: 'Numbered list amplified with extreme language',
    test: (title) => {
      return (
        /\b\d+\s+(insane|incredible|shocking|mind[- ]?blowing|unbelievable|crazy|brutal|genius|deadly|essential|critical|must[- ]know)\b/i.test(title) ||
        /\b(the\s+)?#?\s*\d+\s+(biggest|worst|best|most|top|craziest|deadliest)\b/i.test(title) ||
        /\b(the\s+)?#1\s+/i.test(title) ||
        /\btop\s+\d+\b/i.test(title) ||
        /\b\d+\s+(ways|things|reasons|secrets|mistakes|rules|hacks|tricks)\s+.*(never|nobody|don'?t|won'?t|can'?t|shouldn'?t)/i.test(title)
      )
    }
  },
  beforeAfter: {
    name: 'Before/After Transformation',
    icon: '🔄',
    description: 'Shows a dramatic change over a time period',
    test: (title) => {
      return (
        /\bfrom\s+.+\s+to\s+.+\s+in\s+\d+/i.test(title) ||
        /\b(before|after)\s+(and|&|vs\.?)\s+(after|before)\b/i.test(title) ||
        /\b\d+\s+(day|week|month|year)s?\s+(transformation|results|progress|journey|challenge)\b/i.test(title) ||
        /\b(transformed|transformation|glow[- ]?up|makeover)\b/i.test(title) ||
        /\bfor\s+\d+\s+(days?|weeks?|months?|years?)\b.*\b(results|happened|changed|transformed)\b/i.test(title) ||
        /\bi\s+(tried|did|ate|trained|worked|studied|practiced)\b.*\bfor\s+\d+\s+(days?|weeks?|months?|years?)\b/i.test(title)
      )
    }
  },
  emotionalTrigger: {
    name: 'Emotional Trigger Words',
    icon: '💥',
    description: 'Uses proven power words that drive clicks',
    test: (title) => POWER_WORD_REGEX.test(title),
    getMatches: (title) => {
      const matches = []
      for (const word of EMOTIONAL_POWER_WORDS) {
        const regex = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i')
        if (regex.test(title)) matches.push(word)
      }
      return matches
    }
  },
  bracketHook: {
    name: 'Bracket/Parenthetical Hook',
    icon: '🪝',
    description: 'Parenthetical adds credibility or intrigue',
    test: (title) => {
      // Must have brackets/parens with actual content inside
      return /\([^)]{2,}\)/.test(title) || /\[[^\]]{2,}\]/.test(title)
    }
  },

  // ---- Keep useful legacy patterns below ----
  question: {
    name: 'Question Format',
    icon: '❓',
    description: 'Opens a loop the viewer wants closed',
    test: (title) => {
      if (title.trim().endsWith('?')) return true
      return /^(why|what|how|should|can|is|do|does|will|are|who|when|where)\s/i.test(title)
    }
  },
  howTo: {
    name: 'How-To / Tutorial',
    icon: '📝',
    description: 'Direct instructional promise',
    test: (title) => /^(how to|how i)\s/i.test(title)
  },
  personal: {
    name: 'Personal Story',
    icon: '👤',
    description: 'First-person narrative creates relatability',
    test: (title) => /^i\s+(tried|tested|quit|spent|built|made|created|used|bought|switched|started|went|did|found|discovered|asked|gave|lived|survived|ate|trained)/i.test(title)
  },
  comparison: {
    name: 'Versus / Comparison',
    icon: '⚖️',
    description: 'Sets up a direct conflict or debate',
    test: (title) => {
      const lower = title.toLowerCase()
      return lower.includes(' vs ') || lower.includes(' vs. ') ||
             lower.includes(' versus ') || lower.includes('better than')
    }
  },
}

/**
 * Detects which patterns match a given title
 * @param {string} title - The video title to analyze
 * @returns {string[]} Array of pattern keys that match
 */
export function detectTitlePatterns(title) {
  const matches = []
  for (const [key, pattern] of Object.entries(PATTERN_DEFINITIONS)) {
    if (pattern.test(title)) {
      matches.push(key)
    }
  }
  return matches
}

/**
 * Analyzes an array of outliers and detects cross-channel patterns
 * @param {Array} outliers - Array of outlier objects with { title, multiplier, ... }
 * @returns {Array} Patterns sorted by average multiplier descending
 */
export function detectPatterns(outliers) {
  const patternMap = {}

  for (const key of Object.keys(PATTERN_DEFINITIONS)) {
    patternMap[key] = []
  }

  for (const outlier of outliers) {
    const patterns = detectTitlePatterns(outlier.title)
    for (const patternKey of patterns) {
      patternMap[patternKey].push(outlier)
    }
  }

  const results = []
  for (const [key, matched] of Object.entries(patternMap)) {
    if (matched.length >= 2) {
      const pattern = PATTERN_DEFINITIONS[key]
      const avgMultiplier = matched.reduce((sum, o) => sum + o.multiplier, 0) / matched.length

      // Trend detection: compare recent 6 months vs older 6 months
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      const twelveMonthsAgo = new Date()
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

      const recent = matched.filter(o => new Date(o.publishedAt) >= sixMonthsAgo)
      const older = matched.filter(o => {
        const d = new Date(o.publishedAt)
        return d >= twelveMonthsAgo && d < sixMonthsAgo
      })

      let trend = null // 'rising', 'declining', or null
      if (recent.length >= 2 && older.length >= 2) {
        const recentAvg = recent.reduce((s, o) => s + o.multiplier, 0) / recent.length
        const olderAvg = older.reduce((s, o) => s + o.multiplier, 0) / older.length
        if (olderAvg > 0) {
          const ratio = recentAvg / olderAvg
          if (ratio < 0.6) trend = 'declining'
          else if (ratio > 1.4) trend = 'rising'
        }
      }

      results.push({
        key,
        name: pattern.name,
        icon: pattern.icon,
        description: pattern.description,
        count: matched.length,
        outliers: matched,
        avgMultiplier,
        trend,
      })
    }
  }

  // Sort by average multiplier descending
  results.sort((a, b) => b.avgMultiplier - a.avgMultiplier)

  return results
}

/**
 * Groups outliers by channel and detects patterns per channel
 * @param {Array} outliers - Array of outlier objects with channelId and channelName
 * @returns {Array} Array of channel pattern analysis objects
 */
export function detectChannelPatterns(outliers) {
  const channelGroups = {}

  for (const outlier of outliers) {
    const channelId = outlier.channelId
    if (!channelGroups[channelId]) {
      channelGroups[channelId] = {
        channelId,
        channelName: outlier.channelName,
        outliers: []
      }
    }
    channelGroups[channelId].outliers.push(outlier)
  }

  const results = []

  for (const [channelId, group] of Object.entries(channelGroups)) {
    if (group.outliers.length >= 2) {
      const patterns = detectPatterns(group.outliers)

      if (patterns.length > 0) {
        results.push({
          channelId: group.channelId,
          channelName: group.channelName,
          outlierCount: group.outliers.length,
          patterns
        })
      }
    }
  }

  results.sort((a, b) => b.outlierCount - a.outlierCount)

  return results
}

export { PATTERN_DEFINITIONS, EMOTIONAL_POWER_WORDS }
