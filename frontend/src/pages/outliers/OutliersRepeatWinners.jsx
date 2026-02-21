import React, { useState, useEffect, useRef } from 'react'
import { useFilters, NICHE_LABELS } from '../../context/FilterContext'

// ═══════════════════════════════════════════════════════════════════
// TIER & NICHE COLORS
// ═══════════════════════════════════════════════════════════════════

const TIER_COLORS = {
  'mega-viral': '#f97316', // orange-red
  'viral': '#f59e0b',      // gold-orange  
  'strong': '#22c55e',     // green
  'notable': '#60a5fa',    // blue
}

const NICHE_COLORS = {
  'Tech & AI': '#3b82f6',
  'AI & Programming': '#8b5cf6',
  'Finance & Investing': '#10b981',
  'Business & Finance': '#059669',
  'Fitness': '#ef4444',
  'Cooking': '#f97316',
  'Gaming': '#a855f7',
  'Self-Improvement': '#06b6d4',
  'Marketing & Creator Economy': '#ec4899',
  'Science': '#8b5cf6',
  'Travel': '#14b8a6',
  'Cars': '#999999',
}

// ═══════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════

const formatNumber = (num) => {
  if (!num) return '0'
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const formatDate = (dateStr) => {
  if (!dateStr) return 'Unknown'
  const date = new Date(dateStr)
  const now = new Date()
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`
  return `${Math.floor(diffDays / 365)}y ago`
}

const formatDuration = (seconds) => {
  if (!seconds) return ''
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const getNicheColor = (niche) => {
  return NICHE_COLORS[niche] || '#999999'
}

const getMultiplierColor = (multiplier) => {
  if (multiplier >= 25) return '#f97316' // red 25x+
  if (multiplier >= 10) return '#f59e0b' // orange 10-25x
  if (multiplier >= 5) return '#eab308'  // gold 5-10x
  return '#22c55e' // green 3-5x
}

const copyToClipboard = (text) => {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text)
  } else {
    const el = document.createElement('textarea')
    el.value = text
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
  }
}

// ═══════════════════════════════════════════════════════════════════
// LOADING SKELETON
// ═══════════════════════════════════════════════════════════════════

const SkeletonCard = () => (
  <div style={{
    background: '#1B1B1F',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: 2,
    padding: 20,
    animation: 'pulse 1.5s ease-in-out infinite',
  }}>
    <div style={{ display: 'flex', gap: 20 }}>
      <div style={{ width: 40, height: 40, background: '#1B1B1F', borderRadius: 2 }} />
      <div style={{ flex: 1 }}>
        <div style={{ width: '60%', height: 20, background: '#1B1B1F', borderRadius: 2, marginBottom: 8 }} />
        <div style={{ width: '40%', height: 16, background: '#1B1B1F', borderRadius: 2 }} />
      </div>
    </div>
    <style>{`
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `}</style>
  </div>
)

// ═══════════════════════════════════════════════════════════════════
// SHARED PATTERNS SECTION
// ═══════════════════════════════════════════════════════════════════

const SharedPatternsSection = ({ patterns, loading, totalCount }) => {
  const [expanded, setExpanded] = useState(true)

  if (loading) {
    return (
      <div style={{
        background: '#1B1B1F',
        border: '1px solid rgba(234, 179, 8, 0.2)',
        borderRadius: 2,
        padding: 20,
        marginBottom: 24,
      }}>
        <div style={{ color: '#8A8A94', fontSize: 14 }}>Loading shared patterns...</div>
      </div>
    )
  }

  if (!patterns || patterns.length === 0) return null

  return (
    <div style={{
      background: '#1B1B1F',
      border: '1px solid rgba(234, 179, 8, 0.2)',
      borderRadius: 2,
      overflow: 'hidden',
      marginBottom: 24,
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: '14px 20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: expanded ? '1px solid rgba(255,255,255,0.05)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#eab308', fontFamily: "'Inter', sans-serif" }}>
              Shared Winning Patterns
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: '#8A8A94', marginTop: 2 }}>
              Top {patterns.length} cross-channel formulas {totalCount > patterns.length && `(${totalCount} total found)`}
            </p>
          </div>
        </div>
        <svg
          width="20" height="20" viewBox="0 0 20 20" fill="#94a3b8"
          style={{ transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </div>

      {expanded && (
        <div style={{ padding: '12px 20px 16px' }}>
          {patterns.map((pattern, i) => (
            <div
              key={i}
              style={{
                padding: '10px 0',
                borderBottom: i < patterns.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0', fontFamily: "'Inter', sans-serif" }}>
                      {pattern.pattern_template}
                    </span>
                    <span style={{
                      background: '#eab30822',
                      color: '#eab308',
                      padding: '2px 8px',
                      borderRadius: 2,
                      fontSize: 11,
                      fontWeight: 700,
                    }}>
                      {pattern.channel_count_text}
                    </span>
                    <span style={{
                      color: getMultiplierColor(pattern.avg_multiplier),
                      fontSize: 12,
                      fontWeight: 700,
                    }}>
                      avg {pattern.avg_multiplier.toFixed(1)}×
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    copyToClipboard(pattern.pattern_template)
                    alert('Pattern copied to clipboard!')
                  }}
                  style={{
                    background: 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: '#eab308',
                    padding: '6px 12px',
                    borderRadius: 2,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(234, 179, 8, 0.15)'
                    e.target.style.borderColor = 'rgba(234, 179, 8, 0.5)'
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'rgba(234, 179, 8, 0.1)'
                    e.target.style.borderColor = 'rgba(234, 179, 8, 0.3)'
                  }}
                >
                  📋 Copy
                </button>
              </div>
            </div>
          ))}
          {totalCount > patterns.length && (
            <div style={{ textAlign: 'center', marginTop: 12 }}>
              <span style={{ fontSize: 12, color: '#5A5A64' }}>
                Showing top 5 patterns • {totalCount - patterns.length} more available
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// EXPANDED CHANNEL VIEW - TABS
// ═══════════════════════════════════════════════════════════════════

const ExpandedChannelView = ({ channel }) => {
  const [activeTab, setActiveTab] = useState('patterns')
  const [patterns, setPatterns] = useState([])
  const [outliers, setOutliers] = useState([])
  const [insights, setInsights] = useState(null)
  const [loading, setLoading] = useState({})
  const [showAllOutliers, setShowAllOutliers] = useState(false)

  useEffect(() => {
    if (activeTab === 'patterns' && patterns.length === 0) {
      fetchPatterns()
    } else if (activeTab === 'outliers' && outliers.length === 0) {
      fetchOutliers()
    } else if (activeTab === 'insights' && !insights) {
      fetchInsights()
    }
  }, [activeTab, channel.channel_id])

  const fetchPatterns = async () => {
    setLoading(prev => ({ ...prev, patterns: true }))
    try {
      const res = await fetch(`/api/repeat-winners/channels/${channel.channel_id}/patterns`)
      const data = await res.json()
      setPatterns(data.patterns || [])
    } catch (err) {
      console.error('Failed to fetch patterns:', err)
    } finally {
      setLoading(prev => ({ ...prev, patterns: false }))
    }
  }

  const fetchOutliers = async () => {
    setLoading(prev => ({ ...prev, outliers: true }))
    try {
      const res = await fetch(`/api/repeat-winners/channels/${channel.channel_id}/outliers`)
      const data = await res.json()
      setOutliers(data.outliers || [])
    } catch (err) {
      console.error('Failed to fetch outliers:', err)
    } finally {
      setLoading(prev => ({ ...prev, outliers: false }))
    }
  }

  const fetchInsights = async () => {
    setLoading(prev => ({ ...prev, insights: true }))
    try {
      const res = await fetch(`/api/repeat-winners/channels/${channel.channel_id}/insights`)
      const data = await res.json()
      setInsights(data)
    } catch (err) {
      console.error('Failed to fetch insights:', err)
    } finally {
      setLoading(prev => ({ ...prev, insights: false }))
    }
  }

  const tabs = [
    { id: 'patterns', label: 'Winning Formats', count: patterns.length },
    { id: 'outliers', label: 'Outlier Videos', count: outliers.length },
    { id: 'insights', label: 'Channel Insights', count: null },
  ]

  return (
    <div style={{
      borderTop: '1px solid rgba(255,255,255,0.06)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      background: '#1B1B1F',
      padding: 20,
      animation: 'expandIn 0.2s ease-out',
    }}>
      <style>{`
        @keyframes expandIn {
          from { opacity: 0; maxHeight: 0; }
          to { opacity: 1; maxHeight: 2000px; }
        }
      `}</style>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.06)', flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid #eab308' : '2px solid transparent',
              color: activeTab === tab.id ? '#eab308' : '#707070',
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            {tab.label} {tab.count !== null && tab.count > 0 && `(${tab.count})`}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'patterns' && (
        <div>
          {loading.patterns ? (
            <div style={{ color: '#8A8A94', fontSize: 14 }}>Loading patterns...</div>
          ) : patterns.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: '#5A5A64',
              fontSize: 14,
            }}>
              <div>Not enough data to detect patterns...</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>Need 3+ outliers for pattern analysis</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {patterns.map((pattern, i) => (
                <div
                  key={i}
                  style={{
                    background: '#1B1B1F',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 2,
                    padding: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        {i === 0 && (
                          <span style={{
                            background: '#eab30822',
                            color: '#eab308',
                            padding: '2px 8px',
                            borderRadius: 2,
                            fontSize: 11,
                            fontWeight: 700,
                          }}>
                            ⭐ Top Pattern
                          </span>
                        )}
                        {pattern.is_proven && (
                          <span style={{
                            background: '#22c55e22',
                            color: '#22c55e',
                            padding: '2px 8px',
                            borderRadius: 2,
                            fontSize: 11,
                            fontWeight: 700,
                          }}>
                            ✓ Proven Formula
                          </span>
                        )}
                        {pattern.count === 1 && (
                          <span style={{
                            background: '#60a5fa22',
                            color: '#60a5fa',
                            padding: '2px 8px',
                            borderRadius: 2,
                            fontSize: 11,
                            fontWeight: 700,
                          }}>
                            🌱 Emerging
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#EAEAF0', marginBottom: 4, fontFamily: "'Inter', sans-serif" }}>
                        {pattern.template}
                      </div>
                      <div style={{ fontSize: 12, color: '#8A8A94' }}>
                        {pattern.count_text} • avg{' '}
                        <span style={{ color: getMultiplierColor(pattern.avg_multiplier), fontWeight: 700 }}>
                          {pattern.avg_multiplier.toFixed(1)}×
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => {
                          copyToClipboard(pattern.template)
                          alert('Pattern copied!')
                        }}
                        style={{
                          background: 'rgba(234, 179, 8, 0.1)',
                          border: '1px solid rgba(234, 179, 8, 0.3)',
                          color: '#eab308',
                          padding: '6px 10px',
                          borderRadius: 2,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                        title="Copy pattern"
                      >
                        📋
                      </button>
                      <button
                        style={{
                          background: 'rgba(234, 179, 8, 0.1)',
                          border: '1px solid rgba(234, 179, 8, 0.3)',
                          color: '#eab308',
                          padding: '6px 12px',
                          borderRadius: 2,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = 'rgba(234, 179, 8, 0.15)'
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = 'rgba(234, 179, 8, 0.1)'
                        }}
                      >
                        Use This Formula →
                      </button>
                    </div>
                  </div>

                  {/* Video List with Thumbnails */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {pattern.matching_videos.map((video, j) => (
                      <div
                        key={j}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '8px 0',
                          borderTop: j > 0 ? '1px solid rgba(255,255,255,0.03)' : 'none',
                        }}
                      >
                        {/* Thumbnail */}
                        <a
                          href={`https://youtube.com/watch?v=${video.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ flexShrink: 0 }}
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`}
                            alt=""
                            style={{
                              width: 60,
                              height: 34,
                              objectFit: 'cover',
                              borderRadius: 2,
                              display: 'block',
                            }}
                          />
                        </a>

                        {/* Title */}
                        <a
                          href={`https://youtube.com/watch?v=${video.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            flex: 1,
                            fontSize: 13,
                            color: '#EAEAF0',
                            textDecoration: 'none',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={(e) => e.target.style.color = '#eab308'}
                          onMouseLeave={(e) => e.target.style.color = '#333333'}
                        >
                          {video.title}
                        </a>

                        {/* Stats */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{ fontSize: 12, color: '#5A5A64', minWidth: 45, textAlign: 'right' }}>
                            {formatNumber(video.views)}
                          </span>
                          <span style={{
                            color: getMultiplierColor(video.multiplier),
                            fontSize: 13,
                            fontWeight: 700,
                            minWidth: 50,
                            textAlign: 'right',
                          }}>
                            {video.multiplier.toFixed(1)}×
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'outliers' && (
        <div>
          {loading.outliers ? (
            <div style={{ color: '#8A8A94', fontSize: 14 }}>Loading outliers...</div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {outliers.slice(0, showAllOutliers ? outliers.length : 10).map((video, i) => (
                  <a
                    key={i}
                    href={`https://youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      background: '#1B1B1F',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: 2,
                      padding: 12,
                      textDecoration: 'none',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(234, 179, 8, 0.3)'
                      e.currentTarget.style.background = '#1B1B1F'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                      e.currentTarget.style.background = '#1B1B1F'
                    }}
                  >
                    {/* Thumbnail */}
                    <img
                      src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`}
                      alt=""
                      style={{
                        width: 80,
                        height: 45,
                        objectFit: 'cover',
                        borderRadius: 2,
                        flexShrink: 0,
                      }}
                    />

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#EAEAF0',
                        marginBottom: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {video.title}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: '#8A8A94' }}>
                        <span>{formatNumber(video.views)} views</span>
                        <span>•</span>
                        <span>{formatDate(video.published_at)}</span>
                      </div>
                    </div>

                    {/* Multiplier */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <span style={{
                        background: TIER_COLORS[video.tier] + '22',
                        color: TIER_COLORS[video.tier],
                        padding: '3px 8px',
                        borderRadius: 2,
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                      }}>
                        {video.tier}
                      </span>
                      <span style={{
                        color: getMultiplierColor(video.multiplier),
                        fontSize: 15,
                        fontWeight: 700,
                        minWidth: 50,
                        textAlign: 'right',
                      }}>
                        {video.multiplier.toFixed(1)}×
                      </span>
                    </div>
                  </a>
                ))}
              </div>

              {outliers.length > 10 && !showAllOutliers && (
                <div style={{ textAlign: 'center', marginTop: 16 }}>
                  <button
                    onClick={() => setShowAllOutliers(true)}
                    style={{
                      background: 'rgba(234, 179, 8, 0.1)',
                      border: '1px solid rgba(234, 179, 8, 0.3)',
                      color: '#eab308',
                      padding: '8px 16px',
                      borderRadius: 2,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Show all {outliers.length} →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'insights' && (
        <div>
          {loading.insights ? (
            <div style={{ color: '#8A8A94', fontSize: 14 }}>Loading insights...</div>
          ) : insights ? (
            <>
              {/* Stats Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
                <div style={{
                  background: '#1B1B1F',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 2,
                  padding: 14,
                }}>
                  <div style={{ fontSize: 11, color: '#8A8A94', marginBottom: 4 }}>Median Views</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#EAEAF0', fontFamily: "'Inter', sans-serif" }}>
                    {formatNumber(insights.median_views)}
                  </div>
                </div>
                <div style={{
                  background: '#1B1B1F',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 2,
                  padding: 14,
                }}>
                  <div style={{ fontSize: 11, color: '#8A8A94', marginBottom: 4 }}>Videos Scanned</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#EAEAF0', fontFamily: "'Inter', sans-serif" }}>
                    {insights.total_videos_scanned}
                  </div>
                </div>
                <div style={{
                  background: '#1B1B1F',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 2,
                  padding: 14,
                }}>
                  <div style={{ fontSize: 11, color: '#8A8A94', marginBottom: 4 }}>Outlier Rate</div>
                  <div style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: insights.outlier_rate > 20 ? '#eab308' : '#000000',
                    fontFamily: "'Inter', sans-serif"
                  }}>
                    {insights.outlier_rate.toFixed(1)}%
                  </div>
                </div>
                <div style={{
                  background: '#1B1B1F',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 2,
                  padding: 14,
                }}>
                  <div style={{ fontSize: 11, color: '#8A8A94', marginBottom: 4 }}>Growth Trend</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0' }}>
                    {insights.growth_trend === 'improving' ? '📈 Improving' : 
                     insights.growth_trend === 'declining' ? '📉 Declining' : 
                     '➡️ Stable'}
                  </div>
                </div>
              </div>

              {/* Tier Breakdown */}
              <div style={{
                background: '#1B1B1F',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 2,
                padding: 14,
                marginBottom: 12,
              }}>
                <div style={{ fontSize: 11, color: '#8A8A94', marginBottom: 8 }}>Tier Breakdown</div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {Object.entries(insights.tier_breakdown).map(([tier, count]) => count > 0 && (
                    <div key={tier} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: TIER_COLORS[tier],
                      }} />
                      <span style={{ fontSize: 12, color: '#EAEAF0' }}>
                        {tier}: {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sweet Spot Insight */}
              <div style={{
                background: 'rgba(234, 179, 8, 0.1)',
                border: '1px solid rgba(234, 179, 8, 0.3)',
                borderRadius: 2,
                padding: 14,
              }}>
                <div style={{ fontSize: 11, color: '#eab308', marginBottom: 4, fontWeight: 700 }}>CHANNEL INSIGHT</div>
                <div style={{ fontSize: 13, color: '#EAEAF0', lineHeight: 1.5 }}>
                  {insights.sweet_spot_insight}
                </div>
                {insights.niche && insights.subscriber_count > 0 && (
                  <div style={{ fontSize: 11, color: '#8A8A94', marginTop: 8 }}>
                    {insights.niche} • {formatNumber(insights.subscriber_count)} subscribers
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// RECYCLED FORMULAS SUB-COMPONENT
// ═══════════════════════════════════════════════════════════════════

// Format skeleton for display: title case + styled slot placeholders
const formatSkeleton = (skeleton) => {
  if (!skeleton) return skeleton;
  const slotWords = { 'noun': 'THING', 'num': 'NUMBER', 'money': 'AMOUNT', 'year': 'YEAR' };
  const words = skeleton.split(' ');
  return words.map((w, i) => {
    const lower = w.toLowerCase();
    if (slotWords[lower]) {
      return <span key={i} style={{ 
        background: '#1B1B1F', color: '#f59e0b', padding: '1px 6px', borderRadius: '2px', 
        fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px', marginLeft: i > 0 ? '2px' : 0, marginRight: '2px'
      }}>{slotWords[lower]}</span>;
    }
    // Title case
    const cased = w.charAt(0).toUpperCase() + w.slice(1);
    return <span key={i}>{i > 0 ? ' ' : ''}{cased}</span>;
  });
};

const RF_MULTIPLIER_PILLS = [
  { key: 'notable', label: '3-5×', min: 3, max: 5, color: '#22c55e' },
  { key: 'strong', label: '5-10×', min: 5, max: 10, color: '#3b82f6' },
  { key: 'viral', label: '10-20×', min: 10, max: 20, color: '#a855f7' },
  { key: 'mega', label: '20×+', min: 20, max: Infinity, color: '#eab308' },
]
const RF_TIME_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: '30d', label: '30d', days: 30 },
  { key: '90d', label: '90d', days: 90 },
  { key: '1y', label: '1y', days: 365 },
]
const rfToggleBtnStyle = (active, activeColor) => ({
  padding: '6px 14px', fontSize: 13, fontWeight: 500,
  border: 'none',
  borderRadius: 'var(--radius-pill)',
  background: active ? (activeColor || 'var(--text-primary)') : 'var(--bg-surface-hover)',
  color: active ? (activeColor ? '#fff' : 'var(--bg-base)') : 'var(--text-secondary)',
  cursor: 'pointer',
  transition: 'all var(--transition-fast)', whiteSpace: 'nowrap',
})
const rfGroupLabelStyle = { display: 'none' } /* Labels removed — pills are self-explanatory */

const RecycledFormulas = () => {
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('vs_median')
  const [minReps, setMinReps] = useState(3)
  const [nicheFilter, setNicheFilter] = useState('all')
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [exampleSort, setExampleSort] = useState('views')
  // Local inline filters (replacing global)
  const [localTimeRange, setLocalTimeRange] = useState('all')
  const [localMultiplierRange, setLocalMultiplierRange] = useState([])

  useEffect(() => {
    setLoading(true)
    fetch(`/api/outliers/recycled-formulas?sort_by=${sortBy}&min_reps=${minReps}&niche=${nicheFilter}`)
      .then(r => r.json())
      .then(data => {
        setAllFormulas(data.formulas || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [sortBy, minReps, nicheFilter])

  // Apply LOCAL filters to recycled formulas
  const formulas = allFormulas.filter(f => {
    // Local multiplier filter (use vs_median)
    if (localMultiplierRange.length > 0) {
      const mult = f.vs_median || 0
      const inRange = localMultiplierRange.some(key => {
        const pill = RF_MULTIPLIER_PILLS.find(p => p.key === key)
        return pill && mult >= pill.min && mult < pill.max
      })
      if (!inRange) return false
    }
    // Local time range filter (use date_range.last)
    if (localTimeRange !== 'all') {
      const opt = RF_TIME_OPTIONS.find(t => t.key === localTimeRange)
      if (opt && opt.days) {
        const lastDate = f.date_range?.last ? new Date(f.date_range.last) : null
        if (lastDate && (Date.now() - lastDate.getTime()) / 86400000 > opt.days) return false
      }
    }
    return true
  })

  const niches = [...new Set(allFormulas.map(f => f.niche).filter(Boolean))].sort()

  const sortExamples = (examples) => {
    const sorted = [...examples]
    if (exampleSort === 'views') sorted.sort((a, b) => (b.views || 0) - (a.views || 0))
    else if (exampleSort === 'newest') sorted.sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))
    else if (exampleSort === 'oldest') sorted.sort((a, b) => new Date(a.published_at || 0) - new Date(b.published_at || 0))
    return sorted
  }

  if (loading) return <div style={{ color: '#8A8A94', padding: '40px', textAlign: 'center' }}>Detecting recycled formulas...</div>

  // Detail view
  if (selectedFormula) {
    const f = selectedFormula
    const sortedExamples = sortExamples(f.examples || [])
    const badgeColor = f.repetitions >= 5 ? '#f59e0b' : '#3b82f6'
    const badgeTextColor = f.repetitions >= 5 ? '#000' : '#fff'

    const ExSortBtn = ({ sortKey, label }) => (
      <button
        onClick={() => setExampleSort(sortKey)}
        style={{
          background: exampleSort === sortKey ? '#B58AF6' : 'transparent',
          color: exampleSort === sortKey ? '#000' : '#8A8A94',
          border: '1px solid #2A2A30',
          borderRadius: 2, padding: '6px 12px', cursor: 'pointer',
          fontWeight: 600, fontSize: 12,
        }}
      >{label}</button>
    )

    return (
      <div>
        {/* Back button */}
        <button
          onClick={() => { setSelectedFormula(null); setExampleSort('views') }}
          style={{
            background: '#1B1B1F', border: '1px solid #2A2A30', color: 'white',
            padding: '8px 16px', borderRadius: 2, fontSize: 13, fontWeight: 600,
            cursor: 'pointer', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#B58AF6' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A2A30' }}
        >
          ← Back to Recycled Formulas
        </button>

        {/* Header card */}
        <div style={{
          background: '#1B1B1F', border: `1px solid ${badgeColor}33`,
          borderRadius: 2, padding: '18px 24px', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'white', lineHeight: 1.3, marginBottom: 10 }}>
                {formatSkeleton(f.template_skeleton)}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{
                  background: badgeColor, color: badgeTextColor,
                  padding: '4px 12px', borderRadius: 2, fontSize: 13, fontWeight: 700,
                }}>{f.repetitions}× used</span>
                <a href={`https://youtube.com/channel/${f.channel_id}`} target="_blank" rel="noopener noreferrer"
                  style={{ color: '#60a5fa', textDecoration: 'none', fontSize: 13 }}>
                  {f.channel_name}
                </a>
                {f.niche && <span style={{
                  background: '#B58AF622', color: '#B58AF6', padding: '2px 8px',
                  borderRadius: 2, fontSize: 11, fontWeight: 600,
                }}>{f.niche}</span>}
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div style={{ display: 'flex', gap: 20, marginTop: 14, fontSize: 13, color: '#8A8A94', flexWrap: 'wrap' }}>
            <span>👁 <span style={{ color: 'white', fontWeight: 600 }}>{formatNumber(f.avg_views)}</span> avg views</span>
            {f.vs_median && <span style={{ color: f.vs_median >= 1.5 ? '#22c55e' : f.vs_median >= 1 ? '#f59e0b' : '#ef4444' }}>
              📈 {f.vs_median}× vs median
            </span>}
            {f.avg_punch && <span style={{ color: f.avg_punch >= 1 ? '#f59e0b' : '#707070' }}>
              👊 {f.avg_punch} punch
            </span>}
            {f.date_range && f.date_range.first && <span>
              📅 {new Date(f.date_range.first).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' })} → {new Date(f.date_range.last).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>}
          </div>
        </div>

        {/* Example videos */}
        <div style={{ background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2, padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white', margin: 0 }}>
              Example Titles ({sortedExamples.length})
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <ExSortBtn sortKey="views" label="Most Views" />
              <ExSortBtn sortKey="newest" label="Newest" />
              <ExSortBtn sortKey="oldest" label="Oldest" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 14 }}>
            {sortedExamples.map((ex, i) => (
              <div
                key={ex.video_id || i}
                style={{
                  display: 'flex', gap: 12, background: '#111114',
                  border: '1px solid #2A2A30', borderRadius: 2, padding: 12,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#3A3A44' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A2A30' }}
              >
                <a href={`https://youtube.com/watch?v=${ex.video_id}`} target="_blank" rel="noopener noreferrer"
                  style={{ flexShrink: 0 }}>
                  <img
                    src={`https://i.ytimg.com/vi/${ex.video_id}/hqdefault.jpg`}
                    alt={ex.title}
                    style={{ width: 160, height: 90, borderRadius: 2, objectFit: 'cover', display: 'block' }}
                  />
                </a>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <a href={`https://youtube.com/watch?v=${ex.video_id}`} target="_blank" rel="noopener noreferrer"
                    style={{
                      fontSize: 14, fontWeight: 600, color: '#EAEAF0', textDecoration: 'none',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                      overflow: 'hidden', lineHeight: 1.4,
                    }}
                    onMouseEnter={e => { e.target.style.color = '#B58AF6' }}
                    onMouseLeave={e => { e.target.style.color = '#EAEAF0' }}
                  >{ex.title}</a>
                  <div style={{ display: 'flex', gap: 10, fontSize: 12, color: '#8A8A94', alignItems: 'center', marginTop: 'auto' }}>
                    <span>{formatNumber(ex.views)} views</span>
                    {ex.published_at && (
                      <>
                        <span>•</span>
                        <span>{new Date(ex.published_at).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </>
                    )}
                    {ex.multiplier && (
                      <span style={{
                        background: ex.multiplier >= 2 ? '#22c55e22' : ex.multiplier >= 1 ? '#f59e0b22' : '#ef444422',
                        color: ex.multiplier >= 2 ? '#22c55e' : ex.multiplier >= 1 ? '#f59e0b' : '#ef4444',
                        padding: '2px 8px', borderRadius: 2, fontSize: 12, fontWeight: 700,
                      }}>{ex.multiplier}×</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Grid view
  return (
    <div>
      {/* Stats header */}
      <div style={{ marginBottom: '20px', color: '#8A8A94' }}>
        <span style={{ color: 'white', fontWeight: 700, fontSize: '18px' }}>{formulas.length} Recycled Formulas</span>
        {' '}detected across {new Set(formulas.map(f => f.channel_id)).size} channels
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20, alignItems: 'center', padding: '10px 14px', background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}>
        {[
          { id: 'repetitions', label: 'Most Repeated' },
          { id: 'avg_views', label: 'Highest Views' },
          { id: 'vs_median', label: 'Best vs Median' },
          { id: 'punch', label: 'Best Punch' }
        ].map(s => (
          <button
            key={s.id}
            onClick={() => setSortBy(s.id)}
            style={{
              padding: '6px 14px', borderRadius: 'var(--radius-pill)', border: 'none', cursor: 'pointer',
              fontWeight: 500, fontSize: 13,
              background: sortBy === s.id ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
              color: sortBy === s.id ? 'var(--bg-base)' : 'var(--text-secondary)',
              transition: 'all var(--transition-fast)'
            }}
          >{s.label}</button>
        ))}
        <select value={minReps} onChange={e => setMinReps(parseInt(e.target.value))}
          style={{ padding: '6px 28px 6px 12px', borderRadius: 'var(--radius-pill)', border: 'none', background: 'var(--bg-surface-hover)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer', appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23717171' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
          <option value={3}>3+ uses</option>
          <option value={5}>5+ uses</option>
          <option value={10}>10+ uses</option>
        </select>
        <select value={nicheFilter} onChange={e => setNicheFilter(e.target.value)}
          style={{ padding: '6px 28px 6px 12px', borderRadius: 'var(--radius-pill)', border: 'none', background: nicheFilter !== 'all' ? 'var(--text-primary)' : 'var(--bg-surface-hover)', color: nicheFilter !== 'all' ? 'var(--bg-base)' : 'var(--text-secondary)', fontSize: 13, fontWeight: 500, cursor: 'pointer', appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${nicheFilter !== 'all' ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
          <option value="all">All niches</option>
          {niches.map(n => <option key={n} value={n}>{n}</option>)}
        </select>

        <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />
        <span style={rfGroupLabelStyle}>TIME</span>
        {RF_TIME_OPTIONS.map(t => (
          <button key={t.key} onClick={() => setLocalTimeRange(t.key)} style={rfToggleBtnStyle(localTimeRange === t.key)}>{t.label}</button>
        ))}

        <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
        <span style={rfGroupLabelStyle}>MULTIPLIER</span>
        {RF_MULTIPLIER_PILLS.map(p => (
          <button key={p.key} onClick={() => setLocalMultiplierRange(prev => prev.includes(p.key) ? prev.filter(k => k !== p.key) : [...prev, p.key])}
            style={rfToggleBtnStyle(localMultiplierRange.includes(p.key), p.color)}>{p.label}</button>
        ))}
      </div>

      {/* Formula grid */}
      {formulas.length === 0 ? (
        <div style={{ color: '#5A5A64', textAlign: 'center', padding: '40px' }}>
          No recycled formulas found with current filters
        </div>
      ) : (
        <div className="recycled-formula-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <style>{`
            @media (max-width: 1100px) { .recycled-formula-grid { grid-template-columns: repeat(2, 1fr) !important; } }
            @media (max-width: 700px) { .recycled-formula-grid { grid-template-columns: 1fr !important; } }
          `}</style>
          {formulas.map((f, idx) => {
            const thumbVideoId = f.examples && f.examples.length > 0 ? f.examples[0].video_id : null
            const thumbUrl = thumbVideoId ? `https://i.ytimg.com/vi/${thumbVideoId}/hqdefault.jpg` : null
            const badgeColor = f.repetitions >= 5 ? '#f59e0b' : '#3b82f6'
            const badgeTextColor = f.repetitions >= 5 ? '#000' : '#fff'

            return (
              <div
                key={idx}
                onClick={() => setSelectedFormula(f)}
                style={{
                  background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
                  cursor: 'pointer', transition: 'all 0.2s',
                  display: 'flex', flexDirection: 'column', overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#B58AF6'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(181, 138, 246, 0.15)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#2A2A30'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                {/* Thumbnail */}
                <div style={{
                  position: 'relative', paddingTop: '56.25%',
                  background: '#111114', overflow: 'hidden', flexShrink: 0,
                }}>
                  {thumbUrl ? (
                    <img src={thumbUrl} alt="" style={{
                      position: 'absolute', inset: 0,
                      width: '100%', height: '100%',
                      objectFit: 'cover', display: 'block',
                    }} />
                  ) : (
                    <div style={{
                      position: 'absolute', inset: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#5A5A64', fontSize: 28,
                    }}>🔁</div>
                  )}
                  {/* Repetition badge top-right */}
                  <div style={{
                    position: 'absolute', top: 6, right: 6,
                    background: badgeColor, color: badgeTextColor,
                    fontSize: 12, fontWeight: 700,
                    padding: '3px 8px', borderRadius: 2,
                  }}>
                    {f.repetitions}× used
                  </div>
                </div>

                {/* Content */}
                <div style={{
                  padding: '8px 10px 10px',
                  display: 'flex', flexDirection: 'column', gap: 4,
                  minWidth: 0, flex: 1,
                }}>
                  {/* Template skeleton */}
                  <div style={{
                    fontSize: 15, fontWeight: 700, color: '#EAEAF0', lineHeight: 1.3,
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  }}>
                    {formatSkeleton(f.template_skeleton)}
                  </div>

                  {/* Channel + niche */}
                  <div style={{ fontSize: 12, color: '#8A8A94', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <a href={`https://youtube.com/channel/${f.channel_id}`} target="_blank" rel="noopener noreferrer"
                      style={{ color: '#60a5fa', textDecoration: 'none' }}
                      onClick={e => e.stopPropagation()}>
                      {f.channel_name}
                    </a>
                    {f.niche && <span style={{
                      background: '#B58AF622', color: '#B58AF6', padding: '1px 6px',
                      borderRadius: 2, fontSize: 10, fontWeight: 600,
                    }}>{f.niche}</span>}
                  </div>

                  {/* Stats row */}
                  <div style={{ fontSize: 11, color: '#5A5A64', marginTop: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span><span style={{ color: '#EAEAF0', fontWeight: 600 }}>{formatNumber(f.avg_views)}</span> avg</span>
                    {f.vs_median && <span style={{
                      color: f.vs_median >= 1.5 ? '#22c55e' : f.vs_median >= 1 ? '#f59e0b' : '#ef4444',
                      fontWeight: 600,
                    }}>{f.vs_median}× median</span>}
                    {f.avg_punch && <span style={{
                      color: f.avg_punch >= 1 ? '#f59e0b' : '#707070',
                    }}>{f.avg_punch} punch</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════

const OutliersRepeatWinners = () => {
  const { filters: globalFilters } = useFilters()
  const [channels, setChannels] = useState([])
  const [sharedPatterns, setSharedPatterns] = useState([])
  const [sharedPatternsTotal, setSharedPatternsTotal] = useState(0)
  const [niches, setNiches] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedChannel, setExpandedChannel] = useState(null)
  const filterBarRef = useRef(null)
  const [isFilterSticky, setIsFilterSticky] = useState(false)
  const [activeSubTab, setActiveSubTab] = useState('recycled')
  
  // Filters
  const [sort, setSort] = useState('outliers')
  const [selectedNiches, setSelectedNiches] = useState([])
  const [subRange, setSubRange] = useState('all')
  const [tierFilter, setTierFilter] = useState('all')
  const [search, setSearch] = useState('')
  
  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalChannels, setTotalChannels] = useState(0)

  // Sticky filter bar
  useEffect(() => {
    const handleScroll = () => {
      if (filterBarRef.current) {
        const rect = filterBarRef.current.getBoundingClientRect()
        setIsFilterSticky(rect.top <= 0)
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    fetchNiches()
    fetchSharedPatterns()
  }, [])

  // Sync global niche filter into local niche selection
  useEffect(() => {
    if (globalFilters.niche !== 'all') {
      const nicheLabel = NICHE_LABELS[globalFilters.niche] || globalFilters.niche
      setSelectedNiches([nicheLabel])
      setPage(1)
    }
  }, [globalFilters.niche])

  // Sync global search into local search
  useEffect(() => {
    setSearch(globalFilters.searchQuery || '')
    setPage(1)
  }, [globalFilters.searchQuery])

  // Sync global channelSize → local subRange
  useEffect(() => {
    if (globalFilters.channelSize && globalFilters.channelSize !== 'all') {
      // Map global channelSize keys to local subRange keys
      const mapping = {
        'under-100k': '50k-100k', // closest match
        '100k-500k': '100k-500k',
        '500k-1m': '500k-1m',
        '1m-5m': '1m+',
        '5m+': '1m+',
      }
      setSubRange(mapping[globalFilters.channelSize] || 'all')
      setPage(1)
    } else {
      setSubRange('all')
    }
  }, [globalFilters.channelSize])

  // Sync global sortBy → local sort
  useEffect(() => {
    if (globalFilters.sortBy) {
      const mapping = {
        'multiplier': 'avg_multiplier',
        'views': 'outliers',
        'newest': 'outliers',
        'oldest': 'outliers',
      }
      if (mapping[globalFilters.sortBy]) {
        setSort(mapping[globalFilters.sortBy])
        setPage(1)
      }
    }
  }, [globalFilters.sortBy])

  useEffect(() => {
    fetchChannels()
  }, [sort, selectedNiches, subRange, tierFilter, search, page, globalFilters.multiplierRange, globalFilters.timeRange, globalFilters.viewRange])

  const fetchNiches = async () => {
    try {
      const res = await fetch('/api/repeat-winners/niches')
      const data = await res.json()
      setNiches(data.niches || [])
    } catch (err) {
      console.error('Failed to fetch niches:', err)
    }
  }

  const fetchSharedPatterns = async () => {
    try {
      const res = await fetch('/api/repeat-winners/shared-patterns')
      const data = await res.json()
      setSharedPatterns(data.patterns || [])
      setSharedPatternsTotal(data.total_patterns_found || data.patterns.length)
    } catch (err) {
      console.error('Failed to fetch shared patterns:', err)
    }
  }

  const fetchChannels = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('sort', sort)
      params.append('page', page)
      params.append('limit', 50) // Increased to 50 per page
      
      if (selectedNiches.length > 0) {
        params.append('niche', selectedNiches.join(','))
      }
      
      if (subRange !== 'all') {
        const ranges = {
          '50k-100k': [50000, 100000],
          '100k-500k': [100000, 500000],
          '500k-1m': [500000, 1000000],
          '1m+': [1000000, 999999999],
        }
        const [min, max] = ranges[subRange] || [0, 999999999]
        params.append('sub_min', min)
        params.append('sub_max', max)
      }
      
      if (tierFilter !== 'all') {
        params.append('min_tier', tierFilter)
      }
      
      if (search) {
        params.append('search', search)
      }

      const res = await fetch(`/api/repeat-winners/leaderboard?${params}`)
      const data = await res.json()
      
      // Apply global filters client-side for fields not handled by API
      let filtered = data.channels || []
      
      // Multiplier range filter
      if (globalFilters.multiplierRange && globalFilters.multiplierRange.length > 0) {
        filtered = filtered.filter(c => {
          const m = c.avg_multiplier
          if (m == null) return true
          return globalFilters.multiplierRange.some(range => {
            if (range === 'notable') return m >= 3 && m < 5
            if (range === 'strong') return m >= 5 && m < 10
            if (range === 'viral') return m >= 10 && m < 20
            if (range === 'mega') return m >= 20
            return true
          })
        })
      }
      
      // Time range filter on latest_outlier_date
      if (globalFilters.timeRange && globalFilters.timeRange !== 'all') {
        const daysMap = { '1d': 1, '7d': 7, '30d': 30, '90d': 90, '1y': 365 }
        const days = daysMap[globalFilters.timeRange]
        if (days) {
          const cutoff = Date.now() - days * 86400000
          filtered = filtered.filter(c => {
            const d = c.latest_outlier_date || c.last_outlier_date
            if (!d) return true
            return new Date(d).getTime() >= cutoff
          })
        }
      }
      
      // View range filter on avg_views or total_views
      if (globalFilters.viewRange && globalFilters.viewRange !== 'all') {
        const bounds = { 'under-100k': [0, 100000], '100k-500k': [100000, 500000], '500k-1m': [500000, 1000000], '1m+': [1000000, Infinity] }
        const [min, max] = bounds[globalFilters.viewRange] || [0, Infinity]
        filtered = filtered.filter(c => {
          const v = c.avg_views || 0
          return v >= min && v < max
        })
      }
      
      setChannels(filtered)
      setTotalPages(data.pagination?.total_pages || 1)
      setTotalChannels(filtered.length)
    } catch (err) {
      console.error('Failed to fetch channels:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleNiche = (nicheLabel) => {
    setSelectedNiches(prev => 
      prev.includes(nicheLabel) 
        ? prev.filter(n => n !== nicheLabel)
        : [...prev, nicheLabel]
    )
    setPage(1)
  }

  const getRankBorderColor = (rank) => {
    if (rank === 1) return '#eab308' // gold
    if (rank === 2) return '#707070' // silver
    if (rank === 3) return '#cd7f32' // bronze
    return 'transparent'
  }

  const getRankEmoji = (rank) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return null
  }

  const handleExpandChannel = (channelId) => {
    // Only one expanded at a time — collapse previous
    if (expandedChannel === channelId) {
      setExpandedChannel(null)
    } else {
      setExpandedChannel(channelId)
    }
  }

  if (loading && channels.length === 0) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{ marginBottom: 24 }}>
          <SkeletonCard />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4, 5].map(i => <SkeletonCard key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif" }}>
      {/* Header with total */}
      {totalChannels > 0 && (
        <div style={{ marginBottom: 16, padding: '0 20px' }}>
          <h2 style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 700,
            color: '#EAEAF0',
            fontFamily: "'Inter', sans-serif"
          }}>
            {totalChannels} repeat winner{totalChannels !== 1 ? 's' : ''} across {niches.length} niche{niches.length !== 1 ? 's' : ''}
          </h2>
        </div>
      )}

      {/* Sub-tab Navigation */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', padding: '0 20px' }}>
        {[
          { id: 'leaderboard', label: 'Top Channels' },
          { id: 'recycled', label: 'Recycled Formulas' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '2px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14px',
              background: activeSubTab === tab.id ? '#f59e0b' : '#1B1B1F',
              color: activeSubTab === tab.id ? '#000' : '#707070',
              transition: 'all 0.2s'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Leaderboard Tab Content */}
      {activeSubTab === 'leaderboard' && (
        <>
          {/* Shared Winning Patterns Section */}
          <div style={{ padding: '0 20px' }}>
            <SharedPatternsSection patterns={sharedPatterns} loading={false} totalCount={sharedPatternsTotal} />
          </div>

          {/* Filter Bar (Sticky) */}
      <div
        ref={filterBarRef}
        style={{
          background: '#1B1B1F',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 2,
          padding: 20,
          marginBottom: 24,
          margin: '0 20px 24px',
          position: isFilterSticky ? 'sticky' : 'relative',
          top: isFilterSticky ? 0 : 'auto',
          zIndex: isFilterSticky ? 100 : 'auto',
          boxShadow: isFilterSticky ? '0 4px 12px rgba(0,0,0,0.3)' : 'none',
        }}
      >
        {/* Legend for tier colors */}
        <div style={{ marginBottom: 16, padding: '8px 12px', background: '#1B1B1F', borderRadius: 2, fontSize: 11, color: '#8A8A94' }}>
          <span style={{ fontWeight: 700, marginRight: 12 }}>Tier Legend:</span>
          <span style={{ color: TIER_COLORS['mega-viral'], marginRight: 8 }}>🔴 Mega-viral</span>
          <span style={{ color: TIER_COLORS['viral'], marginRight: 8 }}>🟠 Viral</span>
          <span style={{ color: TIER_COLORS['strong'], marginRight: 8 }}>🟢 Strong</span>
          <span style={{ color: TIER_COLORS['notable'] }}>🟡 Notable</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {/* Sort */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#8A8A94', marginBottom: 8 }}>
              Sort By
            </label>
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#1B1B1F',
                color: '#EAEAF0',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 2,
                padding: '8px 12px',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <option value="outliers">Most Outliers</option>
              <option value="win_rate">Highest Win Rate</option>
              <option value="avg_multiplier">Highest Avg Multiplier</option>
              <option value="mega_viral">Most Mega-Viral</option>
            </select>
          </div>

          {/* Subscriber Range */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#8A8A94', marginBottom: 8 }}>
              Subscriber Range
            </label>
            <select
              value={subRange}
              onChange={(e) => { setSubRange(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#1B1B1F',
                color: '#EAEAF0',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 2,
                padding: '8px 12px',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <option value="all">All</option>
              <option value="50k-100k">50K-100K</option>
              <option value="100k-500k">100K-500K</option>
              <option value="500k-1m">500K-1M</option>
              <option value="1m+">1M+</option>
            </select>
          </div>

          {/* Tier Filter */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#8A8A94', marginBottom: 8 }}>
              Tier Filter
            </label>
            <select
              value={tierFilter}
              onChange={(e) => { setTierFilter(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#1B1B1F',
                color: '#EAEAF0',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 2,
                padding: '8px 12px',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <option value="all">All</option>
              <option value="mega-viral">Has Mega-Viral</option>
              <option value="viral">Has Viral</option>
              <option value="strong">Has Strong</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#8A8A94', marginBottom: 8 }}>
              Search Channel
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Channel name..."
              style={{
                width: '100%',
                background: '#1B1B1F',
                color: '#EAEAF0',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 2,
                padding: '8px 12px',
                fontSize: 13,
              }}
            />
          </div>
        </div>

        {/* Niche Pills */}
        {niches.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#8A8A94', marginBottom: 8 }}>
              Filter by Niche
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {niches.map(niche => {
                const isActive = selectedNiches.includes(niche.label)
                return (
                  <button
                    key={niche.id}
                    onClick={() => toggleNiche(niche.label)}
                    style={{
                      background: isActive ? '#eab308' : 'transparent',
                      border: `1px solid ${isActive ? '#eab308' : 'rgba(255,255,255,0.1)'}`,
                      color: isActive ? '#1B1B1F' : '#707070',
                      padding: '6px 12px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {niche.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Channel Leaderboard */}
      <div style={{ padding: '0 20px' }}>
        {channels.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            background: '#1B1B1F',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 2,
          }}>
            <p style={{ fontSize: 16, color: '#EAEAF0', marginBottom: 8, fontFamily: "'Inter', sans-serif" }}>
              No repeat winners detected yet
            </p>
            <p style={{ fontSize: 13, color: '#8A8A94' }}>
              {selectedNiches.length > 0 
                ? `No repeat winners in ${selectedNiches.join(', ')} with current filters` 
                : 'Scan more channels to find repeat winners...'}
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {channels.map((channel, index) => {
                const rank = (page - 1) * 50 + index + 1
                const isExpanded = expandedChannel === channel.channel_id
                const rankEmoji = getRankEmoji(rank)

                return (
                  <div
                    key={channel.channel_id}
                    style={{
                      background: '#1B1B1F',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderLeft: `3px solid ${getRankBorderColor(rank)}`,
                      borderRadius: 2,
                      overflow: 'hidden',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      if (!isExpanded) {
                        e.currentTarget.style.borderColor = 'rgba(234, 179, 8, 0.2)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isExpanded) {
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                      }
                    }}
                  >
                    <div
                      onClick={() => handleExpandChannel(channel.channel_id)}
                      style={{
                        padding: 20,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                      }}
                    >
                      {/* Rank */}
                      <div style={{
                        fontSize: rank <= 3 ? 22 : 18,
                        fontWeight: 700,
                        color: rank <= 3 ? '#eab308' : '#999999',
                        minWidth: 50,
                        textAlign: 'center',
                      }}>
                        {rankEmoji && <span style={{ marginRight: 4 }}>{rankEmoji}</span>}
                        #{rank}
                      </div>

                      {/* Channel Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                          <a
                            href={`https://youtube.com/channel/${channel.channel_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              margin: 0,
                              fontSize: 18,
                              fontWeight: 700,
                              color: '#EAEAF0',
                              textDecoration: 'none',
                              fontFamily: "'Inter', sans-serif",
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.color = '#eab308'
                              const icon = e.target.querySelector('.external-icon')
                              if (icon) icon.style.opacity = '1'
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.color = '#000000'
                              const icon = e.target.querySelector('.external-icon')
                              if (icon) icon.style.opacity = '0'
                            }}
                          >
                            {channel.channel_name}
                            <span className="external-icon" style={{ fontSize: 12, opacity: 0, transition: 'opacity 0.2s' }}>↗</span>
                          </a>
                          <span style={{
                            background: getNicheColor(channel.niche) + '22',
                            color: getNicheColor(channel.niche),
                            padding: '4px 10px',
                            borderRadius: 2,
                            fontSize: 11,
                            fontWeight: 700,
                          }}>
                            {channel.niche}
                          </span>
                          {channel.subscriber_count > 0 && (
                            <span style={{ fontSize: 12, color: '#5A5A64' }}>
                              {channel.subscriber_count_formatted} subs
                            </span>
                          )}
                        </div>

                        {/* Stats Row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 13, marginBottom: 8, flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ color: '#8A8A94' }}>{channel.outlier_text}</span>
                          </div>
                          <div>
                            <span style={{ color: '#8A8A94' }}>Win Rate: </span>
                            <span style={{
                              color: channel.win_rate > 20 ? '#eab308' : channel.win_rate === 0 ? '#999999' : '#000000',
                              fontWeight: 700
                            }}>
                              {channel.win_rate > 0 ? `${channel.win_rate.toFixed(1)}%` : 'N/A'}
                            </span>
                            <span style={{ color: '#5A5A64', fontSize: 11, marginLeft: 4 }}>
                              ({channel.video_text})
                            </span>
                          </div>
                          <div>
                            <span style={{ color: '#8A8A94' }}>Avg: </span>
                            <span style={{ color: getMultiplierColor(channel.avg_multiplier), fontWeight: 700 }}>
                              {channel.avg_multiplier.toFixed(1)}×
                            </span>
                          </div>
                        </div>

                        {/* Best Title (Full Width, Clickable) */}
                        <a
                          href={`https://youtube.com/watch?v=${channel.best_hit_video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'block',
                            fontSize: 13,
                            color: '#EAEAF0',
                            textDecoration: 'none',
                            marginTop: 4,
                            padding: '8px 12px',
                            background: '#1B1B1F',
                            borderRadius: 2,
                            borderLeft: `3px solid ${getMultiplierColor(channel.best_hit_multiplier)}`,
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.background = '#1B1B1F'
                            e.target.style.color = '#eab308'
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.background = '#1B1B1F'
                            e.target.style.color = '#333333'
                          }}
                        >
                          <span style={{ color: '#8A8A94', fontSize: 11, marginRight: 8 }}>Best hit:</span>
                          <span style={{ fontWeight: 600 }}>{channel.best_hit_title}</span>
                          <span style={{ color: getMultiplierColor(channel.best_hit_multiplier), fontWeight: 700, marginLeft: 8 }}>
                            {channel.best_hit_multiplier.toFixed(1)}×
                          </span>
                        </a>

                        {/* Tier Breakdown Bar with Tooltip */}
                        <div style={{ marginTop: 10 }}>
                          <div style={{ display: 'flex', gap: 2, height: 8, borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
                            {channel.mega_count > 0 && (
                              <div
                                style={{
                                  flex: channel.mega_count,
                                  background: TIER_COLORS['mega-viral'],
                                  height: '100%',
                                }}
                                title={`${channel.mega_count} mega-viral (${((channel.mega_count / channel.outlier_count) * 100).toFixed(0)}%)`}
                              />
                            )}
                            {channel.viral_count > 0 && (
                              <div
                                style={{
                                  flex: channel.viral_count,
                                  background: TIER_COLORS['viral'],
                                  height: '100%',
                                }}
                                title={`${channel.viral_count} viral (${((channel.viral_count / channel.outlier_count) * 100).toFixed(0)}%)`}
                              />
                            )}
                            {channel.strong_count > 0 && (
                              <div
                                style={{
                                  flex: channel.strong_count,
                                  background: TIER_COLORS['strong'],
                                  height: '100%',
                                }}
                                title={`${channel.strong_count} strong (${((channel.strong_count / channel.outlier_count) * 100).toFixed(0)}%)`}
                              />
                            )}
                            {channel.notable_count > 0 && (
                              <div
                                style={{
                                  flex: channel.notable_count,
                                  background: TIER_COLORS['notable'],
                                  height: '100%',
                                }}
                                title={`${channel.notable_count} notable (${((channel.notable_count / channel.outlier_count) * 100).toFixed(0)}%)`}
                              />
                            )}
                          </div>
                          {/* Count text below bar */}
                          <div style={{ fontSize: 10, color: '#5A5A64', display: 'flex', gap: 8 }}>
                            {channel.mega_count > 0 && <span>{channel.mega_count}🔴</span>}
                            {channel.viral_count > 0 && <span>{channel.viral_count}🟠</span>}
                            {channel.strong_count > 0 && <span>{channel.strong_count}🟢</span>}
                            {channel.notable_count > 0 && <span>{channel.notable_count}🟡</span>}
                          </div>
                        </div>
                      </div>

                      {/* Expand Icon */}
                      <svg
                        width="20" height="20" viewBox="0 0 20 20" fill="#94a3b8"
                        style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', flexShrink: 0 }}
                      >
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>

                    {/* Expanded View */}
                    {isExpanded && <ExpandedChannelView channel={channel} />}
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ textAlign: 'center', marginTop: 24 }}>
                <div style={{ fontSize: 13, color: '#8A8A94', marginBottom: 12 }}>
                  Page {page} of {totalPages}
                </div>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                  <button
                    onClick={() => {
                      setPage(p => Math.max(1, p - 1))
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    disabled={page === 1}
                    style={{
                      background: page === 1 ? '#1B1B1F' : 'rgba(234, 179, 8, 0.1)',
                      border: '1px solid rgba(234, 179, 8, 0.3)',
                      color: page === 1 ? '#999999' : '#eab308',
                      padding: '10px 20px',
                      borderRadius: 2,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: page === 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => {
                      setPage(p => p + 1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    disabled={page >= totalPages}
                    style={{
                      background: page >= totalPages ? '#1B1B1F' : 'rgba(234, 179, 8, 0.1)',
                      border: '1px solid rgba(234, 179, 8, 0.3)',
                      color: page >= totalPages ? '#999999' : '#eab308',
                      padding: '10px 20px',
                      borderRadius: 2,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
        </>
      )}

      {/* Recycled Formulas Tab Content */}
      {activeSubTab === 'recycled' && (
        <div style={{ padding: '0 20px' }}>
          <RecycledFormulas />
        </div>
      )}
    </div>
  )
}

export default OutliersRepeatWinners
