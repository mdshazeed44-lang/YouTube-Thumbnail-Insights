import React, { useState } from 'react'

const ThresholdControl = ({ threshold, onThresholdChange }) => {
  const [showTooltip, setShowTooltip] = useState(false)

  const getThresholdLabel = () => {
    if (threshold <= 2) return '(more results, includes moderate performers)'
    if (threshold <= 4) return '(balanced)'
    return '(only extreme outliers)'
  }

  return (
    <div className="card" style={{ 
      marginBottom: 24, 
      display: 'flex', 
      alignItems: 'center', 
      gap: 16, 
      flexWrap: 'wrap',
      position: 'relative',
    }}>
      <span style={{ color: '#9ca3af', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
        Outlier threshold:
        <span
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            background: '#2a2a3e',
            color: '#9ca3af',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'help',
            position: 'relative',
          }}
        >
          ?
          {showTooltip && (
            <div style={{
              position: 'absolute',
              bottom: '28px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#2a2a3e',
              border: '1px solid #3a3a4e',
              borderRadius: '8px',
              padding: '10px 14px',
              width: '280px',
              color: '#e5e7eb',
              fontSize: '13px',
              lineHeight: '1.5',
              boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              zIndex: 100,
              pointerEvents: 'none',
            }}>
              A <strong>{threshold}x threshold</strong> means we flag videos getting{' '}
              <strong>{threshold} times more views</strong> than the channel's typical video.
              Lower = more results, higher = only extreme outliers.
            </div>
          )}
        </span>
      </span>
      <input 
        type="range" 
        min="1.5" 
        max="10" 
        step="0.5" 
        value={threshold}
        onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
        style={{ accentColor: '#a855f7', flex: 1, minWidth: 120 }} 
      />
      <span style={{ color: '#a855f7', fontWeight: 700, fontSize: '1.1rem', minWidth: 50 }}>
        {threshold}x
      </span>
      <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>
        {getThresholdLabel()}
      </span>
    </div>
  )
}

export default ThresholdControl
