/**
 * Title structure fingerprinting — reduces titles to abstract skeletons
 * for grouping by structural similarity.
 */

import { EMOTIONAL_POWER_WORDS } from './patternDetector'

const HOOK_REGEX = new RegExp(
  '\\b(' + EMOTIONAL_POWER_WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b',
  'gi'
)

const KEEP_WORDS = new Set([
  'i', 'you', 'we', 'he', 'she', 'they', 'my', 'your', 'the', 'a', 'an',
  'for', 'and', 'to', 'how', 'why', 'what', 'when', 'where', 'who', 'which',
  'is', 'are', 'was', 'were', 'do', 'does', 'did', 'will', 'would', 'should',
  'can', 'could', 'have', 'has', 'had', 'not', 'no', 'but', 'or', 'if',
  'so', 'just', 'than', 'then', 'from', 'with', 'about', 'in', 'on', 'at',
  'by', 'as', 'of', 'vs', 'versus',
  // Structural verbs worth keeping
  'tried', 'tested', 'quit', 'built', 'made', 'used', 'bought', 'spent',
])

/**
 * Generate an abstract fingerprint from a title.
 * Replaces specific content with slots while keeping structure intact.
 */
export function fingerprint(title) {
  let fp = title

  // Replace money amounts → [MONEY]
  fp = fp.replace(/\$[\d,.]+[MBKmk]?/g, '[MONEY]')

  // Replace duration phrases → [DURATION]
  fp = fp.replace(/\b\d+\s*(days?|weeks?|months?|years?|hours?|minutes?)\b/gi, '[DURATION]')

  // Replace remaining numbers → [NUMBER]
  fp = fp.replace(/\b\d+\b/g, '[NUMBER]')

  // Replace emotional/power words → [HOOK]
  fp = fp.replace(HOOK_REGEX, '[HOOK]')

  // Replace proper nouns and topic words → [TOPIC] or [NAME]
  const words = fp.split(/(\s+|[—\-–:,.|!?]+)/)
  const result = []
  let lastWasSlot = false

  for (const token of words) {
    // Keep whitespace and punctuation
    if (/^[\s—\-–:,.|!?]+$/.test(token)) {
      result.push(token)
      lastWasSlot = false
      continue
    }

    // Already a slot
    if (/^\[/.test(token)) {
      if (!lastWasSlot || token !== result[result.length - 1]) {
        result.push(token)
      }
      lastWasSlot = true
      continue
    }

    const clean = token.replace(/[^a-zA-Z']/g, '').toLowerCase()

    // Keep function/structural words
    if (KEEP_WORDS.has(clean) || clean.length <= 2) {
      result.push(token.toLowerCase())
      lastWasSlot = false
      continue
    }

    // Capitalized words → [NAME] (likely proper noun)
    if (/^[A-Z]/.test(token) && token.length > 2) {
      if (!lastWasSlot) {
        result.push('[TOPIC]')
        lastWasSlot = true
      }
      continue
    }

    // Other content words → [TOPIC]
    if (clean.length > 3 && !KEEP_WORDS.has(clean)) {
      if (!lastWasSlot) {
        result.push('[TOPIC]')
        lastWasSlot = true
      }
      continue
    }

    result.push(token.toLowerCase())
    lastWasSlot = false
  }

  // Clean up: collapse adjacent identical slots
  let cleaned = result.join('')
  cleaned = cleaned.replace(/(\[TOPIC\]\s*)+/g, '[TOPIC] ')
  cleaned = cleaned.replace(/(\[HOOK\]\s*)+/g, '[HOOK] ')
  cleaned = cleaned.replace(/\s{2,}/g, ' ')

  return cleaned.trim()
}

/**
 * Group outliers by structural fingerprint.
 * Returns blueprints sorted by avg multiplier.
 */
export function groupByFingerprint(outliers, minGroupSize = 2) {
  if (!outliers || outliers.length < minGroupSize) return []

  const groups = {}
  for (const o of outliers) {
    const fp = fingerprint(o.title)
    if (!groups[fp]) groups[fp] = { fingerprint: fp, outliers: [] }
    groups[fp].outliers.push(o)
  }

  const results = Object.values(groups)
    .filter(g => g.outliers.length >= minGroupSize)
    .map(g => ({
      fingerprint: g.fingerprint,
      count: g.outliers.length,
      avgMultiplier: parseFloat(
        (g.outliers.reduce((s, o) => s + (o.multiplier || 0), 0) / g.outliers.length).toFixed(1)
      ),
      examples: g.outliers
        .sort((a, b) => (b.multiplier || 0) - (a.multiplier || 0))
        .slice(0, 5),
    }))
    .sort((a, b) => b.avgMultiplier - a.avgMultiplier)

  return results.slice(0, 10)
}
