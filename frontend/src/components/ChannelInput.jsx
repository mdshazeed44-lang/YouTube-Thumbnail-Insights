import React from 'react'
import ChannelChip from './ChannelChip'
import ChannelSearchResults from './ChannelSearchResults'

const ChannelInput = ({
  searchQuery,
  setSearchQuery,
  searchResults,
  searchLoading,
  selectedChannels,
  scanning,
  scanProgress,
  onSearch,
  onSelectChannel,
  onRemoveChannel,
  onScanAll,
}) => {
  return (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: '12px',
      padding: '24px',
      marginBottom: '24px',
      border: '1px solid var(--border-default)',
    }}>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && onSearch()}
          placeholder="Enter channel name, @handle, or URL..."
          style={{
            flex: 1,
            padding: '12px 16px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '8px',
            color: 'var(--text-primary)',
            fontSize: '15px',
          }}
        />
        <button
          onClick={onSearch}
          disabled={searchLoading || !searchQuery.trim()}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 600,
            cursor: searchLoading ? 'wait' : 'pointer',
            opacity: searchLoading || !searchQuery.trim() ? 0.5 : 1,
          }}
        >
          {searchLoading ? 'Searching...' : 'Add Channel'}
        </button>
      </div>

      <ChannelSearchResults
        results={searchResults}
        onSelect={onSelectChannel}
        loading={searchLoading}
      />

      {selectedChannels.length > 0 && (
        <>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginTop: '16px',
            marginBottom: '16px',
          }}>
            {selectedChannels.map(channel => (
              <ChannelChip
                key={channel.id}
                channel={channel}
                onRemove={onRemoveChannel}
              />
            ))}
          </div>
          <button
            onClick={onScanAll}
            disabled={scanning}
            style={{
              width: '100%',
              padding: '14px',
              background: scanning
                ? 'var(--bg-elevated)'
                : 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
              color: 'var(--text-primary)',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 700,
              cursor: scanning ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            {scanning ? (
              <>
                <div style={{
                  width: 16,
                  height: 16,
                  border: '2px solid var(--text-muted)',
                  borderTop: '2px solid var(--text-primary)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }} />
                <span>Scanning...</span>
                <style>
                  {`
                    @keyframes spin {
                      0% { transform: rotate(0deg); }
                      100% { transform: rotate(360deg); }
                    }
                  `}
                </style>
              </>
            ) : (
              `Scan ${selectedChannels.length} Channel${selectedChannels.length > 1 ? 's' : ''}`
            )}
          </button>
        </>
      )}
    </div>
  )
}

export default ChannelInput
