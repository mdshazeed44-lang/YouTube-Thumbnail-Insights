import React from 'react'

const ScoreRing = ({ score, grade, size = 150 }) => {
  const strokeWidth = 12
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (score / 100) * circumference

  const getGradeColor = (grade) => {
    switch (grade) {
      case 'A+': case 'A': return 'var(--success)'
      case 'B+': case 'B': return 'var(--success)'
      case 'C+': case 'C': return 'var(--warning)'
      case 'D+': case 'D': return 'var(--warning)'
      case 'F': return 'var(--danger)'
      default: return 'var(--text-muted)'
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
          stroke="var(--border-default)"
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
          style={{ transition: 'stroke-dashoffset 500ms ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center'
      }}>
        <div style={{ 
          fontSize: size * 0.25, 
          fontWeight: 700, 
          color,
          fontFamily: 'var(--font-mono)',
        }}>
          {Math.round(score)}
        </div>
        <div style={{ 
          fontSize: size * 0.12, 
          color: 'var(--text-secondary)', 
          marginTop: 4,
          fontFamily: 'var(--font-mono)',
        }}>
          {grade}
        </div>
      </div>
    </div>
  )
}

export default ScoreRing
