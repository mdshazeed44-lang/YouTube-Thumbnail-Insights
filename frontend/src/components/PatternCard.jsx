import React, { useState } from 'react'

const PatternCard = ({ pattern, channelName, onSave, isSaved }) => {
  const [showExamples, setShowExamples] = useState(false)

  const getPatternIcon = (type) => {
    const icons = {
      'format': '📝',
      'structure': '🏗️',
      'length': '📏',
      'opening': '🔤',
    }
    return icons[type] || '✨'
  }

  return (
    <div style={{
      background: '#2a2a3e',
      borderRadius: 8,
      padding: 12,
      borderLeft: '3px solid #10b981',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: '20px' }}>{getPatternIcon(pattern.type)}</span>
            <span style={{ color: '#e5e7eb', fontWeight: 700, fontSize: '15px' }}>
              {pattern.name}
            </span>
            <span style={{
              background: '#10b981',
              color: '#1a1a2e',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 700,
            }}>
              {pattern.count}x
            </span>
          </div>
          <div style={{ color: '#9ca3af', fontSize: '13px' }}>
            This pattern worked <strong>{pattern.count} times</strong> for {channelName}
            {' • '}Avg multiplier: <strong>{pattern.avgMultiplier.toFixed(1)}x</strong>
          </div>
        </div>
        
        <button
          onClick={onSave}
          disabled={isSaved}
          style={{
            background: isSaved ? '#059669' : '#10b981',
            color: '#1a1a2e',
            border: 'none',
            padding: '6px 12px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: isSaved ? 'default' : 'pointer',
            opacity: isSaved ? 0.7 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {isSaved ? '✓ Saved' : '💾 Save'}
        </button>
      </div>

      <button
        onClick={() => setShowExamples(!showExamples)}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#10b981',
          fontSize: '12px',
          cursor: 'pointer',
          padding: '4px 0',
          fontWeight: 600,
        }}
      >
        {showExamples ? '▼ Hide examples' : '▶ Show examples'}
      </button>

      {showExamples && (
        <div style={{ 
          marginTop: 8, 
          paddingTop: 8, 
          borderTop: '1px solid #3a3a4e',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}>
          {pattern.titles.slice(0, 3).map((title, idx) => (
            <div key={idx} style={{ 
              color: '#d1d5db', 
              fontSize: '13px',
              paddingLeft: 8,
            }}>
              • {title}
            </div>
          ))}
          {pattern.titles.length > 3 && (
            <div style={{ color: '#6b7280', fontSize: '12px', paddingLeft: 8 }}>
              +{pattern.titles.length - 3} more
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default PatternCard
