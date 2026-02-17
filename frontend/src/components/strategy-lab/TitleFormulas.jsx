import React, { useState } from 'react'
import { TITLE_FORMULAS } from './shared/constants'

const FormulaCard = ({ formula }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 12,
        padding: 20,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = formula.color
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: formula.color,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <span style={{ fontSize: 32, lineHeight: 1 }}>{formula.icon}</span>
        <div style={{ flex: 1 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 6,
            fontFamily: "'Roboto', sans-serif",
          }}>
            {formula.formula}
          </h3>
          <p style={{
            fontSize: 13,
            color: '#AAAAAA',
            lineHeight: 1.5,
            marginBottom: 8,
          }}>
            {formula.psychology}
          </p>
        </div>
        <span style={{
          fontSize: 12,
          color: '#888',
          transition: 'transform 0.2s ease',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          ▼
        </span>
      </div>

      {/* Example */}
      <div style={{
        background: '#121212',
        border: `1px solid ${formula.color}33`,
        borderRadius: 8,
        padding: 12,
        marginBottom: expanded ? 12 : 0,
      }}>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Example:</div>
        <div style={{
          fontSize: 14,
          fontWeight: 600,
          color: '#ffffff',
          marginBottom: 8,
          lineHeight: 1.4,
        }}>
          "{formula.example}"
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
          <span style={{ color: formula.color, fontWeight: 700 }}>
            {formula.views} views
          </span>
          <span style={{ color: '#666' }}>•</span>
          <span style={{ color: '#888' }}>{formula.channel}</span>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{
          paddingTop: 12,
          borderTop: '1px solid #303030',
          animation: 'fadeIn 0.2s ease',
        }}>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: formula.color, fontWeight: 700, marginBottom: 4 }}>
              How to Use:
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              {formula.howToUse}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: formula.color, fontWeight: 700, marginBottom: 4 }}>
              When It Works Best:
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              {formula.whenItWorks}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const TitleFormulas = () => {
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <h2 style={{
          fontSize: 20,
          fontWeight: 700,
          color: '#ffffff',
          margin: 0,
        }}>
          📝 Title Formula Reference
        </h2>
        <span style={{
          fontSize: 12,
          color: '#888',
          fontWeight: 500,
        }}>
          From Jake Thomas & vidIQ research
        </span>
      </div>
      <p style={{
        fontSize: 13,
        color: '#AAAAAA',
        marginBottom: 20,
        lineHeight: 1.6,
      }}>
        These 7 formulas are proven to increase CTR across millions of views. Click each card to see 
        usage tips, psychology notes, and when to apply them.
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
        gap: 16,
      }}>
        {TITLE_FORMULAS.map(formula => (
          <FormulaCard key={formula.id} formula={formula} />
        ))}
      </div>
    </div>
  )
}

export default TitleFormulas
