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

const niches = [
  {
    id: 'tech',
    icon: '💻',
    name: 'Tech & AI',
    color: '#3B82F6',
    description: 'Product reviews, AI demos, software tutorials, tech news',
    dominantStyle: 'Dark backgrounds, product shots, screen captures, blue/purple palettes',
    contrastOpportunity: 'Bright warm colors (yellow, orange) cut through the sea of dark blue thumbnails',
    winningFormats: [
      { format: 'Product Hero Shot', desc: 'Clean product on gradient background, 1-2 words max', example: 'MKBHD style — product fills 60% of frame' },
      { format: 'Before/After Split', desc: 'Old tech vs new tech, visual transformation', example: '"I Replaced My Mac With..." — split frame comparison' },
      { format: 'Reaction to Screen', desc: 'Face reacting to something on a screen/device', example: 'Shocked face looking at benchmark numbers' },
      { format: 'Big Number + Context', desc: 'A striking stat/number as visual anchor', example: '"$47,000 Setup" with the price prominent' },
    ],
    faceStrategy: 'Mixed — product-focused channels can skip faces entirely. Commentary channels need them.',
    textRules: 'Minimal. Tech audiences scan fast. 2-3 words max. Let the product/visual tell the story.',
    ccnTip: 'Core: spec details, benchmarks. Casual: "is it worth it?" framing. New: superlatives ("Best laptop EVER")',
    commonMistakes: [
      'Cluttered screenshots that are unreadable at feed size',
      'Too many products in one thumbnail — pick ONE hero',
      'Dark-on-dark text that disappears on dark backgrounds',
    ],
    expertInsight: {
      quote: 'If all coding thumbnails are dark blue, a bright yellow thumbnail wins.',
      source: 'Contrast Strategy — vidIQ Masterclass',
    },
  },
  {
    id: 'finance',
    icon: '💰',
    name: 'Finance & Investing',
    color: '#22C55E',
    description: 'Stock analysis, personal finance, crypto, market commentary',
    dominantStyle: 'Charts, green/red colors, stock tickers, serious expressions',
    contrastOpportunity: 'Simplify. Most finance thumbnails are cluttered with charts. Clean, bold, simple wins.',
    winningFormats: [
      { format: 'Big Claim + Face', desc: 'Bold prediction with confident/shocked expression', example: '"Tesla to $500" with face and simple arrow' },
      { format: 'Versus Comparison', desc: 'Stock A vs Stock B, simple visual split', example: 'Company logos facing off, clear winner/loser framing' },
      { format: 'Money Visual', desc: 'Cash, gold, or wealth imagery as attention anchor', example: 'Stack of cash with "passive income" text' },
      { format: 'Chart + Emotion', desc: 'Simplified chart (up arrow or crash) with human reaction', example: 'Red crash arrow + concerned face' },
    ],
    faceStrategy: 'Critical for trust. Finance = high stakes. Viewers click on people they trust with money advice.',
    textRules: 'Numbers are your power. $100K, 500%, 10x. Make them BIG. Specific numbers > vague claims.',
    ccnTip: 'Core: ticker symbols, specific data. Casual: "should you buy?" framing. New: lifestyle outcomes ("retire at 30")',
    commonMistakes: [
      'Cramming actual stock charts into thumbnails (unreadable at small size)',
      'Using red/green only (colorblind viewers miss the signal)',
      'Looking too "scammy" — clickbait erodes trust fast in finance',
    ],
    expertInsight: {
      quote: 'Trust = Previous video quality × Consistency. Thumbnails aren\'t just about one video — they\'re about building long-term brand trust.',
      source: 'MrBeast/Chucky — Trust Equation',
    },
  },
  {
    id: 'education',
    icon: '📚',
    name: 'Education & Explainers',
    color: '#A855F7',
    description: 'Science, history, how things work, educational deep dives',
    dominantStyle: 'Illustrated concepts, diagrams, curiosity-driven visuals, branded styles',
    contrastOpportunity: 'Human element. Most edu thumbnails are illustrations — adding a real face creates connection.',
    winningFormats: [
      { format: 'Visual Question', desc: 'An image that poses a question without answering it', example: 'Veritasium\'s "96 Million Black Balls" — why are they there?' },
      { format: 'Scale Comparison', desc: 'Something surprisingly big/small next to a reference point', example: 'Neutron star vs city, atom vs Earth' },
      { format: 'Before/After Reveal', desc: 'Show half the transformation, hide the payoff', example: 'Desert on one side, hint of green on the other' },
      { format: 'Impossible Scene', desc: 'Something that shouldn\'t exist, demands explanation', example: 'Fire underwater, ice that doesn\'t melt' },
    ],
    faceStrategy: 'Optional but powerful. Veritasium uses face + concept. Kurzgesagt uses zero faces. Both work.',
    textRules: 'Questions work well. "Why?" "How?" — but posed visually, not just as text.',
    ccnTip: 'Any niche can go viral if you connect it to universally understood concepts. Permaculture → "UN Holding Back the Sahara" = 12M views.',
    commonMistakes: [
      'Making it look like a textbook instead of entertainment',
      'Too abstract — needs a concrete visual anchor',
      'Assuming your niche is "too small" (it\'s never too small, just too narrowly framed)',
    ],
    expertInsight: {
      quote: 'Any niche can go viral if you connect it to universally understood concepts.',
      source: 'Paddy Galloway — Sahara Desert Framework',
    },
  },
  {
    id: 'lifestyle',
    icon: '✨',
    name: 'Lifestyle & Vlogs',
    color: '#EC4899',
    description: 'Day-in-the-life, routines, travel, personal stories, lifestyle upgrades',
    dominantStyle: 'Warm tones, aspirational imagery, clean aesthetic, personal branding',
    contrastOpportunity: 'Raw/authentic moments cut through polished lifestyle content. Real > perfect.',
    winningFormats: [
      { format: 'Aspirational Scene', desc: 'Beautiful location/setup that viewers want for themselves', example: 'Dream apartment tour, perfect morning routine setup' },
      { format: 'Transformation', desc: 'Before/after of space, look, or lifestyle change', example: 'Messy room → dream room, $1 vs $1000 day' },
      { format: '3-Step Progression', desc: '$1 vs $100 vs $10,000 visual comparison', example: 'Budget tiers shown side by side' },
      { format: 'Exclusive Access', desc: '"Private tour of...", "Secret...", behind-the-scenes', example: 'Inside a celebrity\'s home/closet/studio' },
    ],
    faceStrategy: 'Essential. Lifestyle = personal brand. Your face IS the brand. Emotion and authenticity matter most.',
    textRules: 'Less is more. Let the visual tell the aspirational story. If you need text, make it the hook ("I quit").',
    ccnTip: 'Core: your community. Casual: aspirational curiosity. New: superlatives and exclusive access.',
    commonMistakes: [
      'Over-edited to the point of feeling fake/unrelatable',
      'Logo-heavy branding that screams "small creator"',
      'Generic stock-photo aesthetic instead of real moments',
    ],
    expertInsight: {
      quote: 'Don\'t copy what\'s trending. Find what works for YOUR niche and audience.',
      source: 'Paddy Galloway — "There Is No Meta"',
    },
  },
  {
    id: 'gaming',
    icon: '🎮',
    name: 'Gaming',
    color: '#EF4444',
    description: 'Let\'s plays, reviews, esports, gaming news, tutorials',
    dominantStyle: 'High saturation, game screenshots, character art, fast/chaotic energy',
    contrastOpportunity: 'Clean simplicity. Gaming thumbnails are often overloaded — a clean, focused thumbnail stands out.',
    winningFormats: [
      { format: 'Character + Emotion', desc: 'Game character or player face with strong emotion', example: 'Shocked face overlaid on game destruction scene' },
      { format: 'Impossible Moment', desc: 'A screenshot of something insane/rare happening', example: '"1 in 1,000,000 chance" moment captured' },
      { format: 'Versus/Showdown', desc: 'Two characters, items, or players facing off', example: 'Old weapon vs new weapon, player vs boss' },
      { format: 'Big Number/Achievement', desc: 'World record, extreme stat, impossible challenge', example: '"I played for 100 HOURS straight"' },
    ],
    faceStrategy: 'Facecam creators: face is key. Game-focused: character expressions work the same way (emotion drives clicks).',
    textRules: 'Bold, high-contrast text. Gaming audiences expect energy. ALL CAPS works here more than other niches.',
    ccnTip: 'Core: game-specific details. Casual: "best/worst" superlatives. New: spectacle and scale.',
    commonMistakes: [
      'Raw screenshots with no enhancement (too dark, too busy)',
      'Tiny text that\'s unreadable on mobile',
      'Copying exact same style as every other gaming channel',
    ],
    expertInsight: {
      quote: 'Superlatives work across niches: Fastest, biggest, smallest, best, worst.',
      source: 'Colin & Samir — Winning Formats',
    },
  },
  {
    id: 'food',
    icon: '🍳',
    name: 'Food & Cooking',
    color: '#F97316',
    description: 'Recipes, restaurant reviews, food challenges, cooking tutorials',
    dominantStyle: 'Warm lighting, close-up food shots, before/after cooking, bright colors',
    contrastOpportunity: 'Unusual angles or unexpected food combinations. Overhead vs eye-level can shift attention.',
    winningFormats: [
      { format: 'Hero Dish Shot', desc: 'Perfectly styled finished dish, close-up, warm lighting', example: 'Golden crispy chicken filling the frame' },
      { format: 'Process Reveal', desc: 'Mid-action cooking moment that creates anticipation', example: 'Cheese pull, sauce pour, flame action shot' },
      { format: 'Budget Comparison', desc: '$1 vs $100 vs $1000 meal progression', example: 'Three plates side by side, escalating quality' },
      { format: 'Reaction Shot', desc: 'First bite reaction or chef judging a dish', example: 'Eyes wide at first taste, Gordon Ramsay energy' },
    ],
    faceStrategy: 'Food-first channels can skip faces. Personality-driven channels need the reaction shot.',
    textRules: 'Minimal text. The food IS the visual hook. If text, use it for the hook ("$2 vs $200").',
    ccnTip: 'Core: technique details. Casual: "easy" and "quick" framing. New: superlatives and budget extremes.',
    commonMistakes: [
      'Poor lighting making food look unappetizing',
      'Too many dishes in frame — hero ONE dish',
      'Text covering the food (the food is the star)',
    ],
    expertInsight: {
      quote: 'The thumbnail is a promise. The intro is the payoff. Deliver immediately.',
      source: 'All Sources — Match Thumbnail to First 30 Seconds',
    },
  },
  {
    id: 'fitness',
    icon: '💪',
    name: 'Fitness & Health',
    color: '#14B8A6',
    description: 'Workouts, transformations, nutrition, health advice',
    dominantStyle: 'Before/after bodies, gym settings, bold text, high contrast',
    contrastOpportunity: 'Approachable over intimidating. Most fitness thumbnails scream "hardcore" — friendly/relatable wins broader appeal.',
    winningFormats: [
      { format: 'Transformation Split', desc: 'Before/after side by side, dramatic change visible', example: 'Day 1 vs Day 90, clear visual progress' },
      { format: 'Movement Demo', desc: 'Single exercise shown with clear form', example: 'One clean exercise pose with "STOP doing this" text' },
      { format: 'Expert Authority', desc: 'Doctor/trainer with credentials visible', example: 'Doctor in coat + "The truth about..." framing' },
      { format: 'Food + Fitness', desc: 'Meal prep or specific food with fitness context', example: 'Protein meal with "I ate this for 30 days" text' },
    ],
    faceStrategy: 'Body results and face both matter. Trust is critical — health is high-stakes like finance.',
    textRules: 'Timeframes and numbers. "30 days", "10 minutes", "5 exercises". Specificity builds trust.',
    ccnTip: 'Core: routine details. Casual: "easy/quick" framing. New: transformations and time-based promises.',
    commonMistakes: [
      'Before/afters that look fake or overly edited (destroys trust)',
      'Too many exercises shown at once',
      'Intimidating imagery that scares off beginners (80% of your potential audience)',
    ],
    expertInsight: {
      quote: 'Aim to interest 80%+ of your audience with 80% of your uploads.',
      source: 'Paddy Galloway — The 80% Rule',
    },
  },
]

