import React, { useState, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useGlobalFilters } from '../../context/GlobalFiltersContext'
import { useNavigate } from 'react-router-dom'
import { getNicheColor, getNicheStyle, getMultiplierColor } from '../../utils/designHelpers'
import { useFilters, applyGlobalFilters, NICHE_LABELS } from '../../context/FilterContext'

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
  const { recency, viewRange, appendToUrl } = useGlobalFilters()
  const { filters: globalFilters } = useFilters()
  const navigate = useNavigate()
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedFormula, setSelectedFormula] = useState(null) // For detail view
  const [days, setDays] = useState(0)
  const [sortBy, setSortBy] = useState('best')
  const [selectedNiche, setSelectedNiche] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [availableNiches, setAvailableNiches] = useState([])
  const [proofSortBy, setProofSortBy] = useState('multiplier')
  const [proofTimeRange, setProofTimeRange] = useState('all')
  const [proofViewRange, setProofViewRange] = useState('all')
  const [crossNicheOnly, setCrossNicheOnly] = useState(false)
  const [localTimeRange, setLocalTimeRange] = useState('all')
  const [localMultiplierTiers, setLocalMultiplierTiers] = useState([])
  const [localNiche, setLocalNiche] = useState('')
  const [localCategory, setLocalCategory] = useState('')
  const [localChannelSize, setLocalChannelSize] = useState('')
  const [minVideos, setMinVideos] = useState(0)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [activeFormulaTab, setActiveFormulaTab] = useState('formulas')
  const [subFormulasData, setSubFormulasData] = useState([])
  const [subFormulaParent, setSubFormulaParent] = useState('')

  useEffect(() => {
    if (globalNiche) {
      setSelectedNiche(globalNiche)
    }
  }, [globalNiche])

  useEffect(() => {
    fetchFormulas()
    fetchSubFormulas()
  }, [days, recency, viewRange])

  const fetchSubFormulas = async () => {
    try {
      const res = await fetch('/api/sub-formulas')
      const data = await res.json()
      setSubFormulasData(data.subFormulas || [])
    } catch (err) {
      console.error('Failed to fetch sub-formulas:', err)
    }
  }

  const fetchFormulas = async () => {
    setLoading(true)
    try {
      // Formulas are long-term patterns — always fetch all-time data
      // The local "days" dropdown still works for manual filtering on this page
      const effectiveDays = days > 0 ? days : 0
      const response = await fetch(appendToUrl(`/api/title-formulas?days=${effectiveDays}`))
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
    
    if (sortType === 'best') {
      sorted.sort((a, b) => (b.best_score || 0) - (a.best_score || 0))
    } else if (sortType === 'best-for-my-niche' && targetNiche) {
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
    } else if (sortType === 'niches') {
      sorted.sort((a, b) => (b.niches?.length || 0) - (a.niches?.length || 0))
    } else {
      sorted.sort((a, b) => b.channel_count - a.channel_count)
    }
    
    return sorted
  }

  const filterBySearch = (formulaData, query) => {
    if (!query.trim()) return formulaData
    const lowerQuery = query.toLowerCase()
    return formulaData.filter(f => {
      if (f.formula_template?.toLowerCase().includes(lowerQuery)) return true
      if (f.example_titles?.some(v => v.title?.toLowerCase().includes(lowerQuery))) return true
      if (f.niches?.some(n => n.toLowerCase().includes(lowerQuery))) return true
      if (f.example_titles?.some(v => v.channel_name?.toLowerCase().includes(lowerQuery))) return true
      return false
    })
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
      // Common formula template words (Title Case in curated patterns)
      'tutorial', 'easiest', 'needed', 'better', 'tastier', 'beginners', 'oven', 'step',
      'started', 'delicious', 'easy', 'simple', 'quick', 'amazed', 'explained', 'knows',
      'home', 'ready', 'minutes', 'gone', 'viral', 'once', 'business', 'exercises', 'ideas',
      'mistakes', 'signs', 'projects', 'course', 'crash', 'complete', 'ultimate', 'guide',
      'learn', 'beginner', 'pro', 'advanced', 'expert', 'full', 'secret', 'secrets', 'truth',
      'believe', 'throw', 'away', 'force', 'yourself', 'build', 'create', 'fix', 'problem',
      'without', 'recipe', 'food', 'pour', 'mix', 'add', 'put', 'oven', 'yeast', 'sugar',
      'flour', 'oil', 'knead', 'tested', 'ate', 'wore', 'lived', 'survived', 'spent',
      'built', 'quit', 'discovered', 'learned', 'asked', 'buying', 'eating', 'making',
      'watching', 'using', 'anymore', 'haven\'t',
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
      const plainText = tmpl.replace(/\[.*?\]/g, ' ').replace(/[,.'!?:;—–\-\/]/g, ' ')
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

  // Local niche takes priority over global
  const effectiveNiche = localNiche
    ? localNiche
    : globalFilters.niche !== 'all'
      ? (NICHE_LABELS[globalFilters.niche] || globalFilters.niche)
      : selectedNiche

  let formulas = effectiveNiche
    ? allFormulas.filter(formula => formula.niches.includes(effectiveNiche))
    : allFormulas
  
  // Apply global search on top of local search
  const effectiveSearch = globalFilters.searchQuery || searchQuery
  formulas = filterBySearch(formulas, effectiveSearch)
  formulas = filterBadPatterns(formulas)
  formulas = sortFormulas(formulas, sortBy, effectiveNiche || globalNiche)

  // Apply global multiplier filter to formulas
  if (globalFilters.multiplierRange && globalFilters.multiplierRange.length > 0) {
    const tierBounds = { notable: [3, 5], strong: [5, 10], viral: [10, 20], mega: [20, Infinity] }
    formulas = formulas.filter(f => {
      const m = f.avg_multiplier || 0
      return globalFilters.multiplierRange.some(tier => {
        const [min, max] = tierBounds[tier] || [0, Infinity]
        return m >= min && m < max
      })
    })
  }

  // Apply global view range filter — filter formulas by their top video views
  if (globalFilters.viewRange && globalFilters.viewRange !== 'all') {
    const viewBounds = {
      'under-100k': [0, 100000],
      '100k-500k': [100000, 500000],
      '500k-1m': [500000, 1000000],
      '1m+': [1000000, Infinity],
    }
    const [minV, maxV] = viewBounds[globalFilters.viewRange] || [0, Infinity]
    formulas = formulas.filter(f => {
      // Check if any proof video falls in this view range
      const topViews = f.example_titles?.some(ex => (ex.views || 0) >= minV && (ex.views || 0) < maxV)
      // Also check formula-level stats
      const avgViews = f.avg_views || f.top_views || 0
      return topViews || (avgViews >= minV && avgViews < maxV)
    })
  }

  // Apply global time range filter — filter formulas that have proof videos in the time window
  if (globalFilters.timeRange && globalFilters.timeRange !== 'all') {
    const daysMap = { '1d': 1, '7d': 7, '30d': 30, '90d': 90, '1y': 365 }
    const maxDays = daysMap[globalFilters.timeRange]
    if (maxDays) {
      const cutoff = new Date(Date.now() - maxDays * 86400000)
      formulas = formulas.filter(f => {
        // Check if any proof video was published within the time range
        return f.example_titles?.some(ex => {
          const d = ex.published_at ? new Date(ex.published_at) : null
          return d && d >= cutoff
        })
      })
    }
  }

  // Apply LOCAL multiplier filter (takes priority over global)
  if (localMultiplierTiers.length > 0) {
    const tierBounds = { '3-5': [3, 5], '5-10': [5, 10], '10-20': [10, 20], '20+': [20, Infinity] }
    formulas = formulas.filter(f => {
      const m = f.avg_multiplier || 0
      return localMultiplierTiers.some(tier => {
        const [min, max] = tierBounds[tier] || [0, Infinity]
        return m >= min && m < max
      })
    })
  }

  // Apply LOCAL time range filter (takes priority over global)
  if (localTimeRange && localTimeRange !== 'all') {
    const daysMap = { '7d': 7, '30d': 30, '90d': 90, '1y': 365, '2y': 730 }
    const maxDays = daysMap[localTimeRange]
    if (maxDays) {
      const cutoff = new Date(Date.now() - maxDays * 86400000)
      formulas = formulas.filter(f => {
        return f.example_titles?.some(ex => {
          const d = ex.published_at ? new Date(ex.published_at) : null
          return d && d >= cutoff
        })
      })
    }
  }

  if (crossNicheOnly) {
    formulas = formulas.filter(f => (f.niches?.length || 0) >= 3)
  }

  // Category filter
  if (localCategory) {
    formulas = formulas.filter(f => f.category === localCategory)
  }

  // Min videos filter
  if (minVideos > 0) {
    formulas = formulas.filter(f => f.video_count >= minVideos)
  }

  // Channel size filter — only show formulas where proof videos include channels of the selected size
  if (localChannelSize) {
    const sizeBounds = {
      'under-10k': [0, 10000],
      '10k-100k': [10000, 100000],
      '100k-500k': [100000, 500000],
      '500k-1m': [500000, 1000000],
      '1m+': [1000000, Infinity],
    }
    const [minSubs, maxSubs] = sizeBounds[localChannelSize] || [0, Infinity]
    formulas = formulas.filter(f => {
      // Check size_breakdown if available
      if (f.size_breakdown && f.size_breakdown.length > 0) {
        const tierMap = { 'under-10k': 'Under 10K', '10k-100k': '10K-100K', '100k-500k': '100K-500K', '500k-1m': '500K-1M', '1m+': '1M+' }
        return f.size_breakdown.some(b => b.tier === tierMap[localChannelSize])
      }
      // Fallback: check proof video subscriber counts
      return f.example_titles?.some(v => {
        const subs = v.subscriber_count || 0
        return subs >= minSubs && subs < maxSubs
      })
    })
  }

  // Extract available categories for the filter dropdown
  const availableCategories = [...new Set(allFormulas.map(f => f.category).filter(Boolean))].sort()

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
    const timeFilteredProofVideos = (() => {
      if (proofTimeRange === 'all') return allProofVideos
      const daysMap = { '7d': 7, '30d': 30, '90d': 90, '1y': 365, '2y': 730 }
      const days = daysMap[proofTimeRange]
      if (!days) return allProofVideos
      const cutoff = Date.now() - days * 86400000
      return allProofVideos.filter(v => v.published_at && new Date(v.published_at).getTime() >= cutoff)
    })()
    const viewFilteredProofVideos = (() => {
      if (proofViewRange === 'all') return timeFilteredProofVideos
      const bounds = { 'under-100k': [0, 100000], '100k-500k': [100000, 500000], '500k-1m': [500000, 1000000], '1m+': [1000000, Infinity] }
      const [min, max] = bounds[proofViewRange] || [0, Infinity]
      return timeFilteredProofVideos.filter(v => (v.views || 0) >= min && (v.views || 0) < max)
    })()
    const sortedProofVideos = sortProofVideos(viewFilteredProofVideos)
    const badgeColor = getMultiplierBadgeColor(formula.avg_multiplier)

    // Single-creator detection
    const uniqueChannels = new Set(allProofVideos.map(v => v.channel_id || v.channel_name))
    const isSingleCreator = uniqueChannels.size === 1 && allProofVideos.length > 1

    const SortButton = ({ sortKey, label }) => (
      <button
        onClick={() => setProofSortBy(sortKey)}
        style={{
          background: proofSortBy === sortKey ? 'var(--accent)' : 'transparent',
          color: proofSortBy === sortKey ? '#000000' : 'var(--text-muted)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          padding: '6px 12px',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: 12,
        }}
      >
        {label}
      </button>
    )

    return (
      <div>
        {/* Back button */}
        <button
          onClick={() => {
            setSelectedFormula(null)
            // Reset detail-level filters but keep listing-level ones
            setProofSortBy('multiplier')
          }}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-primary)',
            padding: '8px 16px',
            borderRadius: 'var(--radius-md)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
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

        {/* Compact Header */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          borderRadius: 'var(--radius-lg)',
          padding: '18px 24px',
          marginBottom: 16,
          boxShadow: 'var(--shadow-glow-gold)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <FormulaTemplate template={formula.formula_template} fontSize={22} />
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{
                  background: badgeColor.bg,
                  color: badgeColor.color,
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 13,
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                }}>
                  {formula.avg_multiplier}×
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  📺 {formula.channel_count} {formula.channel_count === 1 ? 'channel' : 'channels'} · 🎬 {formula.video_count} {formula.video_count === 1 ? 'video' : 'videos'}
                </span>
                {formula.niches.map((niche) => (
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
                color: '#EAEAF0',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 2,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => e.target.style.background = '#facc15'}
              onMouseLeave={(e) => e.target.style.background = '#eab308'}
            >
              Use This Formula →
            </button>
          </div>
        </div>

        {/* Single-creator warning */}
        {isSingleCreator && (
          <div style={{
            background: 'rgba(234, 179, 8, 0.08)',
            border: '1px solid rgba(234, 179, 8, 0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: 16,
            fontSize: 13,
            color: 'rgba(255, 255, 255, 0.7)',
          }}>
            ⚠️ Pattern primarily proven by 1 creator ({allProofVideos[0]?.channel_name}). More data needed for cross-niche validation.
          </div>
        )}

        {/* Proof videos section */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Proof Videos
              <span style={{ fontSize: 12, fontWeight: 600, color: '#8A8A94', marginLeft: 8 }}>
                Showing {sortedProofVideos.length} of {allProofVideos.length}
              </span>
            </h3>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: 'All' },
                { key: '7d', label: '7d' },
                { key: '30d', label: '30d' },
                { key: '90d', label: '90d' },
                { key: '1y', label: '1y' },
                { key: '2y', label: '2y' },
              ].map(t => (
                <button key={t.key} onClick={() => setProofTimeRange(t.key)} style={{
                  padding: '6px 14px', fontSize: 13, fontWeight: 500,
                  border: 'none',
                  borderRadius: 'var(--radius-pill)',
                  background: proofTimeRange === t.key ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                  color: proofTimeRange === t.key ? 'var(--bg-base)' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all var(--transition-fast)', whiteSpace: 'nowrap',
                }}>{t.label}</button>
              ))}
              <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0, margin: '0 4px' }} />
              {[
                { key: 'all', label: 'All views' },
                { key: 'under-100k', label: '<100K' },
                { key: '100k-500k', label: '100K–500K' },
                { key: '500k-1m', label: '500K–1M' },
                { key: '1m+', label: '1M+' },
              ].map(v => (
                <button key={v.key} onClick={() => setProofViewRange(v.key)} style={{
                  padding: '6px 14px', fontSize: 13, fontWeight: 500,
                  border: 'none',
                  borderRadius: 'var(--radius-pill)',
                  background: proofViewRange === v.key ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                  color: proofViewRange === v.key ? 'var(--bg-base)' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all var(--transition-fast)', whiteSpace: 'nowrap',
                }}>{v.label}</button>
              ))}
              <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0, margin: '0 4px' }} />
              <SortButton sortKey="multiplier" label="Multiplier" />
              <SortButton sortKey="views" label="Views" />
              <SortButton sortKey="date" label="Date" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 14 }}>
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
                <a 
                  href={`https://youtube.com/watch?v=${video.video_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flexShrink: 0 }}
                >
                  <img
                    src={upgradeThumb(video.thumbnail_url || `https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`)}
                    alt={video.title}
                    style={{ width: 160, height: 90, borderRadius: 'var(--radius-md)', objectFit: 'cover' }}
                  />
                </a>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <a
                    href={`https://youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4,
                    }}
                    onMouseEnter={(e) => e.target.style.color = 'var(--accent)'}
                    onMouseLeave={(e) => e.target.style.color = 'var(--text-primary)'}
                  >
                    {video.title}
                  </a>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {video.channel_name}
                    {video.subscriber_count > 0 && (
                      <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>
                        ({formatNumber(video.subscriber_count)} subs)
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', alignItems: 'center' }}>
                    <span>{formatNumber(video.views)} views</span>
                    {video.published_at && (
                      <>
                        <span>•</span>
                        <span>{new Date(video.published_at).toLocaleDateString()}</span>
                      </>
                    )}
                    <span style={{
                      background: getMultiplierColor(video.multiplier) + '22',
                      color: getMultiplierColor(video.multiplier),
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-pill)',
                      fontSize: 12,
                      fontWeight: 700,
                    }}>
                      {video.multiplier}×
                    </span>
                    {video.niche && (
                      <span style={getNicheStyle(video.niche)}>{video.niche}</span>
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

        {/* Formulas / Sub-Formulas Tab Toggle */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '1px solid var(--border-default)' }}>
          {[
            { key: 'formulas', label: 'Formulas', count: formulasWithProof.length },
            { key: 'sub-formulas', label: 'Sub-Formulas', count: subFormulasData.length },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveFormulaTab(tab.key)}
              style={{
                padding: '8px 20px',
                fontSize: 14,
                fontWeight: 500,
                border: 'none',
                borderBottom: activeFormulaTab === tab.key ? '2px solid var(--text-primary)' : '2px solid transparent',
                background: 'none',
                color: activeFormulaTab === tab.key ? 'var(--text-primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                marginBottom: -1,
              }}
            >
              {tab.label} <span style={{ fontSize: 12, opacity: 0.6 }}>({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Inline Filters — shown on both tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          {/* Time Range */}
          {[['all', 'All time'], ['7d', '7d'], ['30d', '30d'], ['90d', '90d'], ['1y', '1y'], ['2y', '2y']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setLocalTimeRange(val)}
              style={{
                padding: '6px 14px', fontSize: 13, fontWeight: 500,
                border: 'none', borderRadius: 'var(--radius-pill)',
                background: localTimeRange === val ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                color: localTimeRange === val ? 'var(--bg-base)' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all var(--transition-fast)',
              }}
            >
              {label}
            </button>
          ))}

          <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

          {/* Multiplier Range */}
          {[['3-5', '3–5×'], ['5-10', '5–10×'], ['10-20', '10–20×'], ['20+', '20×+']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setLocalMultiplierTiers(prev =>
                prev.includes(val) ? prev.filter(t => t !== val) : [...prev, val]
              )}
              style={{
                padding: '6px 14px', fontSize: 13, fontWeight: 500,
                border: 'none', borderRadius: 'var(--radius-pill)',
                background: localMultiplierTiers.includes(val) ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                color: localMultiplierTiers.includes(val) ? 'var(--bg-base)' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all var(--transition-fast)',
              }}
            >
              {label}
            </button>
          ))}

          <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

          {/* Niche Dropdown */}
          <select
            value={localNiche}
            onChange={(e) => setLocalNiche(e.target.value)}
            style={{
              padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
              border: 'none', borderRadius: 'var(--radius-pill)',
              background: localNiche ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
              color: localNiche ? 'var(--bg-base)' : 'var(--text-secondary)',
              cursor: 'pointer', appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${localNiche ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
            }}
          >
            <option value="">All niches</option>
            {availableNiches.map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={localCategory}
            onChange={(e) => setLocalCategory(e.target.value)}
            style={{
              padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
              border: 'none', borderRadius: 'var(--radius-pill)',
              background: localCategory ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
              color: localCategory ? 'var(--bg-base)' : 'var(--text-secondary)',
              cursor: 'pointer', appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${localCategory ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
            }}
          >
            <option value="">All categories</option>
            {availableCategories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Channel Size Filter — dropdown to save space */}
          <select
            value={localChannelSize}
            onChange={(e) => setLocalChannelSize(e.target.value)}
            style={{
              padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
              border: 'none', borderRadius: 'var(--radius-pill)',
              background: localChannelSize ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
              color: localChannelSize ? 'var(--bg-base)' : 'var(--text-secondary)',
              cursor: 'pointer', appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${localChannelSize ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
            }}
          >
            <option value="">Any size</option>
            <option value="under-10k">&lt;10K subs</option>
            <option value="10k-100k">10K–100K</option>
            <option value="100k-500k">100K–500K</option>
            <option value="500k-1m">500K–1M</option>
            <option value="1m+">1M+</option>
          </select>
        </div>

        {/* Advanced Filters Toggle */}
        <div style={{ marginBottom: 12 }}>
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            style={{
              background: 'none', border: 'none', color: '#5A5A64', fontSize: 11,
              fontWeight: 600, cursor: 'pointer', padding: '4px 0',
              display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            {showAdvancedFilters ? '▾' : '▸'} Advanced Filters
          </button>
          {showAdvancedFilters && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
              {/* Min Videos */}
              {[[0, 'Any'], [5, '5+'], [10, '10+'], [20, '20+'], [50, '50+']].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setMinVideos(val)}
                  style={{
                    padding: '6px 14px', fontSize: 13, fontWeight: 500,
                    border: 'none', borderRadius: 'var(--radius-pill)',
                    background: minVideos === val ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                    color: minVideos === val ? 'var(--bg-base)' : 'var(--text-secondary)',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                  }}
                >
                  {label} videos
                </button>
              ))}

              <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

              {/* Clear All Filters */}
              <button
                onClick={() => {
                  setLocalTimeRange('all')
                  setLocalMultiplierTiers([])
                  setLocalNiche('')
                  setLocalCategory('')
                  setLocalChannelSize('')
                  setMinVideos(0)
                  setCrossNicheOnly(false)
                  setSearchQuery('')
                }}
                className="cta-outline"
                style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
              >
                ✕ Clear all
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                minWidth: 160,
                background: 'var(--bg-surface-hover)',
                color: 'var(--text-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-pill)',
                padding: '6px 28px 6px 12px',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23717171' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 10px center',
              }}
            >
              <option value="best">Best (multiplier × channels × niches)</option>
              {(selectedNiche || globalNiche) && (
                <option value="best-for-my-niche">Best for My Niche</option>
              )}
              <option value="channels">Most Channels</option>
              <option value="multiplier">Highest Multiplier</option>
              <option value="videos">Most Videos</option>
              <option value="niches">Most Niches</option>
            </select>
            <label style={{
              display: 'flex', alignItems: 'center', gap: 5, fontSize: 12,
              color: crossNicheOnly ? '#eab308' : 'var(--text-muted)',
              cursor: 'pointer', userSelect: 'none', fontWeight: 600,
              whiteSpace: 'nowrap',
            }}>
              <input
                type="checkbox"
                checked={crossNicheOnly}
                onChange={(e) => setCrossNicheOnly(e.target.checked)}
                style={{ accentColor: '#eab308', margin: 0 }}
              />
              Cross-niche only
            </label>
          </div>
        </div>
      </div>

      {/* Sub-Formulas Tab */}
      {activeFormulaTab === 'sub-formulas' && (
        <div>
          {/* Sub-formula filters */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Search sub-formulas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '6px 14px', fontSize: 13,
                background: 'var(--bg-surface-hover)', color: 'var(--text-primary)',
                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-pill)',
                minWidth: 200,
              }}
            />
            <select
              value={subFormulaParent}
              onChange={(e) => setSubFormulaParent(e.target.value)}
              style={{
                padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
                background: subFormulaParent ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
                color: subFormulaParent ? 'var(--bg-base)' : 'var(--text-secondary)',
                border: 'none', borderRadius: 'var(--radius-pill)',
                cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${subFormulaParent ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
              }}
            >
              <option value="">All parent formulas</option>
              {[...new Set(subFormulasData.map(sf => sf.parent_formula_name))].sort().map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 'auto' }}>
              {subFormulasData.length} sub-formulas
            </span>
          </div>
          
          {/* Sub-formula card grid — same visual as Formulas tab */}
          {(() => {
            let filtered = subFormulasData
            if (subFormulaParent) filtered = filtered.filter(sf => sf.parent_formula_name === subFormulaParent)
            if (searchQuery) {
              const q = searchQuery.toLowerCase()
              filtered = filtered.filter(sf => sf.template.toLowerCase().includes(q) || sf.example_titles?.some(t => t.toLowerCase().includes(q)))
            }
            // Apply multiplier tier filter
            if (localMultiplierTiers.length > 0) {
              filtered = filtered.filter(sf => {
                const m = sf.avg_multiplier || 0
                return localMultiplierTiers.some(tier => {
                  if (tier === '3-5') return m >= 3 && m < 5
                  if (tier === '5-10') return m >= 5 && m < 10
                  if (tier === '10-20') return m >= 10 && m < 20
                  if (tier === '20+') return m >= 20
                  return false
                })
              })
            }
            // Apply niche filter
            if (localNiche) {
              filtered = filtered.filter(sf => sf.niches?.includes(localNiche))
            }
            // Apply cross-niche only
            if (crossNicheOnly) {
              filtered = filtered.filter(sf => (sf.niche_count || 0) >= 3)
            }
            
            // Group into tiers like Formulas tab
            const tiers = [
              { label: '🔥 Mega-Viral', sublabel: '20×+ average multiplier', min: 20, formulas: [] },
              { label: '⚡ Strong Performers', sublabel: '10–20× average multiplier', min: 10, formulas: [] },
              { label: '📊 Solid Patterns', sublabel: '5–10× average multiplier', min: 5, formulas: [] },
              { label: '📌 Emerging', sublabel: '3–5× average multiplier', min: 0, formulas: [] },
            ]
            
            filtered.forEach(sf => {
              const mult = sf.avg_multiplier || 0
              if (mult >= 20) tiers[0].formulas.push(sf)
              else if (mult >= 10) tiers[1].formulas.push(sf)
              else if (mult >= 5) tiers[2].formulas.push(sf)
              else tiers[3].formulas.push(sf)
            })
            tiers.forEach(t => t.formulas.sort((a, b) => (b.avg_multiplier || 0) - (a.avg_multiplier || 0)))
            
            return tiers.filter(t => t.formulas.length > 0).map(tier => (
              <div key={tier.label} style={{ marginBottom: 32 }}>
                <div style={{
                  display: 'flex', alignItems: 'baseline', gap: 12,
                  marginBottom: 14, paddingBottom: 8,
                  borderBottom: '1px solid var(--border-default)',
                }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                    {tier.label}
                  </h3>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {tier.sublabel} · {tier.formulas.length} sub-formula{tier.formulas.length !== 1 ? 's' : ''}
                  </span>
                </div>
                
                <div className="formula-grid-v2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                  {tier.formulas.map((sf, idx) => {
                    const videoId = sf.example_video_ids?.[0]
                    const thumbUrl = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null
                    const multColor = sf.avg_multiplier >= 20 ? 'var(--multiplier-mega)'
                      : sf.avg_multiplier >= 10 ? 'var(--multiplier-viral)'
                      : sf.avg_multiplier >= 5 ? 'var(--multiplier-great)'
                      : 'var(--multiplier-good)'

                    return (
                      <div
                        key={idx}
                        title={sf.example_titles?.[0] ? `Example: "${sf.example_titles[0]}"` : ''}
                        onClick={async () => {
                          // Fetch full video data for this sub-formula
                          try {
                            const res = await fetch(`/api/sub-formula-videos?id=${sf.id}`)
                            const data = await res.json()
                            const videos = data.videos || []
                            // Create a formula-shaped object for the detail view
                            setSelectedFormula({
                              formula_template: sf.template,
                              avg_multiplier: sf.avg_multiplier,
                              video_count: sf.video_count,
                              channel_count: sf.channel_count,
                              niches: sf.niches || [],
                              category: sf.parent_formula_name,
                              example_titles: videos,
                              top_video: videos[0] || null,
                            })
                            if (localTimeRange && localTimeRange !== 'all') setProofTimeRange(localTimeRange)
                          } catch (err) {
                            console.error('Failed to fetch sub-formula videos:', err)
                          }
                        }}
                        style={{
                          background: 'var(--bg-elevated)',
                          borderRadius: 'var(--radius-lg)',
                          cursor: 'pointer',
                          transition: 'all var(--transition-base)',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = 'var(--shadow-card-hover)'
                          e.currentTarget.style.transform = 'translateY(-2px)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = 'none'
                          e.currentTarget.style.transform = 'translateY(0)'
                        }}
                      >
                        {/* Thumbnail */}
                        <div style={{
                          position: 'relative', paddingTop: '56.25%',
                          background: 'var(--bg-base)', overflow: 'hidden',
                          borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
                        }}>
                          {thumbUrl ? (
                            <img src={thumbUrl} alt="" loading="lazy" style={{
                              position: 'absolute', inset: 0,
                              width: '100%', height: '100%',
                              objectFit: 'cover', display: 'block',
                            }} />
                          ) : (
                            <div style={{
                              position: 'absolute', inset: 0,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: 'var(--text-muted)', fontSize: 28,
                            }}>▶</div>
                          )}
                          {/* Multiplier badge */}
                          <div style={{
                            position: 'absolute', bottom: 6, right: 6,
                            background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)',
                            color: multColor, fontSize: 13, fontWeight: 700,
                            padding: '2px 6px', borderRadius: 'var(--radius-sm)',
                            fontFamily: 'var(--font-mono)',
                          }}>
                            {sf.avg_multiplier.toFixed(1)}×
                          </div>
                        </div>

                        {/* Content */}
                        <div style={{
                          padding: '10px 12px 12px',
                          display: 'flex', flexDirection: 'column', gap: 4,
                          minWidth: 0, flex: 1,
                        }}>
                          {/* Sub-formula name */}
                          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                            {sf.template}
                          </div>

                          {/* Parent badge */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{
                              fontSize: 11, fontWeight: 500, color: 'var(--text-muted)',
                              background: 'var(--bg-surface-hover)', padding: '1px 6px',
                              borderRadius: 'var(--radius-pill)',
                            }}>
                              ← {sf.parent_formula_name}
                            </span>
                            {sf.niche_count >= 3 && (
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                · {sf.niche_count} niches
                              </span>
                            )}
                          </div>

                          {/* Stats */}
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 'auto' }}>
                            {sf.video_count} videos · {sf.channel_count} channels
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          })()}
        </div>
      )}

      {/* Formula Grid — with tier breaks (#2), tooltip (#4), better stats (#6) */}
      {activeFormulaTab === 'formulas' && (formulasWithProof.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>No formulas found for this filter</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Title formulas need time to emerge. Try "All Time" or "1 Year" for the best results.
          </p>
        </div>
      ) : (() => {
        // Group formulas into tiers by avg_multiplier
        const tiers = [
          { label: '🔥 Mega-Viral', sublabel: '20×+ average multiplier', min: 20, formulas: [] },
          { label: '⚡ Strong Performers', sublabel: '10–20× average multiplier', min: 10, formulas: [] },
          { label: '📊 Solid Patterns', sublabel: '5–10× average multiplier', min: 5, formulas: [] },
          { label: '📌 Emerging', sublabel: '3–5× average multiplier', min: 0, formulas: [] },
        ]
        
        const categoryColors = {
          'How-To': '#22c55e', 'Listicle': '#3b82f6', 'Curiosity Gap': '#a855f7',
          'Contrarian': '#ef4444', 'Question': '#f59e0b', 'Comparison': '#06b6d4',
          'Easy/Quick': '#10b981', 'Superlative': '#818cf8', 'Narrative': '#94a3b8',
          'Personal': '#f472b6', 'Transformation': '#2dd4bf', 'Timely': '#fb923c',
          'Educational': '#60a5fa', 'Opinion': '#a78bfa', 'Imperative': '#38bdf8',
          'Result': '#4ade80', 'General': 'var(--text-muted)',
        }
        
        formulasWithProof.forEach(f => {
          if (/\[[A-Z]+\]\s*\[[A-Z]+\]\s*\[[A-Z]+\]/.test(f.formula_template)) return
          const mult = f.avg_multiplier || 0
          const channels = f.channel_count || 0
          const niches = f.niches?.length || 0
          // Mega-Viral requires both high multiplier AND cross-channel proof (10+ channels, 3+ niches)
          // to avoid small-sample flukes and single-niche recipes dominating
          if (mult >= 20 && channels >= 10 && niches >= 3) tiers[0].formulas.push(f)
          else if (mult >= 10) tiers[1].formulas.push(f)
          else if (mult >= 5) tiers[2].formulas.push(f)
          else tiers[3].formulas.push(f)
        })
        // Sort within each tier by the selected sort (re-sort since tier split breaks global order)
        tiers.forEach(t => {
          if (sortBy === 'multiplier' || sortBy === 'best') {
            t.formulas.sort((a, b) => (b.avg_multiplier || 0) - (a.avg_multiplier || 0))
          } else if (sortBy === 'videos') {
            t.formulas.sort((a, b) => (b.video_count || 0) - (a.video_count || 0))
          } else if (sortBy === 'niches') {
            t.formulas.sort((a, b) => (b.niches?.length || 0) - (a.niches?.length || 0))
          }
        })
        
        return tiers.filter(t => t.formulas.length > 0).map(tier => (
          <div key={tier.label} style={{ marginBottom: 32 }}>
            {/* Tier header */}
            <div style={{
              display: 'flex', alignItems: 'baseline', gap: 12,
              marginBottom: 14, paddingBottom: 8,
              borderBottom: '1px solid var(--border-default)',
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                {tier.label}
              </h3>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {tier.sublabel} · {tier.formulas.length} formula{tier.formulas.length !== 1 ? 's' : ''}
              </span>
            </div>
            
            {/* Cards grid */}
            <div className="formula-grid-v2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
              <style>{`
                @media (max-width: 1200px) { .formula-grid-v2 { grid-template-columns: repeat(3, 1fr) !important; } }
                @media (max-width: 800px) { .formula-grid-v2 { grid-template-columns: repeat(2, 1fr) !important; } }
              `}</style>
              {tier.formulas.map((formula) => {
                const topVideo = formula.top_video
                const thumbUrl = topVideo?.thumbnail_url
                  ? upgradeThumb(topVideo.thumbnail_url)
                  : topVideo?.video_id
                  ? `https://img.youtube.com/vi/${topVideo.video_id}/hqdefault.jpg`
                  : null
                const catColor = categoryColors[formula.category] || 'var(--text-muted)'
                const multColor = formula.avg_multiplier >= 20 ? 'var(--multiplier-mega)'
                  : formula.avg_multiplier >= 10 ? 'var(--multiplier-viral)'
                  : formula.avg_multiplier >= 5 ? 'var(--multiplier-great)'
                  : 'var(--multiplier-good)'

                return (
                  <div
                    key={formula.formula_template}
                    onClick={() => {
                      if (localTimeRange && localTimeRange !== 'all') setProofTimeRange(localTimeRange)
                      setSelectedFormula(formula)
                    }}
                    title={topVideo?.title ? `Example: "${topVideo.title}"` : ''}
                    style={{
                      background: 'var(--bg-elevated)',
                      borderRadius: 'var(--radius-lg)',
                      cursor: 'pointer',
                      transition: 'all var(--transition-base)',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = 'var(--shadow-card-hover)'
                      e.currentTarget.style.transform = 'translateY(-2px)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'none'
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    {/* Thumbnail */}
                    <div style={{
                      position: 'relative',
                      paddingTop: '56.25%',
                      background: 'var(--bg-base)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
                    }}>
                      {thumbUrl ? (
                        <img src={thumbUrl} alt="" loading="lazy" style={{
                          position: 'absolute', inset: 0,
                          width: '100%', height: '100%',
                          objectFit: 'cover', display: 'block',
                        }} />
                      ) : (
                        <div style={{
                          position: 'absolute', inset: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'var(--text-muted)', fontSize: 28,
                        }}>▶</div>
                      )}
                      {/* Multiplier badge — color-coded by tier */}
                      <div style={{
                        position: 'absolute', bottom: 6, right: 6,
                        background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)',
                        color: multColor, fontSize: 13, fontWeight: 700,
                        padding: '2px 6px', borderRadius: 'var(--radius-sm)',
                        fontFamily: 'var(--font-mono)',
                      }}>
                        {formula.avg_multiplier.toFixed(1)}×
                      </div>
                    </div>

                    {/* Content — YouTube-style: no border, padding below */}
                    <div style={{
                      padding: '10px 12px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      minWidth: 0,
                      flex: 1,
                    }}>
                      {/* Formula name */}
                      <div style={{
                        fontSize: 14, fontWeight: 500, color: 'var(--text-primary)',
                        lineHeight: 1.3,
                      }}>
                        {formula.formula_template}
                      </div>

                      {/* Category + niche count */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {formula.category && formula.category !== 'General' && (
                          <span style={{
                            fontSize: 11, fontWeight: 600, color: catColor,
                            textTransform: 'uppercase', letterSpacing: '0.02em',
                          }}>
                            {formula.category}
                          </span>
                        )}
                        {formula.niches?.length >= 3 && (
                          <span style={{
                            fontSize: 11, color: 'var(--text-muted)',
                          }}>
                            · {formula.niches.length} niches
                          </span>
                        )}
                      </div>

                      {/* Stats — bumped contrast (#6) */}
                      <div style={{
                        fontSize: 12, color: 'var(--text-secondary)',
                        marginTop: 'auto',
                      }}>
                        {formula.video_count} videos · {formula.channel_count} channels
                        {topVideo?.views ? <> · {formatNumber(topVideo.views)} top views</> : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))
      })())}
    </div>
  )
}

export default OutliersTitleFormulas
