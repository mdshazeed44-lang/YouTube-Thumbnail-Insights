import React from 'react'

const TitleFlip = () => {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
      border: '1px solid #3ea6ff',
      borderRadius: 12,
      padding: 24,
      marginBottom: 24,
    }}>
      <h3 style={{
        fontSize: 18,
        fontWeight: 700,
        color: '#ffffff',
        marginBottom: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        <span>🔄</span> The Title Flip Framework
        <span style={{
          fontSize: 11,
          background: '#3ea6ff22',
          color: '#3ea6ff',
          padding: '2px 8px',
          borderRadius: 4,
          fontWeight: 600,
        }}>
          vidIQ Breakthrough Strategy
        </span>
      </h3>
      <p style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: '#3ea6ff' }}>Why it works:</strong> 70% of YouTube views come from Browse/Suggested 
        feeds. Launch with curiosity to capture that early traffic, then flip to SEO for long-term search discoverability.
      </p>

      {/* Timeline visualization */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        gap: 16,
        alignItems: 'center',
        marginBottom: 20,
      }}>
        {/* Phase 1 */}
        <div style={{
          background: '#f472b622',
          border: '2px solid #f472b6',
          borderRadius: 10,
          padding: 16,
        }}>
          <div style={{ fontSize: 11, color: '#f472b6', fontWeight: 700, marginBottom: 8 }}>
            PHASE 1: Launch (0-72 hours)
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
            Curiosity-Driven Title
          </div>
          <div style={{ fontSize: 12, color: '#AAAAAA', marginBottom: 10, lineHeight: 1.5 }}>
            Goal: Maximize clicks from Browse/Suggested
          </div>
          <div style={{
            background: '#12121288',
            borderRadius: 6,
            padding: 8,
            fontSize: 12,
            color: '#ffffff',
            fontStyle: 'italic',
          }}>
            "Is This The World's Fastest Sourdough Recipe?"
          </div>
        </div>

        {/* Arrow */}
        <div style={{ fontSize: 24, color: '#3ea6ff', fontWeight: 700 }}>→</div>

        {/* Phase 2 */}
        <div style={{
          background: '#10B98122',
          border: '2px solid #10B981',
          borderRadius: 10,
          padding: 16,
        }}>
          <div style={{ fontSize: 11, color: '#10B981', fontWeight: 700, marginBottom: 8 }}>
            PHASE 2: Flip (After 48-72 hours)
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
            SEO-Optimized Title
          </div>
          <div style={{ fontSize: 12, color: '#AAAAAA', marginBottom: 10, lineHeight: 1.5 }}>
            Goal: Capture Search traffic long-term
          </div>
          <div style={{
            background: '#12121288',
            borderRadius: 6,
            padding: 8,
            fontSize: 12,
            color: '#ffffff',
            fontStyle: 'italic',
          }}>
            "15 Minute Sourdough Recipe (Easy & Fast)"
          </div>
        </div>
      </div>

      {/* Key stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 12,
      }}>
        {[
          { value: '70%', label: 'Views from Browse/Suggested', color: '#f472b6' },
          { value: '48-72h', label: 'Optimal flip timing', color: '#3ea6ff' },
          { value: '2x', label: 'Traffic sources captured', color: '#10B981' }
        ].map((stat, idx) => (
          <div key={idx} style={{
            background: '#12121288',
            border: '1px solid #303030',
            borderRadius: 8,
            padding: 12,
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: stat.color, marginBottom: 4 }}>
              {stat.value}
            </div>
            <div style={{ fontSize: 11, color: '#888' }}>{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TitleFlip
