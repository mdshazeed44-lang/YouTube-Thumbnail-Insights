import React, { useState } from 'react'

// 7 proven creator formulas from knowledge base research
const PROVEN_FORMULAS = [
  {
    id: 1,
    formula: 'Stop Doing This',
    template: 'Stop [Common Practice]. [Urgency/Consequence]!',
    psychology: 'Creates cognitive dissonance — challenges viewer\'s beliefs. "Stop" opener averages 120.8× typical views.',
    example: 'Stop Doing 100 Pushups a Day. I\'m Begging You!',
    views: '5.1M',
    channel: 'ATHLEAN-X',
    color: '#f87171',
    icon: '🛑',
    howToUse: 'Identify common practices in your niche that are wrong or suboptimal. The stronger the belief you challenge, the higher the engagement.',
    whenItWorks: 'Educational content, debunking myths, contrarian viewpoints',
    techniques: ['Negation', 'Cognitive dissonance', 'Urgency'],
    strength: 5,
  },
  {
    id: 2,
    formula: 'X Habits to [Desired Outcome]',
    template: '[Number] [Small-Effort] Habits That [Big Payoff]',
    psychology: 'Promises specific, actionable solutions. Small effort + big payoff = irresistible value proposition.',
    example: '4 One-Minute Habits That Save Me 20+ Hours a Week',
    views: '800K',
    channel: 'Various',
    color: '#10B981',
    icon: '✅',
    howToUse: 'Combine small effort (one-minute) with big payoff (20+ hours). The contrast between input and output drives clicks.',
    whenItWorks: 'Productivity, self-improvement, life hacks',
    techniques: ['Numbers', 'Contrast', 'Specificity', 'Value promise'],
    strength: 4,
  },
  {
    id: 3,
    formula: 'This Will Change Your Life Forever',
    template: 'This [Thing] Will Change the Way You [Activity] Forever',
    psychology: 'Hope + transformation promise. "This" creates forward-reference (information gap). "Forever" raises the stakes.',
    example: 'This Plugin Will Change the Way You Mix Forever',
    views: '+40% CTR',
    channel: 'Jake Thomas A/B test',
    color: '#a78bfa',
    icon: '⚡',
    howToUse: 'Reserve for genuinely transformative content. Must deliver on the promise — overuse damages trust.',
    whenItWorks: 'Product reviews, breakthrough discoveries, life-changing tools',
    techniques: ['Forward-reference', 'Transformation', 'Stakes'],
    strength: 4,
  },
  {
    id: 4,
    formula: 'Things You Should Never Do',
    template: '[Number] [Things] You Should Never [Action]',
    psychology: 'Fear + curiosity + controversy. "Never" is absolute — creates debate and engages both believers and skeptics.',
    example: '20 Halloween Candies You Should Never Eat',
    views: '400K+',
    channel: 'Various',
    color: '#f59e0b',
    icon: '⚠️',
    howToUse: 'Creates polarization — engages believers AND skeptics in comments. Works best when the "never" is genuinely justified.',
    whenItWorks: 'Health, safety, consumer warnings, listicles',
    techniques: ['Negation', 'Fear', 'Numbers', 'Controversy'],
    strength: 4,
  },
  {
    id: 5,
    formula: 'I Tried...and This Happened',
    template: 'I Tried [Experiment] For [Time Period] ([Surprising Result])',
    psychology: 'Experiment as shortcut to learning. Viewer gets the outcome without doing the work. Parenthetical adds +38% engagement.',
    example: 'I Tried YouTube Automation For 150 Days (Channel Exploded)',
    views: '200K+',
    channel: 'Various',
    color: '#3ea6ff',
    icon: '🧪',
    howToUse: 'Document your experiment/journey so the viewer learns without the effort. Parenthetical result is the hook.',
    whenItWorks: 'Challenges, experiments, case studies, result reveals',
    techniques: ['Social singular (+6.4% CTR)', 'Past tense', 'Parenthetical', 'Curiosity gap'],
    strength: 5,
  },
  {
    id: 6,
    formula: 'How to [Task] in [Timeframe]',
    template: '[Become/Learn/Master] [Skill] in [Short Timeframe]',
    psychology: 'Specific goal + time constraint. Works for both Browse AND Search traffic — rare dual-purpose formula.',
    example: 'Become a Better Reader in 8 Minutes',
    views: '1M+',
    channel: 'Elizabeth Filips',
    color: '#22d3ee',
    icon: '⏱️',
    howToUse: 'Works for Browse AND Search. Keep timeframe surprisingly short for browse, realistic for search.',
    whenItWorks: 'Tutorials, quick wins, skill-building, evergreen content',
    techniques: ['Specificity', 'Time constraint', 'Value promise', 'Dual-traffic'],
    strength: 5,
  },
  {
    id: 7,
    formula: 'What No One Tells You About',
    template: 'The Best [Topic Advice] No One Ever Told You',
    psychology: 'Exclusivity + FOMO + secrets. Implies the viewer is missing crucial information everyone else is hiding.',
    example: 'The Best Relationship Advice No One Ever Told You',
    views: '200K in 4 days',
    channel: 'Various',
    color: '#f472b6',
    icon: '🤫',
    howToUse: 'Reveal insider knowledge, hidden truths, or overlooked wisdom. Must genuinely offer fresh perspective.',
    whenItWorks: 'Advice, insider tips, contrarian views, expert knowledge',
    techniques: ['Exclusivity', 'FOMO', 'Information gap', 'Forbidden knowledge'],
    strength: 4,
  },
]

