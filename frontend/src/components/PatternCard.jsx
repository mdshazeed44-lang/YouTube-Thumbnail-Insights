import React, { useState } from 'react'

const PatternCard = ({ pattern, channelName, onSave, isSaved, niches = [] }) => {
  const [showExamples, setShowExamples] = useState(false)

  const isCrossNiche = niches && niches.length >= 5

  // Convert pattern name to template format with placeholders
  const formatTemplate = (name) => {
    // Replace words that look like placeholders with accent-colored versions
    return name.split(/(\[.*?\])/g).map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        return <span key={i} style={{ color: 'var(--accent)' }}>{part}</span>
      }
      return <span key={i}>{part}</span>
    })
  }

  return (
    <div style={{
      background: isCrossNiche 
        ? 'linear-gradient(135deg, rgba(245,158,11,0.1) 0%, var(--bg-card) 100%)'
        : 'var(--bg-card)',
      borderRadius: 'var(--radius-card)',
      padding: 'var(--padding-card)',
      border: isCrossNiche
        ? '1px solid var(--mega-outlier)'
        : '1px solid var(--border-default)',
      boxShadow: isCrossNiche 
        ? '0 0 20px rgba(245,158,11,0.15)' 
        : 'none',
      transition: 'all 150ms ease',
      cursor: 'pointer',
    }}
      onClick={() => setShowExamples(!showExamples)}
    >
      {/* Cross-niche badge */}
      {isCrossNiche && (
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'var(--mega-outlier)',
          color: 'var(--text-primary)',
          padding: '4px 12px',
          borderRadius: 'var(--radius-pill)',
          fontSize: '12px',
          fontWeight: 700,
          marginBottom: 12,
        }}>
          ✨ Cross-Niche Winner
        </div>
      )}

      {/* Template as hero text */}
      <div style={{ 
        color: 'var(--text-primary)',
        fontWeight: 700,
        fontSize: '20px',
        lineHeight: '1.3',
        marginBottom: 12,
        fontFamily: 'var(--font-primary)',
      }}>
        {formatTemplate(pattern.name)}
      </div>

      {/* Stats row with dividers */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        marginBottom: 12,
        color: 'var(--text-secondary)',
        fontSize: '13px',
        fontFamily: 'var(--font-mono)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: 'var(--text-muted)' }}>Used</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
            {pattern.count}×
          </span>
        </div>
        
        <div style={{ 
          width: 1, 
          height: 12, 
          background: 'var(--border-default)' 
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: 'var(--text-muted)' }}>Avg</span>
          <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
            {pattern.avgMultiplier.toFixed(1)}×
          </span>
        </div>

        {pattern.maxMultiplier && (
          <>
            <div style={{ 
              width: 1, 
              height: 12, 
              background: 'var(--border-default)' 
            }} />
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: 'var(--text-muted)' }}>Peak</span>
              <span style={{ color: 'var(--viral)', fontWeight: 700 }}>
                {pattern.maxMultiplier.toFixed(1)}×
              </span>
            </div>
          </>
        )}

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Expand arrow */}
        <div style={{
          color: 'var(--text-muted)',
          fontSize: '12px',
          transition: 'transform 150ms ease',
          transform: showExamples ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          ▼
        </div>
      </div>

      {/* Niche pills */}
      {niches && niches.length > 0 && (
        <div style={{ 
          display: 'flex', 
          gap: 6, 
          flexWrap: 'wrap',
          marginBottom: 12,
        }}>
          {niches.map((niche, idx) => (
            <div key={idx} style={{
              background: 'var(--accent-subtle)',
              color: 'var(--accent)',
              padding: '4px 10px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '12px',
              fontWeight: 600,
              border: '1px solid var(--accent)',
            }}>
              {niche}
            </div>
          ))}
        </div>
      )}

      {/* Examples (expandable) */}
      {showExamples && (
        <div style={{ 
          marginTop: 12, 
          paddingTop: 12, 
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          animation: 'fadeIn 200ms ease',
        }}>
          <div style={{
            color: 'var(--text-muted)',
            fontSize: '12px',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            Examples from {channelName}
          </div>
          {pattern.titles.slice(0, 3).map((title, idx) => (
            <div key={idx} style={{ 
              color: 'var(--text-secondary)', 
              fontSize: '13px',
              paddingLeft: 12,
              borderLeft: '2px solid var(--border-default)',
            }}>
              {title}
            </div>
          ))}
          {pattern.titles.length > 3 && (
            <div style={{ 
              color: 'var(--text-muted)', 
              fontSize: '12px', 
              paddingLeft: 12,
            }}>
              +{pattern.titles.length - 3} more examples
            </div>
          )}
        </div>
      )}

      {/* Save button */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          if (!isSaved) onSave()
        }}
        disabled={isSaved}
        style={{
          marginTop: 12,
          background: isSaved ? 'var(--success)' : 'var(--accent)',
          color: 'var(--text-primary)',
          border: 'none',
          padding: '8px 16px',
          borderRadius: 'var(--radius-badge)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: isSaved ? 'default' : 'pointer',
          opacity: isSaved ? 0.7 : 1,
          transition: 'all 150ms ease',
          fontFamily: 'var(--font-primary)',
        }}
        onMouseEnter={(e) => {
          if (!isSaved) e.target.style.background = 'var(--accent-hover)'
        }}
        onMouseLeave={(e) => {
          if (!isSaved) e.target.style.background = 'var(--accent)'
        }}
      >
        {isSaved ? '✓ Saved to Swipe File' : '💾 Save Pattern'}
      </button>
    </div>
  )
}

export default PatternCard
