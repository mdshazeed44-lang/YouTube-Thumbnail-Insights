/**
 * Word-position analysis: which words at which positions appear
 * disproportionately in outlier titles vs non-outlier titles.
 */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'this',
  'that', 'it', 'its', 'my', 'we', 'he', 'she', 'you', 'your', 'our',
  'me', 'us', 'them', 'they',
])

/**
 * Build a word-position heatmap comparing outlier titles vs baseline titles.
 * @param {string[]} outlierTitles - Titles of outlier videos
 * @param {string[]} baselineTitles - Titles of non-outlier videos (if available)
 * @param {number} maxPositions - How many word positions to analyze (default 8)
 * @param {number} topN - Top words per position (default 6)
 * @returns {Array<{ position: number, words: Array<{ word: string, lift: number, outlierFreq: number, baselineFreq: number }> }>}
 */
export function buildWordHeatmap(outlierTitles, baselineTitles = [], maxPositions = 8, topN = 6) {
  if (!outlierTitles || outlierTitles.length < 3) return []

  // Tokenize and count per position
  const countAtPosition = (titles, pos) => {
    const counts = {}
    let total = 0
    for (const title of titles) {
      const words = title.toLowerCase().split(/\s+/).filter(w => w.length > 0)
      if (pos < words.length) {
        const word = words[pos].replace(/[^a-z0-9'-]/g, '')
        if (word.length > 1 && !STOP_WORDS.has(word)) {
          counts[word] = (counts[word] || 0) + 1
          total++
        }
      }
    }
    return { counts, total }
  }

  // If no baseline, use outlier self-comparison (less useful but still shows hot words)
  const useBaseline = baselineTitles.length >= 5

  const positions = []
  for (let pos = 0; pos < maxPositions; pos++) {
    const outlierData = countAtPosition(outlierTitles, pos)
    const baselineData = useBaseline ? countAtPosition(baselineTitles, pos) : null

    const words = []
    for (const [word, count] of Object.entries(outlierData.counts)) {
      if (count < 2) continue // Need at least 2 occurrences

      const outlierFreq = outlierData.total > 0 ? count / outlierData.total : 0

      let lift = 1
      let baselineFreq = 0
      if (baselineData) {
        baselineFreq = baselineData.total > 0
          ? (baselineData.counts[word] || 0) / baselineData.total
          : 0
        // Lift = how much more likely in outliers vs baseline
        // Add smoothing to avoid infinity
        lift = outlierFreq / (baselineFreq + 0.001)
      } else {
        // Without baseline, just use frequency as a proxy
        lift = outlierFreq * 10
      }

      words.push({ word, lift: parseFloat(lift.toFixed(2)), outlierFreq, baselineFreq, count })
    }

    // Sort by lift descending, take topN
    words.sort((a, b) => b.lift - a.lift)
    if (words.length > 0) {
      positions.push({
        position: pos + 1,
        label: pos === 0 ? '1st word' : pos === 1 ? '2nd word' : pos === 2 ? '3rd word' : `${pos + 1}th word`,
        words: words.slice(0, topN),
      })
    }
  }

  return positions
}
