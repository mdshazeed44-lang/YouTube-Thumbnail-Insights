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

const label = {
  color: '#9A9AA8',
  fontSize: 13,
  marginBottom: 4,
}

const value = {
  color: '#EAEAF0',
  fontSize: 15,
  lineHeight: 1.6,
}

const tabs = ['Current Trends', 'Timeless Principles', 'Trend Traps', 'Future-Proofing']

const tabStyle = (active) => ({
  padding: '8px 18px',
  background: active ? 'rgba(234,179,8,0.12)' : 'transparent',
  color: active ? accent : '#9A9AA8',
  border: active ? `1px solid ${accent}` : '1px solid #2A2A30',
  borderRadius: 2,
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: active ? 600 : 400,
  transition: 'all 0.2s',
})

const currentTrends = [
  {
    name: 'Simplicity + Exaggeration',
    status: 'dominant',
    desc: 'Reduce to 3 elements max, but make each one slightly larger-than-life. On the verge of believable/unbelievable.',
    example: '"$1 vs $1,000,000 Hotel Room" — One split-screen image tells the whole story.',
    source: 'Paddy Galloway',
    why: 'Feeds are cluttered. The simplest image that still tells a story wins the split-second glance test.',
  },
  {
    name: 'Black Text on Yellow Box',
    status: 'hot',
    desc: 'High contrast text overlay using a yellow/gold box behind bold black text. Currently one of the highest-performing text treatments.',
    example: 'Works especially well for list-style or claim-based titles.',
    source: 'vidIQ 2025 Masterclass',
    why: 'Maximum contrast in both light and dark mode feeds. Instantly readable at mobile size.',
  },
  {
    name: 'Green + Purple Palette',
    status: 'emerging',
    desc: 'An emerging color combination that stands out because most thumbnails use red/blue/yellow. Novelty = attention.',
    example: 'Channels experimenting with non-standard palettes are seeing higher CTR in saturated niches.',
    source: 'vidIQ 2025 Masterclass',
    why: 'Contrast strategy — when everyone zigs with warm colors, zagging with cool/unusual combos makes you pop.',
  },
  {
    name: 'Closed Mouth Expression',
    status: 'dominant',
    desc: 'MrBeast tested open vs closed mouth across 30 videos. Closed mouth won on watch time in 30/30 cases.',
    example: 'Subtle tension or concern reads better than shocked/screaming faces.',
    source: 'Chucky Appleby / MrBeast',
    why: 'Open-mouth shock is oversaturated. Closed mouth implies thought and seriousness — more trustworthy.',
  },
  {
    name: 'AI-Generated Concept Art',
    status: 'emerging',
    desc: 'Using AI to rapidly generate thumbnail concept variations. MrBeast generates 100+ house concepts for a single video.',
    example: '"$1M House" video — AI creates dozens of unique house designs to test which visual is most clickable.',
    source: 'Chucky Appleby / MrBeast',
    why: 'Speed. Instead of 5 concepts, you can explore 50+ and pick the best. Pre-production weapon.',
  },
  {
    name: 'Contrast Strategy',
    status: 'hot',
    desc: 'Deliberately choosing the opposite style from your niche. If all coding thumbnails are dark blue, go bright yellow.',
    example: 'Audit your niche\'s top 20 thumbnails, identify the dominant palette, then invert it.',
    source: 'Paddy Galloway',
    why: 'Standing out in the feed is more important than following "best practices." What works shifts as niches saturate.',
  },
]

const timelessPrinciples = [
  {
    name: 'The 3 C\'s Framework',
    principle: 'Every great thumbnail has Curiosity, Context, and Contrast. Remove one and it fails.',
    detail: 'Curiosity = "I need to click." Context = "I understand what this is about." Contrast = "I can see it clearly in the feed."',
    source: 'vidIQ 2025 Masterclass',
  },
  {
    name: '3-Element Maximum Rule',
    principle: 'Never more than 3 distinct visual elements. The brain can\'t process more in a split-second glance.',
    detail: 'Typically: 1 face/person + 1 object/scene + 1 text element or visual cue. If you need 4, cut the weakest.',
    source: 'Paddy Galloway / Chucky Appleby',
  },
  {
    name: 'CCN Fit — Core, Casual, New',
    principle: 'Your thumbnail must appeal to three audience rings: Core fans who always click, Casual viewers who sometimes watch, and New viewers who\'ve never seen you.',
    detail: 'Core = they trust your face. Casual = they need the topic. New = they need pure curiosity. Great thumbnails layer all three appeals.',
    source: 'Paddy Galloway',
  },
  {
    name: 'Title ≠ Thumbnail (Complementary Packaging)',
    principle: 'Title and thumbnail should tell different parts of the same story. Never duplicate information.',
    detail: 'Thumbnail shows the WHAT visually. Title explains the WHY or HOW verbally. Together they create a complete hook that neither could alone.',
    source: 'Paddy Galloway',
  },
  {
    name: 'Feed Test Over Everything',
    principle: 'Your thumbnail will be seen at ~120px wide on mobile, among 5-10 competitors. If it doesn\'t pop at that size, nothing else matters.',
    detail: 'Zoom out to 25%. If you can\'t tell what\'s happening, simplify. Test in context, not in isolation.',
    source: 'Chucky Appleby / Todd Sherman',
  },
  {
    name: 'Watch Time > CTR',
    principle: 'YouTube optimizes for satisfaction, not clicks. A thumbnail that earns clicks but disappoints viewers will be suppressed.',
    detail: 'The thumbnail is a promise. The video must deliver. Misleading thumbnails get punished by the algorithm within hours.',
    source: 'Todd Sherman (YouTube)',
  },
]

