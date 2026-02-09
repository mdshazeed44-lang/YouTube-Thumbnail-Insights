import React from 'react'

const FactorCard = ({ factor, score, note }) => {
  const getColor = (score) => {
    if (score >= 15) return '#10b981'
    if (score >= 8) return '#eab308'
    return '#ef4444'
  }

  return (
    <div style={{
      padding: 16,
      background: '#1a1a2e',
      borderRadius: 8,
      border: `2px solid ${getColor(score)}`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontWeight: 'bold', fontSize: '1rem' }}>{factor}</span>
        <span style={{ 
          fontSize: '1.25rem', 
          fontWeight: 'bold', 
          color: getColor(score) 
        }}>
          {score}/20
        </span>
      </div>
      <p style={{ color: '#9ca3af', fontSize: '0.9rem', margin: 0 }}>{note}</p>
    </div>
  )
}

export default FactorCard
