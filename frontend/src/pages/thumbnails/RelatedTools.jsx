import React from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Cross-link component for navigating between related thumbnail tools/guides.
 * Usage: <RelatedTools links={[{ tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Test your thumbnail' }]} />
 */
const RelatedTools = ({ links = [], title = 'Related Tools & Guides' }) => {
  const [, setSearchParams] = useSearchParams()

  if (!links.length) return null

  return (
    <div style={{
      marginTop: 32,
      padding: '20px 24px',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-lg, 12px)',
    }}>
      <h3 style={{
        margin: '0 0 14px 0',
        fontSize: 14,
        fontWeight: 700,
        color: '#B58AF6',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        fontFamily: 'var(--font-primary)',
      }}>
        → {title}
      </h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: 10,
      }}>
        {links.map(link => (
          <button
            key={link.tab}
            onClick={() => setSearchParams({ tab: link.tab })}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              background: 'rgba(181, 138, 246, 0.06)',
              border: '1px solid rgba(181, 138, 246, 0.15)',
              borderRadius: 8,
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 150ms ease',
              fontFamily: 'var(--font-primary)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'rgba(181, 138, 246, 0.4)'
              e.currentTarget.style.background = 'rgba(181, 138, 246, 0.1)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'rgba(181, 138, 246, 0.15)'
              e.currentTarget.style.background = 'rgba(181, 138, 246, 0.06)'
            }}
          >
            <span style={{ fontSize: 18, lineHeight: 1 }}>{link.icon}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#E0E0E0', marginBottom: 2 }}>
                {link.label}
              </div>
              {link.reason && (
                <div style={{ fontSize: 11, color: '#5A5A64', lineHeight: 1.3 }}>
                  {link.reason}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default RelatedTools
