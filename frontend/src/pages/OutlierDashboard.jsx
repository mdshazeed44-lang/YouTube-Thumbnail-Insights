import React, { useState, useEffect, useCallback } from 'react'

const TIER_COLORS = { 'mega-viral': '#ff2d55', viral: '#ff9500', strong: '#30d158', notable: '#5ac8fa' }
const TIER_LABELS = { 'mega-viral': '🔥 20x+', viral: '⚡ 10x+', strong: '💪 5x+', notable: '📈 3x+' }

const fmt = (n) => {
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

const ago = (d) => {
  if (!d) return '—'
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000)
  if (days < 1) return 'today'
  if (days < 30) return `${days}d`
  if (days < 365) return `${Math.floor(days / 30)}mo`
  return `${Math.floor(days / 365)}y`
}

const s = {
  card: { background: '#111119', border: '1px solid #1e1e2e', borderRadius: 8, padding: '14px 16px' },
  th: { padding: '8px 10px', fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'left', borderBottom: '1px solid #1e1e2e', fontWeight: 600 },
  td: { padding: '8px 10px', fontSize: 13, borderBottom: '1px solid #111119' },
  tier: (t) => ({ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: (TIER_COLORS[t] || '#333') + '22', color: TIER_COLORS[t] || '#999' }),
  btn: (on) => ({ background: on ? '#a855f7' : '#1a1a2a', color: on ? '#fff' : '#9ca3af', border: `1px solid ${on ? '#a855f7' : '#2a2a3e'}`, padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }),
}

