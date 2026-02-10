import React, { useState, useEffect } from 'react'

const PresetPacks = ({ onSelectPreset, disabled }) => {
  const [presets, setPresets] = useState(null)

  useEffect(() => {
    fetch('/api/presets')
      .then(r => r.json())
      .then(data => setPresets(data))
      .catch(() => setPresets(null))
  }, [])

  if (!presets) return null

  return (
    <div style={{ marginTop: 24 }}>
      <div style={{
        color: 'var(--text-primary)',
        fontSize: '18px',
        fontWeight: 700,
        marginBottom: 12,
      }}>
        🎯 Preset Packs
      </div>
      <div style={{
        color: 'var(--text-secondary)',
        fontSize: '14px',
        marginBottom: 16,
      }}>
        Curated channel collections for instant outlier discovery
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: 12,
        maxHeight: '400px',
        overflowY: 'auto',
      }}>
        {Object.entries(presets).map(([key, preset]) => (
          <button
            key={key}
            onClick={() => !disabled && onSelectPreset(key, preset)}
            disabled={disabled}
            style={{
              background: disabled ? 'var(--bg-card)' : 'linear-gradient(135deg, var(--border-default) 0%, #1a1a2e 100%)',
              border: '1px solid #3a3a4e',
              borderRadius: 'var(--radius-card)',
              padding: 16,
              cursor: disabled ? 'not-allowed' : 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s',
              opacity: disabled ? 0.5 : 1,
            }}
            onMouseEnter={(e) => {
              if (!disabled) {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.borderColor = 'var(--accent)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.2)'
              }
            }}
            onMouseLeave={(e) => {
              if (!disabled) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.borderColor = '#3a3a4e'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          >
            <div style={{
              fontSize: 24,
              marginBottom: 8,
              color: 'var(--text-primary)',
            }}>
              {preset.label}
            </div>
            <div style={{
              color: 'var(--text-secondary)',
              fontSize: 13,
            }}>
              {preset.channels.length} channel{preset.channels.length > 1 ? 's' : ''}
            </div>
            <div style={{
              color: 'var(--text-muted)',
              fontSize: 11,
              marginTop: 4,
            }}>
              {preset.channels.slice(0, 2).map(c => c.title).join(', ')}
              {preset.channels.length > 2 && '...'}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default PresetPacks
