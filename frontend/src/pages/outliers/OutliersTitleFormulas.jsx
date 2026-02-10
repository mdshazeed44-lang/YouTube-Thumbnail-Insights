import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useNavigate } from 'react-router-dom'
// Note: Channel size filter for formulas requires backend support to include subscriber_count

const NICHE_COLORS = {
  Gaming: '#9333ea',
  Tech: '#0ea5e9',
  Finance: 'var(--success)',
  Fitness: 'var(--warning)',
  Entertainment: '#ec4899',
  Education: '#6366f1',
  Food: 'var(--danger)',
  'Self-Improvement': 'var(--accent)',
  Beauty: '#f472b6',
  Music: 'var(--accent)',
  Sports: '#fb923c',
  News: '#60a5fa',
}

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const getMultiplierColor = (multiplier) => {
  if (multiplier >= 5) return 'var(--success)' // green
  if (multiplier >= 3) return '#fbbf24' // yellow
  return 'var(--text-muted)' // gray
}

const OutliersTitleFormulas = () => {
  const { niche: globalNiche } = useNiche()
  const navigate = useNavigate()
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedFormula, setExpandedFormula] = useState(null)
  const [days, setDays] = useState(90)
  const [sortBy, setSortBy] = useState('channels') // 'channels', 'multiplier', 'videos'
  const [selectedNiche, setSelectedNiche] = useState('')
  const [channelSizeFilter, setChannelSizeFilter] = useState('all')
  const [availableNiches, setAvailableNiches] = useState([])

  // Set selected niche from global context on mount/change
  useEffect(() => {
    if (globalNiche) {
      setSelectedNiche(globalNiche)
    }
  }, [globalNiche])

  useEffect(() => {
    fetchFormulas()
  }, [days])

  const fetchFormulas = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/title-formulas?days=${days}`)
      const data = await response.json()
      let formulaData = data.formulas || []
      
      // Extract unique niches for filter
      const nichesSet = new Set()
      formulaData.forEach(formula => {
        formula.niches.forEach(niche => nichesSet.add(niche))
      })
      setAvailableNiches([...nichesSet].sort())
      
      // Apply sorting
      formulaData = sortFormulas(formulaData, sortBy)
      
      setAllFormulas(formulaData)
    } catch (error) {
      console.error('Failed to fetch title formulas:', error)
      setAllFormulas([])
    } finally {
      setLoading(false)
    }
  }

  const sortFormulas = (formulaData, sortType) => {
    const sorted = [...formulaData]
    if (sortType === 'multiplier') {
      sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
    } else if (sortType === 'videos') {
      sorted.sort((a, b) => b.video_count - a.video_count)
    } else {
      // Default: by channels
      sorted.sort((a, b) => b.channel_count - a.channel_count)
    }
    return sorted
  }

  useEffect(() => {
    if (allFormulas.length > 0) {
      setAllFormulas(sortFormulas(allFormulas, sortBy))
    }
  }, [sortBy])

  // Filter formulas by selected niche
  const formulas = selectedNiche
    ? allFormulas.filter(formula => formula.niches.includes(selectedNiche))
    : allFormulas

  const toggleFormula = (formula) => {
    setExpandedFormula(expandedFormula === formula ? null : formula)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '4px solid #1e1e2e',
          borderTop: '4px solid #a855f7',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)' }}>Loading formulas...</p>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    )
  }

  return (
    <div>
      {/* Header & Filters */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Niche:</label>
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="">All Niches</option>
              {availableNiches.map(niche => (
                <option key={niche} value={niche}>{niche}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Time Range:</label>
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="180">Last 180 days</option>
              <option value="365">Last year</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="channels">Most Channels</option>
              <option value="multiplier">Highest Multiplier</option>
              <option value="videos">Most Videos</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Channel Size:</label>
            <select
              value={channelSizeFilter}
              onChange={(e) => setChannelSizeFilter(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
              disabled
              title="Channel size filter requires backend support"
            >
              <option value="all">All Sizes</option>
              <option value="under-10k">Under 10K</option>
              <option value="10k-100k">10K-100K</option>
              <option value="100k-500k">100K-500K</option>
              <option value="500k-1m">500K-1M</option>
              <option value="1m-plus">1M+</option>
            </select>
          </div>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          {formulas.length} proven title formula{formulas.length !== 1 ? 's' : ''}
          {selectedNiche && ` in ${selectedNiche}`}
        </p>
      </div>

      {/* Formula List */}
      {formulas.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-card)',
          border: '1px solid #1e1e2e',
          borderRadius: 'var(--radius-card)',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🧬</div>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>
            No formulas found
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Try adjusting the time range
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {formulas.map((formula, idx) => {
            const isCrossNiche = formula.niches.length >= 5
            const groupedByChannel = {}
            
            // Group videos by channel
            if (expandedFormula === formula.formula_template) {
              formula.example_titles.forEach(video => {
                if (!groupedByChannel[video.channel_name]) {
                  groupedByChannel[video.channel_name] = []
                }
                groupedByChannel[video.channel_name].push(video)
              })
            }

            return (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-card)',
                  border: isCrossNiche ? '2px solid #fbbf24' : '1px solid #1e1e2e',
                  borderRadius: 'var(--radius-card)',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (!isCrossNiche) e.currentTarget.style.borderColor = 'var(--bg-elevated)'
                }}
                onMouseLeave={(e) => {
                  if (!isCrossNiche) e.currentTarget.style.borderColor = 'var(--bg-elevated)'
                }}
              >
                {/* Formula Header */}
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <h3 style={{
                          fontSize: 22,
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          margin: 0,
                          letterSpacing: '-0.5px',
                        }}>
                          {formula.formula_template}
                        </h3>
                        {formula.confidence_label && (
                          <span style={{
                            fontSize: 11,
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-card)',
                            background: formula.confidence_label.includes('⭐') 
                              ? '#fbbf2444' 
                              : formula.confidence_label.includes('📊')
                                ? '#60a5fa44'
                                : '#6b728044',
                            color: formula.confidence_label.includes('⭐')
                              ? '#fbbf24'
                              : formula.confidence_label.includes('📊')
                                ? '#60a5fa'
                                : 'var(--text-secondary)',
                            fontWeight: 700,
                          }}>
                            {formula.confidence_label}
                          </span>
                        )}
                        {isCrossNiche && (
                          <span style={{
                            fontSize: 11,
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-card)',
                            background: '#fbbf2444',
                            color: '#fbbf24',
                            fontWeight: 700,
                          }}>
                            🔥 Cross-Niche
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate('/generator', { state: { formula: formula.formula_template } })
                        }}
                        style={{
                          background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                          color: 'var(--text-primary)',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.transform = 'translateY(-2px)'
                          e.target.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.4)'
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.transform = 'translateY(0)'
                          e.target.style.boxShadow = 'none'
                        }}
                      >
                        Use This Formula →
                      </button>
                    </div>
                    <div
                      onClick={() => toggleFormula(formula.formula_template)}
                      style={{
                        fontSize: 20,
                        color: 'var(--text-muted)',
                        transition: 'transform 0.2s',
                        transform: expandedFormula === formula.formula_template ? 'rotate(180deg)' : 'rotate(0deg)',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                    >
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div
                    onClick={() => toggleFormula(formula.formula_template)}
                    style={{
                      display: 'flex',
                      gap: 16,
                      fontSize: 14,
                      marginBottom: 14,
                      flexWrap: 'wrap',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Channels: </span>
                      <span style={{ color: '#60a5fa', fontWeight: 700 }}>{formula.channel_count}</span>
                    </div>
                    <span style={{ color: 'var(--bg-elevated)' }}>|</span>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Videos: </span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{formula.video_count}</span>
                    </div>
                    <span style={{ color: 'var(--bg-elevated)' }}>|</span>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Avg Multiplier: </span>
                      <span style={{
                        display: 'inline-block',
                        background: formula.avg_multiplier >= 5 ? '#10b98122' : formula.avg_multiplier >= 3 ? '#fbbf2422' : '#6b728022',
                        color: getMultiplierColor(formula.avg_multiplier),
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '13px',
                      }}>
                        {formula.avg_multiplier}×
                      </span>
                    </div>
                  </div>

                  {/* Niche Pills */}
                  <div
                    onClick={() => toggleFormula(formula.formula_template)}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 8, cursor: 'pointer' }}
                  >
                    {formula.niches.map((niche) => (
                      <span
                        key={niche}
                        style={{
                          fontSize: 11,
                          padding: '5px 12px',
                          borderRadius: 'var(--radius-card)',
                          background: (NICHE_COLORS[niche] || '#4b5563') + '22',
                          color: NICHE_COLORS[niche] || 'var(--text-secondary)',
                          fontWeight: 600,
                        }}
                      >
                        {niche}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Expanded: Show example titles grouped by channel */}
                {expandedFormula === formula.formula_template && (
                  <div style={{
                    borderTop: '1px solid #1e1e2e',
                    background: 'var(--bg-primary)',
                    padding: 20,
                  }}>
                    {/* Performance by Channel Size */}
                    {formula.size_breakdown && formula.size_breakdown.length > 0 && (
                      <div style={{ marginBottom: 24 }}>
                        <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
                          Performance by Channel Size:
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {formula.size_breakdown.map((breakdown, idx) => {
                            const isHighPerformance = breakdown.avg_multiplier >= formula.avg_multiplier;
                            return (
                              <div
                                key={breakdown.tier}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 14px',
                                  background: isHighPerformance ? '#10b98111' : 'var(--bg-card)',
                                  border: `1px solid ${isHighPerformance ? '#10b98133' : 'var(--bg-elevated)'}`,
                                  borderRadius: 'var(--radius-badge)',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                  <span style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: isHighPerformance ? 'var(--success)' : 'var(--text-primary)',
                                    minWidth: 100,
                                  }}>
                                    {breakdown.tier}
                                  </span>
                                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                    {breakdown.video_count} video{breakdown.video_count !== 1 ? 's' : ''}
                                  </span>
                                </div>
                                <span style={{
                                  fontSize: 14,
                                  fontWeight: 700,
                                  color: getMultiplierColor(breakdown.avg_multiplier),
                                  background: getMultiplierColor(breakdown.avg_multiplier) + '22',
                                  padding: '4px 10px',
                                  borderRadius: 'var(--radius-badge)',
                                }}>
                                  {breakdown.avg_multiplier}× avg
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {formula.size_breakdown.length > 0 && (
                          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12, marginBottom: 0 }}>
                            {(() => {
                              const bestTier = [...formula.size_breakdown].sort((a, b) => b.avg_multiplier - a.avg_multiplier)[0];
                              return `Works best for ${bestTier.tier} channels (${bestTier.avg_multiplier}× avg multiplier)`;
                            })()}
                          </p>
                        )}
                      </div>
                    )}

                    <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16 }}>
                      Example Videos:
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {Object.entries(groupedByChannel).map(([channelName, videos]) => (
                        <div key={channelName}>
                          <div style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--accent)',
                            marginBottom: 10,
                            paddingBottom: 6,
                            borderBottom: '1px solid #1e1e2e',
                          }}>
                            {channelName}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {videos.map((video) => (
                              <div
                                key={video.video_id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  justifyContent: 'space-between',
                                  gap: 16,
                                  padding: 14,
                                  background: 'var(--bg-card)',
                                  border: '1px solid #1e1e2e',
                                  borderRadius: 'var(--radius-badge)',
                                }}
                              >
                                <div style={{ flex: 1 }}>
                                  <a
                                    href={`https://youtube.com/watch?v=${video.video_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      fontSize: 14,
                                      fontWeight: 600,
                                      color: 'var(--text-primary)',
                                      textDecoration: 'none',
                                      display: 'block',
                                      marginBottom: 6,
                                    }}
                                    onMouseEnter={(e) => e.target.style.color = 'var(--accent)'}
                                    onMouseLeave={(e) => e.target.style.color = 'var(--text-primary)'}
                                  >
                                    {video.title}
                                  </a>
                                  <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                                    <span>{formatNumber(video.views)} views</span>
                                    {video.published_at && (
                                      <span>{new Date(video.published_at).toLocaleDateString()}</span>
                                    )}
                                  </div>
                                </div>
                                <div style={{
                                  background: video.multiplier >= 5 ? '#10b98122' : video.multiplier >= 3 ? '#fbbf2422' : '#6b728022',
                                  color: getMultiplierColor(video.multiplier),
                                  padding: '8px 14px',
                                  borderRadius: '10px',
                                  fontSize: 18,
                                  fontWeight: 700,
                                  whiteSpace: 'nowrap',
                                }}>
                                  {video.multiplier.toFixed(1)}×
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default OutliersTitleFormulas
