import React, { useMemo } from 'react'
import { detectPatterns } from '../utils/patternDetector'
import TitleInsights from './TitleInsights'
import TopicWaves from './TopicWaves'

const PatternAnalysis = ({ outliers }) => {
  const patterns = useMemo(() => {
    if (!outliers || outliers.length < 2) return []
    return detectPatterns(outliers)
  }, [outliers])

  if (patterns.length === 0) return null

  // Word frequency for the bottom section
  const topWords = useMemo(() => {
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'this', 'that', 'it', 'i', 'you', 'my', 'we', 'he', 'she'])
    const wordFreq = {}
    outliers.forEach(o => {
      const words = o.title.toLowerCase().match(/\b[a-z]+\b/g) || []
      words.forEach(word => {
        if (!stopWords.has(word) && word.length > 2) {
          wordFreq[word] = (wordFreq[word] || 0) + 1
        }
      })
    })
    return Object.entries(wordFreq).sort(([,a], [,b]) => b - a).slice(0, 10)
  }, [outliers])

  const multiplierColor = (m) => {
    if (m >= 10) return 'var(--warning)'
    if (m >= 5) return 'var(--accent)'
    return 'var(--info)'
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <h2 style={{
        color: 'var(--text-primary)',
        fontSize: '24px',
        fontWeight: 700,
        marginBottom: '8px',
      }}>
        📊 Cross-Channel Pattern Analysis
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
        Viral title structures found across {outliers.length} outliers — sorted by average multiplier
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
        {patterns.map((pattern) => {
          const examples = pattern.outliers
            .sort((a, b) => b.multiplier - a.multiplier)
            .slice(0, 3)

          return (
            <div key={pattern.key} style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: '12px',
              padding: '20px',
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '12px',
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '4px',
                  }}>
                    <span style={{ fontSize: '22px' }}>{pattern.icon}</span>
                    <span style={{
                      color: 'var(--text-primary)',
                      fontSize: '17px',
                      fontWeight: 700,
                    }}>
                      {pattern.name}
                    </span>
                    <span style={{
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                      padding: '2px 10px',
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}>
                      {pattern.count} outlier{pattern.count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  {pattern.description && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginLeft: '32px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {pattern.description}
                      {pattern.trend === 'rising' && (
                        <span style={{ color: 'var(--success)', fontSize: '12px', fontWeight: 700 }}>📈 Rising</span>
                      )}
                      {pattern.trend === 'declining' && (
                        <span style={{ color: 'var(--danger)', fontSize: '12px', fontWeight: 700 }}>📉 Declining</span>
                      )}
                    </div>
                  )}
                </div>

                <div style={{
                  background: multiplierColor(pattern.avgMultiplier) + '20',
                  color: multiplierColor(pattern.avgMultiplier),
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}>
                  avg {pattern.avgMultiplier.toFixed(1)}x
                </div>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                marginLeft: '32px',
              }}>
                {examples.map((outlier, idx) => (
                  <div key={`${outlier.id}-${idx}`} style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    fontSize: '14px',
                  }}>
                    <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>•</span>
                    <span style={{ color: '#d1d5db' }}>"{outlier.title}"</span>
                    <span style={{
                      color: multiplierColor(outlier.multiplier),
                      fontWeight: 600,
                      flexShrink: 0,
                    }}>
                      {outlier.multiplier.toFixed(1)}x
                    </span>
                    {outlier.channelName && (
                      <span style={{ color: '#4b5563', fontSize: '12px', flexShrink: 0 }}>
                        — {outlier.channelName}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {topWords.length > 0 && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px',
        }}>
          <h3 style={{
            color: 'var(--text-primary)',
            fontSize: '18px',
            fontWeight: 600,
            marginBottom: '16px',
          }}>
            🔤 Most Common Words in Outlier Titles
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {topWords.map(([word, count]) => (
              <div key={word} style={{
                background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                color: 'var(--text-primary)',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 600,
              }}>
                {word} ({count})
              </div>
            ))}
          </div>
        </div>
      )}

      <TopicWaves outliers={outliers} />
      <TitleInsights outliers={outliers} />
    </div>
  )
}

export default PatternAnalysis
