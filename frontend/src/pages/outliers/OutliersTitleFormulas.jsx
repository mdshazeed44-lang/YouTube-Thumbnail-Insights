import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useNavigate } from 'react-router-dom'
import { getNicheColor, getNicheStyle, getMultiplierColor } from '../../utils/designHelpers'

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const upgradeThumb = (url) => {
  if (!url) return url
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}

// Parse formula template and render with styled chips
const FormulaTemplate = ({ template, fontSize = 18 }) => {
  // Fix missing spaces between consecutive variable tags: "][" → "] ["
  const fixedTemplate = template.replace(/\]\[/g, '] [')
  const parts = fixedTemplate.split(/(\[.*?\])/)
  
  return (
    <div style={{ 
      fontSize: `${fontSize}px`, 
      lineHeight: 1.3,
      fontFamily: 'var(--font-display)',
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
      wordBreak: 'break-word'
    }}>
      {parts.map((part, idx) => {
        if (part.match(/^\[.*?\]$/)) {
          return (
            <span
              key={idx}
              style={{
                color: '#F0B060',
                fontWeight: 700,
              }}
            >
              {part}
            </span>
          )
        } else if (part.trim()) {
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
  const [selectedFormula, setSelectedFormula] = useState(null) // For detail view
  const [days, setDays] = useState(0)
  const [sortBy, setSortBy] = useState('multiplier')
  const [selectedNiche, setSelectedNiche] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [availableNiches, setAvailableNiches] = useState([])
  const [proofSortBy, setProofSortBy] = useState('multiplier')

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

  const sortFormulas = (formulaData, sortType, targetNiche) => {
    const sorted = [...formulaData]
    
    if (sortType === 'best-for-my-niche' && targetNiche) {
      sorted.sort((a, b) => {
        const aInNiche = a.niches.includes(targetNiche)
        const bInNiche = b.niches.includes(targetNiche)
        
        if (aInNiche && !bInNiche) return -1
        if (!aInNiche && bInNiche) return 1
        
        return b.avg_multiplier - a.avg_multiplier
      })
    } else if (sortType === 'multiplier') {
      sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
    } else if (sortType === 'videos') {
      sorted.sort((a, b) => b.video_count - a.video_count)
    } else {
      sorted.sort((a, b) => b.channel_count - a.channel_count)
    }
    
    return sorted
  }

  const filterBySearch = (formulaData, query) => {
    if (!query.trim()) return formulaData
    const lowerQuery = query.toLowerCase()
    return formulaData.filter(f => 
      f.formula_template.toLowerCase().includes(lowerQuery)
    )
  }

  // Filter out bad patterns (3+ consecutive identical variables)
  const filterBadPatterns = (formulaData) => {
    // Common English words allowed in abstract templates (lowercase)
    const ALLOWED_WORDS = new Set([
      'i', 'you', 'we', 'he', 'she', 'they', 'it', 'my', 'your', 'our', 'his', 'her', 'their',
      'the', 'a', 'an', 'this', 'that', 'these', 'those',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'can', 'may', 'might',
      'not', 'no', 'never', 'don\'t', 'doesn\'t', 'didn\'t', 'won\'t', 'can\'t', 'shouldn\'t',
      'and', 'or', 'but', 'if', 'when', 'while', 'because', 'so', 'than', 'then',
      'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about', 'into', 'through', 'after', 'before',
      'how', 'why', 'what', 'where', 'who', 'which',
      'here', 'there', 'now', 'just', 'only', 'even', 'also', 'still', 'already', 'ever', 'never',
      'all', 'every', 'each', 'any', 'some', 'many', 'much', 'more', 'most', 'few', 'less',
      'first', 'last', 'new', 'old', 'best', 'worst', 'top', 'biggest', 'most',
      'get', 'got', 'make', 'made', 'take', 'give', 'go', 'went', 'come', 'came', 'try', 'tried',
      'use', 'used', 'need', 'want', 'know', 'think', 'see', 'find', 'found', 'tell', 'ask', 'asked', 'asking',
      'way', 'ways', 'thing', 'things', 'time', 'times', 'day', 'days', 'year', 'years', 'life',
      'vs', 'versus', 'like', 'actually', 'really', 'very', 'too', 'up', 'out', 'off', 'over',
      'stop', 'start', 'watch', 'doing', 'everything', 'nothing', 'something', 'one', 'two',
      'happened', 'happens', 'here\'s', 'that\'s', 'it\'s', 'what\'s', 'let', 'must',
    ])

    return formulaData.filter(f => {
      const tmpl = f.formula_template

      // Filter 1: 3+ consecutive identical variable tags
      const tagMatches = tmpl.match(/\[(\w+)\](?:\s*\[(\w+)\])+/g)
      if (tagMatches) {
        for (const match of tagMatches) {
          const tags = match.match(/\[(\w+)\]/g)
          if (tags && tags.length >= 3) {
            for (let i = 0; i <= tags.length - 3; i++) {
              if (tags[i] === tags[i + 1] && tags[i + 1] === tags[i + 2]) {
                return false
              }
            }
          }
        }
      }

      // Filter 2: Reject templates containing proper nouns or literal non-variable numbers
      // Strip out all [Variable] tags, then check remaining words
      const plainText = tmpl.replace(/\[.*?\]/g, ' ').replace(/[,.'!?:;—–-]/g, ' ')
      const words = plainText.split(/\s+/).filter(w => w.length > 0)
      for (const word of words) {
        // Reject literal numbers (not inside variables)
        if (/^\d+$/.test(word)) return false
        // Reject proper nouns: capitalized word that isn't at start and isn't in allowed list
        if (/^[A-Z][a-z]+/.test(word) && !ALLOWED_WORDS.has(word.toLowerCase())) return false
      }

      return true
    })
  }

  let formulas = selectedNiche
    ? allFormulas.filter(formula => formula.niches.includes(selectedNiche))
    : allFormulas
  
  formulas = filterBySearch(formulas, searchQuery)
  formulas = filterBadPatterns(formulas)
  formulas = sortFormulas(formulas, sortBy, selectedNiche || globalNiche)

  // Main grid: 3+ videos, Emerging: 0-2 videos
  const formulasWithProof = formulas.filter(f => f.video_count >= 3)
  const emergingFormulas = formulas.filter(f => f.video_count < 3)

  const getMultiplierBadgeColor = (multiplier) => {
    if (multiplier >= 25) return { bg: '#ef444422', color: '#ef4444', label: '25x+' }
    if (multiplier >= 10) return { bg: '#f9731622', color: '#f97316', label: '10-25x' }
    if (multiplier >= 5) return { bg: '#eab30822', color: '#eab308', label: '5-10x' }
    return { bg: '#22c55e22', color: '#22c55e', label: '3-5x' }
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

  // Detail view for selected formula
  if (selectedFormula) {
    const formula = selectedFormula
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
        sorted.sort((a, b) => b.multiplier - a.multiplier)
      }
      return sorted
    }

    const allProofVideos = formula.example_titles || []
    const sortedProofVideos = sortProofVideos(allProofVideos)
    const badgeColor = getMultiplierBadgeColor(formula.avg_multiplier)

    return (
      <div>
        {/* Back button */}
        <button
          onClick={() => setSelectedFormula(null)}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-primary)',
            padding: '10px 18px',
            borderRadius: 'var(--radius-md)',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'var(--bg-card-hover)'
            e.target.style.borderColor = 'var(--accent)'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'var(--bg-card)'
            e.target.style.borderColor = 'var(--border-default)'
          }}
        >
          ← Back to Formulas
        </button>

        {/* Formula Header */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          borderRadius: 'var(--radius-lg)',
          padding: 24,
          marginBottom: 24,
          boxShadow: 'var(--shadow-glow-gold)',
        }}>
          <FormulaTemplate template={formula.formula_template} fontSize={24} />
          
          <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{
              background: badgeColor.bg,
              color: badgeColor.color,
              padding: '6px 14px',
              borderRadius: 'var(--radius-pill)',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
            }}>
              {formula.avg_multiplier}× avg multiplier
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              📺 {formula.channel_count} channels · 🎬 {formula.video_count} videos
            </div>
          </div>

          {/* Niche pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {formula.niches.map((niche) => (
              <span key={niche} style={getNicheStyle(niche)}>
                {niche}
              </span>
            ))}
          </div>

          <button
            onClick={() => navigate('/generator', { state: { formula: formula.formula_template } })}
            style={{
              background: '#eab308',
              color: '#0a0e1a',
              border: 'none',
              padding: '10px 20px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
              marginTop: 16,
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => e.target.style.background = '#facc15'}
            onMouseLeave={(e) => e.target.style.background = '#eab308'}
          >
            Use This Formula →
          </button>
        </div>

        {/* Proof videos section */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Proof Videos ({sortedProofVideos.length})
            </h3>
            
            <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
              <button
                onClick={() => setProofSortBy('multiplier')}
                style={{
                  background: proofSortBy === 'multiplier' ? 'var(--accent)' : 'transparent',
                  color: proofSortBy === 'multiplier' ? '#0c1222' : 'var(--text-muted)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  padding: '6px 12px',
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
                  borderRadius: 'var(--radius-md)',
                  padding: '6px 12px',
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
                  borderRadius: 'var(--radius-md)',
                  padding: '6px 12px',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Date
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(500px, 1fr))', gap: 16 }}>
            {sortedProofVideos.map((video) => (
              <div
                key={video.video_id}
                style={{
                  display: 'flex',
                  gap: 12,
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  padding: 12,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-medium)'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-default)'}
              >
                {/* Thumbnail */}
                <a 
                  href={`https://youtube.com/watch?v=${video.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flexShrink: 0 }}
                >
                  <img
                    src={upgradeThumb(video.thumbnail_url || `https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`)}
                    alt={video.title}
                    style={{
                      width: 160,
                      height: 90,
                      borderRadius: 'var(--radius-md)',
                      objectFit: 'cover',
                    }}
                  />
                </a>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <a
                    href={`https://youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      textDecoration: 'none',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: 1.4,
                    }}
                    onMouseEnter={(e) => e.target.style.color = 'var(--accent)'}
                    onMouseLeave={(e) => e.target.style.color = 'var(--text-primary)'}
                  >
                    {video.title}
                  </a>
                  
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {video.channel_name}
                  </div>
                  
                  <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    <span>{formatNumber(video.views)} views</span>
                    {video.published_at && (
                      <>
                        <span>•</span>
                        <span>{new Date(video.published_at).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                  
                  <div style={{
                    background: getMultiplierColor(video.multiplier) + '22',
                    color: getMultiplierColor(video.multiplier),
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    alignSelf: 'flex-start',
                  }}>
                    {video.multiplier}×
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
      {/* Header & Filters */}
      <div style={{ marginBottom: 20 }}>
        {/* Search Bar */}
        <div style={{ marginBottom: 12, position: 'relative' }}>
          <input
            type="text"
            placeholder="Search formulas... (e.g., 'tried', 'vs', 'how to')"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: 40,
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: '0 40px 0 16px',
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
                fontSize: 20,
                padding: 4,
              }}
            >
              ×
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Niche:</label>
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              style={{
                minWidth: 140,
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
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
            <label style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Time Range:</label>
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              style={{
                minWidth: 140,
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="0">All Time</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="180">Last 180 days</option>
              <option value="365">Last year</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                minWidth: 160,
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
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

      {/* Formula Grid */}
      {formulasWithProof.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {formulasWithProof.map((formula) => {
            const badgeColor = getMultiplierBadgeColor(formula.avg_multiplier)
            const exampleVideo = formula.example_titles?.[0]
            
            // Tier-based styling
            const multiplier = formula.avg_multiplier
            let tierStyle = {}
            if (multiplier >= 25) {
              tierStyle = {
                borderLeft: '4px solid #fbbf24',
                boxShadow: '0 0 12px rgba(251,191,36,0.15)',
              }
            } else if (multiplier >= 10) {
              tierStyle = {
                borderLeft: '3px solid #f59e0b',
                background: 'rgba(234,179,8,0.03)',
              }
            } else if (multiplier >= 5) {
              tierStyle = {
                borderLeft: '2px solid #eab308',
              }
            }

            return (
              <div
                key={formula.formula_template}
                onClick={() => setSelectedFormula(formula)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '18px 24px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  height: '100%',
                  ...tierStyle,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  if (multiplier >= 25) {
                    e.currentTarget.style.boxShadow = '0 0 12px rgba(251,191,36,0.15), var(--shadow-card-hover)'
                  } else {
                    e.currentTarget.style.boxShadow = 'var(--shadow-card-hover)'
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-default)'
                  e.currentTarget.style.transform = 'translateY(0)'
                  if (multiplier >= 25) {
                    e.currentTarget.style.boxShadow = '0 0 12px rgba(251,191,36,0.15)'
                  } else {
                    e.currentTarget.style.boxShadow = 'none'
                  }
                }}
              >
                {/* Formula name */}
                <FormulaTemplate template={formula.formula_template} fontSize={16} />

                {/* Multiplier badge + Video count on one line */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{
                    background: badgeColor.bg,
                    color: badgeColor.color,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                  }}>
                    {formula.avg_multiplier}×
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    · {formula.video_count} video{formula.video_count !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Example title */}
                {exampleVideo && (
                  <div style={{
                    fontSize: 13,
                    color: 'rgba(255, 255, 255, 0.7)',
                    fontStyle: 'italic',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                    lineHeight: 1.4,
                    marginTop: 4,
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-subtle)',
                  }}>
                    "{exampleVideo.title}"
                  </div>
                )}

                {/* Niches - max 2 + "X more" */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto' }}>
                  {formula.niches.slice(0, 2).map((niche) => (
                    <span
                      key={niche}
                      style={{
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-pill)',
                        background: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                        fontWeight: 600,
                      }}
                    >
                      {niche}
                    </span>
                  ))}
                  {formula.niches.length > 2 && (
                    <span style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      color: 'var(--text-muted)',
                    }}>
                      +{formula.niches.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Emerging Patterns (collapsed section) */}
      {emergingFormulas.length > 0 && (
        <details style={{ marginTop: 32 }}>
          <summary style={{
            fontSize: 16,
            fontWeight: 700,
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            padding: 16,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            userSelect: 'none',
          }}>
            📊 Emerging Patterns ({emergingFormulas.length}) — 0-2 videos (insufficient data)
          </summary>
          <div style={{ 
            marginTop: 12, 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
            gap: 12 
          }}>
            {emergingFormulas.map((formula) => (
              <div
                key={formula.formula_template}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: 14,
                  opacity: 0.7,
                }}
              >
                <FormulaTemplate template={formula.formula_template} fontSize={14} />
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

export default OutliersTitleFormulas