const trendTraps = [
  {
    trap: 'Copying MrBeast\'s Style Blindly',
    risk: 'high',
    reality: 'Only 10% of trending YouTube uses "MrBeast-ified" thumbnails. 90% succeeds with completely different approaches.',
    advice: 'Study the principles behind MrBeast\'s success (simplicity, testing, pre-production), not the surface aesthetics.',
    source: 'Paddy Galloway',
  },
  {
    trap: 'Chasing the Current "Meta"',
    risk: 'high',
    reality: '"There is no meta." YouTube is too big and too diverse for one formula. What works in tech fails in cooking.',
    advice: 'Find what works for YOUR niche and audience. Test relentlessly. Your meta is unique to you.',
    source: 'Paddy Galloway',
  },
  {
    trap: 'Shock Face Oversaturation',
    risk: 'medium',
    reality: 'Open-mouth shock faces were dominant 2019-2023 but are now associated with clickbait and losing effectiveness.',
    advice: 'Use genuine emotion that matches the content. Closed-mouth tension, curiosity, concern — these outperform pure shock.',
    source: 'MrBeast / Chucky Appleby',
  },
  {
    trap: 'Logo Branding',
    risk: 'medium',
    reality: 'Logos waste precious thumbnail real estate and add nothing for new viewers. Your face IS your brand.',
    advice: 'Brand through consistent style (fonts, colors, composition), never through literal logos.',
    source: 'vidIQ / Paddy Galloway',
  },
  {
    trap: 'Text-Heavy Thumbnails',
    risk: 'medium',
    reality: 'More than 4 words in a thumbnail becomes unreadable at feed size. Most top performers use 0-2 words.',
    advice: 'If you need text, make it 1-3 words max, massive font, high contrast. Better yet: let the image do the talking.',
    source: 'vidIQ 2025 Masterclass',
  },
]

const futureProofing = [
  {
    strategy: 'Invest in Pre-Production',
    detail: 'MrBeast designs thumbnails BEFORE filming. The video is built around the thumbnail concept, not the other way around. This approach is format-proof — it works regardless of what\'s trending.',
    action: 'Thumbnail concept → test at feed size → THEN write the script → film accordingly.',
    source: 'Chucky Appleby / MrBeast',
  },
  {
    strategy: 'Build a Testing Culture',
    detail: 'The best creators test 50+ thumbnail concepts per video. Most of what you think will work, won\'t. Only data tells you the truth.',
    action: 'Generate at least 10 concepts per video. Test the top 3. Multi-round A/B test if your channel supports it.',
    source: 'Chucky Appleby / MrBeast',
  },
  {
    strategy: 'Follow the 80% Rule',
    detail: '4 out of 5 videos should use proven approaches for your audience. 1 out of 5 should experiment. This prevents staleness while maintaining reliability.',
    action: 'Track which thumbnail styles perform best for you. Use them 80% of the time. Dedicate 20% to trying new approaches.',
    source: 'Paddy Galloway',
  },
  {
    strategy: 'Niche Contrast Awareness',
    detail: 'What works now will saturate. Monitor your niche\'s dominant visual style and prepare to pivot when everyone catches up.',
    action: 'Every month, screenshot the top 20 thumbnails in your niche. When they all start looking the same — that\'s your signal to change.',
    source: 'Paddy Galloway',
  },
  {
    strategy: 'Separate Trends from Fundamentals',
    detail: 'Colors, fonts, and styles change. Curiosity, clarity, and contrast don\'t. Invest deeply in the timeless, adapt lightly to the trendy.',
    action: 'Know which of your design choices are trend-based (and will expire) vs principle-based (and will endure). Label them.',
    source: 'Multiple experts',
  },
]

const riskColor = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' }
const statusColor = { dominant: '#22c55e', hot: '#f59e0b', emerging: '#8b5cf6' }

export default function ThumbnailTrends() {
  const [tab, setTab] = useState(0)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0' }}>
          📈 Thumbnail Trends
        </h2>
        <p style={{ color: '#9A9AA8', fontSize: 14, margin: 0, lineHeight: 1.5 }}>
          What's working now, what's timeless, and how to avoid chasing fads that expire.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {tabs.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={tabStyle(tab === i)}>{t}</button>
        ))}
      </div>

      {tab === 0 && <CurrentTrendsTab />}
      {tab === 1 && <TimelessTab />}
      {tab === 2 && <TrendTrapsTab />}
      {tab === 3 && <FutureProofTab />}
    </div>
  )
}

