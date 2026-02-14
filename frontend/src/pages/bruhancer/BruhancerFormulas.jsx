import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

// ── Data ────────────────────────────────────────────────────────────────────

const PAPERS = {
  banerjee: { short: 'Banerjee & Urminsky 2021', full: 'Banerjee & Urminsky (2021) — "The Language That Drives Engagement"', detail: '32K A/B tests, 538M impressions' },
  yang: { short: 'Yang 2024', full: 'Yang (2024) — "Beyond Algorithms: The Human Touch"', detail: 'RED Platform study' },
  golman: { short: 'Golman & Loewenstein', full: 'Golman & Loewenstein — "Information Gaps"', detail: 'Theoretical framework' },
}

const ALL_THREE = [PAPERS.banerjee, PAPERS.yang, PAPERS.golman]

const FORMULAS = [
  {
    id: 1, name: 'The Mystery Unresolved',
    template: 'This [specific thing] about [topic] will change how you see [related topic]',
    techniques: ['Forward-reference', 'Curiosity gap', 'Information gap'],
    sources: [PAPERS.banerjee, PAPERS.yang, PAPERS.golman],
    strength: 5,
    explanation: 'Combines forward-referencing ("This") with an unresolved curiosity gap. The viewer must click to discover what the "specific thing" is and how it changes their perspective. Information gap theory predicts maximum engagement when the gap is salient but not too large.',
  },
  {
    id: 2, name: 'The Personal Transformation',
    template: 'I [did something challenging] for [specific time] - Here\'s what happened',
    techniques: ['Social singular story', 'Past tense', 'Unresolved outcome'],
    sources: [PAPERS.banerjee, PAPERS.yang],
    sourceNote: '+6.4% CTR for social stories (Banerjee & Urminsky)',
    strength: 5,
    explanation: 'Past-tense social singular stories outperform other framings by +6.4% CTR per standard deviation. "Here\'s what happened" creates a forward-reference that demands resolution.',
  },
  {
    id: 3, name: 'The Contrast Reveal',
    template: '[Number] differences between [X] and [Y] that nobody talks about',
    techniques: ['Numbers', 'Contrast (r=0.52 with likes)', 'Concrete specifics'],
    sources: ALL_THREE,
    strength: 5,
    explanation: 'Numbers increase concreteness and set expectations. Contrast between X and Y creates inherent tension. The phrase "nobody talks about" adds forbidden-knowledge allure. Contrast correlates r=0.52 with likes across studies.',
  },
  {
    id: 4, name: 'The Hidden Pattern',
    template: 'Why [successful people/things] all do [specific unexpected thing]',
    techniques: ['Deliberation cue ("why")', 'Curiosity gap', 'Gap creation'],
    sources: ALL_THREE,
    strength: 4,
    explanation: '"Why" triggers deliberative processing, making viewers engage more deeply. The gap between "successful people" and "unexpected thing" creates maximum curiosity. Works best when the unexpected element genuinely surprises.',
  },
  {
    id: 5, name: 'The Unexpected Finding',
    template: 'We tested [number] [methods/products] - Only [smaller number] actually worked',
    techniques: ['Numbers', 'Contrast', 'Past tense', 'Curiosity'],
    sources: [PAPERS.banerjee, PAPERS.yang],
    strength: 5,
    explanation: 'The contrast between the large tested number and small successful number creates immediate curiosity. Past tense signals real experience. "Actually worked" implies most common wisdom is wrong.',
  },
  {
    id: 6, name: 'The Visual Surprise',
    template: 'Watch what happens when [specific action] meets [unexpected element]',
    techniques: ['Visual/sight cues', 'Deliberation', 'Surprise signal'],
    sources: ALL_THREE,
    strength: 4,
    explanation: '"Watch" activates visual processing cues shown to increase engagement. The collision of action and unexpected element promises a surprising outcome the viewer can\'t predict.',
  },
  {
    id: 7, name: 'The Myth Buster',
    template: 'Everything you think you know about [topic] is wrong - Here\'s why',
    techniques: ['Deliberation', 'Forward-reference', 'Contrast'],
    sources: [PAPERS.banerjee, PAPERS.yang],
    strength: 4,
    explanation: 'Challenges existing beliefs, creating an information gap between what the viewer thinks they know and reality. "Here\'s why" is a forward-reference that promises resolution. Note: despite using "you", the confrontational framing overrides the typical "you" penalty.',
  },
  {
    id: 8, name: 'The Timeline Shock',
    template: '[Something surprising] happened in just [short time period]',
    techniques: ['Past tense', 'Concrete numbers', 'Surprise'],
    sources: ALL_THREE,
    strength: 4,
    explanation: 'The contrast between a significant event and a short timeframe creates inherent surprise. Past tense signals a completed story worth hearing. Concrete time periods increase believability.',
  },
  {
    id: 9, name: 'The Expert Contradiction',
    template: '[Number] things [experts/authority] got completely wrong about [topic]',
    techniques: ['Numbers', 'Deliberation', 'Contrast'],
    sources: [PAPERS.banerjee, PAPERS.yang],
    strength: 4,
    explanation: 'Authority figures being wrong creates a powerful curiosity gap. Numbers set concrete expectations. "Completely wrong" intensifies the contrast between expected expertise and actual failure.',
  },
  {
    id: 10, name: 'The Forbidden Knowledge',
    template: '[Authority/Platform] doesn\'t want you to know about [this specific thing]',
    techniques: ['Forward-reference', 'Deliberation', 'Forbidden = gap intensifier'],
    sources: ALL_THREE,
    strength: 3,
    explanation: 'Forbidden information intensifies the curiosity gap (Golman & Loewenstein). The forward-reference to "this specific thing" demands resolution. Use carefully — overuse triggers spam perception.',
  },
]

