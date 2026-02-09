import React from 'react'

const ChannelChip = ({ channel, onRemove }) => {
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 12px',
      background: '#1a1a2e',
      border: '1px solid #2a2a3e',
      borderRadius: '20px',
      fontSize: '14px',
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
      <span style={{ color: '#e5e7eb' }}>{channel.title}</span>
      <button
        onClick={() => onRemove(channel.id)}
        style={{
          background: 'none',
          border: 'none',
          color: '#9ca3af',
          cursor: 'pointer',
          padding: '0 4px',
          fontSize: '18px',
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  )
}

export default ChannelChip
