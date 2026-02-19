import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import { examples, brandMethods, stages } from './brandingData'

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

const badPill = { ...pill, background: 'rgba(239,68,68,0.12)', color: '#ef4444' }
const goodPill = { ...pill, background: 'rgba(34,197,94,0.12)', color: '#22c55e' }

const methodCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '16px 20px',
  marginBottom: 12,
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
  { id: 'good-vs-bad', label: '✅ Good vs Bad', keywords: ['logo', 'watermark', 'avoid', 'font', 'color', 'composition', 'face', 'style', 'repetition', 'clutter', 'bad', 'good'] },
  { id: 'methods', label: '🛠️ Methods', keywords: ['method', 'technique', 'strategy', 'earned', 'advanced', 'tier', 'approach'] },
  { id: 'examples', label: '📸 Examples', keywords: ['example', 'case study', 'channel', 'mrbeast', 'real', 'reference'] },
  { id: 'stages', label: '📈 Growth Stages', keywords: ['growth', 'stage', 'small', 'new', 'established', 'subscriber', 'evolve', 'beginner', 'authority', 'trust'] },
]

const BrandingGuide = () => {
  const [activeSection, setActiveSection] = useState('good-vs-bad')
  const [search, setSearch] = useState('')

  const filtered = search.trim()
    ? sections.filter(s => {
        const q = search.toLowerCase()
        return s.label.toLowerCase().includes(q) || s.keywords.some(k => k.toLowerCase().includes(q))
      })
    : sections

  const show = (id) => filtered.some(s => s.id === id)

  return (
    <div>
      <div style={card}>
        <h2 style={sectionTitle}>🏷️ Thumbnail Branding Guide</h2>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: 0 }}>
          Brand through repetition of style, not through logos. The best YouTube branding
          is invisible — viewers recognize you without knowing why.
        </p>
        <div style={quoteBox}>
          "Thumbnails are competitive. If you're a big creator, your face helps because trust
          is built. If you're new, your face doesn't help because nobody knows you."
          <div style={{ ...sourceTag, marginTop: 8 }}>— Todd Sherman & Chucky Appleby</div>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: 4 }}>
        <span style={{ position: 'absolute', left: 12, top: 10, color: '#5A5A64', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
        <input
          style={searchInput}
          placeholder="Search branding guide..."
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

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {filtered.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            style={{
              background: activeSection === s.id ? accent : '#1B1B1F',
              color: activeSection === s.id ? '#000' : '#9A9AA8',
              border: '1px solid ' + (activeSection === s.id ? accent : '#2A2A30'),
              padding: '8px 16px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 150ms ease',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {show('good-vs-bad') && activeSection === 'good-vs-bad' && <GoodVsBad />}
      {show('methods') && activeSection === 'methods' && <Methods />}
      {show('examples') && activeSection === 'examples' && <Examples />}
      {show('stages') && activeSection === 'stages' && <Stages />}
    </div>
  )
}

const GoodVsBad = () => (
  <div>
    <div style={card}>
      <h3 style={{ ...sectionTitle, fontSize: 18 }}>❌ Bad Branding</h3>
      <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
        These approaches waste precious thumbnail real estate on self-promotion instead of value.
      </p>
      {[
        { title: 'Logo plastered on thumbnail', desc: '"Lindsay\'s Travel Channel" logo prominently displayed with Bali background. Attention is too fleeting to waste on self-promotion. Show the value, not the brand.', source: '— vidIQ Thumbnail Masterclass' },
        { title: 'Channel name as text overlay', desc: 'Viewers can already see your channel name next to the thumbnail. Repeating it wastes one of your 3 precious elements on zero new information.' },
        { title: 'Watermarks or branding borders', desc: 'Consistent borders or watermarks add visual clutter without adding click motivation. They reduce the space available for your actual message.' },
      ].map((item, i) => (
        <div key={i} style={methodCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={badPill}>Avoid</span>
            <span style={{ color: '#EAEAF0', fontWeight: 600, fontSize: 15 }}>{item.title}</span>
          </div>
          <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
          {item.source && <div style={{ ...sourceTag, marginTop: 8 }}>{item.source}</div>}
        </div>
      ))}
    </div>
    <div style={card}>
      <h3 style={{ ...sectionTitle, fontSize: 18 }}>✅ Good Branding</h3>
      <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
        Good branding is felt, not seen. It's the consistent visual language that makes
        viewers recognize you without conscious effort.
      </p>
      <div style={quoteBox}>
        "Brand through repetition of style, not through logos."
        <div style={{ ...sourceTag, marginTop: 8 }}>— Paddy Galloway</div>
      </div>
      <div style={{ marginTop: 16 }}>
        {['Consistent font across all videos', 'Consistent color scheme', 'Consistent composition/layout', 'Recognizable face (once established)', 'A unique visual signature element'].map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span style={goodPill}>Do</span>
            <span style={{ color: '#EAEAF0', fontSize: 14 }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
)

const Methods = () => (
  <div>
    {brandMethods.map((m, i) => (
      <div key={i} style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <span style={{ fontSize: 28 }}>{m.icon}</span>
          <div>
            <span style={{ color: '#EAEAF0', fontWeight: 700, fontSize: 17 }}>{m.name}</span>
            <span style={{
              ...pill,
              marginLeft: 12,
              ...(m.tier === 'Earned' ? { background: 'rgba(139,92,246,0.12)', color: '#8b5cf6' } : {}),
              ...(m.tier === 'Advanced' ? { background: 'rgba(59,130,246,0.12)', color: '#3b82f6' } : {}),
            }}>
              {m.tier}
            </span>
          </div>
        </div>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{m.desc}</p>
      </div>
    ))}
  </div>
)

const Examples = () => (
  <div>
    <div style={{ ...card, marginBottom: 24 }}>
      <h3 style={{ ...sectionTitle, fontSize: 18 }}>📸 Real-World Branding Examples</h3>
      <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: 0 }}>
        Channels that nail branding without ever showing a logo.
      </p>
    </div>
    {examples.map((ex, i) => (
      <div key={i} style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ color: accent, fontWeight: 700, fontSize: 16 }}>{ex.channel}</span>
          <span style={pill}>Case Study</span>
        </div>
        <p style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, margin: '0 0 8px 0' }}>
          Method: {ex.method}
        </p>
        <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{ex.why}</p>
      </div>
    ))}
    <div style={{ ...sourceTag, textAlign: 'right', marginTop: 4 }}>
      Source: vidIQ Thumbnail Masterclass, Paddy Galloway
    </div>
  </div>
)

