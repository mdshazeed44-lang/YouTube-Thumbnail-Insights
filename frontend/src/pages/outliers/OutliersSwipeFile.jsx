import React, { useState, useEffect, useMemo } from 'react'
import OutliersPatterns from './OutliersPatterns'

const OutliersSwipeFile = () => {
  const [patterns, setPatterns] = useState([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('score')
  const [nicheFilter, setNicheFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showRawData, setShowRawData] = useState(false)

  // Fetch patterns from API
  useEffect(() => {
    const fetchPatterns = async () => {
      setLoading(true)
      try {
        const response = await fetch(`/api/patterns/discovered?limit=200&sort_by=${sortBy}`)
        const data = await response.json()
        setPatterns(data.patterns || [])
      } catch (error) {
        console.error('Error fetching patterns:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPatterns()
  }, [sortBy])

  // Get all unique niches from patterns
  const allNiches = useMemo(() => {
    const nicheSet = new Set()
    patterns.forEach(pattern => {
      if (pattern.niche_ids && Array.isArray(pattern.niche_ids)) {
        pattern.niche_ids.forEach(niche => nicheSet.add(niche))
      }
    })
    return Array.from(nicheSet).sort()
  }, [patterns])

  // Format niche for display
  const formatNiche = (niche) => {
    return niche
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  // Filter patterns by niche and search
  const filteredPatterns = useMemo(() => {
    let filtered = patterns

    // Niche filter
    if (nicheFilter !== 'all') {
      filtered = filtered.filter(pattern => 
        pattern.niche_ids && pattern.niche_ids.includes(nicheFilter)
      )
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(pattern => {
        const templateLabel = (pattern.template_label || '').toLowerCase()
        const label = (pattern.label || '').toLowerCase()
        return templateLabel.includes(query) || label.includes(query)
      })
    }

    return filtered
  }, [patterns, nicheFilter, searchQuery])

  // Calculate stats
  const stats = useMemo(() => {
    const channelSet = new Set()
    const nicheSet = new Set()
    
    filteredPatterns.forEach(pattern => {
      if (pattern.channel_count) channelSet.add(pattern.channel_count)
      if (pattern.niche_ids) {
        pattern.niche_ids.forEach(niche => nicheSet.add(niche))
      }
    })

    return {
      formulaCount: filteredPatterns.length,
      channelCount: filteredPatterns.reduce((sum, p) => sum + (p.channel_count || 0), 0),
      nicheCount: nicheSet.size
    }
  }, [filteredPatterns])

  const sortOptions = [
    { id: 'score', label: 'Top Score' },
    { id: 'avg_multiplier', label: 'Highest Multiplier' },
    { id: 'avg_punch_score', label: 'Best Punch' },
    { id: 'title_count', label: 'Most Used' },
    { id: 'niche_count', label: 'Widest Reach' }
  ]

  const getConfidenceColor = (confidence) => {
    switch (confidence) {
      case 'high': return '#22c55e'
      case 'medium': return '#f59e0b'
      case 'low': return '#999999'
      default: return '#999999'
    }
  }

  return (
    <div>
      {/* Controls Bar */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        background: 'rgba(15, 15, 15, 0.95)',
        backdropFilter: 'blur(8px)',
        padding: '12px 0',
        marginBottom: 24,
        borderBottom: '1px solid var(--border-default)'
      }}>
        {/* Sort + Filters — single row */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}>
          {sortOptions.map(option => (
            <button
              key={option.id}
              onClick={() => setSortBy(option.id)}
              style={{
                background: sortBy === option.id ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                color: sortBy === option.id ? 'var(--bg-base)' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 14px',
                borderRadius: 'var(--radius-pill)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
                fontFamily: 'inherit'
              }}
            >
              {option.label}
            </button>
          ))}

          <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

          {/* Niche Filter */}
          <select
            value={nicheFilter}
            onChange={(e) => setNicheFilter(e.target.value)}
            style={{
              background: nicheFilter !== 'all' ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
              color: nicheFilter !== 'all' ? 'var(--bg-base)' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-pill)',
              padding: '6px 28px 6px 12px',
              fontSize: 13,
              fontWeight: 500,
              fontFamily: 'inherit',
              cursor: 'pointer',
              appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${nicheFilter !== 'all' ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 10px center',
            }}
          >
            <option value="all">All niches</option>
            {allNiches.map(niche => (
              <option key={niche} value={niche}>
                {formatNiche(niche)}
              </option>
            ))}
          </select>

          {/* Search Box */}
          <input
            type="text"
            placeholder="Search patterns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'var(--bg-surface-hover)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-pill)',
              padding: '8px 12px',
              color: 'var(--text-primary)',
              fontSize: 13,
              fontFamily: 'inherit',
              flex: '1',
              minWidth: 200,
              padding: '6px 14px',
            }}
          />
        </div>
      </div>

      {/* Stats Header */}
      <div style={{
        marginBottom: 24,
        fontSize: 18,
        fontWeight: 600,
        color: '#fff'
      }}>
        <strong>{stats.formulaCount}</strong> Proven Formulas across{' '}
        <strong>{stats.channelCount}</strong> channels and{' '}
        <strong>{stats.nicheCount}</strong> niches
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: '#8A8A94' }}>
          Loading patterns...
        </div>
      )}

      {/* Pattern Cards Grid */}
      {!loading && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: 16
        }}>
          {filteredPatterns.map(pattern => (
            <div
              key={pattern.id}
              style={{
                background: '#1B1B1F',
                border: '1px solid #2A2A30',
                borderRadius: 2,
                padding: 20,
                transition: 'all 200ms ease',
                cursor: 'default'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              {/* Template Label */}
              <div style={{
                fontSize: 18,
                fontWeight: 700,
                color: '#fff',
                marginBottom: 12,
                lineHeight: 1.3
              }}>
                {pattern.template_label || pattern.label}
              </div>

              {/* Stats Row */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                fontSize: 13,
                marginBottom: 12,
                color: '#8A8A94'
              }}>
                <span style={{ color: '#f59e0b', fontWeight: 600 }}>
                  🔥 {(pattern.avg_multiplier || 0).toFixed(1)}× avg
                </span>
                {pattern.avg_punch_score > 0 && (
                  <span style={{ fontWeight: 600 }}>
                    👊 {(pattern.avg_punch_score || 0).toFixed(2)} punch
                  </span>
                )}
                <span>📊 {pattern.title_count || 0} videos</span>
                <span>📺 {pattern.channel_count || 0} channels</span>
              </div>

              {/* Confidence Badge */}
              <div style={{ marginBottom: 12 }}>
                <span style={{
                  background: getConfidenceColor(pattern.confidence),
                  color: '#fff',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {pattern.confidence || 'medium'}
                </span>
              </div>

              {/* Example Title */}
              {pattern.examples && pattern.examples.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{
                    fontSize: 13,
                    fontStyle: 'italic',
                    color: '#8A8A94',
                    marginBottom: 4,
                    lineHeight: 1.4
                  }}>
                    "{pattern.examples[0].title}"
                  </div>
                  <div style={{
                    fontSize: 11,
                    color: '#5A5A64'
                  }}>
                    {pattern.examples[0].channel}
                  </div>
                </div>
              )}

              {/* Niche Tags */}
              {pattern.niche_ids && pattern.niche_ids.length > 0 && (
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginTop: 12
                }}>
                  {pattern.niche_ids.slice(0, 5).map((niche, idx) => (
                    <span
                      key={idx}
                      style={{
                        background: '#1B1B1F',
                        color: '#8A8A94',
                        padding: '4px 8px',
                        borderRadius: 2,
                        fontSize: 11,
                        fontWeight: 500
                      }}
                    >
                      {formatNiche(niche)}
                    </span>
                  ))}
                  {pattern.niche_ids.length > 5 && (
                    <span
                      style={{
                        background: '#1B1B1F',
                        color: '#8A8A94',
                        padding: '4px 8px',
                        borderRadius: 2,
                        fontSize: 11,
                        fontWeight: 500
                      }}
                    >
                      +{pattern.niche_ids.length - 5} more
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredPatterns.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: 60,
          color: '#5A5A64'
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
            No patterns found
          </div>
          <div style={{ fontSize: 14 }}>
            Try adjusting your filters or search query
          </div>
        </div>
      )}

      {/* Raw Data Toggle Section */}
      <div style={{
        marginTop: 40,
        borderTop: '1px solid #2A2A30',
        paddingTop: 20
      }}>
        <button
          onClick={() => setShowRawData(!showRawData)}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#5A5A64',
            fontSize: 14,
            cursor: 'pointer',
            padding: '8px 0',
            fontFamily: 'inherit',
            textDecoration: 'none',
            transition: 'all 150ms ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.textDecoration = 'underline'
          }}
          onMouseLeave={(e) => {
            e.target.style.textDecoration = 'none'
          }}
        >
          📊 Raw Pattern Data {showRawData ? '▼' : '▶'}
        </button>

        {showRawData && (
          <div style={{ marginTop: 20 }}>
            <OutliersPatterns />
          </div>
        )}
      </div>
    </div>
  )
}

export default OutliersSwipeFile
