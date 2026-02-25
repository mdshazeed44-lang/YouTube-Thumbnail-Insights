import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNicheStyle, getMultiplierColor } from '../../utils/designHelpers'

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
            <span key={idx} style={{ color: '#F0B060', fontWeight: 700 }}>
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

const getLiftColor = (lift) => {
  if (lift >= 1.5) return '#22c55e'
  if (lift >= 1.2) return '#4ade80'
  if (lift >= 1.0) return '#eab308'
  if (lift >= 0.7) return '#f97316'
  return '#ef4444'
}

const getLiftLabel = (lift) => {
  if (lift >= 1.5) return 'Strong Signal'
  if (lift >= 1.2) return 'Above Average'
  if (lift >= 1.0) return 'Average'
  if (lift >= 0.7) return 'Below Average'
  return 'Anti-Viral'
}

const OutliersTotalAnalysis = () => {
  const navigate = useNavigate()
  const [allFormulas, setAllFormulas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [meta, setMeta] = useState({})
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('lift')
  const [hideBroad, setHideBroad] = useState(true)
  const [localNiche, setLocalNiche] = useState('')
  const [localCategory, setLocalCategory] = useState('')
  const [minMatches, setMinMatches] = useState(5)
  const [proofSortBy, setProofSortBy] = useState('multiplier')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/total-analysis/formulas?min_matches=3')
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setAllFormulas(data.formulas || [])
      setMeta({
        total_videos: data.total_videos,
        total_outliers: data.total_outliers,
        base_rate: data.base_rate,
        formulas_found: data.formulas_found,
        detection_time_ms: data.detection_time_ms,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Filtering
  let formulas = [...allFormulas]
  if (hideBroad) formulas = formulas.filter(f => !f.broad)
  if (localNiche) formulas = formulas.filter(f => f.niches?.includes(localNiche))
  if (localCategory) formulas = formulas.filter(f => f.category === localCategory)
  if (minMatches > 3) formulas = formulas.filter(f => f.total_matches >= minMatches)
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase()
    formulas = formulas.filter(f =>
      f.name?.toLowerCase().includes(q) ||
      f.category?.toLowerCase().includes(q) ||
      f.example_titles?.some(ex => ex.title?.toLowerCase().includes(q))
    )
  }

  // Sorting
  const sortFns = {
    lift: (a, b) => b.lift - a.lift,
    outlier_rate: (a, b) => b.outlier_rate - a.outlier_rate,
    total_matches: (a, b) => b.total_matches - a.total_matches,
    outlier_matches: (a, b) => b.outlier_matches - a.outlier_matches,
    avg_multiplier: (a, b) => b.avg_multiplier - a.avg_multiplier,
  }
  formulas.sort(sortFns[sortBy] || sortFns.lift)

  // Available filters
  const availableNiches = [...new Set(allFormulas.flatMap(f => f.niches || []))].sort()
  const availableCategories = [...new Set(allFormulas.map(f => f.category).filter(Boolean))].sort()

  // Group into tiers by lift
  const tiers = [
    { label: '🟢 Strong Signal', sublabel: '1.5×+ lift — formulas that reliably produce outliers', min: 1.5, formulas: [] },
    { label: '🟡 Above Average', sublabel: '1.0–1.5× lift — better than random', min: 1.0, formulas: [] },
    { label: '🟠 Below Average', sublabel: '0.5–1.0× lift — common but not special', min: 0.5, formulas: [] },
    { label: '🔴 Anti-Viral', sublabel: '<0.5× lift — formulas that underperform', min: -Infinity, formulas: [] },
  ]
  formulas.forEach(f => {
    if (f.lift >= 1.5) tiers[0].formulas.push(f)
    else if (f.lift >= 1.0) tiers[1].formulas.push(f)
    else if (f.lift >= 0.5) tiers[2].formulas.push(f)
    else tiers[3].formulas.push(f)
  })

  const categoryColors = {
    'How-To': '#22c55e', 'Listicle': '#3b82f6', 'Curiosity Gap': '#a855f7',
    'Contrarian': '#ef4444', 'Question': '#f59e0b', 'Comparison': '#06b6d4',
    'Easy/Quick': '#10b981', 'Superlative': '#818cf8', 'Narrative': '#94a3b8',
    'Personal': '#f472b6', 'Transformation': '#2dd4bf', 'Timely': '#fb923c',
    'Educational': '#60a5fa', 'Opinion': '#a78bfa', 'Imperative': '#38bdf8',
    'Result': '#4ade80', 'Recipe': '#f97316', 'Challenge/Experiment': '#ec4899',
    'Hidden Truth': '#8b5cf6', 'Hidden Knowledge': '#7c3aed', 'Reframe': '#6366f1',
    'Breaking News': '#ef4444', 'Money Proof': '#22c55e', 'Urgency': '#f43f5e',
    'Authority React': '#0ea5e9', 'Social Experiment': '#d946ef', 'Review': '#64748b',
    'Personal Story': '#fb7185', 'Personal Build': '#f472b6',
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48, height: 48,
          border: '4px solid #1e1e2e', borderTop: '4px solid #a855f7',
          borderRadius: '50%', margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)' }}>Analyzing all videos against formula library...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (error) {
    return <div style={{ color: '#ef4444', padding: 20 }}>Error: {error}</div>
  }

  // Detail view for selected formula
  if (selectedFormula) {
    const formula = selectedFormula
    const allProofVideos = formula.example_titles || []
    const sortedProofVideos = [...allProofVideos].sort((a, b) => {
      if (proofSortBy === 'views') return b.views - a.views
      return b.multiplier - a.multiplier
    })

    const SortButton = ({ sortKey, label }) => (
      <button
        onClick={() => setProofSortBy(sortKey)}
        style={{
          background: proofSortBy === sortKey ? 'var(--accent)' : 'transparent',
          color: proofSortBy === sortKey ? '#000000' : 'var(--text-muted)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          padding: '6px 12px', cursor: 'pointer', fontWeight: 600, fontSize: 12,
        }}
      >
        {label}
      </button>
    )

    return (
      <div>
        <button
          onClick={() => { setSelectedFormula(null); setProofSortBy('multiplier') }}
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            color: 'var(--text-primary)', padding: '8px 16px',
            borderRadius: 'var(--radius-md)', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          ← Back to Total Analysis
        </button>

        {/* Header */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid rgba(234, 179, 8, 0.2)',
          borderRadius: 'var(--radius-lg)',
          padding: '18px 24px', marginBottom: 16,
          boxShadow: 'var(--shadow-glow-gold)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <FormulaTemplate template={formula.name} fontSize={22} />
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{
                  background: getLiftColor(formula.lift) + '22',
                  color: getLiftColor(formula.lift),
                  padding: '4px 12px', borderRadius: 'var(--radius-pill)',
                  fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)',
                }}>
                  {formula.lift}× lift
                </span>
                <span style={{
                  background: 'rgba(234,179,8,0.15)', color: '#eab308',
                  padding: '4px 12px', borderRadius: 'var(--radius-pill)',
                  fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)',
                }}>
                  {(formula.outlier_rate * 100).toFixed(0)}% outlier rate
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  📺 {formula.channel_count} channels · 🎬 {formula.outlier_matches}/{formula.total_matches} outliers
                </span>
                {formula.niches.map((niche) => (
                  <span key={niche} style={getNicheStyle(niche)}>{niche}</span>
                ))}
              </div>
            </div>
            <button
              onClick={() => navigate('/generator', { state: { formula: formula.name } })}
              style={{
                background: '#eab308', color: '#EAEAF0', border: 'none',
                padding: '10px 20px', borderRadius: 2,
                fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
              }}
            >
              Use This Formula →
            </button>
          </div>
        </div>

        {/* Proof videos */}
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)', padding: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Outlier Examples
              <span style={{ fontSize: 12, fontWeight: 600, color: '#8A8A94', marginLeft: 8 }}>
                {sortedProofVideos.length} videos
              </span>
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <SortButton sortKey="multiplier" label="Multiplier" />
              <SortButton sortKey="views" label="Views" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 14 }}>
            {sortedProofVideos.map((video) => (
              <div key={video.video_id} style={{
                display: 'flex', gap: 12,
                background: 'var(--bg-primary)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)', padding: 12, transition: 'all 0.2s',
              }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-medium)'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-default)'}
              >
                <a href={`https://youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noopener noreferrer" style={{ flexShrink: 0 }}>
                  <img
                    src={`https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`}
                    alt={video.title}
                    style={{ width: 160, height: 90, borderRadius: 'var(--radius-md)', objectFit: 'cover' }}
                  />
                </a>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <a href={`https://youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noopener noreferrer"
                    style={{
                      fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4,
                    }}
                  >
                    {video.title}
                  </a>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{video.channel_name}</div>
                  <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', alignItems: 'center' }}>
                    <span>{formatNumber(video.views)} views</span>
                    <span style={{
                      background: getMultiplierColor(video.multiplier) + '22',
                      color: getMultiplierColor(video.multiplier),
                      padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                      fontSize: 12, fontWeight: 700,
                    }}>
                      {video.multiplier.toFixed(1)}×
                    </span>
                    {video.niche && <span style={getNicheStyle(video.niche)}>{video.niche}</span>}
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
      {/* Stats Bar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Videos Analyzed', value: formatNumber(meta.total_videos || 0) },
          { label: 'Total Outliers', value: formatNumber(meta.total_outliers || 0) },
          { label: 'Base Rate', value: meta.base_rate ? `${(meta.base_rate * 100).toFixed(1)}%` : '—', sublabel: 'expected outlier %' },
          { label: 'Formulas', value: formulas.length },
        ].map(stat => (
          <div key={stat.label} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)', padding: '12px 18px', flex: '1 1 120px',
          }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{stat.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-display)' }}>{stat.value}</div>
            {stat.sublabel && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{stat.sublabel}</div>}
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 12, position: 'relative' }}>
        <input
          type="text"
          placeholder="Search formulas... (e.g., 'tried', 'vs', 'how to')"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%', height: 40,
            background: 'var(--bg-elevated)', color: 'var(--text-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)',
            padding: '0 40px 0 16px', fontSize: 14, outline: 'none',
          }}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} style={{
            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20, padding: 4,
          }}>×</button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        {/* Min Matches */}
        {[[3, '3+'], [5, '5+'], [10, '10+'], [20, '20+'], [50, '50+']].map(([val, label]) => (
          <button key={val} onClick={() => setMinMatches(val)} style={{
            padding: '6px 14px', fontSize: 13, fontWeight: 500,
            border: 'none', borderRadius: 'var(--radius-pill)',
            background: minMatches === val ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
            color: minMatches === val ? 'var(--bg-base)' : 'var(--text-secondary)',
            cursor: 'pointer',
          }}>
            {label} titles
          </button>
        ))}

        <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

        {/* Niche */}
        <select value={localNiche} onChange={(e) => setLocalNiche(e.target.value)} style={{
          padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
          border: 'none', borderRadius: 'var(--radius-pill)',
          background: localNiche ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
          color: localNiche ? 'var(--bg-base)' : 'var(--text-secondary)',
          cursor: 'pointer', appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${localNiche ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
        }}>
          <option value="">All niches</option>
          {availableNiches.map(n => <option key={n} value={n}>{n}</option>)}
        </select>

        {/* Category */}
        <select value={localCategory} onChange={(e) => setLocalCategory(e.target.value)} style={{
          padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
          border: 'none', borderRadius: 'var(--radius-pill)',
          background: localCategory ? 'var(--text-primary)' : 'var(--bg-surface-hover)',
          color: localCategory ? 'var(--bg-base)' : 'var(--text-secondary)',
          cursor: 'pointer', appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='${localCategory ? '%230f0f0f' : '%23717171'}' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
        }}>
          <option value="">All categories</option>
          {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

        <label style={{
          display: 'flex', alignItems: 'center', gap: 5, fontSize: 12,
          color: hideBroad ? '#eab308' : 'var(--text-muted)',
          cursor: 'pointer', userSelect: 'none', fontWeight: 600,
        }}>
          <input type="checkbox" checked={hideBroad} onChange={() => setHideBroad(!hideBroad)}
            style={{ accentColor: '#eab308', margin: 0 }} />
          Hide broad
        </label>
      </div>

      {/* Sort */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 20 }}>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{
          minWidth: 180,
          background: 'var(--bg-surface-hover)', color: 'var(--text-secondary)',
          border: 'none', borderRadius: 'var(--radius-pill)',
          padding: '6px 28px 6px 12px', fontSize: 13, fontWeight: 500,
          cursor: 'pointer', appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23717171' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
        }}>
          <option value="lift">Highest Lift (outlier signal)</option>
          <option value="outlier_rate">Highest Outlier Rate</option>
          <option value="outlier_matches">Most Outlier Matches</option>
          <option value="total_matches">Most Total Matches</option>
          <option value="avg_multiplier">Highest Avg Multiplier</option>
        </select>
      </div>

      {/* Formula Grid by Tier */}
      {tiers.filter(t => t.formulas.length > 0).map(tier => (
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
              {tier.sublabel} · {tier.formulas.length} formula{tier.formulas.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="formula-grid-v2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            <style>{`
              @media (max-width: 1200px) { .formula-grid-v2 { grid-template-columns: repeat(3, 1fr) !important; } }
              @media (max-width: 800px) { .formula-grid-v2 { grid-template-columns: repeat(2, 1fr) !important; } }
            `}</style>
            {tier.formulas.map((formula) => {
              const topVideo = formula.example_titles?.[0]
              const thumbUrl = topVideo?.video_id
                ? `https://img.youtube.com/vi/${topVideo.video_id}/hqdefault.jpg`
                : null
              const catColor = categoryColors[formula.category] || 'var(--text-muted)'
              const liftColor = getLiftColor(formula.lift)

              return (
                <div
                  key={formula.id}
                  onClick={() => setSelectedFormula(formula)}
                  title={topVideo?.title ? `Example: "${topVideo.title}"` : ''}
                  style={{
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-base)',
                    display: 'flex', flexDirection: 'column',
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
                        width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                      }} />
                    ) : (
                      <div style={{
                        position: 'absolute', inset: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--text-muted)', fontSize: 28,
                      }}>▶</div>
                    )}
                    {/* Lift badge */}
                    <div style={{
                      position: 'absolute', bottom: 6, right: 6,
                      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)',
                      color: liftColor, fontSize: 13, fontWeight: 700,
                      padding: '2px 8px', borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {formula.lift}× lift
                    </div>
                    {/* Outlier rate badge */}
                    <div style={{
                      position: 'absolute', bottom: 6, left: 6,
                      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)',
                      color: '#eab308', fontSize: 11, fontWeight: 600,
                      padding: '2px 6px', borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {(formula.outlier_rate * 100).toFixed(0)}% outlier
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{
                    padding: '10px 12px 12px',
                    display: 'flex', flexDirection: 'column', gap: 4,
                    minWidth: 0, flex: 1,
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                      {formula.name}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {formula.category && (
                        <span style={{
                          fontSize: 11, fontWeight: 600, color: catColor,
                          textTransform: 'uppercase', letterSpacing: '0.02em',
                        }}>
                          {formula.category}
                        </span>
                      )}
                      {formula.niche_count >= 3 && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          · {formula.niche_count} niches
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 'auto' }}>
                      {formula.outlier_matches}/{formula.total_matches} outliers · {formula.channel_count} channels
                      {formula.avg_multiplier > 0 && <> · {formula.avg_multiplier}× avg</>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {formulas.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>No formulas match your filters</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Try adjusting filters or lowering the minimum matches.</p>
        </div>
      )}
    </div>
  )
}

export default OutliersTotalAnalysis