export default function OutlierDashboard() {
  const [scanning, setScanning] = useState(false)
  const [outliers, setOutliers] = useState([])
  const [stats, setStats] = useState(null)
  const [patterns, setPatterns] = useState([])
  const [tierFilter, setTierFilter] = useState(null)
  const [sortBy, setSortBy] = useState('multiplier')
  const [scanMsg, setScanMsg] = useState(null)

  useEffect(() => { load() }, [])

  const load = async () => {
    const [sr, or, pr] = await Promise.all([
      fetch('/api/outliers/stats').then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`/api/outliers?limit=200&sort=${sortBy}&days=90${tierFilter ? '&tier=' + tierFilter : ''}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/outliers/patterns').then(r => r.ok ? r.json() : null).catch(() => null),
    ])
    if (sr) setStats(sr)
    if (or) setOutliers(or.outliers || [])
    if (pr) setPatterns(pr.patterns || [])
  }

  useEffect(() => {
    fetch(`/api/outliers?limit=200&sort=${sortBy}&days=90${tierFilter ? '&tier=' + tierFilter : ''}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setOutliers(d.outliers || []) })
      .catch(() => {})
  }, [sortBy, tierFilter])

  const scan = async () => {
    setScanning(true)
    setScanMsg(null)
    try {
      const res = await fetch('/api/outliers/scan')
      if (!res.ok) throw new Error(`${res.status}`)
      const data = await res.json()
      setScanMsg(`✅ ${data.total} outliers from ${data.channelsScanned} channels`)
      await load()
    } catch (e) {
      setScanMsg(`❌ ${e.message}`)
    } finally { setScanning(false) }
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: '#e5e7eb', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff', margin: 0 }}>📡 Outlier Dashboard</h1>
          <p style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
            Server-backed scanner • {stats?.total || 0} outliers from {stats?.channelCount || 0} channels
          </p>
        </div>
        <button onClick={scan} disabled={scanning} style={{
          background: scanning ? '#2a2a3e' : 'linear-gradient(135deg, #a855f7, #6366f1)',
          color: '#fff', border: 'none', padding: '10px 24px', borderRadius: 8,
          fontSize: 14, fontWeight: 700, cursor: scanning ? 'wait' : 'pointer', opacity: scanning ? 0.7 : 1,
        }}>
          {scanning ? '⏳ Scanning...' : '🔍 Scan All Channels'}
        </button>
      </div>

      {scanMsg && <div style={{ ...s.card, marginBottom: 16, borderColor: scanMsg.startsWith('✅') ? '#30d158' : '#ff2d55' }}><span style={{ color: scanMsg.startsWith('✅') ? '#30d158' : '#ff2d55' }}>{scanMsg}</span></div>}

      {/* Stats */}
      {stats && stats.total > 0 && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ ...s.card, flex: 1, minWidth: 90 }}><div style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>{stats.total}</div><div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase' }}>Total</div></div>
          {Object.entries(stats.tiers || {}).map(([t, c]) => (
            <div key={t} style={{ ...s.card, flex: 1, minWidth: 90 }}><div style={{ fontSize: 24, fontWeight: 700, color: TIER_COLORS[t] }}>{c}</div><div style={{ fontSize: 11, color: '#6b7280' }}>{TIER_LABELS[t]}</div></div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: '#6b7280' }}>Tier:</span>
        <button onClick={() => setTierFilter(null)} style={s.btn(!tierFilter)}>All</button>
        {['mega-viral', 'viral', 'strong', 'notable'].map(t => (
          <button key={t} onClick={() => setTierFilter(t)} style={s.btn(tierFilter === t)}>{TIER_LABELS[t]}</button>
        ))}
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 12, color: '#6b7280' }}>Sort:</span>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ background: '#1a1a2a', color: '#e5e7eb', border: '1px solid #2a2a3e', borderRadius: 6, padding: '6px 10px', fontSize: 12 }}>
          <option value="multiplier">Multiplier</option>
          <option value="views">Views</option>
          <option value="date">Date</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ ...s.card, padding: 0, overflow: 'auto', marginBottom: 24 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr style={{ background: '#0a0a12' }}>
            <th style={s.th}>Tier</th>
            <th style={s.th}>Title</th>
            <th style={s.th}>Channel</th>
            <th style={s.th}>Niche</th>
            <th style={{ ...s.th, textAlign: 'right' }}>Views</th>
            <th style={{ ...s.th, textAlign: 'right' }}>Median</th>
            <th style={{ ...s.th, textAlign: 'right' }}>Multi</th>
            <th style={s.th}>Pub</th>
          </tr></thead>
          <tbody>
            {outliers.length === 0 ? (
              <tr><td colSpan={8} style={{ ...s.td, textAlign: 'center', color: '#6b7280', padding: 32 }}>
                {stats?.total ? 'No outliers match filters' : 'No outliers yet — click Scan All Channels'}
              </td></tr>
            ) : outliers.map((o, i) => (
              <tr key={o.video_id || i} style={{ background: i % 2 ? '#0a0a12' : 'transparent' }}>
                <td style={s.td}><span style={s.tier(o.tier)}>{o.tier}</span></td>
                <td style={{ ...s.td, maxWidth: 350 }}>
                  <a href={`https://youtube.com/watch?v=${o.video_id}`} target="_blank" rel="noopener noreferrer"
                    style={{ color: '#e5e7eb', textDecoration: 'none' }}
                    onMouseEnter={e => e.target.style.color = '#a855f7'}
                    onMouseLeave={e => e.target.style.color = '#e5e7eb'}>
                    {o.title}
                  </a>
                </td>
                <td style={{ ...s.td, color: '#9ca3af', fontSize: 12 }}>{o.channel_name || '—'}</td>
                <td style={{ ...s.td, color: '#6b7280', fontSize: 12 }}>{o.niche_label || '—'}</td>
                <td style={{ ...s.td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{fmt(o.views)}</td>
                <td style={{ ...s.td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: '#6b7280' }}>{fmt(o.channel_median)}</td>
                <td style={{ ...s.td, textAlign: 'right', fontWeight: 700, color: TIER_COLORS[o.tier] }}>{o.multiplier?.toFixed(1)}x</td>
                <td style={{ ...s.td, color: '#6b7280', fontSize: 12, whiteSpace: 'nowrap' }}>{ago(o.published_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Patterns */}
      {patterns.length > 0 && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 12 }}>🧬 Cross-Niche Patterns</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 12 }}>
            {patterns.map((p, i) => (
              <div key={i} style={s.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>{p.pattern}</span>
                  <span style={{ fontSize: 12, color: '#a855f7', fontWeight: 600 }}>{p.avg_multiplier}x avg</span>
                </div>
                <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                  {p.count} videos • {p.niches_found_in.length > 0 ? p.niches_found_in.join(', ') : 'various'}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  {p.example_titles.slice(0, 3).map((t, j) => (
                    <div key={j} style={{ marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>• {t}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
