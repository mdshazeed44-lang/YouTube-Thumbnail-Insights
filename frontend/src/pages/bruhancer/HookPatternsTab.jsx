import React, { useState, useMemo } from 'react'
import { VIRAL_HOOKS } from './hookPatternsData'

const ACCENT = '#eab308'
const ACCENT_BG = 'rgba(234,179,8,0.12)'
const CARD_BG = '#1B1B1F'
const INNER_BG = '#141416'
const BORDER = '#2A2A30'
const TEXT_PRIMARY = '#EAEAF0'
const TEXT_SECONDARY = '#5A5A64'
const FONT = 'Roboto, sans-serif'

const formatViews = (v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toString()

const HookPatternsTab = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [minViews, setMinViews] = useState(0)
  const [sortBy, setSortBy] = useState('views')
  const [expandedHook, setExpandedHook] = useState(null)
  const [favorites, setFavorites] = useState(() => {
    try { const s = localStorage.getItem('bruhancer-hook-favorites'); return s ? JSON.parse(s) : [] } catch { return [] }
  })

  const categories = ['FOMO & Curiosity', 'Personal Journey', 'Value Delivery', 'Authority', 'Comparison']

  const toggleCategory = (cat) => setSelectedCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat])
  const toggleFavorite = (id) => {
    setFavorites(prev => {
      const updated = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      localStorage.setItem('bruhancer-hook-favorites', JSON.stringify(updated))
      return updated
    })
  }
  const copyPattern = (text) => navigator.clipboard.writeText(text)

  const exportAll = () => {
    const data = VIRAL_HOOKS.map(h => ({ ...h, favorited: favorites.includes(h.id) }))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `viral-hooks-${new Date().toISOString().slice(0, 10)}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  const filtered = useMemo(() => {
    let res = VIRAL_HOOKS.filter(h => {
      if (searchQuery && !h.pattern.toLowerCase().includes(searchQuery.toLowerCase()) && !h.examples.some(e => e.toLowerCase().includes(searchQuery.toLowerCase()))) return false
      if (selectedCategories.length > 0 && !selectedCategories.includes(h.category)) return false
      if (h.views < minViews) return false
      return true
    })
    res.sort(sortBy === 'views' ? (a, b) => b.views - a.views : (a, b) => a.pattern.localeCompare(b.pattern))
    return res
  }, [searchQuery, selectedCategories, minViews, sortBy])

  const inputStyle = { background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: '10px 14px', fontSize: 13, color: TEXT_PRIMARY, outline: 'none', fontFamily: FONT }

  return (
    <div>
      {/* Header with export */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <span style={{ fontSize: 12, background: ACCENT_BG, color: ACCENT, padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>50 Patterns</span>
        <button onClick={exportAll} style={{ marginLeft: 'auto', background: ACCENT_BG, border: `1px solid ${ACCENT}`, borderRadius: 2, padding: '6px 14px', fontSize: 12, color: ACCENT, fontWeight: 600, cursor: 'pointer', fontFamily: FONT }}>
          📥 Export All
        </button>
      </div>

      {/* Filters */}
      <div style={{ background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: 16, marginBottom: 20 }}>
        <input type="text" placeholder="Search hooks, examples, use cases..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ ...inputStyle, width: '100%', marginBottom: 16 }} />
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: TEXT_SECONDARY, marginBottom: 8, fontWeight: 600, fontFamily: FONT }}>FILTER BY CATEGORY</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {categories.map(cat => {
              const sel = selectedCategories.includes(cat)
              return (
                <button key={cat} onClick={() => toggleCategory(cat)} style={{ background: sel ? ACCENT_BG : INNER_BG, border: `1px solid ${sel ? ACCENT : BORDER}`, borderRadius: 2, padding: '6px 12px', fontSize: 12, color: sel ? ACCENT : TEXT_SECONDARY, cursor: 'pointer', fontWeight: sel ? 600 : 400, fontFamily: FONT }}>
                  {cat}
                </button>
              )
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: TEXT_SECONDARY, marginBottom: 6, fontWeight: 600, fontFamily: FONT }}>MIN VIEWS: {formatViews(minViews)}+</div>
            <input type="range" min="0" max="30000000" step="1000000" value={minViews} onChange={e => setMinViews(parseInt(e.target.value))} style={{ width: '100%', accentColor: ACCENT }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: TEXT_SECONDARY, marginBottom: 6, fontWeight: 600, fontFamily: FONT }}>SORT BY</div>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={inputStyle}>
              <option value="views">Views (High to Low)</option>
              <option value="alphabetical">Alphabetical</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 12, fontSize: 12, color: TEXT_SECONDARY, fontFamily: FONT }}>
          Showing {filtered.length} of {VIRAL_HOOKS.length} hooks{favorites.length > 0 && ` • ${favorites.length} favorited`}
        </div>
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {filtered.map(hook => {
          const isFav = favorites.includes(hook.id)
          const isExp = expandedHook === hook.id
          return (
            <div key={hook.id} onClick={() => setExpandedHook(isExp ? null : hook.id)} style={{ background: CARD_BG, border: `1px solid ${isExp ? ACCENT : BORDER}`, borderRadius: 2, padding: 14, position: 'relative', cursor: 'pointer', transition: 'border-color 0.2s' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: ACCENT }} />
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 20, lineHeight: 1 }}>{hook.icon}</span>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: 14, fontWeight: 700, color: TEXT_PRIMARY, margin: 0, marginBottom: 4, fontFamily: FONT }}>{hook.pattern}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                    <span style={{ color: ACCENT, fontWeight: 700 }}>{formatViews(hook.views)} views</span>
                    <span style={{ color: BORDER }}>•</span>
                    <span style={{ color: TEXT_SECONDARY }}>{hook.category}</span>
                  </div>
                </div>
                <button onClick={e => { e.stopPropagation(); toggleFavorite(hook.id) }} style={{ background: 'transparent', border: 'none', fontSize: 18, cursor: 'pointer', padding: 0, filter: isFav ? 'none' : 'grayscale(1) opacity(0.3)' }}>⭐</button>
              </div>
              <div style={{ background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: 10, marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: TEXT_SECONDARY, marginBottom: 4, fontFamily: FONT }}>Example:</div>
                <div style={{ fontSize: 12, color: TEXT_PRIMARY, lineHeight: 1.4, fontStyle: 'italic', fontFamily: FONT }}>&ldquo;{hook.examples[0]}&rdquo;</div>
              </div>
              <div style={{ marginBottom: isExp ? 12 : 0 }}>
                <div style={{ fontSize: 11, color: ACCENT, fontWeight: 700, marginBottom: 4, fontFamily: FONT }}>When to Use:</div>
                <div style={{ fontSize: 12, color: TEXT_SECONDARY, lineHeight: 1.4, fontFamily: FONT }}>{hook.whenToUse}</div>
              </div>
              {isExp && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${BORDER}` }}>
                  {hook.examples.length > 1 && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, color: ACCENT, fontWeight: 700, marginBottom: 6, fontFamily: FONT }}>More Examples:</div>
                      {hook.examples.slice(1).map((ex, i) => (
                        <div key={i} style={{ fontSize: 11, color: TEXT_SECONDARY, lineHeight: 1.5, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${ACCENT}33`, fontFamily: FONT }}>&ldquo;{ex}&rdquo;</div>
                      ))}
                    </div>
                  )}
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, color: ACCENT, fontWeight: 700, marginBottom: 6, fontFamily: FONT }}>Variations to Try:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {hook.variations.map((v, i) => (
                        <span key={i} onClick={e => { e.stopPropagation(); copyPattern(v) }} style={{ fontSize: 11, background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: '4px 8px', color: TEXT_SECONDARY, cursor: 'pointer', fontFamily: FONT }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = ACCENT; e.currentTarget.style.color = ACCENT }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.color = TEXT_SECONDARY }}>
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); copyPattern(hook.pattern) }} style={{ width: '100%', background: ACCENT, border: 'none', borderRadius: 2, padding: '8px 12px', fontSize: 12, color: '#000', fontWeight: 700, cursor: 'pointer', fontFamily: FONT }}>
                    📋 Copy Pattern
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: 2, color: TEXT_SECONDARY }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>No hooks found</div>
          <div style={{ fontSize: 12 }}>Try adjusting your filters or search query</div>
        </div>
      )}
    </div>
  )
}

export default HookPatternsTab
