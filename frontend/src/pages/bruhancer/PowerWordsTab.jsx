import React, { useState, useMemo } from 'react'
import { POWER_WORDS_DATA } from './powerWordsData'

const ACCENT = '#eab308'
const ACCENT_BG = 'rgba(234,179,8,0.12)'
const CARD_BG = '#1B1B1F'
const INNER_BG = '#141416'
const BORDER = '#2A2A30'
const TEXT_PRIMARY = '#EAEAF0'
const TEXT_SECONDARY = '#5A5A64'

const categoryEmoji = (c) => {
  const map = { Curiosity: '🔍', Urgency: '⚡', Authority: '🎓', Fear: '⚠️', Hope: '✨', Specificity: '🎯', Controversy: '💥', Personal: '👤' }
  return map[c] || '📌'
}

const intensityColor = (i) => i === 'high' ? '#ef4444' : '#f59e0b'

const PowerWordsTab = () => {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [intensity, setIntensity] = useState('All')

  const categories = ['All', ...new Set(POWER_WORDS_DATA.map(w => w.category))]

  const filtered = useMemo(() => {
    return POWER_WORDS_DATA.filter(item => {
      const s = search.toLowerCase()
      const matchSearch = !s || item.word.toLowerCase().includes(s) || item.psychology.toLowerCase().includes(s) || item.example.toLowerCase().includes(s)
      const matchCat = category === 'All' || item.category === category
      const matchInt = intensity === 'All' || item.intensity === intensity
      return matchSearch && matchCat && matchInt
    })
  }, [search, category, intensity])

  const inputStyle = {
    background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2,
    padding: '12px 16px', color: TEXT_PRIMARY, fontSize: 14, outline: 'none', fontFamily: 'Roboto, sans-serif',
  }

  return (
    <div>
      {/* Filters */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px 150px', gap: 12, marginBottom: 20 }}>
        <input type="text" placeholder="Search words, psychology, or examples..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
        <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
          {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
        </select>
        <select value={intensity} onChange={e => setIntensity(e.target.value)} style={inputStyle}>
          <option value="All">All Impact</option>
          <option value="high">High Impact</option>
          <option value="medium">Medium Impact</option>
        </select>
      </div>

      {/* Count */}
      <div style={{ color: TEXT_SECONDARY, fontSize: 13, marginBottom: 16, fontWeight: 500, fontFamily: 'Roboto, sans-serif' }}>
        {filtered.length} trigger{filtered.length !== 1 ? 's' : ''} found
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {filtered.map((item, idx) => (
          <div key={idx} style={{ background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: 16, transition: 'border-color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = ACCENT}
            onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>{categoryEmoji(item.category)}</span>
                <span style={{ color: TEXT_PRIMARY, fontSize: 16, fontWeight: 600, fontFamily: 'Roboto, sans-serif' }}>{item.word}</span>
              </div>
              <div style={{ background: intensityColor(item.intensity) + '20', color: intensityColor(item.intensity), padding: '4px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>
                {item.intensity}
              </div>
            </div>
            {/* Category */}
            <div style={{ color: ACCENT, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8, fontFamily: 'Roboto, sans-serif' }}>
              {item.category}
            </div>
            {/* Psychology */}
            <div style={{ color: '#CCC', fontSize: 13, lineHeight: 1.5, marginBottom: 12, minHeight: 40, fontFamily: 'Roboto, sans-serif' }}>
              {item.psychology}
            </div>
            {/* Example */}
            <div style={{ background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2, padding: '10px 12px', fontSize: 13, color: TEXT_SECONDARY, fontStyle: 'italic', fontFamily: 'Roboto, sans-serif' }}>
              &ldquo;{item.example}&rdquo;
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 24px', color: TEXT_SECONDARY }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
          <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>No triggers found</div>
          <div style={{ fontSize: 14 }}>Try a different search term or filter</div>
        </div>
      )}

      {/* Stats */}
      <div style={{ marginTop: 24, padding: 16, background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: 2, display: 'flex', gap: 32, flexWrap: 'wrap', fontSize: 13, fontFamily: 'Roboto, sans-serif' }}>
        <div><span style={{ color: TEXT_SECONDARY }}>Total triggers:</span> <span style={{ color: TEXT_PRIMARY, fontWeight: 600 }}>{POWER_WORDS_DATA.length}</span></div>
        <div><span style={{ color: TEXT_SECONDARY }}>High impact:</span> <span style={{ color: '#ef4444', fontWeight: 600 }}>{POWER_WORDS_DATA.filter(w => w.intensity === 'high').length}</span></div>
        <div><span style={{ color: TEXT_SECONDARY }}>Categories:</span> <span style={{ color: ACCENT, fontWeight: 600 }}>{categories.length - 1}</span></div>
      </div>
    </div>
  )
}

export default PowerWordsTab
