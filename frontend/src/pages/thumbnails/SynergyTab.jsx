import React, { useState } from 'react'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const pill = {
  display: 'inline-block',
  background: 'rgba(234,179,8,0.12)',
  color: '#eab308',
  fontSize: 12,
  fontWeight: 600,
  padding: '4px 10px',
  borderRadius: 999,
  marginRight: 8,
}

const strategies = [
  {
    icon: '🎯',
    name: 'Outcome → Question',
    desc: 'Thumbnail shows the result, title poses the question',
    thumbnail: '🍞💥 Broken loaf on cutting board',
    title: '"This Mistake Ruined My Bread…"',
    why: 'The viewer sees the outcome and needs to know what happened. Curiosity drives the click.',
  },
  {
    icon: '🤔',
    name: 'Vague → Clarity',
    desc: 'Thumbnail is abstract/emotional, title provides context',
    thumbnail: '😲 Surprised face holding bread',
    title: '"The One Ingredient That Changed Everything"',
    why: 'The face grabs attention, the title explains just enough to make them click.',
  },
  {
    icon: '🔄',
    name: 'Curiosity Gap',
    desc: 'Vague thumbnail + specific title',
    thumbnail: '🫣 Blurred mystery object with question marks',
    title: '"I Found This in My Attic After 20 Years"',
    why: 'The gap between what you see and what you read creates irresistible curiosity.',
  },
  {
    icon: '✨',
    name: 'Contrast Play',
    desc: 'Before/after thumbnail + transformation title',
    thumbnail: '⬅️➡️ Split image: messy room → clean room',
    title: '"How I Organized My Entire Life in One Weekend"',
    why: 'Visual transformation is instantly compelling. The title promises the method.',
  },
  {
    icon: '😭',
    name: 'Emotion Hook',
    desc: 'Face showing emotion + story title',
    thumbnail: '😢 Close-up of genuine emotional reaction',
    title: '"The Video That Made Me Quit My Job"',
    why: 'Real emotion triggers mirror neurons. The story title makes them need to know more.',
  },
]

const quotes = [
  { text: 'Packaging is everything on YouTube', author: 'MrBeast', via: 'Colin & Samir' },
  { text: 'A good product with bad packaging doesn\'t sell', author: 'Ed Lawrence', via: null },
  { text: 'Thumbnail is marketing copy — the job is maximum clicks', author: 'Paddy Galloway', via: null },
  { text: 'If the video delivers value, a slightly stylized thumbnail is justified', author: 'Paddy Galloway', via: null },
]

const SynergyTab = () => {
  const [activeStrategy, setActiveStrategy] = useState(0)

  return (
    <div>
      {/* Butter on Toast intro */}
      <div style={card}>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 12px 0' }}>
          🧈 The "Butter on Toast" Principle
        </h3>
        <p style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.7, margin: 0 }}>
          Your title and thumbnail are <strong style={{ color: '#eab308' }}>butter on toast</strong> — they
          must work together as a pair. The thumbnail catches the eye, the title closes the click.
          Neither works alone. <span style={{ color: '#5A5A64', fontStyle: 'italic' }}>— vidIQ</span>
        </p>
      </div>

      {/* Strategy selector */}
      <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', borderBottom: '1px solid #2A2A30', overflowX: 'auto' }}>
          {strategies.map((s, i) => (
            <button
              key={i}
              onClick={() => setActiveStrategy(i)}
              style={{
                background: activeStrategy === i ? 'rgba(234,179,8,0.08)' : 'transparent',
                color: activeStrategy === i ? '#eab308' : '#999',
                border: 'none',
                borderBottom: activeStrategy === i ? '2px solid #eab308' : '2px solid transparent',
                padding: '14px 18px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                fontFamily: 'var(--font-primary)',
              }}
            >
              {s.icon} {s.name}
            </button>
          ))}
        </div>

        <div style={{ padding: 24 }}>
          <p style={{ color: '#5A5A64', fontSize: 13, margin: '0 0 20px 0' }}>
            {strategies[activeStrategy].desc}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div style={{ background: '#16161a', border: '1px solid #2A2A30', borderRadius: 2, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#5A5A64', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Thumbnail</div>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{strategies[activeStrategy].thumbnail.split(' ')[0]}</div>
              <p style={{ color: '#EAEAF0', fontSize: 13, margin: 0 }}>{strategies[activeStrategy].thumbnail}</p>
            </div>
            <div style={{ background: '#16161a', border: '1px solid #2A2A30', borderRadius: 2, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#5A5A64', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Title</div>
              <div style={{ fontSize: 28, marginBottom: 8 }}>📝</div>
              <p style={{ color: '#eab308', fontSize: 14, fontWeight: 600, margin: 0 }}>{strategies[activeStrategy].title}</p>
            </div>
          </div>

          <div style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.15)', borderRadius: 2, padding: 16 }}>
            <p style={{ color: '#EAEAF0', fontSize: 13, lineHeight: 1.7, margin: 0 }}>
              <strong style={{ color: '#eab308' }}>Why it works:</strong> {strategies[activeStrategy].why}
            </p>
          </div>
        </div>
      </div>

      {/* Quotes */}
      <div style={card}>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 20px 0' }}>
          💬 Expert Quotes
        </h3>
        <div style={{ display: 'grid', gap: 12 }}>
          {quotes.map((q, i) => (
            <div key={i} style={{ borderLeft: '3px solid #eab308', paddingLeft: 16 }}>
              <p style={{ color: '#EAEAF0', fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
                "{q.text}"
              </p>
              <p style={{ color: '#5A5A64', fontSize: 12, margin: 0 }}>
                — {q.author}{q.via ? ` (via ${q.via})` : ''}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SynergyTab