function CurrentTrendsTab() {
  const [expanded, setExpanded] = useState(null)
  return (
    <div>
      <div style={quoteBox}>
        "Trends shift — what works now might saturate later. The key is understanding WHY something works, not just copying WHAT works."
        <div style={sourceTag}>— Paddy Galloway</div>
      </div>
      <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        {currentTrends.map((t, i) => (
          <div key={i} style={{ ...card, cursor: 'pointer' }} onClick={() => setExpanded(expanded === i ? null : i)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ ...pill, background: `${statusColor[t.status]}20`, color: statusColor[t.status] }}>
                  {t.status}
                </span>
                <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 600 }}>{t.name}</span>
              </div>
              <span style={{ color: '#5A5A64', fontSize: 18 }}>{expanded === i ? '−' : '+'}</span>
            </div>
            <p style={{ color: '#9A9AA8', fontSize: 14, margin: '8px 0 0', lineHeight: 1.5 }}>{t.desc}</p>
            {expanded === i && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #2A2A30' }}>
                <div style={{ marginBottom: 8 }}>
                  <span style={label}>Example: </span>
                  <span style={value}>{t.example}</span>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <span style={label}>Why it works: </span>
                  <span style={value}>{t.why}</span>
                </div>
                <div style={sourceTag}>Source: {t.source}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function TimelessTab() {
  return (
    <div>
      <div style={quoteBox}>
        "YouTube is too big for one formula. 5-10 years ago long storytelling worked. Today 2-minute videos work too. These principles transcend all of it."
        <div style={sourceTag}>— Paddy Galloway</div>
      </div>
      <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        {timelessPrinciples.map((p, i) => (
          <div key={i} style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ color: '#22c55e', fontSize: 18 }}>✦</span>
              <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 600 }}>{p.name}</span>
            </div>
            <p style={{ color: accent, fontSize: 15, fontWeight: 500, margin: '0 0 8px', lineHeight: 1.5 }}>
              {p.principle}
            </p>
            <p style={{ color: '#9A9AA8', fontSize: 14, margin: '0 0 8px', lineHeight: 1.5 }}>{p.detail}</p>
            <div style={sourceTag}>Source: {p.source}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TrendTrapsTab() {
  const [expanded, setExpanded] = useState(null)
  return (
    <div>
      <div style={quoteBox}>
        "Don't copy what's trending. Find what works for YOUR niche and audience."
        <div style={sourceTag}>— Paddy Galloway</div>
      </div>
      <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        {trendTraps.map((t, i) => (
          <div key={i} style={{ ...card, cursor: 'pointer' }} onClick={() => setExpanded(expanded === i ? null : i)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ ...pill, background: `${riskColor[t.risk]}20`, color: riskColor[t.risk] }}>
                  ⚠ {t.risk} risk
                </span>
                <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 600 }}>{t.trap}</span>
              </div>
              <span style={{ color: '#5A5A64', fontSize: 18 }}>{expanded === i ? '−' : '+'}</span>
            </div>
            <p style={{ color: '#9A9AA8', fontSize: 14, margin: '8px 0 0', lineHeight: 1.5 }}>{t.reality}</p>
            {expanded === i && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #2A2A30' }}>
                <div style={{ marginBottom: 8 }}>
                  <span style={label}>What to do instead: </span>
                  <span style={{ ...value, color: '#22c55e' }}>{t.advice}</span>
                </div>
                <div style={sourceTag}>Source: {t.source}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function FutureProofTab() {
  return (
    <div>
      <div style={quoteBox}>
        "Aim to interest 80%+ of your audience with 80% of your uploads. The other 20% is where you innovate."
        <div style={sourceTag}>— Paddy Galloway (The 80% Rule)</div>
      </div>
      <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        {futureProofing.map((f, i) => (
          <div key={i} style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ color: '#8b5cf6', fontSize: 18 }}>🛡</span>
              <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 600 }}>{f.strategy}</span>
            </div>
            <p style={{ color: '#9A9AA8', fontSize: 14, margin: '0 0 10px', lineHeight: 1.5 }}>{f.detail}</p>
            <div style={{ background: 'rgba(34,197,94,0.06)', borderLeft: '3px solid #22c55e', padding: '10px 14px', borderRadius: 2, marginBottom: 8 }}>
              <span style={{ color: '#22c55e', fontSize: 13, fontWeight: 600 }}>Action: </span>
              <span style={{ color: '#EAEAF0', fontSize: 14 }}>{f.action}</span>
            </div>
            <div style={sourceTag}>Source: {f.source}</div>
          </div>
        ))}
      </div>

      <RelatedTools links={[
        { tab: 'niches', label: 'Niche Patterns', icon: '🎯', reason: 'Trends within specific niches' },
        { tab: 'swipefile', label: 'Swipe File', icon: '📸', reason: 'See trending styles in action' },
        { tab: 'branding', label: 'Branding Guide', icon: '🏷️', reason: 'Balance trends with brand identity' },
      ]} />
    </div>
  )
}
