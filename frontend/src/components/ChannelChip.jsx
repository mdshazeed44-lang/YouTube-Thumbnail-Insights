import React from 'react'

const ChannelChip = ({ channel, onRemove }) => {
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 12px',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-pill)',
      fontSize: '14px',
      transition: 'all 150ms ease',
    }}>
      <img 
        src={channel.thumbnail} 
        alt={channel.title}
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          objectFit: 'cover',
        }}
      />
      <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
        {channel.title}
      </span>
      <button
        onClick={() => onRemove(channel.id)}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          padding: '0 4px',
          fontSize: '18px',
          lineHeight: 1,
          transition: 'color 150ms ease',
        }}
        onMouseEnter={(e) => e.target.style.color = 'var(--danger)'}
        onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
      >
        ×
      </button>
    </div>
  )
}

export default ChannelChip
