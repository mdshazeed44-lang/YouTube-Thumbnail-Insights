import React, { useState, useEffect } from 'react'

const PresetPacks = ({ onSelectPreset, disabled }) => {
  const [presets, setPresets] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch('/api/scanner/presets')
      .then(r => r.json())
      .then(data => {
        setPresets(data.presets || {})
        setLoading(false)
      })
      .catch(() => {
        setPresets(null)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', 
        gap: 12 
      }}>
        {[...Array(6)].map((_, i) => (
          <div key={i} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-card)',
            padding: 16,
            height: 120,
            animation: 'pulse 1.5s ease-in-out infinite',
          }}>
            <div style={{ 
              width: 40, 
              height: 40, 
              background: 'var(--bg-elevated)', 
              borderRadius: 2, 
              marginBottom: 8 
            }} />
            <div style={{ 
              width: '70%', 
              height: 16, 
              background: 'var(--bg-elevated)', 
              borderRadius: 2, 
              marginBottom: 6 
            }} />
            <div style={{ 
              width: '50%', 
              height: 12, 
              background: 'var(--bg-elevated)', 
              borderRadius: 2 
            }} />
          </div>
        ))}
      </div>
    )
  }

  if (!presets || Object.keys(presets).length === 0) {
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-card)',
        padding: 24,
        textAlign: 'center',
        color: 'var(--text-secondary)',
      }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📦</div>
        <div style={{ fontSize: 14 }}>No preset packs available yet.</div>
        <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-muted)' }}>
          Add channels via Custom Scan to populate presets.
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 12,
      }}>
        {Object.entries(presets).map(([key, preset]) => (
          <button
            key={key}
            onClick={() => !disabled && onSelectPreset(key, preset)}
            disabled={disabled}
            style={{
              background: disabled ? 'var(--bg-card)' : 'linear-gradient(135deg, #1B1B1F 0%, #1B1B1F 100%)',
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
                e.currentTarget.style.borderColor = '#eab308'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(234, 179, 8, 0.2)'
              }
            }}
            onMouseLeave={(e) => {
              if (!disabled) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.borderColor = '#2A2A30'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          >
            <div style={{
              fontSize: 28,
              marginBottom: 8,
            }}>
              {preset.emoji}
            </div>
            <div style={{
              color: 'var(--text-primary)',
              fontSize: 15,
              fontWeight: 700,
              marginBottom: 6,
            }}>
              {preset.label}
            </div>
            <div style={{
              color: 'var(--text-secondary)',
              fontSize: 12,
              marginBottom: 8,
            }}>
              {preset.channelCount} channel{preset.channelCount !== 1 ? 's' : ''}
            </div>
            {preset.totalOutliers > 0 && (
              <div style={{
                color: '#eab308',
                fontSize: 11,
                fontWeight: 600,
                marginBottom: 6,
              }}>
                {preset.totalOutliers} outlier{preset.totalOutliers !== 1 ? 's' : ''} found
              </div>
            )}
            {preset.exampleChannels && preset.exampleChannels.length > 0 && (
              <div style={{
                color: 'var(--text-muted)',
                fontSize: 10,
                marginTop: 6,
                lineHeight: 1.3,
              }}>
                {preset.exampleChannels.slice(0, 2).join(', ')}
                {preset.exampleChannels.length > 2 && ` +${preset.exampleChannels.length - 2}`}
              </div>
            )}
          </button>
        ))}
      </div>
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
    </div>
  )
}

export default PresetPacks
