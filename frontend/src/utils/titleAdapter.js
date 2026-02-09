import { getKeywordsForNiche } from '../data/nicheKeywords'

/**
 * Structural slot types we extract from titles
 */
const SLOT_PATTERNS = [
  // Time periods: "30 days", "1 year", "24 hours"
  { regex: /\b(\d+)\s+(days?|weeks?|months?|years?|hours?)\b/gi, slot: 'TIME_PERIOD', label: 'Time Period', example: '30 Days' },
  // Money amounts: "$500", "$1M"
  { regex: /\$[\d,.]+[MBKmk]?\b/g, slot: 'AMOUNT', label: 'Amount', example: '$500' },
  // List numbers at start: "5 Ways", "10 Things"
  { regex: /^(\d+)\s+/i, slot: 'NUMBER', label: 'Number', example: '7' },
  // Standalone large numbers: "1000", "100"
  { regex: /\b(\d{3,})\b/g, slot: 'NUMBER', label: 'Number', example: '100' },
]

/**
 * Common structural patterns and their slot decomposition.
 * Checked in order — first match wins.
 */
const STRUCTURE_TEMPLATES = [
  {
    test: /^i\s+(tried|tested|ate|used|wore|drove|lived|survived|bought|drank)\s+(.+?)\s+for\s+(\d+\s+\w+)/i,
    slots: [
      { key: 'ACTION', label: 'Action', extract: 1 },
      { key: 'SPECIFIC_THING', label: 'Specific Thing', extract: 2 },
      { key: 'TIME_PERIOD', label: 'Time Period', extract: 3 },
    ],
    buildStructure: (m) => `I [ACTION] [SPECIFIC THING] for [TIME PERIOD]`,
    buildPreview: (vals, m, tail) => `I ${vals.ACTION || m[1]} ${vals.SPECIFIC_THING || m[2]} for ${vals.TIME_PERIOD || m[3]}${tail}`,
  },
  {
    test: /^i\s+(tried|tested|ate|used|wore|bought|quit|switched\s+to)\s+(.+?)(\s+[-—]|\s+and\b|\s+\.\.\.|$)/i,
    slots: [
      { key: 'ACTION', label: 'Action', extract: 1 },
      { key: 'SPECIFIC_THING', label: 'Specific Thing', extract: 2 },
    ],
    buildStructure: (m) => `I [ACTION] [SPECIFIC THING]`,
    buildPreview: (vals, m, tail) => `I ${vals.ACTION || m[1]} ${vals.SPECIFIC_THING || m[2]}${tail}`,
  },
  {
    test: /^(\d+)\s+(insane|incredible|shocking|mind[- ]?blowing|crazy|genius|essential|best|worst|biggest)\s+(.+)/i,
    slots: [
      { key: 'NUMBER', label: 'Number', extract: 1 },
      { key: 'SUPERLATIVE', label: 'Superlative', extract: 2 },
      { key: 'TOPIC', label: 'Topic', extract: 3 },
    ],
    buildStructure: () => `[NUMBER] [SUPERLATIVE] [TOPIC]`,
    buildPreview: (vals, m) => `${vals.NUMBER || m[1]} ${vals.SUPERLATIVE || m[2]} ${vals.TOPIC || m[3]}`,
  },
  {
    test: /^(\d+)\s+(ways?|things?|reasons?|secrets?|mistakes?|rules?|hacks?|tips?|steps?|signs?)\s+(.+)/i,
    slots: [
      { key: 'NUMBER', label: 'Number', extract: 1 },
      { key: 'LIST_TYPE', label: 'List Type', extract: 2 },
      { key: 'TOPIC', label: 'Topic', extract: 3 },
    ],
    buildStructure: () => `[NUMBER] [LIST TYPE] [TOPIC]`,
    buildPreview: (vals, m) => `${vals.NUMBER || m[1]} ${vals.LIST_TYPE || m[2]} ${vals.TOPIC || m[3]}`,
  },
  {
    test: /^(how to|how i)\s+(.+)/i,
    slots: [
      { key: 'OPENER', label: 'Opener', extract: 1 },
      { key: 'TOPIC', label: 'Topic', extract: 2 },
    ],
    buildStructure: () => `[OPENER] [TOPIC]`,
    buildPreview: (vals, m) => `${vals.OPENER || m[1]} ${vals.TOPIC || m[2]}`,
  },
  {
    test: /^(why|what|how|should)\s+(.+)/i,
    slots: [
      { key: 'QUESTION_WORD', label: 'Question Word', extract: 1 },
      { key: 'TOPIC', label: 'Topic', extract: 2 },
    ],
    buildStructure: () => `[QUESTION WORD] [TOPIC]`,
    buildPreview: (vals, m) => `${vals.QUESTION_WORD || m[1]} ${vals.TOPIC || m[2]}`,
  },
  {
    test: /^(.+?)\s+vs\.?\s+(.+)/i,
    slots: [
      { key: 'THING_A', label: 'Thing A', extract: 1 },
      { key: 'THING_B', label: 'Thing B', extract: 2 },
    ],
    buildStructure: () => `[THING A] vs [THING B]`,
    buildPreview: (vals, m) => `${vals.THING_A || m[1]} vs ${vals.THING_B || m[2]}`,
  },
  {
    test: /^from\s+(.+?)\s+to\s+(.+?)\s+in\s+(.+)/i,
    slots: [
      { key: 'START_STATE', label: 'Start State', extract: 1 },
      { key: 'END_STATE', label: 'End State', extract: 2 },
      { key: 'TIME_PERIOD', label: 'Time Period', extract: 3 },
    ],
    buildStructure: () => `From [START STATE] to [END STATE] in [TIME PERIOD]`,
    buildPreview: (vals, m) => `From ${vals.START_STATE || m[1]} to ${vals.END_STATE || m[2]} in ${vals.TIME_PERIOD || m[3]}`,
  },
]

