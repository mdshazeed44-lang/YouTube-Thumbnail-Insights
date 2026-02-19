import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import { combos, textStrategies, contrastPrinciple, colorQuickTips } from './colorCombosData'

const accent = '#eab308'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const sectionTitle = {
  fontSize: 20,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const quoteBox = {
  background: 'rgba(234,179,8,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.6,
  fontStyle: 'italic',
}

const sourceTag = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
}

const pill = {
  display: 'inline-block',
  background: 'rgba(234,179,8,0.12)',
  color: accent,
  fontSize: 12,
  fontWeight: 600,
  padding: '4px 10px',
  borderRadius: 999,
  marginRight: 8,
  marginBottom: 8,
}

const Swatch = ({ colors, size = 40 }) => (
  <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
    {colors.map((c, i) => (
      <div key={i} style={{
        width: size,
        height: size,
        background: c,
        borderRadius: 4,
        border: c === '#FFFFFF' || c === '#FFD600' ? '1px solid #3A3A44' : '1px solid transparent',
      }} />
    ))}
  </div>
)

const TierBadge = ({ tier }) => {
  const colors = {
    'S-Tier': { bg: 'rgba(234,179,8,0.15)', color: accent },
    'A-Tier': { bg: 'rgba(76,175,80,0.15)', color: '#66BB6A' },
    'B-Tier (Emerging)': { bg: 'rgba(171,71,188,0.15)', color: '#CE93D8' },
  }
  const c = colors[tier] || colors['A-Tier']
  return <span style={{ ...pill, background: c.bg, color: c.color }}>{tier}</span>
}

const TextPreview = ({ strategy }) => {
  const { preview, label, note } = strategy
  return (
    <div style={{
      background: '#141416',
      border: '1px solid #2A2A30',
      borderRadius: 2,
      padding: 16,
      marginBottom: 12,
    }}>
      <div style={{
        background: preview.bg,
        borderRadius: 4,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
      }}>
        <span style={{
          fontSize: 22,
          fontWeight: 800,
          color: preview.text,
          textShadow: preview.stroke
            ? '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
            : preview.glow ? '0 0 8px rgba(0,0,0,0.8), 0 0 16px rgba(0,0,0,0.4)' : 'none',
          padding: '4px 12px',
          borderRadius: 3,
        }}>
          SAMPLE TEXT
        </span>
      </div>
      <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#8A8A94', fontSize: 13 }}>{note}</div>
    </div>
  )
}

const searchInput = {
  width: '100%',
  padding: '10px 14px 10px 36px',
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  outline: 'none',
  marginBottom: 20,
  fontFamily: 'inherit',
}

const sections = [
  { id: 'combos', title: 'Proven Color Combinations', keywords: ['palette', 'red', 'blue', 'yellow', 'green', 'black', 'white', 'neon', 'warm', 'cool', 'tier', 'S-tier', 'A-tier', 'complement', 'duo', 'trio', 'vidIQ'] },
  { id: 'contrast', title: 'Contrast Principle', keywords: ['contrast', 'dark', 'bright', 'feed', 'stand out', 'opposite', 'light', 'background', 'pop'] },
  { id: 'text', title: 'Text Color Strategies', keywords: ['text', 'font', 'stroke', 'outline', 'glow', 'shadow', 'white', 'readability', 'readable'] },
  { id: 'tips', title: 'Color Quick Tips', keywords: ['tip', 'quick', 'saturation', 'brand', 'consistency', 'mood', 'emotion', 'temperature'] },
]

