import React, { useState, useEffect } from 'react'

// ═══════════════════════════════════════════════════════════════════
// TIER & NICHE COLORS
// ═══════════════════════════════════════════════════════════════════

const TIER_COLORS = {
  'mega-viral': '#f97316', // orange
  'viral': '#f59e0b',      // gold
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
  'Cars': '#64748b',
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
  return NICHE_COLORS[niche] || '#64748b'
}

// ═══════════════════════════════════════════════════════════════════
// SHARED PATTERNS SECTION
// ═══════════════════════════════════════════════════════════════════

const SharedPatternsSection = ({ patterns, loading }) => {
  const [expanded, setExpanded] = useState(true)

  if (loading) {
    return (
      <div style={{
        background: '#1e293b',
        border: '1px solid rgba(234, 179, 8, 0.2)',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
      }}>
        <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading shared patterns...</div>
      </div>
    )
  }

  if (!patterns || patterns.length === 0) return null

  return (
    <div style={{
      background: '#1e293b',
      border: '1px solid rgba(234, 179, 8, 0.2)',
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 24,
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: '16px 20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: expanded ? '1px solid rgba(255,255,255,0.05)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>✨</span>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#eab308' }}>
              Shared Winning Patterns
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
              Formulas used by {patterns.length} different repeat winner channels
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
        <div style={{ padding: '16px 20px' }}>
          {patterns.slice(0, 10).map((pattern, i) => (
            <div
              key={i}
              style={{
                padding: '12px 0',
                borderBottom: i < Math.min(patterns.length, 10) - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                      {pattern.pattern_template}
                    </span>
                    <span style={{
                      background: '#eab30822',
                      color: '#eab308',
                      padding: '2px 8px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                    }}>
                      {pattern.channel_count} channels
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>
                    Avg {pattern.avg_multiplier.toFixed(1)}× multiplier
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    {pattern.channels.slice(0, 5).join(', ')}
                    {pattern.channels.length > 5 && ` +${pattern.channels.length - 5} more`}
                  </div>
                </div>
                <button
                  style={{
                    background: 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: '#eab308',
                    padding: '6px 12px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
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
                  Use This Formula →
                </button>
              </div>
            </div>
          ))}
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
    { id: 'patterns', label: 'Winning Formats', icon: '🧬' },
    { id: 'outliers', label: 'Outlier Videos', icon: '🎥' },
    { id: 'insights', label: 'Channel Insights', icon: '📊' },
  ]

  return (
    <div style={{
      borderTop: '1px solid rgba(255,255,255,0.06)',
      background: '#0f172a',
      padding: 20,
    }}>
      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid #eab308' : '2px solid transparent',
              color: activeTab === tab.id ? '#eab308' : '#94a3b8',
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ marginRight: 6 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'patterns' && (
        <div>
          {loading.patterns ? (
            <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading patterns...</div>
          ) : patterns.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: 14 }}>
              Not enough data for pattern analysis (need 3+ outliers)
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {patterns.map((pattern, i) => (
                <div
                  key={i}
                  style={{
                    background: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8,
                    padding: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                        {pattern.template}
                      </span>
                      {pattern.is_proven && (
                        <span style={{
                          background: '#22c55e22',
                          color: '#22c55e',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}>
                          ✓ Proven Formula
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 12, color: '#94a3b8' }}>
                        {pattern.count} videos
                      </span>
                      <span style={{
                        background: '#eab30822',
                        color: '#eab308',
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 700,
                      }}>
                        avg {pattern.avg_multiplier.toFixed(1)}×
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {pattern.matching_videos.map((video, j) => (
                      <div
                        key={j}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 0',
                          borderTop: j > 0 ? '1px solid rgba(255,255,255,0.03)' : 'none',
                        }}
                      >
                        <a
                          href={`https://youtube.com/watch?v=${video.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            flex: 1,
                            fontSize: 13,
                            color: '#cbd5e1',
                            textDecoration: 'none',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={(e) => e.target.style.color = '#eab308'}
                          onMouseLeave={(e) => e.target.style.color = '#cbd5e1'}
                        >
                          {video.title}
                        </a>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 16 }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>
                            {formatNumber(video.views)}
                          </span>
                          <span style={{
                            color: TIER_COLORS[video.tier],
                            fontSize: 13,
                            fontWeight: 700,
                            minWidth: 45,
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
            <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading outliers...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {outliers.map((video, i) => (
                <a
                  key={i}
                  href={`https://youtube.com/watch?v=${video.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'block',
                    background: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8,
                    overflow: 'hidden',
                    textDecoration: 'none',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(234, 179, 8, 0.3)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}
                >
                  <div style={{
                    position: 'relative',
                    paddingBottom: '56.25%',
                    background: '#000',
                  }}>
                    <img
                      src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`}
                      alt={video.title}
                      style={{
                        position: 'absolute',
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: 4,
                      right: 4,
                      background: 'rgba(0,0,0,0.8)',
                      padding: '2px 6px',
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#fff',
                    }}>
                      {formatDuration(video.duration_seconds)}
                    </div>
                  </div>
                  <div style={{ padding: 12 }}>
                    <div style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#f8fafc',
                      marginBottom: 8,
                      lineHeight: 1.4,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}>
                      {video.title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        {formatNumber(video.views)} views • {formatDate(video.published_at)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          background: TIER_COLORS[video.tier] + '22',
                          color: TIER_COLORS[video.tier],
                          padding: '2px 6px',
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                        }}>
                          {video.tier}
                        </span>
                        <span style={{
                          color: '#eab308',
                          fontSize: 13,
                          fontWeight: 700,
                        }}>
                          {video.multiplier.toFixed(1)}×
                        </span>
                      </div>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'insights' && (
        <div>
          {loading.insights ? (
            <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading insights...</div>
          ) : insights ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8,
                padding: 16,
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Median Views</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc' }}>
                  {formatNumber(insights.median_views)}
                </div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8,
                padding: 16,
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Videos Scanned</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc' }}>
                  {insights.total_videos_scanned}
                </div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8,
                padding: 16,
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Outlier Rate</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: insights.outlier_rate > 20 ? '#eab308' : '#f8fafc' }}>
                  {insights.outlier_rate.toFixed(1)}%
                </div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8,
                padding: 16,
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Growth Trend</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
                  {insights.growth_trend === 'improving' ? '📈 Improving' : 
                   insights.growth_trend === 'declining' ? '📉 Declining' : 
                   '➡️ Stable'}
                </div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8,
                padding: 16,
                gridColumn: 'span 2',
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>Tier Breakdown</div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {Object.entries(insights.tier_breakdown).map(([tier, count]) => (
                    <div key={tier} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: TIER_COLORS[tier],
                      }} />
                      <span style={{ fontSize: 13, color: '#cbd5e1' }}>
                        {tier}: {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {insights.most_active_month && (
                <div style={{
                  background: '#1e293b',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8,
                  padding: 16,
                  gridColumn: 'span 2',
                }}>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Most Active Month</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
                    {insights.most_active_month} ({insights.most_active_month_count} outliers)
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════

const OutliersRepeatWinners = () => {
  const [channels, setChannels] = useState([])
  const [sharedPatterns, setSharedPatterns] = useState([])
  const [niches, setNiches] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedChannel, setExpandedChannel] = useState(null)
  
  // Filters
  const [sort, setSort] = useState('outliers')
  const [selectedNiches, setSelectedNiches] = useState([])
  const [subRange, setSubRange] = useState('all')
  const [tierFilter, setTierFilter] = useState('all')
  const [search, setSearch] = useState('')
  
  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    fetchNiches()
    fetchSharedPatterns()
  }, [])

  useEffect(() => {
    fetchChannels()
  }, [sort, selectedNiches, subRange, tierFilter, search, page])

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
      params.append('limit', 20)
      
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
      setChannels(data.channels || [])
      setTotalPages(data.pagination?.total_pages || 1)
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
    if (rank === 2) return '#94a3b8' // silver
    if (rank === 3) return '#cd7f32' // bronze
    return 'transparent'
  }

  if (loading && channels.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '4px solid #1e293b',
          borderTop: '4px solid #eab308',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: '#94a3b8' }}>Loading repeat winners...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div>
      {/* Shared Winning Patterns Section */}
      <SharedPatternsSection patterns={sharedPatterns} loading={false} />

      {/* Filter Bar */}
      <div style={{
        background: '#1e293b',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {/* Sort */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>
              Sort By
            </label>
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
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
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>
              Subscriber Range
            </label>
            <select
              value={subRange}
              onChange={(e) => { setSubRange(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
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
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>
              Tier Filter
            </label>
            <select
              value={tierFilter}
              onChange={(e) => { setTierFilter(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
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
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>
              Search Channel
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Channel name..."
              style={{
                width: '100%',
                background: '#0f172a',
                color: '#f8fafc',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 13,
              }}
            />
          </div>
        </div>

        {/* Niche Pills */}
        {niches.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 8 }}>
              Filter by Niche
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {niches.map(niche => (
                <button
                  key={niche.id}
                  onClick={() => toggleNiche(niche.label)}
                  style={{
                    background: selectedNiches.includes(niche.label) ? getNicheColor(niche.label) + '33' : 'transparent',
                    border: `1px solid ${selectedNiches.includes(niche.label) ? getNicheColor(niche.label) : 'rgba(255,255,255,0.1)'}`,
                    color: selectedNiches.includes(niche.label) ? getNicheColor(niche.label) : '#94a3b8',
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
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Channel Leaderboard */}
      {channels.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#1e293b',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
          <p style={{ fontSize: 16, color: '#f8fafc', marginBottom: 8 }}>
            No repeat winners found
          </p>
          <p style={{ fontSize: 13, color: '#94a3b8' }}>
            {selectedNiches.length > 0 ? `No repeat winners in ${selectedNiches.join(', ')} yet` : 'Scanning channels... check back soon'}
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {channels.map((channel, index) => {
              const rank = (page - 1) * 20 + index + 1
              const isExpanded = expandedChannel === channel.channel_id

              return (
                <div
                  key={channel.channel_id}
                  style={{
                    background: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderLeft: `3px solid ${getRankBorderColor(rank)}`,
                    borderRadius: 12,
                    overflow: 'hidden',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(234, 179, 8, 0.2)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}
                >
                  <div
                    onClick={() => setExpandedChannel(isExpanded ? null : channel.channel_id)}
                    style={{
                      padding: 20,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                    }}
                  >
                    {/* Rank */}
                    <div style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: rank <= 3 ? '#eab308' : '#64748b',
                      minWidth: 40,
                    }}>
                      #{rank}
                    </div>

                    {/* Channel Info */}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
                          {channel.channel_name}
                        </h3>
                        <span style={{
                          background: getNicheColor(channel.niche) + '22',
                          color: getNicheColor(channel.niche),
                          padding: '4px 10px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}>
                          {channel.niche}
                        </span>
                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          {channel.subscriber_count_formatted} subs
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 13 }}>
                        <div>
                          <span style={{ color: '#94a3b8' }}>Outliers: </span>
                          <span style={{ color: '#f8fafc', fontWeight: 700 }}>{channel.outlier_count}</span>
                        </div>
                        <div>
                          <span style={{ color: '#94a3b8' }}>Win Rate: </span>
                          <span style={{
                            color: channel.win_rate > 20 ? '#eab308' : '#f8fafc',
                            fontWeight: 700
                          }}>
                            {channel.win_rate.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#94a3b8' }}>Best: </span>
                          <span style={{ color: '#22c55e', fontWeight: 700 }}>
                            {channel.best_hit_multiplier.toFixed(1)}× — {channel.best_hit_title.slice(0, 40)}
                            {channel.best_hit_title.length > 40 ? '...' : ''}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#94a3b8' }}>Avg: </span>
                          <span style={{ color: '#eab308', fontWeight: 700 }}>
                            {channel.avg_multiplier.toFixed(1)}×
                          </span>
                        </div>
                      </div>
                      {/* Tier Mini Bar */}
                      <div style={{ marginTop: 8, display: 'flex', gap: 2, height: 6, borderRadius: 3, overflow: 'hidden' }}>
                        {channel.mega_count > 0 && (
                          <div style={{
                            flex: channel.mega_count,
                            background: TIER_COLORS['mega-viral'],
                            height: '100%',
                          }} title={`${channel.mega_count} mega-viral`} />
                        )}
                        {channel.viral_count > 0 && (
                          <div style={{
                            flex: channel.viral_count,
                            background: TIER_COLORS['viral'],
                            height: '100%',
                          }} title={`${channel.viral_count} viral`} />
                        )}
                        {channel.strong_count > 0 && (
                          <div style={{
                            flex: channel.strong_count,
                            background: TIER_COLORS['strong'],
                            height: '100%',
                          }} title={`${channel.strong_count} strong`} />
                        )}
                        {channel.notable_count > 0 && (
                          <div style={{
                            flex: channel.notable_count,
                            background: TIER_COLORS['notable'],
                            height: '100%',
                          }} title={`${channel.notable_count} notable`} />
                        )}
                      </div>
                    </div>

                    {/* Expand Icon */}
                    <svg
                      width="20" height="20" viewBox="0 0 20 20" fill="#94a3b8"
                      style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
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

          {/* Load More / Pagination */}
          {totalPages > 1 && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>
                Page {page} of {totalPages}
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    background: page === 1 ? '#1e293b' : 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: page === 1 ? '#64748b' : '#eab308',
                    padding: '8px 16px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: page === 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  ← Previous
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= totalPages}
                  style={{
                    background: page >= totalPages ? '#1e293b' : 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    color: page >= totalPages ? '#64748b' : '#eab308',
                    padding: '8px 16px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  }}
                >
                  Load More →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default OutliersRepeatWinners
