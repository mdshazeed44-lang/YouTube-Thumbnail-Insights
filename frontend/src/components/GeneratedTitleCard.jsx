import React from 'react'

const getScoreColor = (score) => {
  if (score >= 70) return '#10b981'
  if (score >= 50) return '#f59e0b'
  return '#ef4444'
}

const GeneratedTitleCard = ({ item, onUseInScorer, onCopy }) => {
  return (
    <div
      style={{
        padding: 16,
        background: '#0f0f1a',
        border: '1px solid #2d2d3f',
        borderRadius: 8,
      }}
    >
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'start',
        gap: 16,
        marginBottom: 12 
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ 
            fontSize: '1.1rem', 
            marginBottom: 8,
            color: '#fff'
          }}>
            {item.title}
          </h3>
          {item.reasoning && (
            <p style={{ 
              fontSize: '0.9rem', 
              color: '#6b7280',
              marginBottom: 8 
            }}>
              {item.reasoning}
            </p>
          )}
          {item.pattern && (
            <span style={{
              display: 'inline-block',
              padding: '4px 8px',
              background: '#7c3aed30',
              color: '#a855f7',
              borderRadius: 4,
              fontSize: '0.85rem',
            }}>
              {item.pattern}
            </span>
          )}
        </div>
        <div style={{
          fontSize: '1.3rem',
          fontWeight: 'bold',
          color: getScoreColor(item.score),
          minWidth: 50,
          textAlign: 'center',
        }}>
          {item.score}
        </div>
      </div>
      <div style={{ 
        display: 'flex', 
        gap: 8,
        flexWrap: 'wrap' 
      }}>
        <button
          onClick={() => onUseInScorer(item.title)}
          style={{
            padding: '8px 16px',
            background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: '0.9rem',
          }}
        >
          📊 Use in Scorer
        </button>
        <button
          onClick={() => onCopy(item.title)}
          style={{
            padding: '8px 16px',
            background: '#2d2d3f',
            color: '#9ca3af',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: '0.9rem',
          }}
        >
          📋 Copy
        </button>
      </div>
    </div>
  )
}

export default GeneratedTitleCard
