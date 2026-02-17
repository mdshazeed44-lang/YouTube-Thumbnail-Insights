import React from 'react'

const Header = () => {
  return (
    <>
      {/* Page Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <h1 style={{
            fontFamily: "'Roboto', sans-serif",
            fontSize: 32,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            🧠 Strategy Lab
          </h1>
          <span style={{
            background: '#FF000022',
            color: '#FF0000',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 700,
          }}>
            BETA
          </span>
        </div>
        <p style={{
          fontSize: 14,
          color: '#AAAAAA',
          lineHeight: 1.6,
          maxWidth: 800,
        }}>
          Proven title formulas, psychological triggers, and strategic frameworks from the world's 
          top YouTube creators. Click any formula to see how to apply it.
        </p>
      </div>

      {/* Stats Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
        border: '1px solid #303030',
        borderRadius: 12,
        padding: 20,
        marginBottom: 32,
        display: 'flex',
        gap: 32,
        flexWrap: 'wrap',
      }}>
        {[
          { label: 'Knowledge Base', value: '15 Expert Sources', color: '#ffffff' },
          { label: 'Hook Patterns', value: '18 Viral Openers', color: '#f472b6' },
          { label: 'Title Formulas', value: '7 Battle-Tested', color: '#FF0000' },
          { label: 'Combined Views', value: '200M+ Analyzed', color: '#3ea6ff' },
          { label: 'Avg CTR Increase', value: '+40%', color: '#10B981' }
        ].map((stat, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <div style={{ width: 1, background: '#303030' }} />}
            <div>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>{stat.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: stat.color }}>{stat.value}</div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </>
  )
}

export default Header
