import React, { useState, useMemo } from 'react'
import { detectRepeatWinners } from '../utils/outlierCalculator'
import { saveToSwipeFile, generateTemplate } from '../utils/swipeFile'
import { detectTitlePatterns, PATTERN_DEFINITIONS } from '../utils/patternDetector'
import AdaptModal from './AdaptModal'

const RepeatWinners = ({ outliers, userNiche }) => {
  const clusters = useMemo(() => detectRepeatWinners(outliers), [outliers])
  const [adaptTarget, setAdaptTarget] = useState(null)
  const [expanded, setExpanded] = useState(new Set())
  const [saveStatuses, setSaveStatuses] = useState({})
  const [showTopFormats, setShowTopFormats] = useState(new Set()) // Track which channels show top formats

  if (clusters.length === 0) return null

  const toggle = (i) => {
    setExpanded(prev => {
      const s = new Set(prev)
      s.has(i) ? s.delete(i) : s.add(i)
      return s
    })
  }

  const toggleTopFormats = (i) => {
    setShowTopFormats(prev => {
      const s = new Set(prev)
      s.has(i) ? s.delete(i) : s.add(i)
      return s
    })
  }

  const handleSaveFormat = (cluster, idx) => {
    if (saveStatuses[idx]) return
    const template = generateTemplate(cluster.outliers[0].title)
    const result = saveToSwipeFile({
      title: `[FORMAT] ${cluster.patternDesc} (${cluster.channelName})`,
      channelName: cluster.channelName,
      multiplier: cluster.avgMultiplier,
      patternType: `Repeat Winner — ${cluster.streak}x streak`,
      patternIcon: '🏆',
    })
    setSaveStatuses(prev => ({ ...prev, [idx]: result.alreadySaved ? 'exists' : 'saved' }))
    if (!result.alreadySaved) {
      setTimeout(() => setSaveStatuses(prev => ({ ...prev, [idx]: null })), 2000)
    }
  }

  // Analyze top title formats for a channel's outliers
  const analyzeChannelFormats = (channelOutliers) => {
    const patternCounts = {}
    const patternMultipliers = {}
    const patternExamples = {}

    channelOutliers.forEach(outlier => {
      const patterns = detectTitlePatterns(outlier.title)
      patterns.forEach(patternKey => {
        if (!patternCounts[patternKey]) {
          patternCounts[patternKey] = 0
          patternMultipliers[patternKey] = []
          patternExamples[patternKey] = []
        }
        patternCounts[patternKey]++
        patternMultipliers[patternKey].push(outlier.multiplier || 0)
        if (patternExamples[patternKey].length < 1) {
          patternExamples[patternKey].push(outlier.title)
        }
      })
    })

    // Calculate average multipliers and sort by count
    const formats = Object.entries(patternCounts)
      .map(([key, count]) => {
        const def = PATTERN_DEFINITIONS[key]
        const avgMult = patternMultipliers[key].reduce((a, b) => a + b, 0) / patternMultipliers[key].length
        return {
          key,
          name: def?.name || key,
          icon: def?.icon || '📝',
          count,
          avgMultiplier: avgMult.toFixed(1),
          example: patternExamples[key][0],
        }
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)

    return formats
  }

  const multiplierColor = (m) => m >= 10 ? 'var(--warning)' : m >= 5 ? 'var(--accent)' : 'var(--info)'

  return (
    <div style={{ marginBottom: '32px' }}>
      <h2 style={{
        fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)',
        marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        🏆 Repeat Winners
      </h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
        Creators who keep using the same title structure — and it keeps going viral
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {clusters.map((cluster, i) => {
          const isOpen = expanded.has(i)
          const saveStatus = saveStatuses[i]
          const showFormats = showTopFormats.has(i)
          const topFormats = analyzeChannelFormats(cluster.outliers)

          return (
            <div key={i} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: '12px', overflow: 'hidden',
            }}>
              {/* Header — always visible */}
              <div
                onClick={() => toggle(i)}
                style={{
                  padding: '16px 20px', cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', gap: '12px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    flexWrap: 'wrap', marginBottom: '4px',
                  }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '15px' }}>
                      {cluster.channelName}
                    </span>
                    <span style={{
                      background: '#fbbf2420', color: '#fbbf24',
                      padding: '2px 10px', borderRadius: '10px',
                      fontSize: '12px', fontWeight: 700,
                    }}>
                      🔥 {cluster.streak}x streak
                    </span>
                    <span style={{
                      background: multiplierColor(cluster.avgMultiplier) + '20',
                      color: multiplierColor(cluster.avgMultiplier),
                      padding: '2px 10px', borderRadius: '10px',
                      fontSize: '12px', fontWeight: 700,
                    }}>
                      avg {cluster.avgMultiplier}x
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                    {cluster.patternDesc}
                  </div>
                </div>
                <span style={{ color: 'var(--text-muted)', fontSize: '18px', flexShrink: 0 }}>
                  {isOpen ? '▼' : '▶'}
                </span>
              </div>

              {/* Expanded body */}
              {isOpen && (
                <div style={{
                  borderTop: '1px solid var(--border-default)',
                }}>
                  {/* Top Formats Section */}
                  {topFormats.length > 0 && (
                    <div style={{
                      padding: '16px 20px',
                      background: 'var(--bg-primary)',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleTopFormats(i)
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          marginBottom: showFormats ? 12 : 0,
                        }}
                      >
                        <span style={{
                          transition: 'transform 0.2s',
                          transform: showFormats ? 'rotate(90deg)' : 'rotate(0)',
                          color: 'var(--text-muted)',
                        }}>
                          ▶
                        </span>
                        <span>Top Formats Used ({topFormats.length})</span>
                      </button>

                      {showFormats && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                          {topFormats.map((format) => (
                            <div
                              key={format.key}
                              style={{
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-md)',
                                padding: '12px 14px',
                              }}
                            >
                              <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: 6,
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ fontSize: 16 }}>{format.icon}</span>
                                  <span style={{
                                    fontSize: 13,
                                    fontWeight: 700,
                                    color: 'var(--text-primary)',
                                  }}>
                                    {format.name}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                  <span style={{
                                    fontSize: 11,
                                    color: 'var(--text-muted)',
                                    fontWeight: 600,
                                  }}>
                                    {format.count} outliers
                                  </span>
                                  <span style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: multiplierColor(parseFloat(format.avgMultiplier)),
                                    background: multiplierColor(parseFloat(format.avgMultiplier)) + '20',
                                    padding: '3px 8px',
                                    borderRadius: 'var(--radius-pill)',
                                  }}>
                                    {format.avgMultiplier}× avg
                                  </span>
                                </div>
                              </div>
                              <div style={{
                                fontSize: 12,
                                color: 'var(--text-muted)',
                                fontStyle: 'italic',
                                paddingLeft: 24,
                              }}>
                                e.g., "{format.example}"
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Video list */}
                  <div style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                      {cluster.outliers.map((o, j) => (
                        <div key={`${o.id || o.title}-${j}`} style={{
                          display: 'flex', alignItems: 'flex-start', gap: '10px',
                          fontSize: '14px',
                        }}>
                          <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>•</span>
                          <a
                            href={`https://www.youtube.com/watch?v=${o.id || o.videoId || ''}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: '#d1d5db', textDecoration: 'none', flex: 1,
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent)'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#d1d5db'}
                          >
                            "{o.title}"
                          </a>
                          <span style={{
                            color: multiplierColor(o.multiplier || 0),
                            fontWeight: 600, flexShrink: 0, fontSize: '13px',
                          }}>
                            {(o.multiplier || 0).toFixed(1)}x
                          </span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setAdaptTarget({
                            title: cluster.outliers[0].title,
                            channelName: cluster.channelName,
                            multiplier: cluster.avgMultiplier,
                          })
                        }}
                        style={{
                          background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: 'none',
                          padding: '8px 16px', borderRadius: '8px',
                          fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        🔄 Adapt
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleSaveFormat(cluster, i) }}
                        disabled={!!saveStatus}
                        style={{
                          background: saveStatus === 'saved' ? 'var(--success)'
                            : saveStatus === 'exists' ? 'var(--text-muted)'
                            : 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                          color: 'var(--text-primary)', border: 'none',
                          padding: '8px 16px', borderRadius: '8px',
                          fontSize: '13px', fontWeight: 600,
                          cursor: saveStatus ? 'default' : 'pointer',
                          opacity: saveStatus ? 0.8 : 1,
                        }}
                      >
                        {saveStatus === 'saved' ? '✅ Saved to Swipe File'
                          : saveStatus === 'exists' ? '✓ Already Saved'
                          : '💾 Save Format'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {adaptTarget && (
        <AdaptModal
          title={adaptTarget.title}
          channelName={adaptTarget.channelName}
          multiplier={adaptTarget.multiplier}
          niche={userNiche}
          onClose={() => setAdaptTarget(null)}
        />
      )}
    </div>
  )
}

export default RepeatWinners
