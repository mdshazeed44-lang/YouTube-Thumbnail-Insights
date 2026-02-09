import React from 'react'

const BreakdownBar = ({ label, value, max = 20 }) => {
  const pct = Math.round((value / max) * 100)
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ textTransform: 'capitalize' }}>{label}</span>
        <span style={{ fontWeight: 'bold' }}>{Math.round(value)}/{max}</span>
      </div>
      <div style={{ height: 8, background: '#2a2a3e', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
          transition: 'width 0.5s ease'
        }} />
      </div>
    </div>
  )
}

export default BreakdownBar
