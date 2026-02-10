import React, { useMemo } from 'react'

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'this',
  'that', 'it', 'my', 'we', 'you', 'your', 'i', 'not', 'no', 'just',
  'how', 'why', 'what', 'when', 'who', 'where', 'do', 'does', 'did',
  'will', 'can', 'all', 'about', 'every', 'than', 'more', 'most',
  'new', 'one', 'first', 'time', 'day', 'days', 'year', 'get',
  'got', 'make', 'made', 'like', 'way', 'ways', 'thing', 'things',
])

/**
 * Detect topic waves: words appearing in outliers from 3+ DIFFERENT channels
 * within a similar timeframe, suggesting the topic (not title format) drove views.
 */
const TopicWaves = ({ outliers }) => {
  const waves = useMemo(() => {
    if (!outliers || outliers.length < 6) return []

    // Extract significant words per outlier
    const wordToOutliers = {}
    for (const o of outliers) {
      const words = o.title.toLowerCase().match(/\b[a-z]{4,}\b/g) || []
      const unique = [...new Set(words.filter(w => !STOP_WORDS.has(w)))]
      for (const word of unique) {
        if (!wordToOutliers[word]) wordToOutliers[word] = []
        wordToOutliers[word].push(o)
      }
    }

    // Find words used by 3+ different channels
    const results = []
    for (const [word, items] of Object.entries(wordToOutliers)) {
      const uniqueChannels = new Set(items.map(o => o.channelId || o.channelName))
      if (uniqueChannels.size >= 3) {
        const avgMult = items.reduce((s, o) => s + o.multiplier, 0) / items.length
        results.push({
          topic: word,
          channels: uniqueChannels.size,
          count: items.length,
          avgMultiplier: parseFloat(avgMult.toFixed(1)),
          examples: items.sort((a, b) => b.multiplier - a.multiplier).slice(0, 3),
        })
      }
    }

    return results.sort((a, b) => b.channels - a.channels).slice(0, 5)
  }, [outliers])

  if (waves.length === 0) return null

  return (
    <div style={{ marginTop: '24px', marginBottom: '16px' }}>
      <h3 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>
        🌊 Topic Waves
      </h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '14px' }}>
        Topics appearing across multiple channels — views driven by the topic, not just the title format
      </p>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {waves.map(w => (
          <div key={w.topic} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: '10px', padding: '12px 16px', minWidth: '140px',
          }}>
            <div style={{
              color: 'var(--info)', fontSize: '16px', fontWeight: 700, marginBottom: '4px',
              textTransform: 'capitalize',
            }}>
              🌊 {w.topic}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
              {w.channels} channels · {w.count} outliers · avg {w.avgMultiplier}x
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TopicWaves
