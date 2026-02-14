import React from 'react'

const ChannelSearchResults = ({ results, onSelect, loading }) => {
  if (loading) {
    return (
      <div style={{
        padding: '16px',
        textAlign: 'center',
        color: 'var(--text-secondary)',
        background: 'var(--bg-card)',
        borderRadius: '2px',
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
      background: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
      borderRadius: '2px',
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
            borderBottom: '1px solid var(--border-default)',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card)'}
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
              color: 'var(--text-primary)',
              fontWeight: 600,
              marginBottom: '4px',
            }}>
              {channel.title}
            </div>
            <div style={{
              color: 'var(--text-secondary)',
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
