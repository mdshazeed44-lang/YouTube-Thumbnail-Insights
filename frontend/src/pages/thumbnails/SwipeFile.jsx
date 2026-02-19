import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import { CATEGORIES, ARCHETYPES } from './swipeFileData'

const accent = '#eab308'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const quoteBox = {
  background: 'rgba(234,179,8,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
}

const tag = (color) => ({
  display: 'inline-block',
  background: `${color}18`,
  color,
  padding: '3px 10px',
  borderRadius: 99,
  fontSize: 12,
  fontWeight: 600,
  marginRight: 6,
  marginBottom: 4,
})

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 14, fontWeight: 600, color: '#EAEAF0', marginBottom: 8 }}>{title}</div>
    {children}
  </div>
)

const SwipeFile = () => {
  const [activeCategory, setActiveCategory] = useState('all')
  const [expandedCard, setExpandedCard] = useState(null)

  const filtered = activeCategory === 'all'
    ? ARCHETYPES
    : ARCHETYPES.filter(a => a.category === activeCategory)

  return (
    <div>
      <div style={card}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0' }}>
          📂 Thumbnail Swipe File
        </h2>
        <p style={{ color: '#8A8A96', fontSize: 14, margin: '0 0 16px 0' }}>
          12 proven thumbnail archetypes annotated with expert insights. Every pattern is grounded in real advice from
          MrBeast's team, Paddy Galloway, vidIQ, and YouTube's own growth team.
        </p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              style={{
                background: activeCategory === cat.id ? accent : '#26262C',
                color: activeCategory === cat.id ? '#000' : '#AAAAB4',
                border: 'none',
                padding: '7px 14px',
                borderRadius: 99,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.map((arch, i) => {
        const isExpanded = expandedCard === i
        return (
          <div key={arch.name} style={{ ...card, cursor: 'pointer', transition: 'border-color 150ms' }}
               onClick={() => setExpandedCard(isExpanded ? null : i)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 6px 0' }}>
                  {arch.name}
                </h3>
                <div style={{ marginBottom: 8 }}>
                  {arch.tags.map(t => <span key={t} style={tag(accent)}>{t}</span>)}
                </div>
                <p style={{ color: '#AAAAB4', fontSize: 14, margin: 0 }}>{arch.description}</p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 16 }}>
                <div style={{ fontSize: 12, color: '#8A8A96' }}>Difficulty</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: arch.difficulty === 'Easy' ? '#22c55e' : arch.difficulty === 'Medium' ? accent : '#ef4444' }}>
                  {arch.difficulty}
                </div>
                <div style={{ fontSize: 12, color: '#8A8A96', marginTop: 6 }}>Effectiveness</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: accent }}>{arch.effectiveness}</div>
              </div>
            </div>

            {isExpanded && (
              <div style={{ marginTop: 20, borderTop: '1px solid #2A2A30', paddingTop: 20 }}>
                <Section title="🧠 Why It Works">
                  <ul style={{ margin: 0, paddingLeft: 20, color: '#CACAD4' }}>
                    {arch.whyItWorks.map((w, j) => <li key={j} style={{ fontSize: 14, marginBottom: 6 }}>{w}</li>)}
                  </ul>
                </Section>

                <div style={quoteBox}>
                  <div style={{ fontSize: 11, color: accent, fontWeight: 600, marginBottom: 4 }}>EXPERT SOURCE</div>
                  {arch.expertSource}
                </div>

                <Section title="📐 Key Elements">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {arch.elements.map((el, j) => (
                      <span key={j} style={{ background: '#26262C', color: '#CACAD4', padding: '5px 12px', borderRadius: 4, fontSize: 13 }}>
                        {el}
                      </span>
                    ))}
                  </div>
                </Section>

                <Section title="🤝 Title + Thumbnail Pairing">
                  <p style={{ color: '#CACAD4', fontSize: 14, margin: 0 }}>{arch.titlePairing}</p>
                </Section>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Section title="🎯 Best For">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {arch.bestFor.map(b => <span key={b} style={tag('#22c55e')}>{b}</span>)}
                    </div>
                  </Section>
                  <Section title="🎨 Color Tip">
                    <p style={{ color: '#CACAD4', fontSize: 14, margin: 0 }}>{arch.colorTip}</p>
                  </Section>
                </div>

                {arch.warning && (
                  <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 4, padding: '12px 16px', marginTop: 12 }}>
                    <span style={{ color: '#ef4444', fontWeight: 600, fontSize: 13 }}>⚠️ Warning: </span>
                    <span style={{ color: '#CACAD4', fontSize: 13 }}>{arch.warning}</span>
                  </div>
                )}
              </div>
            )}

            <div style={{ textAlign: 'center', marginTop: 12, color: '#5A5A64', fontSize: 12 }}>
              {isExpanded ? '▲ Click to collapse' : '▼ Click to expand full breakdown'}
            </div>
          </div>
        )
      })}

      <div style={card}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0', margin: '0 0 12px 0' }}>
          💡 How to Use This Swipe File
        </h3>
        <ol style={{ margin: 0, paddingLeft: 20, color: '#AAAAB4', fontSize: 14 }}>
          <li style={{ marginBottom: 6 }}>Pick 2-3 archetypes that fit your niche and content style</li>
          <li style={{ marginBottom: 6 }}>Study the "Why It Works" — understand the psychology, don't just copy the format</li>
          <li style={{ marginBottom: 6 }}>Use the title pairing advice to make title + thumbnail complementary (never repetitive)</li>
          <li style={{ marginBottom: 6 }}>Apply the "Familiar + Unexpected" principle: use a known archetype but add YOUR unique twist</li>
          <li style={{ marginBottom: 6 }}>A/B test variations — run 3 thumbnails and let 50K+ impressions decide the winner</li>
        </ol>
        <div style={quoteBox}>
          "YouTube is not linear. Small improvements in packaging create massive differences in outcomes." — Paddy Galloway
        </div>
      </div>

      <RelatedTools links={[
        { tab: 'niches', label: 'Niche Patterns', icon: '🎯', reason: 'See what works in your niche' },
        { tab: 'ideagen', label: 'Idea Generator', icon: '💡', reason: 'Generate concepts from these examples' },
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Turn inspiration into an actionable brief' },
      ]} />
    </div>
  )
}

export default SwipeFile
