import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useNavigate } from 'react-router-dom'

// NICHE COLORS - Now using CSS variables
const NICHE_COLORS = {
  Gaming: 'var(--niche-gaming)',        // #9333ea
  Tech: 'var(--niche-tech)',            // #0ea5e9
  Finance: 'var(--niche-finance)',      // #22c55e
  Fitness: 'var(--niche-fitness)',      // #f59e0b
  Entertainment: 'var(--niche-entertainment)', // #ec4899
  Education: 'var(--niche-education)',  // #6366f1
  Food: 'var(--niche-food)',            // #ef4444
  'Self-Improvement': 'var(--niche-self-improvement)', // #8b5cf6
  Beauty: 'var(--niche-beauty)',        // #f472b6
  Music: 'var(--niche-music)',          // #a78bfa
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
  if (multiplier >= 3) return '#fbbf24' // yellow/gold
  return 'var(--text-muted)' // gray
}

// NEW: Parse formula template and render with styled chips
const FormulaTemplate = ({ template, fontSize = 18 }) => {
  // Split by [...] pattern
  const parts = template.split(/(\[.*?\])/)
  
  return (
    <div style={{ 
      fontSize: `${fontSize}px`, 
      lineHeight: 1.3,
      fontFamily: 'var(--font-display)',
      display: 'flex',
      flexWrap: 'wrap',
      gap: '6px',
      alignItems: 'center'
    }}>
      {parts.map((part, idx) => {
        if (part.match(/^\[.*?\]$/)) {
          // Variable placeholder - render as chip
          return (
            <span
              key={idx}
              style={{
                background: 'var(--accent-subtle)',
                color: 'var(--accent)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 600,
                fontSize: `${fontSize - 2}px`,
              }}
            >
              {part}
            </span>
          )
        } else if (part.trim()) {
          // Fixed structural word
          return (
            <span key={idx} style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {part}
            </span>
          )
        }
        return null
      })}
    </div>
  )
}

