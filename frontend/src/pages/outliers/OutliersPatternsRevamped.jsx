import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNicheStyle, getMultiplierColor } from '../../utils/designHelpers'

// ═══════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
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

const getMultiplierBadgeColor = (multiplier) => {
  if (multiplier >= 25) return { bg: '#ef444422', color: '#ef4444', label: '25x+' }
  if (multiplier >= 10) return { bg: '#f9731622', color: '#f97316', label: '10-25x' }
  if (multiplier >= 5) return { bg: '#eab30822', color: '#eab308', label: '5-10x' }
  return { bg: '#22c55e22', color: '#22c55e', label: '3-5x' }
}

const upgradeThumb = (url) => {
  if (!url) return url
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}

// Parse formula template and render with styled chips
const FormulaTemplate = ({ template, fontSize = 18 }) => {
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

// ═══════════════════════════════════════════════════════════════════
// SUB-TAB 1: TOP PATTERNS
// ═══════════════════════════════════════════════════════════════════

const TopPatternsTab = () => {
  const navigate = useNavigate()
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedPattern, setExpandedPattern] = useState(null)
  const [sortBy, setSortBy] = useState('multiplier')
  const [filters, setFilters] = useState({ minVideos: 3, minMultiplier: 0, minChannels: 2 })
  const [showFilters, setShowFilters] = useState(false)
  const [showAllExamples, setShowAllExamples] = useState({})

  useEffect(() => {
    fetchFormulas()
  }, [])

  const fetchFormulas = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/title-formulas?days=0')
      const data = await response.json()
      setAllFormulas(data.formulas || [])
    } catch (error) {
      console.error('Failed to fetch formulas:', error)
      setAllFormulas([])
    } finally {
      setLoading(false)
    }
  }

  const filterBadPatterns = (formulaData) => {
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
      const plainText = tmpl.replace(/\[.*?\]/g, ' ').replace(/[,.'!?:;—–-]/g, ' ')
      const words = plainText.split(/\s+/).filter(w => w.length > 0)
      for (const word of words) {
        if (/^\d+$/.test(word)) return false
        if (/^[A-Z][a-z]+/.test(word) && !ALLOWED_WORDS.has(word.toLowerCase())) return false
      }

      return true
    })
  }

  const sortFormulas = (formulaData, sortType) => {
    const sorted = [...formulaData]
    
    if (sortType === 'trending') {
      // Rising badge first, then by recency
      sorted.sort((a, b) => {
        const aRising = a.rising || false
        const bRising = b.rising || false
        if (aRising && !bRising) return -1
        if (!aRising && bRising) return 1
        return b.video_count - a.video_count
      })
    } else if (sortType === 'multiplier') {
      sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
    } else if (sortType === 'videos') {
      sorted.sort((a, b) => b.video_count - a.video_count)
    } else if (sortType === 'newest') {
      sorted.sort((a, b) => b.video_count - a.video_count) // Placeholder
    }
    
    return sorted
  }

  let formulas = filterBadPatterns(allFormulas)
  formulas = formulas.filter(f => 
    f.video_count >= filters.minVideos &&
    f.avg_multiplier >= filters.minMultiplier &&
    f.channel_count >= filters.minChannels
  )
  formulas = sortFormulas(formulas, sortBy)

  const mainPatterns = formulas.filter(f => f.video_count >= 3 && f.avg_multiplier >= 2.5)
  const emergingPatterns = formulas.filter(f => f.video_count < 3)

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '4px solid #1e1e2e',
          borderTop: '4px solid #eab308',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)' }}>Loading patterns...</p>
      </div>
    )
  }

  // Pattern card component
  const PatternCard = ({ formula, onClick }) => {
    const badgeColor = getMultiplierBadgeColor(formula.avg_multiplier)
    const exampleVideo = formula.example_titles?.[0]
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
        onClick={onClick}
        style={{
          background: '#111827',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: 12,
          padding: '20px 24px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          ...tierStyle,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#eab308'
          e.currentTarget.style.transform = 'translateY(-2px)'
          if (multiplier >= 25) {
            e.currentTarget.style.boxShadow = '0 0 12px rgba(251,191,36,0.15), 0 8px 16px rgba(0,0,0,0.3)'
          } else {
            e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.3)'
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)'
          e.currentTarget.style.transform = 'translateY(0)'
          if (multiplier >= 25) {
            e.currentTarget.style.boxShadow = '0 0 12px rgba(251,191,36,0.15)'
          } else {
            e.currentTarget.style.boxShadow = 'none'
          }
        }}
      >
        {/* Pattern name */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <FormulaTemplate 
            template={formula.formula_template.replace(/\s+format$/i, '')} 
            fontSize={17} 
          />
        </div>

        {/* Right section: Badge + stats */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{
            background: badgeColor.bg,
            color: badgeColor.color,
            padding: '8px 16px',
            borderRadius: 999,
            fontSize: 16,
            fontWeight: 700,
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {formula.avg_multiplier}×
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', fontFamily: "'JetBrains Mono', monospace", textAlign: 'right' }}>
            {formula.video_count} video{formula.video_count !== 1 ? 's' : ''} across {formula.channel_count} channel{formula.channel_count !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Example title (dimmed, truncated) */}
        {exampleVideo && (
          <div style={{
            fontSize: 13,
            color: 'rgba(255, 255, 255, 0.4)',
            fontStyle: 'italic',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            paddingTop: 12,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            lineHeight: 1.5,
          }}>
            "{exampleVideo.title}"
          </div>
        )}

        {/* Niches */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto' }}>
          {formula.niches.slice(0, 2).map((niche) => (
            <span
              key={niche}
              style={{
                fontSize: 10,
                padding: '3px 10px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.06)',
                color: 'rgba(255,255,255,0.5)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
              }}
            >
              {niche}
            </span>
          ))}
          {formula.niches.length > 2 && (
            <span style={{
              fontSize: 10,
              padding: '3px 10px',
              color: 'rgba(255,255,255,0.3)',
            }}>
              +{formula.niches.length - 2}
            </span>
          )}
        </div>
      </div>
    )
  }

  // Expanded pattern view
  if (expandedPattern) {
    const formula = expandedPattern
    const badgeColor = getMultiplierBadgeColor(formula.avg_multiplier)
    const allExamples = formula.example_titles || []
    const visibleExamples = showAllExamples[formula.formula_template] 
      ? allExamples 
      : allExamples.slice(0, 3)

    return (
      <div>
        <button
          onClick={() => setExpandedPattern(null)}
          style={{
            background: '#1e293b',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 20,
          }}
        >
          ← Back to Patterns
        </button>

        {/* Expanded header */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          borderRadius: 12,
          padding: 24,
          marginBottom: 20,
          boxShadow: '0 0 20px rgba(234,179,8,0.1)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 }}>
            <div style={{ flex: 1 }}>
              <FormulaTemplate template={formula.formula_template.replace(/\s+format$/i, '')} fontSize={24} />
              <div style={{ display: 'flex', gap: 12, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{
                  background: badgeColor.bg,
                  color: badgeColor.color,
                  padding: '8px 16px',
                  borderRadius: 999,
                  fontSize: 16,
                  fontWeight: 700,
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  {formula.avg_multiplier}×
                </div>
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', fontFamily: "'JetBrains Mono', monospace" }}>
                  📺 {formula.channel_count} {formula.channel_count === 1 ? 'channel' : 'channels'} · 
                  🎬 {formula.video_count} {formula.video_count === 1 ? 'video' : 'videos'}
                </span>
                {formula.niches.map(niche => (
                  <span key={niche} style={getNicheStyle(niche)}>
                    {niche}
                  </span>
                ))}
              </div>
            </div>
            <button
              onClick={() => navigate('/generator', { state: { formula: formula.formula_template } })}
              style={{
                background: '#eab308',
                color: '#0a0e1a',
                border: 'none',
                padding: '12px 24px',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Use This Formula →
            </button>
          </div>
        </div>

        {/* Channels using this pattern */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
          padding: 20,
          marginBottom: 20,
        }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            Channels using this pattern
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[...new Set(allExamples.map(v => v.channel_name))].map(channelName => (
              <span
                key={channelName}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  color: 'rgba(255,255,255,0.7)',
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {channelName}
              </span>
            ))}
          </div>
        </div>

        {/* Example videos */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
          padding: 20,
        }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 16 }}>
            Example videos ({allExamples.length})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 14 }}>
            {visibleExamples.map((video) => (
              <div
                key={video.video_id}
                style={{
                  display: 'flex',
                  gap: 12,
                  background: '#0f172a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <a 
                  href={`https://youtube.com/watch?v=${video.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flexShrink: 0 }}
                >
                  <img
                    src={upgradeThumb(video.thumbnail_url || `https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`)}
                    alt={video.title}
                    style={{ width: 160, height: 90, borderRadius: 6, objectFit: 'cover' }}
                  />
                </a>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <a
                    href={`https://youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 14, 
                      fontWeight: 600, 
                      color: '#fff', 
                      textDecoration: 'none',
                      display: '-webkit-box', 
                      WebkitLineClamp: 2, 
                      WebkitBoxOrient: 'vertical', 
                      overflow: 'hidden', 
                      lineHeight: 1.4,
                    }}
                  >
                    {video.title}
                  </a>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                    {video.channel_name}
                    {video.subscriber_count > 0 && (
                      <span style={{ color: 'rgba(255,255,255,0.3)', marginLeft: 6 }}>
                        ({formatNumber(video.subscriber_count)} subs)
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'rgba(255,255,255,0.4)', fontFamily: "'JetBrains Mono', monospace", alignItems: 'center' }}>
                    <span>{formatNumber(video.views)} views</span>
                    {video.published_at && (
                      <>
                        <span>•</span>
                        <span>{formatDate(video.published_at)}</span>
                      </>
                    )}
                    <span style={{
                      background: getMultiplierColor(video.multiplier) + '22',
                      color: getMultiplierColor(video.multiplier),
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                    }}>
                      {video.multiplier}×
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {allExamples.length > 3 && !showAllExamples[formula.formula_template] && (
            <button
              onClick={() => setShowAllExamples({ ...showAllExamples, [formula.formula_template]: true })}
              style={{
                marginTop: 16,
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                color: '#eab308',
                padding: '10px 20px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              Show {allExamples.length - 3} more examples
            </button>
          )}
        </div>

        {/* Save to Collection button */}
        <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
          <button
            style={{
              background: 'rgba(234, 179, 8, 0.1)',
              border: '1px solid rgba(234, 179, 8, 0.3)',
              color: '#eab308',
              padding: '10px 20px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              flex: 1,
            }}
          >
            📋 Save to Collection
          </button>
        </div>
      </div>
    )
  }

  // Main grid view
  return (
    <div>
      {/* Sort pills + filters */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
          {[
            { id: 'multiplier', icon: '📈', label: 'Highest Multiplier' },
            { id: 'videos', icon: '📊', label: 'Most Used' },
            { id: 'trending', icon: '🔥', label: 'Trending' },
            { id: 'newest', icon: '🆕', label: 'Newest' },
          ].map(sort => (
            <button
              key={sort.id}
              onClick={() => setSortBy(sort.id)}
              style={{
                background: sortBy === sort.id ? '#eab308' : 'rgba(255,255,255,0.06)',
                color: sortBy === sort.id ? '#0a0e1a' : 'rgba(255,255,255,0.5)',
                border: 'none',
                padding: '8px 16px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {sort.icon} {sort.label}
            </button>
          ))}
          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{
              background: showFilters ? 'rgba(234, 179, 8, 0.1)' : 'rgba(255,255,255,0.06)',
              color: showFilters ? '#eab308' : 'rgba(255,255,255,0.5)',
              border: showFilters ? '1px solid rgba(234, 179, 8, 0.3)' : '1px solid transparent',
              padding: '8px 16px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              marginLeft: 'auto',
            }}
          >
            🔧 Filters
          </button>
        </div>

        {/* Collapsible filters */}
        {showFilters && (
          <div style={{
            background: '#111827',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12,
            padding: 16,
            display: 'flex',
            gap: 20,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>
                Min Videos:
              </label>
              <select
                value={filters.minVideos}
                onChange={(e) => setFilters({ ...filters, minVideos: parseInt(e.target.value) })}
                style={{
                  background: '#0f172a',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="3">3+</option>
                <option value="5">5+</option>
                <option value="10">10+</option>
                <option value="20">20+</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>
                Min Multiplier:
              </label>
              <select
                value={filters.minMultiplier}
                onChange={(e) => setFilters({ ...filters, minMultiplier: parseFloat(e.target.value) })}
                style={{
                  background: '#0f172a',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="0">Any</option>
                <option value="3">3x+</option>
                <option value="5">5x+</option>
                <option value="10">10x+</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>
                Min Channels:
              </label>
              <select
                value={filters.minChannels}
                onChange={(e) => setFilters({ ...filters, minChannels: parseInt(e.target.value) })}
                style={{
                  background: '#0f172a',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="5">5+</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Pattern grid */}
      {mainPatterns.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🧬</div>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
            No patterns found
          </p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>
            Try adjusting filters
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 16, marginBottom: 32 }}>
          {mainPatterns.map((formula) => (
            <PatternCard 
              key={formula.formula_template} 
              formula={formula} 
              onClick={() => setExpandedPattern(formula)}
            />
          ))}
        </div>
      )}

      {/* Emerging patterns section */}
      {emergingPatterns.length > 0 && (
        <details style={{ marginTop: 32 }}>
          <summary style={{
            fontSize: 16,
            fontWeight: 700,
            color: 'rgba(255,255,255,0.5)',
            cursor: 'pointer',
            padding: 16,
            background: '#111827',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 8,
            userSelect: 'none',
          }}>
            📊 Emerging Patterns ({emergingPatterns.length}) — Insufficient data (&lt;3 videos)
          </summary>
          <div style={{ 
            marginTop: 12, 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
            gap: 12 
          }}>
            {emergingPatterns.map((formula) => (
              <div
                key={formula.formula_template}
                style={{
                  background: '#111827',
                  border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: 8,
                  padding: 14,
                  opacity: 0.6,
                }}
              >
                <FormulaTemplate template={formula.formula_template.replace(/\s+format$/i, '')} fontSize={14} />
              </div>
            ))}
          </div>
        </details>
      )}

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

// ═══════════════════════════════════════════════════════════════════
// SUB-TAB 2: REPEAT WINNERS
// ═══════════════════════════════════════════════════════════════════

const RepeatWinnersTab = () => {
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('outliers')
  const [expandedChannel, setExpandedChannel] = useState(null)
  const [expandedSection, setExpandedSection] = useState('patterns') // 'patterns' or 'outliers'

  useEffect(() => {
    fetchRepeatWinners()
  }, [])

  const fetchRepeatWinners = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/repeat-winners?min=2')
      const data = await response.json()
      setChannels(data.channels || [])
    } catch (error) {
      console.error('Failed to fetch repeat winners:', error)
      setChannels([])
    } finally {
      setLoading(false)
    }
  }

  const sortedChannels = [...channels].sort((a, b) => {
    if (sortBy === 'outliers') return b.outlier_count - a.outlier_count
    if (sortBy === 'multiplier') return b.avg_multiplier - a.avg_multiplier
    if (sortBy === 'patterns') return (b.pattern_count || 0) - (a.pattern_count || 0)
    return 0
  })

  const filteredChannels = sortedChannels.filter(ch => ch.outlier_count >= 2)

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '4px solid #1e1e2e',
          borderTop: '4px solid #eab308',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)' }}>Loading repeat winners...</p>
      </div>
    )
  }

  // Expanded channel view
  if (expandedChannel) {
    const [channelPatterns, setChannelPatterns] = useState([])
    const [channelOutliers, setChannelOutliers] = useState([])
    const [loadingData, setLoadingData] = useState(true)

    useEffect(() => {
      const fetchChannelData = async () => {
        setLoadingData(true)
        try {
          const [patternsRes, outliersRes] = await Promise.all([
            fetch(`/api/repeat-winners/channels/${expandedChannel.channel_id}/patterns`),
            fetch(`/api/repeat-winners/channels/${expandedChannel.channel_id}/outliers`)
          ])
          const patternsData = await patternsRes.json()
          const outliersData = await outliersRes.json()
          setChannelPatterns(patternsData.patterns || [])
          setChannelOutliers(outliersData.outliers || [])
        } catch (error) {
          console.error('Failed to fetch channel data:', error)
        } finally {
          setLoadingData(false)
        }
      }
      fetchChannelData()
    }, [expandedChannel.channel_id])

    return (
      <div>
        <button
          onClick={() => setExpandedChannel(null)}
          style={{
            background: '#1e293b',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 20,
          }}
        >
          ← Back to Leaderboard
        </button>

        {/* Channel header */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          borderRadius: 12,
          padding: 24,
          marginBottom: 20,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                {expandedChannel.channel_name}
              </h2>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                {expandedChannel.niche && (
                  <span style={getNicheStyle(expandedChannel.niche)}>
                    {expandedChannel.niche}
                  </span>
                )}
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', fontFamily: "'JetBrains Mono', monospace" }}>
                  {expandedChannel.outlier_count} outliers · {expandedChannel.avg_multiplier}× avg
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section toggle */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={() => setExpandedSection('patterns')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: expandedSection === 'patterns' ? '2px solid #eab308' : '2px solid transparent',
              padding: '10px 16px',
              color: expandedSection === 'patterns' ? '#eab308' : 'rgba(255,255,255,0.5)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Their Winning Formats
          </button>
          <button
            onClick={() => setExpandedSection('outliers')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: expandedSection === 'outliers' ? '2px solid #eab308' : '2px solid transparent',
              padding: '10px 16px',
              color: expandedSection === 'outliers' ? '#eab308' : 'rgba(255,255,255,0.5)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Their Outlier Videos
          </button>
        </div>

        {loadingData ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.5)' }}>
            Loading...
          </div>
        ) : (
          <>
            {/* Section A: Winning Formats */}
            {expandedSection === 'patterns' && (
              <div style={{
                background: '#111827',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 12,
                padding: 20,
              }}>
                {channelPatterns.length === 0 ? (
                  <p style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', padding: 20 }}>
                    No patterns detected for this channel
                  </p>
                ) : (
                  <>
                    <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 20, fontStyle: 'italic' }}>
                      This creator keeps winning with these patterns:
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {channelPatterns.map((pattern, i) => (
                        <div
                          key={i}
                          style={{
                            background: '#0f172a',
                            border: '1px solid rgba(255,255,255,0.06)',
                            borderRadius: 8,
                            padding: 16,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 12 }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                                {pattern.pattern_name || pattern.formula_template}
                              </div>
                              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                                Used {pattern.count || pattern.video_count} times · {pattern.avg_multiplier}× avg multiplier
                              </div>
                            </div>
                            <div style={{
                              background: getMultiplierBadgeColor(pattern.avg_multiplier).bg,
                              color: getMultiplierBadgeColor(pattern.avg_multiplier).color,
                              padding: '6px 12px',
                              borderRadius: 999,
                              fontSize: 13,
                              fontWeight: 700,
                              fontFamily: "'JetBrains Mono', monospace",
                            }}>
                              {pattern.avg_multiplier}×
                            </div>
                          </div>
                          {pattern.example_title && (
                            <div style={{
                              fontSize: 13,
                              color: 'rgba(255,255,255,0.4)',
                              fontStyle: 'italic',
                              borderTop: '1px solid rgba(255,255,255,0.05)',
                              paddingTop: 12,
                            }}>
                              Example: "{pattern.example_title}"
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Section B: Outlier Videos */}
            {expandedSection === 'outliers' && (
              <div style={{
                background: '#111827',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 12,
                padding: 20,
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 14 }}>
                  {channelOutliers.sort((a, b) => b.multiplier - a.multiplier).map((video) => (
                    <div
                      key={video.video_id}
                      style={{
                        display: 'flex',
                        gap: 12,
                        background: '#0f172a',
                        border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: 8,
                        padding: 12,
                      }}
                    >
                      <a 
                        href={`https://youtube.com/watch?v=${video.video_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ flexShrink: 0 }}
                      >
                        <img
                          src={upgradeThumb(`https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`)}
                          alt={video.title}
                          style={{ width: 160, height: 90, borderRadius: 6, objectFit: 'cover' }}
                        />
                      </a>
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <a
                          href={`https://youtube.com/watch?v=${video.video_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: 14, 
                            fontWeight: 600, 
                            color: '#fff', 
                            textDecoration: 'none',
                            display: '-webkit-box', 
                            WebkitLineClamp: 2, 
                            WebkitBoxOrient: 'vertical', 
                            overflow: 'hidden', 
                            lineHeight: 1.4,
                          }}
                        >
                          {video.title}
                        </a>
                        <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'rgba(255,255,255,0.4)', fontFamily: "'JetBrains Mono', monospace", alignItems: 'center' }}>
                          <span>{formatNumber(video.views)} views</span>
                          {video.published_at && (
                            <>
                              <span>•</span>
                              <span>{formatDate(video.published_at)}</span>
                            </>
                          )}
                          <span style={{
                            background: getMultiplierColor(video.multiplier) + '22',
                            color: getMultiplierColor(video.multiplier),
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                          }}>
                            {video.multiplier}×
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  // Main leaderboard view
  return (
    <div>
      {/* Summary bar */}
      <div style={{
        background: '#111827',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: '16px 20px',
        marginBottom: 20,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 15, color: '#fff', fontWeight: 600 }}>
          🏆 {filteredChannels.length} repeat winners found
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { id: 'outliers', label: 'Most Outliers' },
            { id: 'multiplier', label: 'Highest Avg Multiplier' },
            { id: 'patterns', label: 'Most Patterns' },
          ].map(sort => (
            <button
              key={sort.id}
              onClick={() => setSortBy(sort.id)}
              style={{
                background: sortBy === sort.id ? '#eab308' : 'rgba(255,255,255,0.06)',
                color: sortBy === sort.id ? '#0a0e1a' : 'rgba(255,255,255,0.5)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {sort.label}
            </button>
          ))}
        </div>
      </div>

      {/* Channel rows */}
      {filteredChannels.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🏆</div>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)' }}>
            No repeat winners found
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredChannels.map((channel) => (
            <div
              key={channel.channel_id}
              onClick={() => setExpandedChannel(channel)}
              style={{
                background: '#111827',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 12,
                padding: '16px 20px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#eab308'
                e.currentTarget.style.transform = 'translateX(4px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                e.currentTarget.style.transform = 'translateX(0)'
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', flex: 1 }}>
                {channel.channel_name}
              </div>
              {channel.streak && channel.streak >= 3 && (
                <span style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: '#ef4444',
                  padding: '4px 12px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}>
                  {channel.streak}x streak
                </span>
              )}
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', fontFamily: "'JetBrains Mono', monospace" }}>
                {channel.outlier_count} outliers · {channel.pattern_count || 0} patterns
              </div>
              <div style={{
                background: getMultiplierBadgeColor(channel.avg_multiplier).bg,
                color: getMultiplierBadgeColor(channel.avg_multiplier).color,
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 14,
                fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {channel.avg_multiplier}×
              </div>
              {channel.niche && (
                <span style={{
                  ...getNicheStyle(channel.niche),
                  fontSize: 11,
                }}>
                  {channel.niche}
                </span>
              )}
              <div style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)' }}>→</div>
            </div>
          ))}
        </div>
      )}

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

// ═══════════════════════════════════════════════════════════════════
// SUB-TAB 3: DEEP ANALYSIS
// ═══════════════════════════════════════════════════════════════════

const DeepAnalysisTab = ({ outliers }) => {
  const [expandedBlueprints, setExpandedBlueprints] = useState(new Set())

  // Title Blueprints - grouped by structure fingerprint
  const blueprints = React.useMemo(() => {
    if (!outliers || outliers.length === 0) return []
    
    const fingerprintMap = {}
    
    outliers.forEach(o => {
      // Create fingerprint: WORD, NUMBER, SYMBOL
      const fingerprint = o.title
        .replace(/\b\d+\b/g, '#')
        .replace(/[A-Z]{2,}/g, 'CAPS')
        .replace(/\b[A-Za-z]+\b/g, 'WORD')
        .replace(/[^\w\s#]/g, match => match)
        .trim()
      
      if (!fingerprintMap[fingerprint]) {
        fingerprintMap[fingerprint] = {
          fingerprint,
          count: 0,
          examples: [],
          totalMultiplier: 0,
        }
      }
      
      fingerprintMap[fingerprint].count++
      fingerprintMap[fingerprint].totalMultiplier += o.multiplier || 0
      if (fingerprintMap[fingerprint].examples.length < 10) {
        fingerprintMap[fingerprint].examples.push(o)
      }
    })
    
    return Object.values(fingerprintMap)
      .filter(bp => bp.count >= 2)
      .map(bp => ({
        ...bp,
        avgMultiplier: parseFloat((bp.totalMultiplier / bp.count).toFixed(1)),
      }))
      .sort((a, b) => b.avgMultiplier - a.avgMultiplier)
  }, [outliers])

  // Topic Waves - words appearing across multiple channels
  const topicWaves = React.useMemo(() => {
    if (!outliers || outliers.length < 6) return []
    
    const STOP_WORDS = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'this',
      'that', 'it', 'my', 'we', 'you', 'your', 'i', 'not', 'no', 'just',
      'how', 'why', 'what', 'when', 'who', 'where', 'do', 'does', 'did',
    ])
    
    const wordToOutliers = {}
    for (const o of outliers) {
      const words = o.title.toLowerCase().match(/\b[a-z]{4,}\b/g) || []
      const unique = [...new Set(words.filter(w => !STOP_WORDS.has(w)))]
      for (const word of unique) {
        if (!wordToOutliers[word]) wordToOutliers[word] = []
        wordToOutliers[word].push(o)
      }
    }
    
    const results = []
    for (const [word, items] of Object.entries(wordToOutliers)) {
      const uniqueChannels = new Set(items.map(o => o.channelId || o.channelName))
      if (uniqueChannels.size >= 3) {
        const avgMult = items.reduce((s, o) => s + o.multiplier, 0) / items.length
        results.push({
          topic: word,
          channels: uniqueChannels.size,
          count: items.length,
          avgMultiplier: parseFloat(avgMult.toFixed(1)),
        })
      }
    }
    
    return results.sort((a, b) => b.channels - a.channels).slice(0, 8)
  }, [outliers])

  // Word Frequency with multiplier performance
  const wordStats = React.useMemo(() => {
    if (!outliers || outliers.length === 0) return []
    
    const STOP_WORDS = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'this',
      'that', 'it', 'my', 'we', 'you', 'your', 'i', 'not', 'no', 'just',
    ])
    
    const wordMap = {}
    outliers.forEach(o => {
      const words = o.title.toLowerCase().match(/\b[a-z]{3,}\b/g) || []
      words.forEach(word => {
        if (!STOP_WORDS.has(word)) {
          if (!wordMap[word]) wordMap[word] = { count: 0, totalMult: 0 }
          wordMap[word].count++
          wordMap[word].totalMult += o.multiplier || 0
        }
      })
    })
    
    return Object.entries(wordMap)
      .map(([word, data]) => ({
        word,
        count: data.count,
        avgMultiplier: parseFloat((data.totalMult / data.count).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15)
  }, [outliers])

  // Style Analysis
  const styleAnalysis = React.useMemo(() => {
    if (!outliers || outliers.length < 5) return null
    
    // Punctuation
    const punctGroups = { 'Question ?': [], 'Ellipsis ...': [], 'Exclamation !': [], 'Dash —': [], 'None': [] }
    outliers.forEach(o => {
      const t = o.title.trim()
      if (t.endsWith('?')) punctGroups['Question ?'].push(o)
      else if (t.endsWith('...') || t.endsWith('…')) punctGroups['Ellipsis ...'].push(o)
      else if (t.endsWith('!')) punctGroups['Exclamation !'].push(o)
      else if (/[—\-–]/.test(t)) punctGroups['Dash —'].push(o)
      else punctGroups['None'].push(o)
    })
    
    const punctStats = Object.entries(punctGroups)
      .filter(([, items]) => items.length >= 2)
      .map(([name, items]) => ({
        name,
        count: items.length,
        avgMult: parseFloat((items.reduce((s, o) => s + o.multiplier, 0) / items.length).toFixed(1)),
      }))
      .sort((a, b) => b.avgMult - a.avgMult)
    
    // Capitalization
    const capGroups = { 'ALL CAPS': [], 'Title Case': [], 'Sentence case': [], 'Mixed CAPS': [] }
    outliers.forEach(o => {
      const t = o.title
      const words = t.split(/\s+/)
      const allCapsWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w))
      
      if (allCapsWords.length === words.length) capGroups['ALL CAPS'].push(o)
      else if (allCapsWords.length >= 1) capGroups['Mixed CAPS'].push(o)
      else if (words.every(w => /^[A-Z]/.test(w) || w.length <= 3)) capGroups['Title Case'].push(o)
      else capGroups['Sentence case'].push(o)
    })
    
    const capStats = Object.entries(capGroups)
      .filter(([, items]) => items.length >= 2)
      .map(([name, items]) => ({
        name,
        count: items.length,
        avgMult: parseFloat((items.reduce((s, o) => s + o.multiplier, 0) / items.length).toFixed(1)),
      }))
      .sort((a, b) => b.avgMult - a.avgMult)
    
    return { punctStats, capStats }
  }, [outliers])

  const toggleBlueprint = (fingerprint) => {
    setExpandedBlueprints(prev => {
      const next = new Set(prev)
      next.has(fingerprint) ? next.delete(fingerprint) : next.add(fingerprint)
      return next
    })
  }

  if (!outliers || outliers.length === 0) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '60px 20px',
        background: '#111827',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 12,
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
        <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)' }}>
          No outlier data available for analysis
        </p>
      </div>
    )
  }

  const getMultiplierBarColor = (avgMult) => {
    if (avgMult >= 10) return '#eab308'
    if (avgMult >= 5) return '#22c55e'
    return '#64748b'
  }

  return (
    <div>
      {/* Section 1: TITLE BLUEPRINTS */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>
          🧬 Title Blueprints
        </h3>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>
          Abstract title structures — templates distilled from {outliers.length} outliers
        </p>
        {blueprints.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No blueprints with 2+ videos found</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: 12 }}>
            {blueprints.map((bp) => {
              const isExpanded = expandedBlueprints.has(bp.fingerprint)
              const badgeColor = getMultiplierBadgeColor(bp.avgMultiplier)
              
              return (
                <div
                  key={bp.fingerprint}
                  style={{
                    background: '#111827',
                    border: `1px solid ${isExpanded ? 'rgba(234, 179, 8, 0.3)' : 'rgba(255, 255, 255, 0.06)'}`,
                    borderRadius: 10,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    onClick={() => toggleBlueprint(bp.fingerprint)}
                    style={{
                      padding: '14px 18px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        color: '#F0B060',
                        fontSize: 13,
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        marginBottom: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {bp.fingerprint}
                      </div>
                      {bp.examples[0] && (
                        <div style={{
                          color: 'rgba(255,255,255,0.4)',
                          fontSize: 12,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                          {bp.examples[0].title}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, fontWeight: 600 }}>
                        {bp.count} videos
                      </span>
                      <div style={{
                        background: badgeColor.bg,
                        color: badgeColor.color,
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {bp.avgMultiplier}×
                      </div>
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div style={{
                      borderTop: '1px solid rgba(255,255,255,0.06)',
                      padding: '12px 18px',
                      background: 'rgba(0,0,0,0.2)',
                    }}>
                      {bp.examples.map((o, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 0',
                            borderBottom: idx < bp.examples.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                            gap: 12,
                          }}
                        >
                          <span style={{
                            color: '#e2e8f0',
                            fontSize: 12,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                          }}>
                            {o.title}
                          </span>
                          <span style={{
                            color: getMultiplierColor(o.multiplier || 0),
                            fontWeight: 700,
                            fontSize: 11,
                            fontFamily: "'JetBrains Mono', monospace",
                          }}>
                            {(o.multiplier || 0).toFixed(1)}×
                          </span>
                        </div>
                      ))}
                      <button
                        style={{
                          marginTop: 10,
                          background: 'rgba(234, 179, 8, 0.1)',
                          border: '1px solid rgba(234, 179, 8, 0.3)',
                          color: '#eab308',
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          width: '100%',
                        }}
                      >
                        Use This Blueprint →
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Section 2: TOPIC WAVES */}
      {topicWaves.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>
            🌊 Topic Waves
          </h3>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>
            Hot topics appearing across multiple channels — driven by the topic, not just title format
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {topicWaves.map(w => (
              <div
                key={w.topic}
                style={{
                  background: '#111827',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  borderRadius: 10,
                  padding: '14px 16px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#3b82f6'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.2)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{
                  color: '#60a5fa',
                  fontSize: 16,
                  fontWeight: 700,
                  marginBottom: 6,
                  textTransform: 'capitalize',
                }}>
                  🌊 {w.topic}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                  {w.channels} channels · {w.count} outliers
                </div>
                <div style={{ fontSize: 13, color: '#60a5fa', fontWeight: 700, marginTop: 4 }}>
                  {w.avgMultiplier}× avg
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: WORD FREQUENCY (horizontal bar chart) */}
      {wordStats.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>
            🔤 Word Frequency
          </h3>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>
            Most common words in outlier titles, ranked by frequency (click to filter)
          </p>
          <div style={{
            background: '#111827',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 12,
            padding: 20,
          }}>
            {wordStats.map((stat, idx) => {
              const maxCount = wordStats[0].count
              const barWidth = (stat.count / maxCount) * 100
              const barColor = getMultiplierBarColor(stat.avgMultiplier)
              
              return (
                <div
                  key={stat.word}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: idx < wordStats.length - 1 ? 8 : 0,
                    cursor: 'pointer',
                  }}
                  title={`Click to filter titles containing "${stat.word}"`}
                >
                  <div style={{
                    minWidth: 100,
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#fff',
                    textAlign: 'right',
                  }}>
                    {stat.word}
                  </div>
                  <div style={{ flex: 1, position: 'relative', height: 28 }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        height: '100%',
                        width: `${barWidth}%`,
                        background: barColor,
                        borderRadius: 4,
                        transition: 'all 0.3s ease',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: 12,
                        fontWeight: 700,
                        color: barWidth > 20 ? '#0a0e1a' : '#fff',
                        fontFamily: "'JetBrains Mono', monospace",
                        zIndex: 1,
                      }}
                    >
                      {stat.count}
                    </div>
                  </div>
                  <div style={{
                    minWidth: 60,
                    fontSize: 12,
                    fontWeight: 700,
                    color: barColor,
                    fontFamily: "'JetBrains Mono', monospace",
                    textAlign: 'right',
                  }}>
                    {stat.avgMultiplier}× avg
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Section 4: STYLE ANALYSIS */}
      {styleAnalysis && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* Punctuation */}
          {styleAnalysis.punctStats.length > 0 && (
            <div style={{
              background: '#111827',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12,
              padding: 20,
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
                ✏️ Ending Punctuation
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {styleAnalysis.punctStats.map((s, i) => {
                  const isBest = i === 0
                  return (
                    <div
                      key={s.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 12px',
                        background: isBest ? 'rgba(234, 179, 8, 0.1)' : 'transparent',
                        border: isBest ? '1px solid rgba(234, 179, 8, 0.3)' : '1px solid transparent',
                        borderRadius: 6,
                      }}
                    >
                      <span style={{ fontSize: 13, color: '#d1d5db' }}>
                        {isBest && '🏆 '}{s.name}
                        <span style={{ color: 'rgba(255,255,255,0.3)', marginLeft: 6 }}>({s.count})</span>
                      </span>
                      <span style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: isBest ? '#eab308' : 'rgba(255,255,255,0.5)',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {s.avgMult}× avg
                      </span>
                    </div>
                  )
                })}
              </div>
              {styleAnalysis.punctStats.length > 0 && (
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 12, fontStyle: 'italic' }}>
                  Titles using {styleAnalysis.punctStats[0].name} perform {
                    Math.round((styleAnalysis.punctStats[0].avgMult / 
                    (styleAnalysis.punctStats.reduce((s, st) => s + st.avgMult, 0) / styleAnalysis.punctStats.length) - 1) * 100)
                  }% better than average
                </div>
              )}
            </div>
          )}

          {/* Capitalization */}
          {styleAnalysis.capStats.length > 0 && (
            <div style={{
              background: '#111827',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12,
              padding: 20,
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
                🔤 Capitalization Style
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {styleAnalysis.capStats.map((s, i) => {
                  const isBest = i === 0
                  return (
                    <div
                      key={s.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 12px',
                        background: isBest ? 'rgba(234, 179, 8, 0.1)' : 'transparent',
                        border: isBest ? '1px solid rgba(234, 179, 8, 0.3)' : '1px solid transparent',
                        borderRadius: 6,
                      }}
                    >
                      <span style={{ fontSize: 13, color: '#d1d5db' }}>
                        {isBest && '🏆 '}{s.name}
                        <span style={{ color: 'rgba(255,255,255,0.3)', marginLeft: 6 }}>({s.count})</span>
                      </span>
                      <span style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: isBest ? '#eab308' : 'rgba(255,255,255,0.5)',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {s.avgMult}× avg
                      </span>
                    </div>
                  )
                })}
              </div>
              {styleAnalysis.capStats.length > 0 && (
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 12, fontStyle: 'italic' }}>
                  {styleAnalysis.capStats[0].name} titles perform {
                    Math.round((styleAnalysis.capStats[0].avgMult / 
                    (styleAnalysis.capStats.reduce((s, st) => s + st.avgMult, 0) / styleAnalysis.capStats.length) - 1) * 100)
                  }% better than average
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT - SUB-TAB STRUCTURE
// ═══════════════════════════════════════════════════════════════════

const OutliersPatternsRevamped = ({ outliers = [] }) => {
  const [activeSubTab, setActiveSubTab] = useState('top-patterns')

  const subTabs = [
    { id: 'top-patterns', icon: '🔥', label: 'Top Patterns' },
    { id: 'repeat-winners', icon: '🏆', label: 'Repeat Winners' },
    { id: 'deep-analysis', icon: '📊', label: 'Deep Analysis' },
  ]

  return (
    <div>
      {/* Sub-tab bar */}
      <div style={{
        display: 'flex',
        gap: 0,
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        marginBottom: 24,
      }}>
        {subTabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeSubTab === tab.id ? '2px solid #eab308' : '2px solid transparent',
              padding: '8px 14px',
              color: activeSubTab === tab.id ? '#eab308' : 'rgba(255,255,255,0.4)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 150ms ease',
              fontFamily: 'var(--font-primary)',
              whiteSpace: 'nowrap',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
            onMouseEnter={(e) => {
              if (activeSubTab !== tab.id) {
                e.target.style.color = 'rgba(255,255,255,0.6)'
              }
            }}
            onMouseLeave={(e) => {
              if (activeSubTab !== tab.id) {
                e.target.style.color = 'rgba(255,255,255,0.4)'
              }
            }}
          >
            <span style={{ marginRight: 6 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      {activeSubTab === 'top-patterns' && <TopPatternsTab />}
      {activeSubTab === 'repeat-winners' && <RepeatWinnersTab />}
      {activeSubTab === 'deep-analysis' && <DeepAnalysisTab outliers={outliers} />}
    </div>
  )
}

export default OutliersPatternsRevamped
