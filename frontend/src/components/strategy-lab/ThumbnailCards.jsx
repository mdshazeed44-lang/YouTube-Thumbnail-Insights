import React from 'react'

export const ColorPaletteCard = ({ colorInfo }) => {
  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 10,
      padding: 16,
      transition: 'all 0.2s ease',
      position: 'relative',
      overflow: 'hidden',
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = colorInfo.hex[0]
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Color swatches */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {colorInfo.hex.map((hexCode, i) => (
          <div key={i} style={{ flex: 1 }}>
            <div style={{
              background: hexCode,
              height: 48,
              borderRadius: 6,
              border: '2px solid #303030',
              boxShadow: `0 0 20px ${hexCode}44`,
            }} />
            <div style={{
              fontSize: 10,
              color: '#888',
              marginTop: 4,
              textAlign: 'center',
              fontFamily: 'monospace',
            }}>
              {hexCode}
            </div>
          </div>
        ))}
      </div>

      <h4 style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
        {colorInfo.name}
      </h4>

      <div style={{ fontSize: 12, color: '#AAAAAA', marginBottom: 10, lineHeight: 1.5 }}>
        <strong style={{ color: colorInfo.hex[0] }}>Psychology:</strong> {colorInfo.psychology}
      </div>

      <div style={{ fontSize: 12, color: '#AAAAAA', marginBottom: 10, lineHeight: 1.5 }}>
        <strong style={{ color: '#ffffff' }}>When to Use:</strong> {colorInfo.whenToUse}
      </div>

      <div style={{
        background: '#12121266',
        borderRadius: 6,
        padding: 8,
        fontSize: 11,
        color: '#888',
        marginBottom: 10,
        fontStyle: 'italic',
      }}>
        💡 {colorInfo.example}
      </div>

      {/* Effectiveness bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ fontSize: 11, color: '#888' }}>Effectiveness:</div>
        <div style={{
          flex: 1,
          height: 6,
          background: '#303030',
          borderRadius: 3,
          overflow: 'hidden',
        }}>
          <div style={{
            width: colorInfo.effectiveness,
            height: '100%',
            background: `linear-gradient(90deg, ${colorInfo.hex[0]}, ${colorInfo.hex[1]})`,
          }} />
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, color: colorInfo.hex[0] }}>
          {colorInfo.effectiveness}
        </div>
      </div>
    </div>
  )
}

export const FaceEmotionCard = ({ face }) => {
  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 10,
      padding: 16,
      transition: 'all 0.2s ease',
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = '#B58AF6'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      <div style={{ fontSize: 48, textAlign: 'center', marginBottom: 12 }}>
        {face.icon}
      </div>

      <h4 style={{
        fontSize: 15,
        fontWeight: 700,
        color: '#ffffff',
        marginBottom: 8,
        textAlign: 'center',
      }}>
        {face.emotion}
      </h4>

      <div style={{
        fontSize: 12,
        color: '#888',
        marginBottom: 12,
        textAlign: 'center',
        fontStyle: 'italic',
      }}>
        {face.description}
      </div>

      {/* Retention meter */}
      <div style={{
        background: '#10B98122',
        border: '1px solid #10B98144',
        borderRadius: 6,
        padding: 10,
        marginBottom: 10,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Retention Rate</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#10B981' }}>
          {face.retention}
        </div>
      </div>

      <div style={{
        fontSize: 12,
        color: '#AAAAAA',
        marginBottom: 8,
        lineHeight: 1.5,
      }}>
        <strong style={{ color: '#B58AF6' }}>When to Use:</strong><br />
        {face.whenToUse}
      </div>

      <div style={{
        fontSize: 11,
        color: '#888',
        lineHeight: 1.4,
        borderTop: '1px solid #303030',
        paddingTop: 8,
      }}>
        💡 {face.example}
      </div>
    </div>
  )
}

export const CompositionRuleCard = ({ rule }) => {
  const difficultyColors = {
    'Easy': '#10B981',
    'Medium': '#f59e0b',
    'Hard': '#f87171'
  }

  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 10,
      padding: 18,
      transition: 'all 0.2s ease',
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = difficultyColors[rule.difficulty]
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <span style={{ fontSize: 28, lineHeight: 1 }}>{rule.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <h4 style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', margin: 0 }}>
              {rule.rule}
            </h4>
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              color: difficultyColors[rule.difficulty],
              background: `${difficultyColors[rule.difficulty]}22`,
              padding: '2px 6px',
              borderRadius: 4,
            }}>
              {rule.difficulty}
            </span>
          </div>
          <p style={{
            fontSize: 12,
            color: '#AAAAAA',
            lineHeight: 1.5,
            marginBottom: 10,
          }}>
            {rule.description}
          </p>
        </div>
      </div>

      <div style={{
        background: '#3ea6ff11',
        border: '1px solid #3ea6ff33',
        borderRadius: 6,
        padding: 10,
        marginBottom: 10,
      }}>
        <div style={{ fontSize: 11, color: '#3ea6ff', fontWeight: 700, marginBottom: 4 }}>
          Impact:
        </div>
        <div style={{ fontSize: 12, color: '#AAAAAA', lineHeight: 1.4 }}>
          {rule.impact}
        </div>
      </div>

      <div style={{
        fontSize: 11,
        color: '#888',
        lineHeight: 1.4,
        fontStyle: 'italic',
      }}>
        💡 Example: {rule.example}
      </div>
    </div>
  )
}
