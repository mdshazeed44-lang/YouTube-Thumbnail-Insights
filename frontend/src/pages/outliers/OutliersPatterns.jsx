import React, { useState, useEffect } from 'react'

const TIER_COLORS = { high: '#22c55e', medium: '#f59e0b', low: '#64748b' }

const OutliersPatterns = () => {
  const [patterns, setPatterns] = useState([])
  const [signals, setSignals] = useState([])
  const [gaps, setGaps] = useState([])
  const [matchRate, setMatchRate] = useState('')
  const [totalPatterns, setTotalPatterns] = useState(0)
  const [sortBy, setSortBy] = useState('score')
  const [signalSort, setSignalSort] = useState('multiplier')
  const [nicheFilter, setNicheFilter] = useState('')
  const [gapNiche, setGapNiche] = useState('tech_ai')
  const [expandedId, setExpandedId] = useState(null)
  const [niches, setNiches] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('working')

  // Fetch niches list from patterns data
  useEffect(() => {
    fetch('/api/patterns/discovered?limit=1')
      .then(r => r.json())
      .then(data => {
        if (data.patterns?.[0]?.niche_ids) {
          const allNiches = new Set()
          data.patterns.forEach(p => p.niche_ids?.forEach(n => allNiches.add(n)))
          // Fetch all to get full niche list
          fetch('/api/patterns/discovered?limit=200')
            .then(r => r.json())
            .then(d => {
              const ns = new Set()
              d.patterns.forEach(p => p.niche_ids?.forEach(n => ns.add(n)))
              setNiches([...ns].sort())
            })
        }
      })
      .catch(() => {})
  }, [])

  // Fetch patterns
  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ sort_by: sortBy, limit: '100' })
    if (nicheFilter) params.set('niche', nicheFilter)
    fetch(`/api/patterns/discovered?${params}`)
      .then(r => r.json())
      .then(data => {
        setPatterns(data.patterns || [])
        setMatchRate(data.match_rate || '')
        setTotalPatterns(data.total || 0)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [sortBy, nicheFilter])

  // Fetch signals
  useEffect(() => {
    fetch('/api/patterns/signals')
      .then(r => r.json())
      .then(data => {
        let s = data.signals || []
        // Filter out opener: signals (pattern-level data shown in "What's Working" tab)
        s = s.filter(sig => !sig.signal_name.startsWith('opener:'))
        if (signalSort === 'punch') {
          s = [...s].sort((a, b) => Math.abs(b.punch_lift) - Math.abs(a.punch_lift))
        }
        setSignals(s)
      })
      .catch(() => {})
  }, [signalSort])

  // Fetch gaps
  useEffect(() => {
    if (!gapNiche) return
    fetch(`/api/patterns/gaps/${gapNiche}`)
      .then(r => r.json())
      .then(data => setGaps(data.gaps || []))
      .catch(() => {})
  }, [gapNiche])

  const sectionTabs = [
    { id: 'working', label: "What's Working", icon: '🏆' },
    { id: 'signals', label: 'What Makes Outliers Different', icon: '📊' },
    { id: 'gaps', label: 'Gaps in Your Niche', icon: '💎' },
  ]

  const liftColor = (val) => val > 0 ? '#22c55e' : val < 0 ? '#ef4444' : '#64748b'
  const liftPrefix = (val) => val > 0 ? '+' : ''

  return (
    <div>
      {/* Header stats */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '10px 16px' }}>
          <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Patterns</span>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}>{totalPatterns}</div>
        </div>
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '10px 16px' }}>
          <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Match Rate</span>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#f59e0b' }}>{matchRate}</div>
        </div>
      </div>

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: '#1e293b', borderRadius: 8, padding: 4, border: '1px solid #334155' }}>
        {sectionTabs.map(t => (
          <button key={t.id} onClick={() => setActiveSection(t.id)} style={{
            flex: 1, padding: '8px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
            background: activeSection === t.id ? '#334155' : 'transparent',
            color: activeSection === t.id ? '#f1f5f9' : '#64748b',
            transition: 'all 0.2s',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: What's Working */}
      {activeSection === 'working' && (
        <div>
          {/* Controls */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>Sort:</span>
            {['score', 'multiplier', 'punch_score', 'title_count'].map(s => (
              <button key={s} onClick={() => setSortBy(s)} style={{
                padding: '4px 10px', borderRadius: 4, border: '1px solid ' + (sortBy === s ? '#f59e0b' : '#334155'),
                background: sortBy === s ? '#f59e0b22' : '#1e293b', color: sortBy === s ? '#f59e0b' : '#94a3b8',
                fontSize: 12, cursor: 'pointer', fontWeight: sortBy === s ? 600 : 400,
              }}>
                {s === 'punch_score' ? 'Punch' : s === 'title_count' ? 'Count' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
            <select value={nicheFilter} onChange={e => setNicheFilter(e.target.value)} style={{
              padding: '4px 8px', borderRadius: 4, border: '1px solid #334155', background: '#1e293b', color: '#94a3b8', fontSize: 12, marginLeft: 8,
            }}>
              <option value="">All Niches</option>
              {niches.map(n => <option key={n} value={n}>{n.replace(/_/g, ' ')}</option>)}
            </select>
          </div>

          {loading ? <div style={{ color: '#64748b', padding: 20 }}>Loading...</div> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Header row */}
              <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 70px 70px 70px 60px 60px 60px 70px', gap: 8, padding: '6px 12px', fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #334155' }}>
                <span>#</span><span>Pattern</span><span>Score</span><span>Mult ×</span><span>Punch</span><span>Titles</span><span>Ch.</span><span>Niches</span><span>Conf.</span>
              </div>
              {patterns.map((p, i) => (
                <div key={p.id}>
                  <div onClick={() => setExpandedId(expandedId === p.id ? null : p.id)} style={{
                    display: 'grid', gridTemplateColumns: '40px 1fr 70px 70px 70px 60px 60px 60px 70px', gap: 8, padding: '8px 12px',
                    background: expandedId === p.id ? '#1e293b' : i % 2 === 0 ? '#0f172a' : '#131c2e',
                    borderRadius: 4, cursor: 'pointer', alignItems: 'center', fontSize: 13,
                    borderLeft: `3px solid ${TIER_COLORS[p.confidence] || '#64748b'}`,
                    transition: 'background 0.15s',
                  }}>
                    <span style={{ color: '#64748b', fontSize: 12 }}>{i + 1}</span>
                    <span style={{ color: '#f1f5f9', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.label}</span>
                    <span style={{ color: '#f59e0b', fontWeight: 600 }}>{p.score?.toFixed(1)}</span>
                    <span style={{ color: '#22c55e' }}>{p.avg_multiplier?.toFixed(1)}×</span>
                    <span style={{ color: '#60a5fa' }}>{p.avg_punch_score?.toFixed(1)}</span>
                    <span style={{ color: '#94a3b8' }}>{p.title_count}</span>
                    <span style={{ color: '#94a3b8' }}>{p.channel_count}</span>
                    <span style={{ color: '#94a3b8' }}>{p.niche_count}</span>
                    <span style={{ fontSize: 11, color: TIER_COLORS[p.confidence], fontWeight: 500 }}>{p.confidence?.toUpperCase()}</span>
                  </div>
                  {expandedId === p.id && p.examples && (
                    <div style={{ padding: '8px 12px 12px 55px', background: '#1e293b', borderRadius: '0 0 4px 4px', borderLeft: `3px solid ${TIER_COLORS[p.confidence]}` }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>Top examples:</div>
                      {p.examples.map((ex, j) => (
                        <div key={j} style={{ display: 'flex', gap: 12, padding: '4px 0', fontSize: 12, borderBottom: j < p.examples.length - 1 ? '1px solid #334155' : 'none' }}>
                          <span style={{ color: '#f1f5f9', flex: 1 }}>{ex.title}</span>
                          <span style={{ color: '#22c55e', minWidth: 55, textAlign: 'right' }}>{ex.multiplier}×</span>
                          <span style={{ color: '#60a5fa', minWidth: 55, textAlign: 'right' }}>{ex.punch_score != null ? ex.punch_score.toFixed(1) : '—'}</span>
                          <span style={{ color: '#64748b', minWidth: 120, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ex.channel}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: What Makes Outliers Different */}
      {activeSection === 'signals' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>Sort by:</span>
            {['multiplier', 'punch'].map(s => (
              <button key={s} onClick={() => setSignalSort(s)} style={{
                padding: '4px 10px', borderRadius: 4, border: '1px solid ' + (signalSort === s ? '#f59e0b' : '#334155'),
                background: signalSort === s ? '#f59e0b22' : '#1e293b', color: signalSort === s ? '#f59e0b' : '#94a3b8',
                fontSize: 12, cursor: 'pointer', fontWeight: signalSort === s ? 600 : 400,
              }}>
                {s === 'multiplier' ? 'Multiplier Lift' : 'Punch Lift'}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {/* Header */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px 80px 80px', gap: 8, padding: '6px 12px', fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #334155' }}>
              <span>Feature</span><span>Mult Lift</span><span>Punch Lift</span><span>With (n)</span><span>Without (n)</span>
            </div>
            {signals.map((s, i) => (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '1fr 90px 90px 80px 80px', gap: 8, padding: '8px 12px',
                background: i % 2 === 0 ? '#0f172a' : '#131c2e', fontSize: 13, alignItems: 'center',
              }}>
                <span style={{ color: '#f1f5f9', fontWeight: 500 }}>{s.signal_name.replace(/_/g, ' ')}</span>
                <span style={{ color: liftColor(s.multiplier_lift), fontWeight: 600 }}>
                  {liftPrefix(s.multiplier_lift)}{s.multiplier_lift?.toFixed(1)}%
                </span>
                <span style={{ color: liftColor(s.punch_lift), fontWeight: 600 }}>
                  {liftPrefix(s.punch_lift)}{s.punch_lift?.toFixed(1)}%
                </span>
                <span style={{ color: '#94a3b8', fontSize: 12 }}>{s.with_count}</span>
                <span style={{ color: '#94a3b8', fontSize: 12 }}>{s.without_count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: Gaps in Your Niche */}
      {activeSection === 'gaps' && (
        <div>
          <div style={{ marginBottom: 12 }}>
            <select value={gapNiche} onChange={e => setGapNiche(e.target.value)} style={{
              padding: '6px 10px', borderRadius: 6, border: '1px solid #334155', background: '#1e293b', color: '#f1f5f9', fontSize: 13,
            }}>
              {niches.map(n => <option key={n} value={n}>{n.replace(/_/g, ' ')}</option>)}
            </select>
          </div>

          {gaps.length === 0 ? (
            <div style={{ color: '#64748b', padding: 20, textAlign: 'center' }}>No gaps found for this niche — it's well-covered!</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 80px 60px 1fr', gap: 8, padding: '6px 12px', fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #334155' }}>
                <span>Pattern</span><span>Avg Mult</span><span>Avg Punch</span><span>Niches</span><span>Proven In</span>
              </div>
              {gaps.map((g, i) => (
                <div key={i} style={{
                  display: 'grid', gridTemplateColumns: '1fr 80px 80px 60px 1fr', gap: 8, padding: '10px 12px',
                  background: i % 2 === 0 ? '#0f172a' : '#131c2e', fontSize: 13, alignItems: 'center',
                  borderLeft: '3px solid #ef4444',
                }}>
                  <div>
                    <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{g.label}</span>
                    <div style={{ fontSize: 11, color: '#ef4444', marginTop: 2 }}>0 examples in {gapNiche.replace(/_/g, ' ')}</div>
                  </div>
                  <span style={{ color: '#22c55e', fontWeight: 600 }}>{g.avg_multiplier?.toFixed(1)}×</span>
                  <span style={{ color: '#60a5fa', fontWeight: 600 }}>{g.avg_punch_score?.toFixed(1)}</span>
                  <span style={{ color: '#f59e0b' }}>{g.niche_count}</span>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {g.proven_in?.map(n => (
                      <span key={n} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#334155', color: '#94a3b8' }}>
                        {n.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default OutliersPatterns