const universalPrinciple = {
  background: 'rgba(234,179,8,0.06)',
  border: `1px solid rgba(234,179,8,0.15)`,
  borderRadius: 2,
  padding: '20px',
  marginBottom: 16,
}

const NichePatterns = () => {
  const [activeNiche, setActiveNiche] = useState('tech')
  const [expandedFormat, setExpandedFormat] = useState(null)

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
            onClick={() => { setActiveNiche(n.id); setExpandedFormat(null) }}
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

      {niche && (
        <div>
          {/* Niche header */}
          <div style={{ ...card, borderLeft: `3px solid ${niche.color}` }}>
            <h3 style={{ color: '#EAEAF0', fontSize: 18, fontWeight: 700, margin: '0 0 8px 0' }}>
              {niche.icon} {niche.name}
            </h3>
            <p style={{ color: '#A0A0AA', fontSize: 14, margin: '0 0 16px 0' }}>{niche.description}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <div style={{ color: '#5A5A64', fontSize: 12, fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                  Dominant Style
                </div>
                <div style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.6 }}>{niche.dominantStyle}</div>
              </div>
              <div>
                <div style={{ color: accent, fontSize: 12, fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                  ⚡ Contrast Opportunity
                </div>
                <div style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.6 }}>{niche.contrastOpportunity}</div>
              </div>
            </div>
          </div>

          {/* Winning formats */}
          <div style={card}>
            <h3 style={{ ...sectionTitle, fontSize: 17 }}>🏆 Winning Formats</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              {niche.winningFormats.map((f, i) => (
                <div
                  key={i}
                  onClick={() => setExpandedFormat(expandedFormat === i ? null : i)}
                  style={{
                    background: expandedFormat === i ? 'rgba(234,179,8,0.06)' : '#141416',
                    border: expandedFormat === i ? `1px solid ${accent}33` : '1px solid #2A2A30',
                    borderRadius: 2,
                    padding: '14px 18px',
                    cursor: 'pointer',
                    transition: 'all 150ms ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 600 }}>{f.format}</div>
                    <div style={{ color: '#5A5A64', fontSize: 18 }}>{expandedFormat === i ? '−' : '+'}</div>
                  </div>
                  <div style={{ color: '#A0A0AA', fontSize: 13, marginTop: 4 }}>{f.desc}</div>
                  {expandedFormat === i && (
                    <div style={{ marginTop: 12, padding: '10px 14px', background: '#1B1B1F', borderRadius: 2, border: '1px solid #2A2A30' }}>
                      <div style={{ color: '#5A5A64', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Example</div>
                      <div style={{ color: accent, fontSize: 14 }}>{f.example}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Strategy cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div style={card}>
              <h4 style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>👤 Face Strategy</h4>
              <p style={{ color: '#A0A0AA', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{niche.faceStrategy}</p>
            </div>
            <div style={card}>
              <h4 style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>🔤 Text Rules</h4>
              <p style={{ color: '#A0A0AA', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{niche.textRules}</p>
            </div>
          </div>

          {/* CCN Fit */}
          <div style={{ ...card, borderLeft: `3px solid #A855F7` }}>
            <h4 style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>
              🎯 CCN Fit — How to Reach All 3 Audience Types
            </h4>
            <p style={{ color: '#A0A0AA', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{niche.ccnTip}</p>
            <div style={{ ...sourceTag, marginTop: 8 }}>Framework: Paddy Galloway</div>
          </div>

          {/* Common mistakes */}
          <div style={card}>
            <h4 style={{ color: '#EF4444', fontSize: 15, fontWeight: 700, margin: '0 0 12px 0' }}>⚠️ Common Mistakes in {niche.name}</h4>
            {niche.commonMistakes.map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
                <span style={{ color: '#EF4444', fontSize: 14, flexShrink: 0 }}>✗</span>
                <span style={{ color: '#A0A0AA', fontSize: 14, lineHeight: 1.5 }}>{m}</span>
              </div>
            ))}
          </div>

          {/* Expert insight */}
          <div style={quoteBox}>
            "{niche.expertInsight.quote}"
            <div style={sourceTag}>— {niche.expertInsight.source}</div>
          </div>
        </div>
      )}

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
