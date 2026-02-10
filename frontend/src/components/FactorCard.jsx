import React from 'react'

const FactorCard = ({ factor, score, note }) => {
  const getColor = (score) => {
    if (score >= 15) return 'var(--success)'
    if (score >= 8) return 'var(--warning)'
    return 'var(--danger)'
  }

  return (
    <div style={{
      padding: 'var(--padding-card)',
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-card)',
      border: `2px solid ${getColor(score)}`,
      transition: 'all 150ms ease',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ 
          fontWeight: 600, 
          fontSize: '16px',
          color: 'var(--text-primary)',
        }}>
          {factor}
        </span>
        <span style={{ 
          fontSize: '20px', 
          fontWeight: 700, 
          fontFamily: 'var(--font-mono)',
          color: getColor(score) 
        }}>
          {score}/20
        </span>
      </div>
      <p style={{ 
        color: 'var(--text-secondary)', 
        fontSize: '13px', 
        margin: 0,
        lineHeight: 1.5,
      }}>
        {note}
      </p>
    </div>
  )
}

export default FactorCard