const USE_PRINCIPLES = [
  { text: 'Forward-referencing ("This", "What", "Here\'s")', note: 'creates info gaps' },
  { text: 'Curiosity gaps (unresolved outcomes)', note: 'strongest driver (r=0.65)' },
  { text: 'Numbers (lists, statistics)', note: 'increases concreteness' },
  { text: 'Contrast/surprises', note: 'strong engagement (r=0.52)' },
  { text: 'Past tense social stories', note: '+6.4% CTR per SD' },
  { text: 'Deliberation cues ("Why", "Because")', note: 'enhanced by curiosity' },
  { text: 'Emotional intensity (not positivity)', note: 'drives clicks' },
  { text: 'Complexity/length (signals depth)', note: 'surprising finding' },
]

const AVOID_PRINCIPLES = [
  { text: '"You" directed at viewer', note: 'backfires' },
  { text: 'Question marks', note: 'reduces engagement' },
  { text: '"How to" phrasing', note: 'underperforms' },
  { text: 'Money/incentive mentions', note: 'signals spam (β=-.00021)' },
  { text: 'Pure positive emotions', note: 'counterintuitively negative' },
  { text: 'Health anxiety framing', note: 'underperforms' },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

const renderTemplate = (template, fontSize = 16) => {
  const parts = template.split(/(\[.*?\])/)
  return (
    <span style={{ fontSize, lineHeight: 1.4, fontFamily: 'Roboto, sans-serif' }}>
      {parts.map((part, i) =>
        part.startsWith('[') ? (
          <span key={i} style={{ color: '#F0B060', fontWeight: 600 }}>{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  )
}

const Stars = ({ count, max = 5 }) => (
  <span style={{ fontSize: 14, letterSpacing: 1 }}>
    {'★'.repeat(count)}{'☆'.repeat(max - count)}
  </span>
)

// ── Components ──────────────────────────────────────────────────────────────

const TechniquePill = ({ text }) => (
  <span style={{
    display: 'inline-block',
    padding: '2px 8px',
    fontSize: 11,
    fontWeight: 500,
    borderRadius: 2,
    background: 'rgba(234,179,8,0.12)',
    color: '#eab308',
    marginRight: 4,
    marginBottom: 4,
    whiteSpace: 'nowrap',
  }}>
    {text}
  </span>
)

const FormulaCard = ({ formula, onClick }) => {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={() => onClick(formula)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? '#222228' : '#1B1B1F',
        border: `1px solid ${hovered ? '#eab308' : '#2A2A30'}`,
        borderRadius: 2,
        padding: 16,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transition: 'border-color 0.15s, background 0.15s',
        minHeight: 180,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: '#EAEAF0' }}>{formula.name}</span>
        <Stars count={formula.strength} />
      </div>
      <div style={{ flex: 1 }}>{renderTemplate(formula.template, 13)}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {formula.techniques.map((t, i) => <TechniquePill key={i} text={t} />)}
      </div>
      <div style={{ fontSize: 11, color: '#5A5A64', lineHeight: 1.3 }}>
        {formula.sources.map(s => s.short).join(' · ')}
      </div>
    </div>
  )
}

const FormulaDetail = ({ formula, onBack }) => {
  const navigate = useNavigate()
  return (
    <div>
      <button
        onClick={onBack}
        style={{
          background: 'none', border: 'none', color: '#eab308', cursor: 'pointer',
          fontSize: 14, padding: 0, marginBottom: 20, fontFamily: 'Roboto, sans-serif',
        }}
      >
        ← Back to formulas
      </button>

      <div style={{
        background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2, padding: 28,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#EAEAF0' }}>{formula.name}</h2>
          <Stars count={formula.strength} />
        </div>

        <div style={{
          background: '#0f0f0f', borderRadius: 2, padding: 20, marginBottom: 24,
          border: '1px solid #2A2A30',
        }}>
          {renderTemplate(formula.template, 20)}
        </div>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Techniques</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 20 }}>
          {formula.techniques.map((t, i) => <TechniquePill key={i} text={t} />)}
        </div>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Why It Works</h3>
        <p style={{ fontSize: 14, color: '#EAEAF0', lineHeight: 1.6, margin: '0 0 20px' }}>
          {formula.explanation}
        </p>

        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Research Sources</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
          {formula.sources.map((s, i) => (
            <div key={i} style={{
              background: '#0f0f0f', borderRadius: 2, padding: '10px 14px',
              border: '1px solid #2A2A30',
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#EAEAF0' }}>{s.full}</div>
              <div style={{ fontSize: 12, color: '#5A5A64' }}>{s.detail}</div>
            </div>
          ))}
          {formula.sourceNote && (
            <div style={{ fontSize: 12, color: '#eab308', marginTop: 4 }}>📊 {formula.sourceNote}</div>
          )}
        </div>

        <button
          onClick={() => navigate('/generator', { state: { template: formula.template } })}
          style={{
            background: '#eab308', color: '#0f0f0f', border: 'none', borderRadius: 2,
            padding: '10px 24px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            fontFamily: 'Roboto, sans-serif',
          }}
        >
          Use This Formula →
        </button>
      </div>
    </div>
  )
}

const PrincipleCard = ({ title, icon, accent, principles }) => (
  <div style={{
    background: '#1B1B1F', border: `1px solid #2A2A30`, borderRadius: 2,
    padding: 20, flex: 1, minWidth: 280,
    borderTop: `3px solid ${accent}`,
  }}>
    <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: accent }}>
      {icon} {title}
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {principles.map((p, i) => (
        <div key={i} style={{ fontSize: 13, lineHeight: 1.5 }}>
          <span style={{ color: '#EAEAF0' }}>{p.text}</span>
          <span style={{ color: '#5A5A64' }}> — {p.note}</span>
        </div>
      ))}
    </div>
  </div>
)

// ── Main ────────────────────────────────────────────────────────────────────

const BruhancerFormulas = () => {
  const [selected, setSelected] = useState(null)

  if (selected) {
    return <FormulaDetail formula={selected} onBack={() => setSelected(null)} />
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 14, color: '#5A5A64', margin: 0 }}>
          10 research-backed title formulas derived from academic studies spanning 32K A/B tests and 538M impressions.
        </p>
      </div>

      {/* Formula Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 12,
        marginBottom: 40,
      }}>
        {FORMULAS.map(f => (
          <FormulaCard key={f.id} formula={f} onClick={setSelected} />
        ))}
      </div>

      {/* Research Principles */}
      <h2 style={{ fontSize: 20, fontWeight: 700, color: '#EAEAF0', marginBottom: 14 }}>
        Research Principles
      </h2>
      <p style={{ fontSize: 13, color: '#5A5A64', margin: '0 0 16px' }}>
        Key findings from Banerjee & Urminsky (2021), Yang (2024), and Golman & Loewenstein.
      </p>
      <div style={{ display: 'flex', gap: 12 }}>
        <PrincipleCard title="USE" icon="✅" accent="#22c55e" principles={USE_PRINCIPLES} />
        <PrincipleCard title="AVOID" icon="❌" accent="#ef4444" principles={AVOID_PRINCIPLES} />
      </div>
    </div>
  )
}

export default BruhancerFormulas
