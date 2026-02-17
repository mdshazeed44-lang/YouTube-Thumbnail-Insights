import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useGlobalFilters } from '../../context/GlobalFiltersContext'
import { getNicheColor, getNicheStyle } from '../../utils/designHelpers'
// Global filters removed — using local inline filters only

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const formatDate = (dateStr) => {
  if (!dateStr) return 'Unknown'
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const getMultiplierColor = (multiplier) => {
  if (multiplier >= 5) return 'var(--success)' // green
  if (multiplier >= 3) return '#fbbf24' // yellow
  return 'var(--text-muted)' // gray
}

const NG_MULTIPLIER_PILLS = [
  { key: 'notable', label: '3-5×', min: 3, max: 5, color: '#22c55e' },
  { key: 'strong', label: '5-10×', min: 5, max: 10, color: '#3b82f6' },
  { key: 'viral', label: '10-20×', min: 10, max: 20, color: '#a855f7' },
  { key: 'mega', label: '20×+', min: 20, max: Infinity, color: '#eab308' },
]
const ngToggleBtnStyle = (active, activeColor) => ({
  padding: '4px 10px', fontSize: 11, fontWeight: 600,
  border: '1px solid ' + (active ? (activeColor || '#B58AF6') : '#2A2A30'),
  borderRadius: 5, background: active ? (activeColor || '#B58AF6') : 'transparent',
  color: active ? '#fff' : '#8A8A94', cursor: 'pointer',
  transition: 'all 0.15s', whiteSpace: 'nowrap',
})
const ngGroupLabelStyle = { fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }

const OutliersNicheGaps = () => {
  const { niche: globalNiche } = useNiche()
  const { recency, viewRange, appendToUrl } = useGlobalFilters()
  const [niches, setNiches] = useState([])
  const [selectedNiche, setSelectedNiche] = useState('')
  const [rawUntappedFormulas, setRawUntappedFormulas] = useState([])
  const [rawUnderusedFormulas, setRawUnderusedFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedFormula, setExpandedFormula] = useState(null)
  const [sortBy, setSortBy] = useState('niches') // 'niches', 'multiplier', 'videos'
  // Local inline filters
  const [localMultiplierRange, setLocalMultiplierRange] = useState([])
  const [localSearchQuery, setLocalSearchQuery] = useState('')

  // Fetch available niches on mount
  useEffect(() => {
    fetchNiches()
  }, [])

  // Auto-select niche from global niche or first available
  useEffect(() => {
    if (selectedNiche) return
    if (globalNiche) {
      setSelectedNiche(globalNiche)
    } else if (niches.length > 0) {
      setSelectedNiche(niches[0].label)
    }
  }, [globalNiche, niches])

  // Fetch gaps when niche is selected
  useEffect(() => {
    if (selectedNiche) {
      fetchNicheGaps()
    }
  }, [selectedNiche, recency, viewRange])

  const fetchNiches = async () => {
    try {
      const response = await fetch('/api/niches')
      const data = await response.json()
      setNiches(data.niches || [])
    } catch (error) {
      console.error('Failed to fetch niches:', error)
      setNiches([])
    }
  }

  const applyLocalFiltersToFormulas = (formulas) => {
    let result = [...formulas]

    // Local multiplier filter on avg_multiplier
    if (localMultiplierRange.length > 0) {
      result = result.filter(f => {
        const m = f.avg_multiplier
        if (m == null) return true
        return localMultiplierRange.some(key => {
          const pill = NG_MULTIPLIER_PILLS.find(p => p.key === key)
          return pill && m >= pill.min && m < pill.max
        })
      })
    }

    // Local search filter on formula_template
    if (localSearchQuery.trim()) {
      const q = localSearchQuery.toLowerCase().trim()
      result = result.filter(f => f.formula_template?.toLowerCase().includes(q))
    }

    return result
  }

  const fetchNicheGaps = async () => {
    setLoading(true)
    try {
      const response = await fetch(appendToUrl(`/api/niche-gaps?niche=${encodeURIComponent(selectedNiche)}`))
      const data = await response.json()
      
      setRawUntappedFormulas(data.untapped || [])
      setRawUnderusedFormulas(data.underused || [])
    } catch (error) {
      console.error('Failed to fetch niche gaps:', error)
      setRawUntappedFormulas([])
      setRawUnderusedFormulas([])
    } finally {
      setLoading(false)
    }
  }

  const sortFormulas = (formulaData, sortType) => {
    const sorted = [...formulaData]
    if (sortType === 'multiplier') {
      sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
    } else if (sortType === 'videos') {
      sorted.sort((a, b) => b.total_videos - a.total_videos)
    } else {
      // Default: by niche count
      sorted.sort((a, b) => b.niche_count - a.niche_count)
    }
    return sorted
  }

  // Derive filtered + sorted formulas reactively
  const untappedFormulas = sortFormulas(applyLocalFiltersToFormulas(rawUntappedFormulas), sortBy)
  const underusedFormulas = sortFormulas(applyLocalFiltersToFormulas(rawUnderusedFormulas), sortBy)

  const toggleFormula = (formula) => {
    setExpandedFormula(expandedFormula === formula ? null : formula)
  }

  const renderFormulaCard = (formula, isUntapped = true) => {
    const isExpanded = expandedFormula === formula.formula_template
    const crossNicheBadge = formula.niche_count >= 5

    return (
      <div
        key={formula.formula_template}
        style={{
          background: 'var(--bg-card)',
          border: isUntapped ? '1px solid #a855f7' : '1px solid #1e1e2e',
          borderRadius: 'var(--radius-card)',
          padding: 20,
          marginBottom: 16,
          cursor: 'pointer',
          transition: 'all 0.2s',
        }}
        onClick={() => toggleFormula(formula.formula_template)}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--accent)'
          e.currentTarget.style.transform = 'translateY(-2px)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = isUntapped ? 'var(--accent)' : 'var(--bg-elevated)'
          e.currentTarget.style.transform = 'translateY(0)'
        }}
      >
        {/* Formula Header */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <h3 style={{
              fontSize: 18,
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
              flex: 1,
            }}>
              {formula.formula_template}
            </h3>
            {formula.confidence_label && (
              <span style={{
                fontSize: 11,
                padding: '4px 8px',
                borderRadius: 'var(--radius-badge)',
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
            {crossNicheBadge && (
              <span style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'var(--text-primary)',
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: 'var(--radius-badge)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}>
                🌐 Cross-Niche
              </span>
            )}
          </div>
          
          {/* Stats Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
              Works in <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{formula.niche_count}</span> niches
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>|</span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
              <span style={{ color: isUntapped ? 'var(--success)' : '#fbbf24', fontWeight: 700 }}>{formula.uses_in_target_niche}</span> uses in {selectedNiche}
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>|</span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
              Avg multiplier: <span style={{ color: getMultiplierColor(formula.avg_multiplier), fontWeight: 700 }}>{formula.avg_multiplier}x</span>
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>|</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {formula.total_videos} videos
            </span>
          </div>
        </div>

        {/* Expanded: Proof Videos */}
        {isExpanded && formula.proof_videos && formula.proof_videos.length > 0 && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #1e1e2e' }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Proof — Working in other niches:
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {formula.proof_videos.map((video, idx) => (
                <div
                  key={video.video_id}
                  style={{
                    background: '#0a0a0f',
                    border: '1px solid #1e1e2e',
                    borderRadius: 'var(--radius-badge)',
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', lineHeight: '1.4' }}>
                    {video.title}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {video.channel_name}
                    </span>
                    <span style={getNicheStyle(video.niche)}>
                      {video.niche}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatNumber(video.views)} views
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: getMultiplierColor(video.multiplier) }}>
                      {video.multiplier}x
                    </span>
                    {video.published_at && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatDate(video.published_at)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Click to expand hint */}
        {!isExpanded && formula.proof_videos && formula.proof_videos.length > 0 && (
          <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Click to see {formula.proof_videos.length} proof videos →
          </div>
        )}
      </div>
    )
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
        <p style={{ color: 'var(--text-muted)' }}>Analyzing formulas...</p>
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
      {/* Niche Selector */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid #1e1e2e',
        borderRadius: 'var(--radius-card)',
        padding: 24,
        marginBottom: 24,
      }}>
        <label style={{
          display: 'block',
          fontSize: 16,
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: 12,
        }}>
          My Niche:
        </label>
        <select
          value={selectedNiche}
          onChange={(e) => setSelectedNiche(e.target.value)}
          style={{
            width: '100%',
            maxWidth: 400,
            background: '#0a0a0f',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-badge)',
            padding: '12px 16px',
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="">— Select your niche —</option>
          {niches.map(niche => (
            <option key={niche.id} value={niche.label}>
              {niche.label}
            </option>
          ))}
        </select>
        {selectedNiche && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, marginBottom: 0 }}>
            Finding formulas proven in other niches but untapped in <strong style={{ color: 'var(--accent)' }}>{selectedNiche}</strong>
          </p>
        )}
      </div>

      {/* Inline Filters */}
      {selectedNiche && (untappedFormulas.length > 0 || underusedFormulas.length > 0) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20, padding: '10px 14px', background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}>
          <span style={ngGroupLabelStyle}>SORT</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{ padding: '4px 8px', fontSize: 11, fontWeight: 600, background: '#111114', color: '#8A8A94', border: '1px solid #2A2A30', borderRadius: 5, cursor: 'pointer' }}
          >
            <option value="niches">Cross-niche first</option>
            <option value="multiplier">Multiplier ↓</option>
            <option value="videos">Most popular</option>
          </select>

          <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
          <span style={ngGroupLabelStyle}>MULTIPLIER</span>
          {NG_MULTIPLIER_PILLS.map(p => (
            <button key={p.key} onClick={() => { setLocalMultiplierRange(prev => prev.includes(p.key) ? prev.filter(k => k !== p.key) : [...prev, p.key]) }}
              style={ngToggleBtnStyle(localMultiplierRange.includes(p.key), p.color)}>{p.label}</button>
          ))}

          <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
          <input value={localSearchQuery} onChange={e => setLocalSearchQuery(e.target.value)} placeholder="Search formulas..."
            style={{ padding: '4px 10px', fontSize: 11, fontWeight: 600, background: '#111114', color: '#ccc', border: '1px solid #2A2A30', borderRadius: 5, width: 140, outline: 'none' }} />
        </div>
      )}

      {/* Untapped Formulas Section */}
      {selectedNiche && untappedFormulas.length > 0 && (
        <div style={{ marginBottom: 40 }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{
              fontSize: 24,
              fontWeight: 800,
              color: 'var(--text-primary)',
              margin: 0,
              marginBottom: 8,
            }}>
              Untapped Formulas
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
              Proven elsewhere, <strong style={{ color: 'var(--success)' }}>nobody in {selectedNiche} is using them</strong> — this is GOLD
            </p>
          </div>

          {untappedFormulas.map(formula => renderFormulaCard(formula, true))}
        </div>
      )}

      {/* Underused Formulas Section */}
      {selectedNiche && underusedFormulas.length > 0 && (
        <div style={{ marginBottom: 40 }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{
              fontSize: 22,
              fontWeight: 800,
              color: 'var(--text-secondary)',
              margin: 0,
              marginBottom: 8,
            }}>
              Underused in {selectedNiche}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
              Room for more — only 1-2 uses in your niche so far
            </p>
          </div>

          {underusedFormulas.map(formula => renderFormulaCard(formula, false))}
        </div>
      )}

      {/* Empty States */}
      {selectedNiche && !loading && untappedFormulas.length === 0 && underusedFormulas.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-card)',
          border: '1px solid #1e1e2e',
          borderRadius: 'var(--radius-card)',
        }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
            No gaps found for {selectedNiche}
          </h3>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
            Either all proven formulas are already used in this niche, or we need more data.
          </p>
        </div>
      )}

      {!selectedNiche && (
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          background: 'var(--bg-card)',
          border: '1px solid #1e1e2e',
          borderRadius: 'var(--radius-card)',
        }}>
          <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>
            Discover Untapped Title Formulas
          </h3>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', margin: '0 0 24px 0', maxWidth: 500, marginLeft: 'auto', marginRight: 'auto' }}>
            Find formulas that are crushing it in other niches but haven't been used in yours yet.
            Select your niche above to get started.
          </p>
        </div>
      )}
    </div>
  )
}

export default OutliersNicheGaps
