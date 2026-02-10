import React from 'react'

const BreakdownBar = ({ label, value, max = 20 }) => {
  const pct = Math.round((value / max) * 100)
  
  const getColor = (val) => {
    if (val >= max * 0.75) return 'var(--success)'
    if (val >= max * 0.4) return 'var(--warning)'
    return 'var(--danger)'
  }
  
  return (
    <div>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        marginBottom: 6,
        fontSize: 13,
      }}>
        <span style={{ 
          textTransform: 'capitalize',
          color: 'var(--text-secondary)',
        }}>
          {label}
        </span>
        <span style={{ 
          fontWeight: 700,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-primary)',
        }}>
          {Math.round(value)}/{max}
        </span>
      </div>
      <div style={{ 
        height: 3, 
        background: 'var(--border-default)', 
        borderRadius: 2, 
        overflow: 'hidden' 
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: getColor(value),
          transition: 'width 500ms ease',
        }} />
      </div>
    </div>
  )
}

export default BreakdownBar
