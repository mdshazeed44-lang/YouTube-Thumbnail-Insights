import React, { useState } from 'react'
import { accent } from './nichePatternsData'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const sectionTitle = {
  fontSize: 17,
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

const NicheDetail = ({ niche }) => {
  const [expandedFormat, setExpandedFormat] = useState(null)

  return (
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
        <h3 style={sectionTitle}>🏆 Winning Formats</h3>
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
      <div style={{ ...card, borderLeft: '3px solid #A855F7' }}>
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
  )
}

export default NicheDetail
