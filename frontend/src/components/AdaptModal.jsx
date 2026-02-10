import React, { useState, useMemo, useEffect } from 'react'
import { parseTitle, generateSuggestions } from '../utils/titleAdapter'
import { saveToSwipeFile } from '../utils/swipeFile'

const AdaptModal = ({ title, channelName, multiplier, niche, onClose }) => {
  const parsed = useMemo(() => parseTitle(title), [title])
  const [slotValues, setSlotValues] = useState({})
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  // Auto-generate suggestions
  const suggestions = useMemo(
    () => generateSuggestions(parsed, niche),
    [parsed, niche]
  )

  const updateSlot = (key, value) => {
    setSlotValues(prev => ({ ...prev, [key]: value }))
  }

  const preview = parsed.buildPreview(slotValues)
  const hasCustomInput = Object.values(slotValues).some(v => v.trim())

  const handleCopy = () => {
    navigator.clipboard.writeText(preview)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleSave = () => {
    saveToSwipeFile({
      title: `${title} → ${preview}`,
      channelName: channelName || '',
      multiplier: multiplier || 0,
      patternType: 'Adapted Title',
      patternIcon: '🔄',
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const applySuggestion = (suggestedTitle) => {
    // Re-parse the suggestion against our slots
    // Simpler: just set the FULL_TITLE or match keyword into topic slot
    if (!parsed.matched) {
      setSlotValues({ FULL_TITLE: suggestedTitle })
    } else {
      // Find which slot had the keyword and fill it
      const suggestion = suggestions.find(s => s.title === suggestedTitle)
      if (suggestion) {
        const topicSlot = parsed.slots.find(s =>
          s.key === 'SPECIFIC_THING' || s.key === 'TOPIC' || s.key === 'THING_A'
        )
        if (topicSlot) {
          setSlotValues(prev => ({ ...prev, [topicSlot.key]: suggestion.keyword }))
        }
      }
    }
  }

  // Close on escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        zIndex: 1000, backdropFilter: 'blur(3px)',
      }} />

      {/* Modal */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '560px', maxWidth: '92vw', maxHeight: '90vh',
        background: 'var(--bg-card)', border: '1px solid var(--border-default)',
        borderRadius: '16px', zIndex: 1001,
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--border-default)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexShrink: 0,
        }}>
          <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 700, margin: 0 }}>
            🔄 Adapt This Title
          </h2>
          <button onClick={onClose} style={{
            background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: 'none',
            width: '32px', height: '32px', borderRadius: '8px',
            fontSize: '16px', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {/* Original */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Original Title
            </div>
            <div style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: '8px', padding: '12px 14px',
              color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600, lineHeight: 1.4,
            }}>
              "{title}"
              {channelName && (
                <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 400, marginLeft: '8px' }}>
                  — {channelName}
                </span>
              )}
            </div>
          </div>

          {/* Detected structure */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Detected Structure
            </div>
            <div style={{
              background: 'var(--bg-card)', border: '1px solid #a855f740',
              borderRadius: '8px', padding: '12px 14px',
              color: 'var(--accent)', fontSize: '14px', fontFamily: 'monospace',
              lineHeight: 1.5,
            }}>
              {parsed.structure}
            </div>
          </div>

          {/* Slot inputs */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Fill In Your Version
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {parsed.slots.map(slot => (
                <div key={slot.key}>
                  <label style={{
                    color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600,
                    display: 'block', marginBottom: '4px',
                  }}>
                    [{slot.label}]
                  </label>
                  <input
                    type="text"
                    value={slotValues[slot.key] || ''}
                    onChange={(e) => updateSlot(slot.key, e.target.value)}
                    placeholder={slot.original}
                    style={{
                      width: '100%', padding: '10px 12px',
                      background: 'var(--bg-card)', border: '1px solid #3a3a4e',
                      borderRadius: '8px', color: 'var(--text-primary)',
                      fontSize: '14px', outline: 'none',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                    onBlur={(e) => e.target.style.borderColor = '#3a3a4e'}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Live preview */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Live Preview
            </div>
            <div style={{
              background: hasCustomInput
                ? 'linear-gradient(135deg, #1a1a2e 0%, #1e1040 100%)'
                : 'var(--bg-card)',
              border: hasCustomInput ? '1px solid #a855f7' : '1px solid var(--border-default)',
              borderRadius: '8px', padding: '14px 16px',
              color: 'var(--text-primary)', fontSize: '16px', fontWeight: 700,
              lineHeight: 1.4, transition: 'all 0.2s',
            }}>
              {preview}
            </div>
          </div>

          {/* Auto-suggestions */}
          {suggestions.length > 0 && (
            <div style={{ marginBottom: '8px' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                💡 Suggestions for {niche || 'your niche'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => applySuggestion(s.title)}
                    style={{
                      background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                      borderRadius: '8px', padding: '10px 14px',
                      color: '#d1d5db', fontSize: '14px',
                      textAlign: 'left', cursor: 'pointer',
                      transition: 'border-color 0.15s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--bg-elevated)'}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!niche && (
            <div style={{
              color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic',
              marginBottom: '8px',
            }}>
              💡 Set "My Niche" at the top of the tab to get personalized suggestions
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid var(--border-default)',
          display: 'flex', gap: '10px', justifyContent: 'flex-end',
          flexShrink: 0,
        }}>
          <button
            onClick={handleSave}
            style={{
              background: saved ? 'var(--success)' : 'var(--bg-elevated)',
              color: 'var(--text-primary)', border: 'none',
              padding: '10px 18px', borderRadius: '8px',
              fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            {saved ? '✅ Saved!' : '💾 Save to Swipe File'}
          </button>
          <button
            onClick={handleCopy}
            style={{
              background: copied
                ? 'var(--success)'
                : 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
              color: 'var(--text-primary)', border: 'none',
              padding: '10px 18px', borderRadius: '8px',
              fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            {copied ? '✓ Copied!' : '📋 Copy Title'}
          </button>
        </div>
      </div>
    </>
  )
}

export default AdaptModal
