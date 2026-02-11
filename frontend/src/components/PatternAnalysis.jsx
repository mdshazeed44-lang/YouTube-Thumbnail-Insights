import React, { useMemo, useState } from 'react'
import { detectPatterns } from '../utils/patternDetector'
import TitleInsights from './TitleInsights'
import TopicWaves from './TopicWaves'

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const PatternAnalysis = ({ outliers }) => {
  const patterns = useMemo(() => {
    if (!outliers || outliers.length < 2) return []
    return detectPatterns(outliers)
  }, [outliers])

  const [expandedPatterns, setExpandedPatterns] = useState(new Set())

  // Separate proven formulas (with videos) from emerging (zero videos)
  const provenFormulas = useMemo(() => patterns.filter(p => p.outliers && p.outliers.length > 0), [patterns])
  const emergingFormulas = useMemo(() => patterns.filter(p => !p.outliers || p.outliers.length === 0), [patterns])

  // Word frequency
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

  if (patterns.length === 0) return null

  const multiplierColor = (m) => {
    if (m >= 10) return '#eab308'
    if (m >= 5) return '#a855f7'
    return '#38bdf8'
  }

  const togglePattern = (key) => {
    setExpandedPatterns(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <h2 style={{
        color: 'var(--text-primary)',
        fontSize: '24px',
        fontWeight: 700,
        marginBottom: '8px',
        fontFamily: 'var(--font-display)',
      }}>
        📊 Cross-Channel Pattern Analysis
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
        Viral title structures found across {outliers.length} outliers — sorted by average multiplier
      </p>

      {/* Proven Formulas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '28px' }}>
        {provenFormulas.map((pattern) => {
          const isExpanded = expandedPatterns.has(pattern.key)
          const sortedOutliers = [...pattern.outliers].sort((a, b) => b.multiplier - a.multiplier)
          const previewTitle = sortedOutliers[0]?.title || ''

          return (
            <div key={pattern.key} style={{
              background: '#111827',
              border: `1px solid ${isExpanded ? 'rgba(234, 179, 8, 0.3)' : 'rgba(255, 255, 255, 0.06)'}`,
              borderRadius: '12px',
              overflow: 'hidden',
              transition: 'border-color 0.2s',
            }}>
              {/* Collapsed Card — always visible */}
              <div
                onClick={() => togglePattern(pattern.key)}
                style={{
                  padding: '14px 18px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
                onMouseEnter={(e) => {
                  if (!isExpanded) e.currentTarget.parentElement.style.borderColor = 'rgba(234, 179, 8, 0.2)'
                }}
                onMouseLeave={(e) => {
                  if (!isExpanded) e.currentTarget.parentElement.style.borderColor = 'rgba(255, 255, 255, 0.06)'
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Row 1: Icon + Formula name + count */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '18px', flexShrink: 0 }}>{pattern.icon}</span>
                    <span style={{
                      color: 'var(--text-primary)',
                      fontSize: '15px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-display)',
                    }}>
                      {pattern.name}
                    </span>
                    <span style={{
                      color: '#64748b',
                      fontSize: '12px',
                      fontWeight: 600,
                      flexShrink: 0,
                    }}>
                      {pattern.count} video{pattern.count !== 1 ? 's' : ''}
                    </span>
                    {pattern.trend === 'rising' && (
                      <span style={{ color: 'var(--success)', fontSize: '11px', fontWeight: 700 }}>📈 Rising</span>
                    )}
                  </div>
                  {/* Row 2: Preview title */}
                  <div style={{
                    color: '#94a3b8',
                    fontSize: '13px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    paddingLeft: '26px',
                  }}>
                    "{previewTitle}"
                  </div>
                </div>

                {/* Right side: multiplier badge + expand arrow */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                  <span style={{
                    background: multiplierColor(pattern.avgMultiplier) + '22',
                    color: multiplierColor(pattern.avgMultiplier),
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                  }}>
                    {pattern.avgMultiplier.toFixed(1)}×
                  </span>
                  <svg
                    width="16" height="16" viewBox="0 0 20 20"
                    fill="#64748b"
                    style={{
                      transition: 'transform 0.2s',
                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  >
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>

              {/* Expanded: all proof videos */}
              {isExpanded && (
                <div style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  padding: '14px 18px',
                  background: 'rgba(0, 0, 0, 0.2)',
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {sortedOutliers.map((outlier, idx) => (
                      <a
                        key={`${outlier.id || outlier.video_id}-${idx}`}
                        href={outlier.id || outlier.video_id ? `https://youtube.com/watch?v=${outlier.id || outlier.video_id}` : undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 0',
                          borderBottom: idx < sortedOutliers.length - 1 ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                          textDecoration: 'none',
                          gap: '12px',
                        }}
                      >
                        <span style={{
                          color: '#e2e8f0',
                          fontSize: '13px',
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          flex: 1,
                        }}>
                          {outlier.title}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                          {outlier.channelName && (
                            <span style={{ color: '#475569', fontSize: '11px' }}>
                              {outlier.channelName}
                            </span>
                          )}
                          {outlier.views && (
                            <span style={{ color: '#64748b', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                              {formatNumber(outlier.views)}
                            </span>
                          )}
                          <span style={{
                            color: multiplierColor(outlier.multiplier),
                            fontSize: '12px',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            minWidth: '40px',
                            textAlign: 'right',
                          }}>
                            {outlier.multiplier.toFixed(1)}×
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Emerging Patterns — zero proof videos */}
      {emergingFormulas.length > 0 && (
        <div style={{ marginBottom: '28px' }}>
          <h3 style={{
            color: '#64748b',
            fontSize: '14px',
            fontWeight: 600,
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            Emerging Patterns
            <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginLeft: '8px', fontSize: '12px' }}>
              — Pattern detected but no outlier videos matched yet
            </span>
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {emergingFormulas.map((pattern) => (
              <div key={pattern.key} style={{
                background: '#111827',
                border: '1px solid rgba(255, 255, 255, 0.04)',
                borderRadius: '8px',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}>
                <span style={{ fontSize: '14px' }}>{pattern.icon}</span>
                <span style={{ color: '#64748b', fontSize: '13px', fontWeight: 500 }}>{pattern.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Words */}
      {topWords.length > 0 && (
        <div style={{
          background: '#111827',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '8px',
          padding: '20px',
        }}>
          <h3 style={{
            color: 'var(--text-primary)',
            fontSize: '18px',
            fontWeight: 600,
            marginBottom: '16px',
            fontFamily: 'var(--font-display)',
          }}>
            🔤 Most Common Words in Outlier Titles
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {topWords.map(([word, count]) => (
              <div key={word} style={{
                background: 'rgba(168, 85, 247, 0.15)',
                color: '#c084fc',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: 600,
                border: '1px solid rgba(168, 85, 247, 0.2)',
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
