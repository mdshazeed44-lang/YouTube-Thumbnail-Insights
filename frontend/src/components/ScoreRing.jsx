import React from 'react'

const ScoreRing = ({ score, grade, size = 150 }) => {
  const strokeWidth = 12
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (score / 100) * circumference

  const getGradeColor = (grade) => {
    switch (grade) {
      case 'A+': case 'A': return '#10b981'
      case 'B+': case 'B': return '#22c55e'
      case 'C+': case 'C': return '#eab308'
      case 'D+': case 'D': return '#f97316'
      case 'F': return '#ef4444'
      default: return '#6b7280'
    }
  }

  const color = getGradeColor(grade)

  return (
    <div style={{ 
      display: 'inline-flex', 
      position: 'relative', 
      width: size, 
      height: size 
    }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2a2a3e"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: size * 0.25, fontWeight: 'bold', color }}>
          {Math.round(score)}
        </div>
        <div style={{ fontSize: size * 0.12, color: '#9ca3af', marginTop: 4 }}>
          {grade}
        </div>
      </div>
    </div>
  )
}

export default ScoreRing
