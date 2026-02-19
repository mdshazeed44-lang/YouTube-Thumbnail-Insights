import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import { accent, niches } from './nichePatternsData'
import NicheDetail from './NicheDetail'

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

const universalPrinciple = {
  background: 'rgba(234,179,8,0.06)',
  border: '1px solid rgba(234,179,8,0.15)',
  borderRadius: 2,
  padding: '20px',
  marginBottom: 16,
}

const NichePatterns = () => {
  const [activeNiche, setActiveNiche] = useState('tech')

  const niche = niches.find(n => n.id === activeNiche)

  return (
    <div>
      <div style={card}>
        <h2 style={sectionTitle}>🎯 Niche-Specific Thumbnail Patterns</h2>
        <p style={{ color: '#A0A0AA', fontSize: 14, lineHeight: 1.6, margin: '0 0 8px 0' }}>
          Universal principles apply everywhere — but how you execute them changes by niche.
          Select your niche to see winning patterns, common traps, and expert-backed strategies.
        </p>
        <div style={quoteBox}>
          "YouTube is too big for one formula. Don't copy what's trending. Find what works for YOUR niche."
          <div style={sourceTag}>— Paddy Galloway</div>
        </div>
      </div>

      {/* Niche selector */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        {niches.map(n => (
          <button
            key={n.id}
            onClick={() => setActiveNiche(n.id)}
            style={{
              background: activeNiche === n.id ? n.color : '#1B1B1F',
              color: activeNiche === n.id ? '#000' : '#A0A0AA',
              border: activeNiche === n.id ? 'none' : '1px solid #2A2A30',
              padding: '10px 18px',
              borderRadius: 2,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 150ms ease',
            }}
          >
            {n.icon} {n.name}
          </button>
        ))}
      </div>

      {niche && <NicheDetail niche={niche} />}

      {/* Universal principles reminder */}
      <div style={{ ...card, marginTop: 24 }}>
        <h3 style={{ ...sectionTitle, fontSize: 17 }}>🌍 Universal Across All Niches</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { icon: '👁️', title: '3 C\'s Always Apply', desc: 'Catch the eye, Convey the idea, Create curiosity — regardless of niche.' },
            { icon: '📱', title: 'Mobile-First', desc: 'Most viewers see your thumbnail at ~120px wide. If it doesn\'t work tiny, it doesn\'t work.' },
            { icon: '🎯', title: '3 Elements Max', desc: 'Every niche, every style — never more than 3 focal points in a thumbnail.' },
            { icon: '🔄', title: 'Test Everything', desc: 'What works in your niche today might not work tomorrow. A/B test constantly.' },
          ].map((p, i) => (
            <div key={i} style={universalPrinciple}>
              <div style={{ fontSize: 20, marginBottom: 6 }}>{p.icon}</div>
              <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{p.title}</div>
              <div style={{ color: '#A0A0AA', fontSize: 13, lineHeight: 1.5 }}>{p.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <RelatedTools links={[
        { tab: 'swipefile', label: 'Swipe File', icon: '📸', reason: 'See real examples from top creators' },
        { tab: 'trends', label: 'Thumbnail Trends', icon: '📈', reason: 'Current vs timeless approaches' },
        { tab: 'ideagen', label: 'Idea Generator', icon: '💡', reason: 'Generate niche-specific concepts' },
      ]} />
    </div>
  )
}

export default NichePatterns
