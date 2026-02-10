import React from 'react'

const SwipeFileButton = ({ count, onClick }) => {
  return (
    <button
      onClick={onClick}
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
        color: 'var(--text-primary)',
        border: 'none',
        padding: '14px 20px',
        borderRadius: '14px',
        fontSize: '15px',
        fontWeight: 700,
        cursor: 'pointer',
        zIndex: 900,
        boxShadow: '0 4px 20px rgba(168, 85, 247, 0.4)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.boxShadow = '0 6px 24px rgba(168, 85, 247, 0.5)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(168, 85, 247, 0.4)'
      }}
    >
      📋 Swipe File
      {count > 0 && (
        <span style={{
          background: 'var(--text-primary)',
          color: '#9333ea',
          padding: '2px 8px',
          borderRadius: '10px',
          fontSize: '13px',
          fontWeight: 800,
          minWidth: '20px',
          textAlign: 'center',
        }}>
          {count}
        </span>
      )}
    </button>
  )
}

export default SwipeFileButton
