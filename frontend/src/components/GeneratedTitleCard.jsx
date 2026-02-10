import React, { useState } from 'react'

const getScoreColor = (score) => {
  if (score >= 70) return 'var(--success)'
  if (score >= 50) return 'var(--warning)'
  return 'var(--danger)'
}

const GeneratedTitleCard = ({ item, onUseInScorer, onCopy }) => {
  const [hovering, setHovering] = useState(false)

  return (
    <div
      style={{
        padding: 'var(--padding-card)',
        background: hovering ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-card)',
        transition: 'all 150ms ease',
        transform: hovering ? 'translateY(-1px)' : 'translateY(0)',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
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
            fontSize: '16px',
            fontWeight: 700,
            marginBottom: 8,
            color: 'var(--text-primary)',
            lineHeight: 1.4,
          }}>
            {item.title}
          </h3>
          {item.reasoning && (
            <p style={{ 
              fontSize: '13px', 
              color: 'var(--text-secondary)',
              marginBottom: 8,
              lineHeight: 1.5,
            }}>
              {item.reasoning}
            </p>
          )}
          {item.pattern && (
            <span style={{
              display: 'inline-block',
              padding: '4px 10px',
              background: 'var(--accent-subtle)',
              color: 'var(--accent)',
              borderRadius: 'var(--radius-pill)',
              fontSize: '12px',
              fontWeight: 600,
              border: '1px solid var(--accent)',
            }}>
              {item.pattern}
            </span>
          )}
        </div>
        <div style={{
          fontSize: '24px',
          fontWeight: 700,
          fontFamily: 'var(--font-mono)',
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
            background: 'var(--accent)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-badge)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: 'var(--font-primary)',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => e.target.style.background = 'var(--accent-hover)'}
          onMouseLeave={(e) => e.target.style.background = 'var(--accent)'}
        >
          📊 Use in Scorer
        </button>
        <button
          onClick={() => onCopy(item.title)}
          style={{
            padding: '8px 16px',
            background: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-badge)',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: 'var(--font-primary)',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'var(--bg-card-hover)'
            e.target.style.borderColor = 'var(--border-active)'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'var(--bg-elevated)'
            e.target.style.borderColor = 'var(--border-default)'
          }}
        >
          📋 Copy
        </button>
      </div>
    </div>
  )
}

export default GeneratedTitleCard
