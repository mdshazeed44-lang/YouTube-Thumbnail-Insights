import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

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

const badPill = {
  ...pill,
  background: 'rgba(239,68,68,0.12)',
  color: '#ef4444',
}

const goodPill = {
  ...pill,
  background: 'rgba(34,197,94,0.12)',
  color: '#22c55e',
}

const methodCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '16px 20px',
  marginBottom: 12,
}

const examples = [
  {
    channel: 'Colin & Samir',
    method: 'Yellow text box + consistent guest format',
    why: 'Instantly recognizable in feed without a logo in sight. The yellow box IS the brand.',
  },
  {
    channel: 'Corridor Crew',
    method: 'Big yellow text at top of every thumbnail',
    why: 'Same placement, same color, same font. You know it\'s Corridor before reading a word.',
  },
  {
    channel: 'Dark Net Diaries',
    method: 'Specific noir aesthetic across all thumbnails',
    why: 'Mood and atmosphere become the brand. Dark, moody, consistent.',
  },
  {
    channel: 'Nathan Barry Show',
    method: 'Consistent guest-quote layout',
    why: 'Same composition every time. Guest + quote = Nathan Barry.',
  },
]

const brandMethods = [
  {
    name: 'Consistent Font',
    icon: '🔤',
    desc: 'Use the same typeface across all your videos. Viewers learn to spot your font in the feed.',
    tier: 'Essential',
  },
  {
    name: 'Consistent Colors',
    icon: '🎨',
    desc: 'Own a color palette. When someone sees that specific shade, they think of you.',
    tier: 'Essential',
  },
  {
    name: 'Consistent Composition',
    icon: '📐',
    desc: 'Same layout pattern — where text goes, where faces go, where objects go. Podcast channels nail this.',
    tier: 'Essential',
  },
  {
    name: 'Recognizable Face',
    icon: '👤',
    desc: 'Once you build authority, your face becomes the brand. But only after viewers know who you are.',
    tier: 'Earned',
  },
  {
    name: 'Visual Signature',
    icon: '✨',
    desc: 'A unique visual element that\'s yours. Corridor Crew\'s yellow top text. Colin & Samir\'s yellow box.',
    tier: 'Advanced',
  },
]

const stages = [
  {
    label: 'New Creator (0–10K)',
    advice: 'Focus on topic/value in the thumbnail. Your face doesn\'t help yet because nobody knows you. Lead with curiosity and content.',
    color: '#3b82f6',
  },
  {
    label: 'Growing (10K–100K)',
    advice: 'Start testing your face vs no face. Build visual consistency. Pick your font, colors, and composition — then stick with them.',
    color: '#8b5cf6',
  },
  {
    label: 'Established (100K+)',
    advice: 'Your face now carries trust. Lean into it. Your visual style should be instantly recognizable. Viewers click because they trust YOU.',
    color: accent,
  },
]

const BrandingGuide = () => {
  const [activeSection, setActiveSection] = useState('good-vs-bad')

  const sections = [
    { id: 'good-vs-bad', label: '✅ Good vs Bad' },
    { id: 'methods', label: '🛠️ Methods' },
    { id: 'examples', label: '📸 Examples' },
    { id: 'stages', label: '📈 Growth Stages' },
  ]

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

      {/* Sub-tabs */}
      <div style={{
        display: 'flex',
        gap: 8,
        marginBottom: 24,
        flexWrap: 'wrap',
      }}>
        {sections.map(s => (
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

      {activeSection === 'good-vs-bad' && <GoodVsBad />}
      {activeSection === 'methods' && <Methods />}
      {activeSection === 'examples' && <Examples />}
      {activeSection === 'stages' && <Stages />}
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
      <div style={methodCard}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={badPill}>Avoid</span>
          <span style={{ color: '#EAEAF0', fontWeight: 600, fontSize: 15 }}>
            Logo plastered on thumbnail
          </span>
        </div>
        <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          "Lindsay's Travel Channel" logo prominently displayed with Bali background.
          Attention is too fleeting to waste on self-promotion. Show the value, not the brand.
        </p>
        <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ Thumbnail Masterclass</div>
      </div>
      <div style={methodCard}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={badPill}>Avoid</span>
          <span style={{ color: '#EAEAF0', fontWeight: 600, fontSize: 15 }}>
            Channel name as text overlay
          </span>
        </div>
        <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          Viewers can already see your channel name next to the thumbnail. Repeating it
          wastes one of your 3 precious elements on zero new information.
        </p>
      </div>
      <div style={methodCard}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={badPill}>Avoid</span>
          <span style={{ color: '#EAEAF0', fontWeight: 600, fontSize: 15 }}>
            Watermarks or branding borders
          </span>
        </div>
        <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          Consistent borders or watermarks add visual clutter without adding click motivation.
          They reduce the space available for your actual message.
        </p>
      </div>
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
      <div key={i} style={{
        ...card,
        borderLeft: `3px solid ${s.color}`,
      }}>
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
