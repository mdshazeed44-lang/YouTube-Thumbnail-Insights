import React from 'react'

const ChannelSearchResults = ({ results, onSelect, loading }) => {
  if (loading) {
    return (
      <div style={{
        padding: '16px',
        textAlign: 'center',
        color: '#9ca3af',
        background: '#1a1a2e',
        borderRadius: '8px',
        marginTop: '8px',
      }}>
        Searching...
      </div>
    )
  }

  if (!results || results.length === 0) {
    return null
  }

  return (
    <div style={{
      marginTop: '8px',
      background: '#1a1a2e',
      border: '1px solid #2a2a3e',
      borderRadius: '8px',
      maxHeight: '300px',
      overflowY: 'auto',
    }}>
      {results.map((channel) => (
        <div
          key={channel.id}
          onClick={() => onSelect(channel)}
          style={{
            padding: '12px',
            display: 'flex',
            gap: '12px',
            cursor: 'pointer',
            borderBottom: '1px solid #2a2a3e',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#0f0f1a'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        >
          <img
            src={channel.thumbnail}
            alt={channel.title}
            style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              objectFit: 'cover',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              color: '#e5e7eb',
              fontWeight: 600,
              marginBottom: '4px',
            }}>
              {channel.title}
            </div>
            <div style={{
              color: '#9ca3af',
              fontSize: '13px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {channel.description}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ChannelSearchResults