const Stars = ({ count, max = 5 }) => (
  <span style={{ fontSize: 14, letterSpacing: 1, color: '#eab308' }}>
    {'★'.repeat(count)}{'☆'.repeat(max - count)}
  </span>
)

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

const ProvenFormulasTab = () => {
  const [selected, setSelected] = useState(null)

  if (selected) {
    return (
      <div>
        <button
          onClick={() => setSelected(null)}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 32 }}>{selected.icon}</span>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#EAEAF0' }}>{selected.formula}</h2>
            </div>
            <Stars count={selected.strength} />
          </div>

          {/* Template */}
          <div style={{
            background: '#0f0f0f', borderRadius: 2, padding: 20, marginBottom: 24,
            border: '1px solid #2A2A30', fontSize: 18, color: '#F0B060', fontWeight: 600,
            fontFamily: 'Roboto, sans-serif',
          }}>
            {selected.template}
          </div>

          {/* Psychology */}
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Why It Works</h3>
          <p style={{ fontSize: 14, color: '#EAEAF0', lineHeight: 1.6, margin: '0 0 20px' }}>
            {selected.psychology}
          </p>

          {/* Techniques */}
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Techniques</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 20 }}>
            {selected.techniques.map((t, i) => <TechniquePill key={i} text={t} />)}
          </div>

          {/* Real Example */}
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Real Example</h3>
          <div style={{
            background: '#0f0f0f', borderRadius: 2, padding: 16, marginBottom: 20,
            border: '1px solid #2A2A30',
          }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#EAEAF0', marginBottom: 8 }}>
              "{selected.example}"
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#5A5A64' }}>
              <span>📺 {selected.channel}</span>
              <span>👁️ {selected.views}</span>
            </div>
          </div>

          {/* How to Use */}
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>How to Use</h3>
          <p style={{ fontSize: 14, color: '#EAEAF0', lineHeight: 1.6, margin: '0 0 20px' }}>
            {selected.howToUse}
          </p>

          {/* When It Works */}
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0', marginBottom: 10 }}>Best For</h3>
          <p style={{ fontSize: 14, color: '#5A5A64', lineHeight: 1.6, margin: 0 }}>
            {selected.whenItWorks}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 14, color: '#5A5A64', margin: 0 }}>
          7 battle-tested title formulas from real YouTube channels with proven view counts and creator data.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: 12,
      }}>
        {PROVEN_FORMULAS.map(f => (
          <FormulaCard key={f.id} formula={f} onClick={setSelected} />
        ))}
      </div>
    </div>
  )
}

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
        transition: 'border-color 0.15s, background 0.15s',
        position: 'relative',
      }}
    >
      {/* Top accent */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: formula.color,
      }} />

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 24, lineHeight: 1 }}>{formula.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#EAEAF0', marginBottom: 4 }}>
            {formula.formula}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: formula.color, fontWeight: 600 }}>
              {formula.views}
            </span>
            <Stars count={formula.strength} />
          </div>
        </div>
      </div>

      <div style={{ fontSize: 12, color: '#5A5A64', lineHeight: 1.5, marginBottom: 10 }}>
        {formula.psychology.split('.')[0]}.
      </div>

      <div style={{
        background: '#0f0f0f', borderRadius: 2, padding: '8px 10px',
        border: '1px solid #2A2A30', fontSize: 12, color: '#EAEAF0',
        fontStyle: 'italic', marginBottom: 10,
      }}>
        "{formula.example}"
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {formula.techniques.slice(0, 3).map((t, i) => <TechniquePill key={i} text={t} />)}
      </div>
    </div>
  )
}

export default ProvenFormulasTab