const Stages = () => (
  <div>
    <div style={{ ...card, marginBottom: 24 }}>
      <h3 style={{ ...sectionTitle, fontSize: 18 }}>📈 Branding by Growth Stage</h3>
      <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: 0 }}>
        Your branding strategy should evolve as your channel grows. What works at 100K
        doesn't work at 1K.
      </p>
      <div style={{ ...sourceTag, marginTop: 8 }}>— Todd Sherman (YouTube Sr Director of Growth & Discovery) + Chucky Appleby (MrBeast)</div>
    </div>
    {stages.map((s, i) => (
      <div key={i} style={{ ...card, borderLeft: `3px solid ${s.color}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <span style={{
            background: s.color + '20',
            color: s.color,
            fontSize: 22,
            fontWeight: 800,
            width: 36,
            height: 36,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {i + 1}
          </span>
          <span style={{ color: '#EAEAF0', fontWeight: 700, fontSize: 16 }}>{s.label}</span>
        </div>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{s.advice}</p>
      </div>
    ))}
    <div style={card}>
      <h3 style={{ ...sectionTitle, fontSize: 16 }}>🔑 The Key Takeaway</h3>
      <div style={quoteBox}>
        "Focus on the topic/value in thumbnail first. Add your face once people start recognizing you.
        Test both and see what performs better. Authority builds over time through consistency."
        <div style={{ ...sourceTag, marginTop: 8 }}>— Todd Sherman & Chucky Appleby</div>
      </div>
    </div>

    <RelatedTools links={[
      { tab: 'colorcombos', label: 'Color Combos', icon: '🎨', reason: 'Build a brand-consistent palette' },
      { tab: 'textguide', label: 'Text Guide', icon: '✏️', reason: 'Typography for brand consistency' },
      { tab: 'niches', label: 'Niche Patterns', icon: '🎯', reason: 'See branding norms in your niche' },
    ]} />
  </div>
)

export default BrandingGuide
