import React from 'react'
import { STYLES, EMOTION_OPTIONS } from './briefGeneratorData'

const BriefOutput = ({ brief }) => {
  if (!brief) return null

  return (
    <div>
      {/* Summary header */}
      <div style={{ ...STYLES.card, borderLeft: '3px solid #22c55e' }}>
        <h3 style={{ ...STYLES.sectionTitle, marginBottom: 8 }}>📋 Thumbnail Brief</h3>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#8a8a96' }}>
          <span><strong>Topic:</strong> {brief.topic}</span>
          <span><strong>Niche:</strong> {brief.niche}</span>
          <span><strong>Emotion:</strong> {brief.emotion.emoji} {brief.emotion.label}</span>
        </div>
        {brief.hook !== '(not specified)' && (
          <p style={{ fontSize: 13, color: '#8a8a96', margin: '8px 0 0' }}>
            <strong>Hook:</strong> {brief.hook}
          </p>
        )}
        {brief.title !== '(not specified)' && (
          <p style={{ fontSize: 13, color: '#8a8a96', margin: '4px 0 0' }}>
            <strong>Title:</strong> {brief.title}
          </p>
        )}
      </div>

      {/* Concepts */}
      <h3 style={{ ...STYLES.sectionTitle, marginBottom: 16 }}>
        🎨 5 Thumbnail Concepts
      </h3>
      <p style={{ fontSize: 13, color: '#5A5A64', margin: '-8px 0 16px' }}>
        Based on Paddy Galloway's brief format: "10 one-page idea briefs — thumbnail sketch + title + why it works"
      </p>

      {brief.concepts.map((concept, i) => (
        <div key={i} style={{ ...STYLES.card, borderLeft: `3px solid ${EMOTION_OPTIONS[i % EMOTION_OPTIONS.length].color}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <span style={{
                ...STYLES.tag,
                background: 'rgba(181,138,246,0.15)',
                color: '#B58AF6',
              }}>
                Concept {i + 1}
              </span>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#e0e0e0', margin: '8px 0 4px', fontFamily: 'var(--font-primary)' }}>
                {concept.name}
              </h4>
            </div>
          </div>

          <p style={{ fontSize: 14, color: '#c0c0c8', lineHeight: 1.6, margin: '0 0 14px' }}>
            {concept.description}
          </p>

          <div style={{ marginBottom: 12 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#B58AF6' }}>3 ELEMENTS:</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {concept.elements.map((el, j) => (
                <span key={j} style={{
                  ...STYLES.tag,
                  background: 'rgba(255,255,255,0.06)',
                  color: '#c0c0c8',
                  border: '1px solid var(--border-subtle)',
                }}>
                  {j + 1}. {el}
                </span>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#eab308' }}>💬 TEXT ADVICE:</span>
            <p style={{ fontSize: 13, color: '#8a8a96', margin: '4px 0 0' }}>{concept.textAdvice}</p>
          </div>

          <div style={{
            fontSize: 12,
            color: '#5A5A64',
            fontStyle: 'italic',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 8,
          }}>
            📚 {concept.source}
          </div>
        </div>
      ))}

      {/* Color Suggestions */}
      <div style={STYLES.card}>
        <h3 style={STYLES.sectionTitle}>🎨 Suggested Color Palettes</h3>
        <p style={{ fontSize: 13, color: '#5A5A64', margin: '-4px 0 12px' }}>
          Based on target emotion: {brief.emotion.emoji} {brief.emotion.label}
        </p>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {brief.colorSuggestions.map((combo, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              padding: 16,
              flex: '1 1 200px',
            }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                {combo.colors.map((c, j) => (
                  <div key={j} style={{
                    width: 36, height: 36, borderRadius: 8,
                    background: c, border: '1px solid rgba(255,255,255,0.1)',
                  }} />
                ))}
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#e0e0e0' }}>{combo.name}</div>
              <div style={{ fontSize: 12, color: '#5A5A64' }}>{combo.vibe}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Validation Checklist */}
      <div style={STYLES.card}>
        <h3 style={STYLES.sectionTitle}>✅ Validation Checklist</h3>
        <p style={{ fontSize: 13, color: '#5A5A64', margin: '-4px 0 12px' }}>
          Run each concept through this before executing — from MrBeast's team and Paddy Galloway's process
        </p>
        {brief.checklist.map((item, i) => (
          <label key={i} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
            borderBottom: i < brief.checklist.length - 1 ? '1px solid var(--border-subtle)' : 'none',
            cursor: 'pointer',
          }}>
            <input type="checkbox" style={{ accentColor: '#B58AF6', width: 16, height: 16 }} />
            <span style={{ fontSize: 14, color: '#c0c0c8' }}>{item}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

export default BriefOutput
