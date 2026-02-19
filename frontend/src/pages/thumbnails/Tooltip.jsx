import React, { useState, useRef, useEffect } from 'react'

const overlay = {
  position: 'fixed',
  top: 0, left: 0, right: 0, bottom: 0,
  zIndex: 9998,
}

const bubble = {
  position: 'absolute',
  zIndex: 9999,
  background: '#2A2A30',
  border: '1px solid #3A3A44',
  borderRadius: 6,
  padding: '10px 14px',
  maxWidth: 280,
  fontSize: 13,
  lineHeight: 1.5,
  color: '#EAEAF0',
  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
  animation: 'tooltipFadeIn 0.15s ease-out',
}

const iconBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 18,
  height: 18,
  borderRadius: '50%',
  background: 'rgba(181,138,246,0.12)',
  color: '#B58AF6',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer',
  border: 'none',
  padding: 0,
  marginLeft: 6,
  transition: 'background 0.15s',
  flexShrink: 0,
}

/**
 * Tooltip — hover/click "?" icon showing expert context.
 * Usage: <Tooltip text="Explanation here" source="vidIQ" />
 * Or inline: <Tooltip text="..." inline />
 */
export default function Tooltip({ text, source, inline }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    if (open && ref.current) {
      const r = ref.current.getBoundingClientRect()
      const top = r.bottom + 6
      let left = r.left + r.width / 2 - 140
      if (left < 8) left = 8
      if (left + 280 > window.innerWidth - 8) left = window.innerWidth - 288
      setPos({ top, left })
    }
  }, [open])

  return (
    <>
      <button
        ref={ref}
        style={{ ...iconBtn, ...(inline ? { verticalAlign: 'middle' } : {}) }}
        onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label="More info"
      >
        ?
      </button>
      {open && (
        <>
          <div style={overlay} onClick={() => setOpen(false)} onMouseEnter={() => setOpen(false)} />
          <div style={{ ...bubble, top: pos.top, left: pos.left, position: 'fixed' }}>
            {text}
            {source && (
              <div style={{ marginTop: 6, color: '#5A5A64', fontSize: 11, fontStyle: 'italic' }}>
                — {source}
              </div>
            )}
          </div>
        </>
      )}
      <style>{`@keyframes tooltipFadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </>
  )
}

/**
 * HelpBanner — dismissible onboarding hint at the top of a tool.
 * Usage: <HelpBanner storageKey="audit-hint" text="..." />
 */
export function HelpBanner({ storageKey, text, icon = '💡' }) {
  const key = `yta-hint-${storageKey}`
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem(key) !== 'dismissed' } catch { return true }
  })

  if (!visible) return null

  const dismiss = () => {
    setVisible(false)
    try { localStorage.setItem(key, 'dismissed') } catch {}
  }

  return (
    <div style={{
      background: 'rgba(181,138,246,0.06)',
      border: '1px solid rgba(181,138,246,0.2)',
      borderRadius: 2,
      padding: '12px 16px',
      marginBottom: 16,
      display: 'flex',
      alignItems: 'flex-start',
      gap: 10,
      fontSize: 13,
      color: '#CDCDD8',
      lineHeight: 1.5,
    }}>
      <span style={{ fontSize: 16, flexShrink: 0 }}>{icon}</span>
      <span style={{ flex: 1 }}>{text}</span>
      <button onClick={dismiss} style={{
        background: 'none', border: 'none', color: '#5A5A64', cursor: 'pointer',
        fontSize: 16, padding: 0, flexShrink: 0,
      }}>×</button>
    </div>
  )
}
