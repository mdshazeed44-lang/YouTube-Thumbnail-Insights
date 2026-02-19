import React, { useState } from 'react'
import RelatedTools from './RelatedTools'

const card = {
  background: 'var(--bg-card, #1B1B1F)',
  border: '1px solid var(--border-subtle, #2A2A30)',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const accent = '#eab308'
const accentBg = 'rgba(234,179,8,0.12)'
const accentBorder = 'rgba(234,179,8,0.15)'
const muted = '#5A5A64'
const text = '#EAEAF0'
const darkBg = '#16161a'

const cite = { color: muted, fontStyle: 'italic', fontSize: 12 }
const sectionTitle = { fontSize: 18, fontWeight: 700, color: text, margin: '0 0 16px 0' }
const bodyText = { color: text, fontSize: 14, lineHeight: 1.7, margin: '0 0 12px 0' }
const pill = {
  display: 'inline-block',
  background: accentBg,
  color: accent,
  fontSize: 12,
  fontWeight: 600,
  padding: '4px 10px',
  borderRadius: 999,
  marginRight: 8,
  marginBottom: 6,
}

/* ── Core principle: complementary packaging ── */
const coreRules = [
  {
    icon: '🚫',
    rule: 'Never Repeat',
    bad: 'Title says "Last to Leave Circle Wins $500,000" — thumbnail also says "$500,000"',
    good: 'Title gives the context, thumbnail shows 100 people + dramatic circle visual — adds visual SCALE',
    source: 'MrBeast / Chucky Appleby',
  },
  {
    icon: '🧩',
    rule: 'Fill the Gap',
    bad: 'Title and thumbnail tell the same story — no reason to read both',
    good: 'Each reveals a DIFFERENT piece of the puzzle. Together they create a fuller picture than either alone.',
    source: 'vidIQ',
  },
  {
    icon: '📐',
    rule: '1 + 1 = 3',
    bad: 'Thumbnail is a generic stock photo loosely related to the title',
    good: 'Title + thumbnail combine to create meaning that NEITHER has alone — that\'s where curiosity lives',
    source: 'Paddy Galloway',
  },
]

/* ── Synergy strategies with real examples ── */
const strategies = [
  {
    icon: '🎯',
    name: 'Context + Scale',
    principle: 'Title gives context, thumbnail adds visual magnitude',
    example: {
      title: '"Last to Leave Circle Wins $500,000"',
      thumbnail: '100 people standing in a dramatic circle — text "100 PEOPLE"',
      why: 'Title explains the challenge. Thumbnail shows the SCALE of it. Neither works as well alone.',
    },
    source: 'MrBeast / Chucky Appleby',
  },
  {
    icon: '🏜️',
    name: 'Universal + Niche',
    principle: 'Title uses universally known concepts, thumbnail shows niche-specific proof',
    example: {
      title: '"How the UN is Holding Back the Sahara Desert"',
      thumbnail: 'Split image: barren desert vs lush green — visual proof of transformation',
      why: 'UN + Sahara = everyone knows these. The visual proof makes the niche topic (permaculture) accessible to millions. This got 12M views in a "small" niche.',
    },
    source: 'Paddy Galloway (Andrew Millison case study)',
  },
  {
    icon: '⚔️',
    name: 'Versus Framing',
    principle: 'Title frames as competition, thumbnail shows the matchup visually',
    example: {
      title: '"World\'s Fastest Camera Drone vs F1 Car"',
      thumbnail: 'Drone and F1 car side by side in a drag-race style layout',
      why: 'The drone was just following the car — not actually racing. But "vs" framing creates competitive tension that\'s irresistible. How you FRAME matters more than literal accuracy.',
    },
    source: 'Red Bull / Paddy Galloway',
  },
  {
    icon: '🔢',
    name: 'Progression + Moment',
    principle: 'Title promises a journey, thumbnail shows a specific moment in it',
    example: {
      title: '"7 Days Stranded at Sea"',
      thumbnail: 'Visual of boat/ocean + "DAY #2" text showing progression',
      why: 'Title sets up the full arc. Thumbnail zooms into a single compelling moment. You get both scope and specificity.',
    },
    source: 'MrBeast / Chucky Appleby',
  },
  {
    icon: '🤔',
    name: 'Question + Visual Answer',
    principle: 'Title poses the question, thumbnail hints at (but doesn\'t reveal) the answer',
    example: {
      title: '"When the suspect is smarter than the detective"',
      thumbnail: 'Arrow pointing to suspect + text "SECRET GENIUS"',
      why: 'Title creates the curiosity gap. Thumbnail adds a visual tease that makes you NEED to click to see what happened.',
    },
    source: 'vidIQ',
  },
]

/* ── Anti-patterns ── */
const antiPatterns = [
  {
    icon: '🔁',
    mistake: 'Title = Thumbnail',
    desc: 'Both say exactly the same thing. Viewer gets all the info without clicking.',
    fix: 'Remove overlapping info. Each should reveal something the other doesn\'t.',
  },
  {
    icon: '🤷',
    mistake: 'Unrelated Pairing',
    desc: 'Thumbnail shows something that doesn\'t connect to the title at all.',
    fix: 'They should feel like two halves of one story — not two different stories.',
  },
  {
    icon: '📖',
    mistake: 'Title on the Thumbnail',
    desc: 'Writing the entire title as text overlay on the image.',
    fix: 'Thumbnail text should be 1-6 words max. It adds to the title, never copies it.',
  },
  {
    icon: '💤',
    mistake: 'Generic Stock + Vague Title',
    desc: 'Neither element does anything specific. No curiosity, no tension, no gap.',
    fix: 'Make at least ONE element vivid, specific, and unexpected.',
  },
]

const SynergyTab = () => {
  const [activeStrategy, setActiveStrategy] = useState(0)

  return (
    <div>
      {/* Intro */}
      <div style={card}>
        <h3 style={sectionTitle}>🧈 The Butter-on-Toast Principle</h3>
        <p style={bodyText}>
          Your title and thumbnail are <strong style={{ color: accent }}>butter on toast</strong> — they
          must work together as a pair. The thumbnail catches the eye, the title closes the click.
          Neither works alone.
        </p>
        <p style={{ ...bodyText, margin: 0 }}>
          YouTube is a <strong style={{ color: accent }}>click-and-watch platform</strong>. Unlike TikTok
          which feeds you content, YouTube requires a conscious decision. Packaging (title + thumbnail)
          is 50% of the battle — maybe more. And small improvements create
          non-linear returns: a 20% better thumbnail can mean 2×, 10×, even 100× more views.
        </p>
        <p style={{ ...cite, marginTop: 8 }}>— Paddy Galloway, vidIQ</p>
      </div>

      {/* Core Rules */}
      <div style={card}>
        <h3 style={sectionTitle}>📐 The 3 Rules of Title–Thumbnail Synergy</h3>
        <div style={{ display: 'grid', gap: 16 }}>
          {coreRules.map((r, i) => (
            <div key={i} style={{ background: darkBg, border: '1px solid #2A2A30', borderRadius: 2, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 22 }}>{r.icon}</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: text }}>{r.rule}</span>
                <span style={pill}>{r.source}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 2, padding: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>❌ Bad</div>
                  <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{r.bad}</p>
                </div>
                <div style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: 2, padding: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#22c55e', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>✅ Good</div>
                  <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{r.good}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strategy Explorer */}
      <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px 0', borderBottom: '1px solid #2A2A30' }}>
          <h3 style={{ ...sectionTitle, marginBottom: 16 }}>🔬 Synergy Strategies (with Real Examples)</h3>
          <div style={{ display: 'flex', gap: 0, overflowX: 'auto' }}>
            {strategies.map((s, i) => (
              <button
                key={i}
                onClick={() => setActiveStrategy(i)}
                style={{
                  background: activeStrategy === i ? 'rgba(234,179,8,0.08)' : 'transparent',
                  color: activeStrategy === i ? accent : '#999',
                  border: 'none',
                  borderBottom: activeStrategy === i ? `2px solid ${accent}` : '2px solid transparent',
                  padding: '12px 16px',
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
        </div>

        <div style={{ padding: 24 }}>
          <p style={{ color: accent, fontSize: 14, fontWeight: 600, margin: '0 0 6px 0' }}>
            Principle: {strategies[activeStrategy].principle}
          </p>
          <p style={cite}>{strategies[activeStrategy].source}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, margin: '20px 0' }}>
            <div style={{ background: darkBg, border: '1px solid #2A2A30', borderRadius: 2, padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: muted, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>📝 Title</div>
              <p style={{ color: accent, fontSize: 14, fontWeight: 600, margin: 0 }}>
                {strategies[activeStrategy].example.title}
              </p>
            </div>
            <div style={{ background: darkBg, border: '1px solid #2A2A30', borderRadius: 2, padding: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: muted, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>🖼️ Thumbnail</div>
              <p style={{ color: text, fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                {strategies[activeStrategy].example.thumbnail}
              </p>
            </div>
          </div>

          <div style={{ background: `rgba(234,179,8,0.06)`, border: `1px solid ${accentBorder}`, borderRadius: 2, padding: 16 }}>
            <p style={{ color: text, fontSize: 13, lineHeight: 1.7, margin: 0 }}>
              <strong style={{ color: accent }}>Why it works:</strong> {strategies[activeStrategy].example.why}
            </p>
          </div>
        </div>
      </div>

      {/* Anti-patterns */}
      <div style={card}>
        <h3 style={sectionTitle}>⚠️ Synergy Killers</h3>
        <p style={{ ...bodyText, marginBottom: 20 }}>
          When title and thumbnail don't complement each other, you lose the click — even if each is good on its own.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {antiPatterns.map((a, i) => (
            <div key={i} style={{ background: darkBg, border: '1px solid #2A2A30', borderRadius: 2, padding: 18 }}>
              <div style={{ fontSize: 20, marginBottom: 8 }}>{a.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: text, marginBottom: 6 }}>{a.mistake}</div>
              <p style={{ color: '#999', fontSize: 13, lineHeight: 1.5, margin: '0 0 10px 0' }}>{a.desc}</p>
              <p style={{ color: '#22c55e', fontSize: 13, lineHeight: 1.5, margin: 0 }}>
                <strong>Fix:</strong> {a.fix}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Packaging mindset */}
      <div style={card}>
        <h3 style={sectionTitle}>🧠 The Packaging Mindset</h3>
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: 16 }}>
            <p style={{ color: text, fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
              "Packaging is everything on YouTube."
            </p>
            <p style={{ color: muted, fontSize: 12, margin: 0 }}>— MrBeast (via Colin & Samir)</p>
          </div>
          <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: 16 }}>
            <p style={{ color: text, fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
              "Thumbnail is marketing copy — the job is maximum clicks."
            </p>
            <p style={{ color: muted, fontSize: 12, margin: 0 }}>— Paddy Galloway</p>
          </div>
          <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: 16 }}>
            <p style={{ color: text, fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
              "If the video delivers value, a slightly stylized thumbnail is justified."
            </p>
            <p style={{ color: muted, fontSize: 12, margin: 0 }}>— Paddy Galloway</p>
          </div>
          <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: 16 }}>
            <p style={{ color: text, fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
              "How you frame the idea in packaging matters more than literal accuracy — as long as you deliver on the promise."
            </p>
            <p style={{ color: muted, fontSize: 12, margin: 0 }}>— Paddy Galloway (Red Bull case study)</p>
          </div>
          <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: 16 }}>
            <p style={{ color: text, fontSize: 14, margin: '0 0 4px 0', fontStyle: 'italic' }}>
              "Most creators spend 5% on idea/title/thumbnail, 95% on production. Top creators flip it: 20-30% on packaging."
            </p>
            <p style={{ color: muted, fontSize: 12, margin: 0 }}>— Paddy Galloway</p>
          </div>
        </div>
      </div>

      {/* Quick synergy test */}
      <div style={{ ...card, background: 'rgba(234,179,8,0.04)', border: `1px solid ${accentBorder}` }}>
        <h3 style={sectionTitle}>✅ Quick Synergy Test</h3>
        <p style={{ ...bodyText, marginBottom: 16 }}>
          Before publishing, run your title + thumbnail through these questions:
        </p>
        <div style={{ display: 'grid', gap: 8 }}>
          {[
            'Does the thumbnail add NEW information the title doesn\'t have?',
            'Does the title add context the thumbnail can\'t show?',
            'Together, do they create a curiosity gap that only the video can fill?',
            'If you covered the title, would the thumbnail still grab attention?',
            'If you covered the thumbnail, would the title still make sense?',
            'Does the thumbnail\'s promise match the first 30 seconds of the video?',
          ].map((q, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{ color: accent, fontSize: 14, flexShrink: 0 }}>→</span>
              <p style={{ color: text, fontSize: 13, lineHeight: 1.6, margin: 0 }}>{q}</p>
            </div>
          ))}
        </div>
        <p style={{ ...cite, marginTop: 12 }}>
          Compiled from Paddy Galloway, MrBeast/Chucky, vidIQ, Todd Sherman
        </p>
      </div>
      <RelatedTools links={[
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Generate a title-aligned thumbnail brief' },
        { tab: 'psychology', label: 'Psychology', icon: '🧠', reason: 'Understand why viewers click' },
        { tab: 'textguide', label: 'Text Guide', icon: '🔤', reason: 'When and how to use text on thumbnails' },
        { tab: 'ideagen', label: 'Idea Generator', icon: '💡', reason: 'Get thumbnail concepts for your topic' },
      ]} />
    </div>
  )
}

export default SynergyTab
