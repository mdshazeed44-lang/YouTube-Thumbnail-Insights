import React, { useState, useEffect } from 'react'

const STORAGE_KEY = 'thumbnail-checklist-state'

const items = [
  { id: 1, text: 'Is there ONE clear focal point?', source: 'vidIQ', icon: '🎯' },
  { id: 2, text: 'Can you read the text on a phone screen?', source: 'vidIQ — 50%+ mobile', icon: '📱' },
  { id: 3, text: 'Does the face show genuine emotion?', source: 'ThumbnailTest, Derral Eves', icon: '😮' },
  { id: 4, text: 'Does the thumbnail complement (not repeat) the title?', source: 'vidIQ butter-on-toast', icon: '🧈' },
  { id: 5, text: 'Is the contrast high enough?', source: 'Multiple experts', icon: '🌗' },
  { id: 6, text: 'Would a stranger understand the video topic?', source: 'Paddy Galloway', icon: '🤷' },
  { id: 7, text: 'Does it stand out from YouTube\'s red/black/white?', source: 'ThumbnailTest', icon: '🎨' },
  { id: 8, text: 'Is it consistent with your channel\'s visual brand?', source: 'Ed Lawrence, vidIQ', icon: '🏷️' },
  { id: 9, text: 'Have you tested at thumbnail size (not full resolution)?', source: 'vidIQ mobile-first', icon: '🔍' },
  { id: 10, text: 'Does it create curiosity or raise a question?', source: 'ThumbnailTest', icon: '❓' },
]

const ChecklistTab = () => {
  const [checked, setChecked] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch { return {} }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checked))
  }, [checked])

  const toggle = (id) => {
    setChecked(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const reset = () => setChecked({})

  const completed = items.filter(i => checked[i.id]).length
  const pct = Math.round((completed / items.length) * 100)

  return (
    <div>
      {/* Score card */}
      <div style={{
        background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
        padding: 24, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 6px 0' }}>
            Pre-Publish Checklist
          </h3>
          <p style={{ color: '#5A5A64', fontSize: 13, margin: 0 }}>
            Check each item before publishing. Progress saves automatically.
          </p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            border: `3px solid ${pct === 100 ? '#22c55e' : '#eab308'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 700, color: pct === 100 ? '#22c55e' : '#eab308',
          }}>
            {pct}%
          </div>
          <p style={{ color: '#5A5A64', fontSize: 11, margin: '6px 0 0 0' }}>{completed}/{items.length}</p>
        </div>
      </div>

      {/* Checklist items */}
      {items.map(item => (
        <div
          key={item.id}
          onClick={() => toggle(item.id)}
          style={{
            background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
            padding: '16px 20px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 16,
            cursor: 'pointer', transition: 'all 150ms ease',
            opacity: checked[item.id] ? 0.6 : 1,
          }}
        >
          <div style={{
            width: 24, height: 24, borderRadius: 2, flexShrink: 0,
            border: checked[item.id] ? '2px solid #22c55e' : '2px solid #3A3A40',
            background: checked[item.id] ? '#22c55e' : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#000', fontSize: 14, fontWeight: 700,
          }}>
            {checked[item.id] && '✓'}
          </div>
          <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
          <div style={{ flex: 1 }}>
            <p style={{
              color: '#EAEAF0', fontSize: 14, margin: 0, fontWeight: 500,
              textDecoration: checked[item.id] ? 'line-through' : 'none',
            }}>
              {item.text}
            </p>
            <p style={{ color: '#5A5A64', fontSize: 11, margin: '4px 0 0 0', fontStyle: 'italic' }}>
              {item.source}
            </p>
          </div>
        </div>
      ))}

      {/* Reset button */}
      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <button
          onClick={reset}
          style={{
            background: 'transparent', border: '1px solid #2A2A30', borderRadius: 2,
            color: '#5A5A64', fontSize: 12, padding: '8px 16px', cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
          }}
        >
          Reset Checklist
        </button>
      </div>
    </div>
  )
}

export default ChecklistTab
