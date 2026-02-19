import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import { currentTrends, timelessPrinciples, trendTraps, futureProofing } from './thumbnailTrendsData'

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