/**
 * Parse a title into a structured template with fillable slots.
 * Returns { structure, slots, tail, matched, buildPreview }
 */
export function parseTitle(title) {
  for (const tmpl of STRUCTURE_TEMPLATES) {
    const m = title.match(tmpl.test)
    if (m) {
      // Get the tail (everything after the match)
      const tail = title.slice(m[0].length)
      const slots = tmpl.slots.map(s => ({
        key: s.key,
        label: s.label,
        original: m[s.extract] || '',
      }))
      return {
        matched: true,
        structure: tmpl.buildStructure(m) + (tail ? tail.replace(/^(\s*[-—]\s*)/, ' — ') : ''),
        slots,
        tail,
        buildPreview: (vals) => tmpl.buildPreview(vals, m, tail),
      }
    }
  }

  // Fallback: generic slot extraction
  return {
    matched: false,
    structure: title,
    slots: [{ key: 'FULL_TITLE', label: 'Your Version', original: title }],
    tail: '',
    buildPreview: (vals) => vals.FULL_TITLE || title,
  }
}

/**
 * Generate 3 auto-suggestions for a parsed title, adapted to a niche.
 */
export function generateSuggestions(parsed, niche) {
  const keywords = getKeywordsForNiche(niche)
  if (keywords.length === 0 || !parsed.matched) return []

  // Pick 3 random distinct keywords
  const shuffled = [...keywords].sort(() => Math.random() - 0.5)
  const picks = shuffled.slice(0, Math.min(3, shuffled.length))

  return picks.map(keyword => {
    const vals = {}
    for (const slot of parsed.slots) {
      if (slot.key === 'SPECIFIC_THING' || slot.key === 'TOPIC') {
        vals[slot.key] = keyword
      } else if (slot.key === 'THING_A') {
        vals[slot.key] = keyword
      } else if (slot.key === 'THING_B') {
        // Pick a different keyword for B
        const other = shuffled.find(k => k !== keyword) || keyword
        vals[slot.key] = other
      } else {
        vals[slot.key] = slot.original
      }
    }
    return {
      title: parsed.buildPreview(vals),
      keyword,
    }
  })
}