const OutliersTitleFormulas = () => {
  const { niche: globalNiche } = useNiche()
  const navigate = useNavigate()
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedFormula, setExpandedFormula] = useState(null)
  const [days, setDays] = useState(90)
  const [sortBy, setSortBy] = useState('best-for-my-niche') // NEW: default to niche-aware sort
  const [selectedNiche, setSelectedNiche] = useState('')
  const [searchQuery, setSearchQuery] = useState('') // NEW: search filter
  const [availableNiches, setAvailableNiches] = useState([])
  const [proofSortBy, setProofSortBy] = useState('multiplier') // multiplier, views, date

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
      
      setAllFormulas(formulaData)
    } catch (error) {
      console.error('Failed to fetch title formulas:', error)
      setAllFormulas([])
    } finally {
      setLoading(false)
    }
  }

  // NEW: Sort formulas with niche-aware logic
  const sortFormulas = (formulaData, sortType, targetNiche) => {
    const sorted = [...formulaData]
    
    if (sortType === 'best-for-my-niche' && targetNiche) {
      // Sort by: in niche first, then by multiplier
      sorted.sort((a, b) => {
        const aInNiche = a.niches.includes(targetNiche)
        const bInNiche = b.niches.includes(targetNiche)
        
        if (aInNiche && !bInNiche) return -1
        if (!aInNiche && bInNiche) return 1
        
        // Both in or both out - sort by multiplier
        return b.avg_multiplier - a.avg_multiplier
      })
    } else if (sortType === 'multiplier') {
      sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
    } else if (sortType === 'videos') {
      sorted.sort((a, b) => b.video_count - a.video_count)
    } else {
      // Default: by channels
      sorted.sort((a, b) => b.channel_count - a.channel_count)
    }
    
    return sorted
  }

  // NEW: Filter by search query
  const filterBySearch = (formulaData, query) => {
    if (!query.trim()) return formulaData
    const lowerQuery = query.toLowerCase()
    return formulaData.filter(f => 
      f.formula_template.toLowerCase().includes(lowerQuery)
    )
  }

  // Filter formulas by selected niche and search
  let formulas = selectedNiche
    ? allFormulas.filter(formula => formula.niches.includes(selectedNiche))
    : allFormulas
  
  formulas = filterBySearch(formulas, searchQuery)
  formulas = sortFormulas(formulas, sortBy, selectedNiche || globalNiche)

  // NEW: Calculate quick stats
  const highConfidenceCount = formulas.filter(f => 
    f.confidence_label && f.confidence_label.includes('⭐')
  ).length
  const crossNicheCount = formulas.filter(f => f.niches.length >= 5).length
  const topFormula = formulas.length > 0 ? formulas[0] : null

  // NEW: Determine tier for each formula
  const getFormulaTier = (index, formula) => {
    if (index < 3 && (formula.confidence_label?.includes('⭐') || formula.niches.length >= 5)) {
      return 'top'
    }
    if (index < 8) return 'middle'
    return 'lower'
  }

  const toggleFormula = (formulaTemplate) => {
    setExpandedFormula(expandedFormula === formulaTemplate ? null : formulaTemplate)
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
      {/* NEW: Quick Stats Bar */}
      {formulas.length > 0 && (
        <div style={{
          fontSize: 12, /* was 13px */
          color: 'var(--text-secondary)',
          marginBottom: 8, /* was 16px */
          padding: '8px 12px', /* was 12px 16px */
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
        }}>
          {formulas.length} proven formula{formulas.length !== 1 ? 's' : ''} · {highConfidenceCount} High Confidence · {crossNicheCount} Cross-Niche
          {topFormula && ` · Top: ${topFormula.formula_template} at ${topFormula.avg_multiplier}×`}
        </div>
      )}

      {/* Header & Filters */}
      <div style={{ marginBottom: 20 }}>
        {/* NEW: Search Bar */}
        <div style={{ marginBottom: 8, /* was 16px */ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search formulas... (e.g., 'tried', 'vs', 'how to')"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 40px 12px 16px',
              fontSize: 14,
              outline: 'none',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: 18,
                padding: 4,
              }}
            >
              ×
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, /* was 12px */ flexWrap: 'wrap', alignItems: 'center' }}>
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
              {(selectedNiche || globalNiche) && (
                <option value="best-for-my-niche">Best for My Niche</option>
              )}
              <option value="channels">Most Channels</option>
              <option value="multiplier">Highest Multiplier</option>
              <option value="videos">Most Videos</option>
            </select>
          </div>
        </div>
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
            {searchQuery ? 'Try a different search term' : 'Try adjusting the time range'}
          </p>
        </div>
      ) : (
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 8 /* was 12px */ }}>
          {formulas.map((formula, idx) => {
            const tier = getFormulaTier(idx, formula)
            const isCrossNiche = formula.niches.length >= 5
            const isHighConfidence = formula.confidence_label && formula.confidence_label.includes('⭐')
            const isExpanded = expandedFormula === formula.formula_template
            
            // NEW: Check if untapped in user's niche
            const userNiche = selectedNiche || globalNiche
            const isUntappedInNiche = userNiche && !formula.niches.includes(userNiche)

            // Group proof videos by channel
            const groupedByChannel = {}
            if (formula.example_titles) {
              formula.example_titles.forEach(video => {
                if (!groupedByChannel[video.channel_name]) {
                  groupedByChannel[video.channel_name] = []
                }
                groupedByChannel[video.channel_name].push(video)
              })
            }

            // Sort proof videos
            const sortProofVideos = (videos) => {
              const sorted = [...videos]
              if (proofSortBy === 'views') {
                sorted.sort((a, b) => b.views - a.views)
              } else if (proofSortBy === 'date') {
                sorted.sort((a, b) => {
                  const dateA = a.published_at ? new Date(a.published_at) : new Date(0)
                  const dateB = b.published_at ? new Date(b.published_at) : new Date(0)
                  return dateB - dateA
                })
              } else {
                // Default: multiplier
                sorted.sort((a, b) => b.multiplier - a.multiplier)
              }
              return sorted
            }

            // Get proof videos for display (top 2-3 for TOP tier when not expanded)
            const allProofVideos = Object.values(groupedByChannel).flat()
            const sortedProofVideos = sortProofVideos(allProofVideos)
            const defaultProofCount = tier === 'top' ? 3 : 0
            const showAllProof = expandedFormula === formula.formula_template

            // LOWER tier: compact single-row card
            if (tier === 'lower') {
              return (
                <div
                  key={idx}
                  onClick={() => toggleFormula(formula.formula_template)}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-card)',
                    padding: '16px', /* was 16px 20px */
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 20,
                    transition: 'border-color 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-default)'}
                >
                  <div style={{ flex: 1 }}>
                    <FormulaTemplate template={formula.formula_template} fontSize={16} />
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    fontSize: 13,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-secondary)',
                  }}>
                    <span>📺 {formula.channel_count}</span>
                    <span>·</span>
                    <span>🎬 {formula.video_count}</span>
                    <span>·</span>
                    <span style={{ color: getMultiplierColor(formula.avg_multiplier) }}>
                      📈 {formula.avg_multiplier}×
                    </span>
                    <svg 
                      width="16" 
                      height="16" 
                      viewBox="0 0 20 20" 
                      fill="var(--text-muted)"
                      style={{
                        transition: 'transform 0.2s',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    >
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              )
            }

            // TOP & MIDDLE tier: full cards
            const cardClass = tier === 'top' ? 'card-featured' : ''
            const padding = tier === 'top' ? 20 : 16 /* was 28 : 20 */
            const templateFontSize = tier === 'top' ? 20 : 18

            return (
              <div
                key={idx}
                className={cardClass}
                style={{
                  background: 'var(--bg-card)',
                  border: tier === 'top' && !isCrossNiche 
                    ? '1px solid var(--border-default)' 
                    : isCrossNiche 
                      ? '2px solid #fbbf24' 
                      : '1px solid var(--border-default)',
                  borderLeft: tier === 'top' ? '3px solid var(--accent)' : undefined,
                  borderRadius: 'var(--radius-card)',
                  overflow: 'hidden',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (!isCrossNiche && tier !== 'top') {
                    e.currentTarget.style.borderColor = 'var(--bg-elevated)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isCrossNiche && tier !== 'top') {
                    e.currentTarget.style.borderColor = 'var(--border-default)'
                  }
                }}
              >
                {/* Formula Header */}
                <div style={{ padding }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                        <FormulaTemplate template={formula.formula_template} fontSize={templateFontSize} />
                        
                        {/* NEW: Improved badges */}
                        {isHighConfidence && (
                          <span style={{
                            fontSize: 10, /* was 11px */
                            padding: '2px 8px', /* was 4px 10px */
                            borderRadius: 'var(--radius-pill)',
                            background: 'var(--accent)',
                            color: '#0c1222',
                            fontWeight: 600,
                            boxShadow: '0 0 10px rgba(240,165,0,0.3)',
                          }}>
                            ⭐ High Confidence
                          </span>
                        )}
                        {isCrossNiche && (
                          <span style={{
                            fontSize: 10, /* was 11px */
                            padding: '2px 8px', /* was 4px 10px */
                            borderRadius: 'var(--radius-pill)',
                            background: 'linear-gradient(135deg, #fb923c 0%, #ef4444 100%)',
                            color: 'white',
                            fontWeight: 600,
                          }}>
                            🔥 Cross-Niche
                          </span>
                        )}
                        {formula.confidence_label && formula.confidence_label.includes('📊') && (
                          <span style={{
                            fontSize: 10, /* was 11px */
                            padding: '2px 8px', /* was 4px 10px */
                            borderRadius: 'var(--radius-pill)',
                            background: 'transparent',
                            border: '1px solid var(--border-default)',
                            color: 'var(--text-muted)',
                            fontWeight: 600,
                          }}>
                            📊 Emerging
                          </span>
                        )}
                        {isUntappedInNiche && (
                          <span style={{
                            fontSize: 10, /* was 11px */
                            padding: '2px 8px', /* was 4px 10px */
                            borderRadius: 'var(--radius-pill)',
                            background: '#6366f133',
                            color: '#6366f1',
                            fontWeight: 600,
                          }}>
                            💎 Untapped in {userNiche}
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
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                    >
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>

                  {/* NEW: Improved Stats Row */}
                  <div
                    onClick={() => toggleFormula(formula.formula_template)}
                    style={{
                      display: 'flex',
                      gap: 8, /* was 12px */
                      fontSize: 12, /* was 13px */
                      marginBottom: 14,
                      flexWrap: 'wrap',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>📺 {formula.channel_count}</span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span>🎬 {formula.video_count}</span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: getMultiplierColor(formula.avg_multiplier) }}>
                      📈 {formula.avg_multiplier}×
                    </span>
                  </div>

                  {/* Niche Pills - NEW: Using CSS variables */}
                  <div
                    onClick={() => toggleFormula(formula.formula_template)}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 4, /* was 8px */ cursor: 'pointer' }}
                  >
                    {formula.niches.map((niche) => (
                      <span
                        key={niche}
                        style={{
                          fontSize: 10, /* was 11px */
                          padding: '2px 8px', /* was 5px 12px */
                          borderRadius: 'var(--radius-pill)',
                          background: (NICHE_COLORS[niche] || '#4b5563') + '22',
                          color: NICHE_COLORS[niche] || 'var(--text-secondary)',
                          fontWeight: 600,
                        }}
                      >
                        {niche}
                      </span>
                    ))}
                  </div>

                  {/* NEW: Top-tier cards show 8-10 proof videos by default in COMPACT format */}
                  {tier === 'top' && !isExpanded && sortedProofVideos.length > 0 && (
                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
                        Top Proof Videos:
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                        {sortedProofVideos.slice(0, 10).map((video) => (
                          <a
                            key={video.video_id}
                            href={`https://youtube.com/watch?v=${video.video_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '4px 0',
                              borderBottom: '1px solid var(--border-subtle)',
                              textDecoration: 'none',
                              transition: 'background 150ms',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
                              e.currentTarget.querySelector('.video-title').style.color = 'var(--accent)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent'
                              e.currentTarget.querySelector('.video-title').style.color = 'white'
                            }}
                          >
                            <span
                              className="video-title"
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: 'white',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: '60%',
                                transition: 'color 150ms',
                              }}
                            >
                              {video.title}
                            </span>
                            <span style={{
                              fontSize: 12,
                              color: 'var(--text-muted)',
                              flexShrink: 0,
                              padding: '0 12px',
                            }}>
                              — {video.channel_name} · {formatNumber(video.views)} views
                            </span>
                            <span style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: getMultiplierColor(video.multiplier),
                              flexShrink: 0,
                            }}>
                              {video.multiplier}×
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* NEW: Expandable Proof Section */}
                {isExpanded && (
                  <div style={{
                    borderTop: '1px solid var(--border-default)',
                    background: 'var(--bg-primary)',
                    padding: 20,
                    animation: 'expandHeight 200ms ease',
                  }}>
                    {/* Performance by Channel Size */}
                    {formula.size_breakdown && formula.size_breakdown.length > 0 && (
                      <div style={{ marginBottom: 24 }}>
                        <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
                          Performance by Channel Size:
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {formula.size_breakdown.map((breakdown) => {
                            const isHighPerformance = breakdown.avg_multiplier >= formula.avg_multiplier
                            return (
                              <div
                                key={breakdown.tier}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 14px',
                                  background: isHighPerformance ? '#10b98111' : 'var(--bg-card)',
                                  border: `1px solid ${isHighPerformance ? '#10b98133' : 'var(--border-default)'}`,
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
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {/* Proof Videos Section */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                      <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
                        Proof Videos ({sortedProofVideos.length}):
                      </h4>
                      
                      {/* Sort controls */}
                      <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                        <button
                          onClick={() => setProofSortBy('multiplier')}
                          style={{
                            background: proofSortBy === 'multiplier' ? 'var(--accent)' : 'transparent',
                            color: proofSortBy === 'multiplier' ? '#0c1222' : 'var(--text-muted)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-badge)',
                            padding: '4px 10px',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          Multiplier
                        </button>
                        <button
                          onClick={() => setProofSortBy('views')}
                          style={{
                            background: proofSortBy === 'views' ? 'var(--accent)' : 'transparent',
                            color: proofSortBy === 'views' ? '#0c1222' : 'var(--text-muted)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-badge)',
                            padding: '4px 10px',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          Views
                        </button>
                        <button
                          onClick={() => setProofSortBy('date')}
                          style={{
                            background: proofSortBy === 'date' ? 'var(--accent)' : 'transparent',
                            color: proofSortBy === 'date' ? '#0c1222' : 'var(--text-muted)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-badge)',
                            padding: '4px 10px',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          Date
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {Object.entries(groupedByChannel).map(([channelName, videos]) => {
                        const sortedChannelVideos = sortProofVideos(videos)
                        const displayCount = showAllProof ? sortedChannelVideos.length : Math.min(10, sortedChannelVideos.length)
                        
                        return (
                          <div key={channelName}>
                            <div style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: 'var(--accent)',
                              marginBottom: 10,
                              paddingBottom: 6,
                              borderBottom: '1px solid var(--border-default)',
                            }}>
                              {channelName} ({videos.length})
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                              {sortedChannelVideos.slice(0, displayCount).map((video) => (
                                <div
                                  key={video.video_id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    justifyContent: 'space-between',
                                    gap: 16,
                                    padding: 14,
                                    background: 'var(--bg-card)',
                                    border: '1px solid var(--border-default)',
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
                                    {video.multiplier}×
                                  </div>
                                </div>
                              ))}
                              
                              {/* Show more button */}
                              {sortedChannelVideos.length > 10 && !showAllProof && (
                                <button
                                  onClick={(e) => { e.stopPropagation() }}
                                  style={{
                                    background: 'transparent',
                                    border: '1px solid var(--border-default)',
                                    color: 'var(--text-secondary)',
                                    padding: '8px 16px',
                                    borderRadius: 'var(--radius-badge)',
                                    cursor: 'pointer',
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  Show {sortedChannelVideos.length - 10} more videos
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <style>
        {`
          @keyframes expandHeight {
            from {
              opacity: 0;
              max-height: 0;
            }
            to {
              opacity: 1;
              max-height: 2000px;
            }
          }
        `}
      </style>
    </div>
  )
}

export default OutliersTitleFormulas
