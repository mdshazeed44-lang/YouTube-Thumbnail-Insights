import React from 'react'
import { PRE_PRODUCTION_CHECKLIST } from './shared/constants'

const PreProductionChecklist = () => {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
      border: '1px solid #B58AF6',
      borderRadius: 12,
      padding: 24,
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
        <span>✅</span> Pre-Production Checklist: The Big Idea Filter
        <span style={{
          fontSize: 11,
          background: '#B58AF622',
          color: '#B58AF6',
          padding: '2px 8px',
          borderRadius: 4,
          fontWeight: 600,
        }}>
          Paddy Galloway Framework
        </span>
      </h3>
      <p style={{ fontSize: 13, color: '#AAAAAA', marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: '#B58AF6' }}>Before you film:</strong> Run your idea through this filter. 
        If any answer is "no," rethink the concept or packaging.
      </p>

      {/* Checklist items */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 16,
      }}>
        {PRE_PRODUCTION_CHECKLIST.map((item, idx) => (
          <div
            key={idx}
            style={{
              background: '#181818',
              border: `1px solid ${item.color}33`,
              borderRadius: 10,
              padding: 16,
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#212121'
              e.currentTarget.style.borderColor = item.color
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#181818'
              e.currentTarget.style.borderColor = `${item.color}33`
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              marginBottom: 10,
            }}>
              <span style={{ fontSize: 24, lineHeight: 1 }}>{item.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: item.color,
                  marginBottom: 6,
                  lineHeight: 1.4,
                }}>
                  {item.question}
                </div>
                <div style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  lineHeight: 1.5,
                }}>
                  <strong>Why:</strong> {item.why}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div style={{
        marginTop: 20,
        background: '#B58AF611',
        border: '1px solid #B58AF633',
        borderRadius: 8,
        padding: 16,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#B58AF6', marginBottom: 6 }}>
          Pass all 6? You're ready to film.
        </div>
        <div style={{ fontSize: 12, color: '#AAAAAA' }}>
          Fail any? Rework the idea or adjust packaging before investing production time.
        </div>
      </div>
    </div>
  )
}

export default PreProductionChecklist