const ColorCombosGuide = () => {
  const [expanded, setExpanded] = useState(null)
  const [search, setSearch] = useState('')

  const filtered = search.trim()
    ? sections.filter(s => {
        const q = search.toLowerCase()
        return s.title.toLowerCase().includes(q) || s.keywords.some(k => k.toLowerCase().includes(q))
      })
    : sections

  const show = (id) => filtered.some(s => s.id === id)

  return (
    <div>
      <div style={{ position: 'relative', marginBottom: 4 }}>
        <span style={{ position: 'absolute', left: 12, top: 10, color: '#5A5A64', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
        <input
          style={searchInput}
          placeholder="Search color combinations guide..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      {search.trim() && (
        <p style={{ color: '#5A5A64', fontSize: 13, margin: '0 0 16px 0' }}>
          Showing {filtered.length} of {sections.length} sections
        </p>
      )}
      {filtered.length === 0 && (
        <div style={{ ...card, textAlign: 'center', padding: 40 }}>
          <p style={{ color: '#5A5A64', fontSize: 16, margin: 0 }}>No sections match "{search}"</p>
        </div>
      )}
      {show('combos') && <div style={card}>
        <h2 style={sectionTitle}>🎨 Proven Color Combinations</h2>
        <p style={{ color: '#8A8A94', fontSize: 14, margin: '0 0 8px 0' }}>
          These palettes are backed by performance data from top-performing YouTube thumbnails.
        </p>
        <p style={sourceTag}>Source: vidIQ 2025 Thumbnail Masterclass</p>

        <div style={{ marginTop: 20 }}>
          {combos.map((combo, i) => (
            <div
              key={i}
              onClick={() => setExpanded(expanded === i ? null : i)}
              style={{
                background: '#141416',
                border: '1px solid #2A2A30',
                borderRadius: 2,
                padding: '16px 20px',
                marginBottom: 8,
                cursor: 'pointer',
                transition: 'border-color 150ms ease',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#3A3A44'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#2A2A30'}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <Swatch colors={combo.colors} size={32} />
                  <span style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 600 }}>{combo.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <TierBadge tier={combo.tier} />
                  <span style={{ color: '#5A5A64', fontSize: 18, transition: 'transform 200ms', transform: expanded === i ? 'rotate(180deg)' : 'rotate(0)' }}>▾</span>
                </div>
              </div>

              {expanded === i && (
                <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #2A2A30' }}>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ color: accent, fontSize: 12, fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Why it works</div>
                    <div style={{ color: '#CDCDD4', fontSize: 14, lineHeight: 1.6 }}>{combo.why}</div>
                  </div>
                  <div>
                    <div style={{ color: accent, fontSize: 12, fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Best for</div>
                    <div style={{ color: '#CDCDD4', fontSize: 14, lineHeight: 1.6 }}>{combo.use}</div>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <div style={{ color: '#5A5A64', fontSize: 12, marginBottom: 6 }}>Preview</div>
                    <div style={{
                      width: '100%',
                      height: 100,
                      borderRadius: 4,
                      background: `linear-gradient(135deg, ${combo.colors[0]} 0%, ${combo.colors[0]} 50%, ${combo.colors.length > 2 ? combo.colors[2] : combo.colors[1]} 50%, ${combo.colors.length > 2 ? combo.colors[2] : combo.colors[1]} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                    }}>
                      <span style={{
                        fontSize: 20,
                        fontWeight: 800,
                        color: combo.colors.includes('#FFFFFF') ? '#FFFFFF' : combo.colors[1],
                        textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                        letterSpacing: 1,
                      }}>
                        YOUR TITLE
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>}

      {/* Contrast Principle */}
      {show('contrast') && <div style={card}>
        <h2 style={sectionTitle}>⚡ {contrastPrinciple.title}</h2>
        <div style={quoteBox}>"{contrastPrinciple.insight}"</div>
        <p style={sourceTag}>— {contrastPrinciple.source}</p>

        <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: 16 }}>
            <div style={{ color: accent, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>In a dark feed...</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['#2A2A30', '#2A2A30', '#FFD600', '#2A2A30'].map((c, i) => (
                <div key={i} style={{
                  flex: 1, height: 48, background: c, borderRadius: 3,
                  border: c === '#FFD600' ? `2px solid ${accent}` : '1px solid #3A3A44',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {c === '#FFD600' && <span style={{ fontSize: 10, fontWeight: 700 }}>YOU</span>}
                </div>
              ))}
            </div>
            <div style={{ color: '#8A8A94', fontSize: 12, marginTop: 8 }}>→ Go bright. Stand out.</div>
          </div>
          <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: 16 }}>
            <div style={{ color: accent, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>In a bright feed...</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['#E0E0E0', '#1A1A2E', '#E0E0E0', '#E0E0E0'].map((c, i) => (
                <div key={i} style={{
                  flex: 1, height: 48, background: c, borderRadius: 3,
                  border: c === '#1A1A2E' ? `2px solid ${accent}` : '1px solid #CCC',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {c === '#1A1A2E' && <span style={{ fontSize: 10, fontWeight: 700, color: '#FFF' }}>YOU</span>}
                </div>
              ))}
            </div>
            <div style={{ color: '#8A8A94', fontSize: 12, marginTop: 8 }}>→ Go dark. Stand out.</div>
          </div>
        </div>
      </div>}

      {/* Text Color Strategies */}
      {show('text') && <div style={card}>
        <h2 style={sectionTitle}>🔤 Text Color Strategies</h2>
        <p style={{ color: '#8A8A94', fontSize: 14, margin: '0 0 4px 0' }}>
          Most reliable text color: <strong style={{ color: '#EAEAF0' }}>White</strong>. Problem: won't show on white backgrounds. Solutions below.
        </p>
        <p style={{ ...sourceTag, marginBottom: 20 }}>Source: vidIQ 2025 Thumbnail Masterclass</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {textStrategies.map((s, i) => <TextPreview key={i} strategy={s} />)}
        </div>
        <div style={{ ...quoteBox, marginTop: 16 }}>
          "Safe fallback: White text with black stroke/outline works on any background."
        </div>
        <p style={sourceTag}>— vidIQ</p>
      </div>}

      {/* Quick Tips */}
      {show('tips') && <div style={card}>
        <h2 style={sectionTitle}>💡 Color Quick Tips</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {colorQuickTips.map((item, i) => (
            <div key={i} style={{
              background: '#141416',
              border: '1px solid #2A2A30',
              borderRadius: 2,
              padding: '12px 16px',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
            }}>
              <span style={{ color: accent, fontSize: 16, marginTop: 1 }}>→</span>
              <div>
                <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{item.tip}</div>
                <div style={{ color: '#8A8A94', fontSize: 13, marginTop: 2 }}>{item.why}</div>
              </div>
            </div>
          ))}
        </div>
      </div>}

      <RelatedTools links={[
        { tab: 'color', label: 'Color Analyzer', icon: '🔬', reason: 'Analyze your thumbnail\'s palette' },
        { tab: 'psychology', label: 'Color Psychology', icon: '🧠', reason: 'Why these combos work' },
        { tab: 'branding', label: 'Branding Guide', icon: '🏷️', reason: 'Integrate colors into your brand' },
      ]} />
    </div>
  )
}

export default ColorCombosGuide
