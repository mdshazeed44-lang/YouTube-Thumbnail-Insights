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
            }}
          >
            {scanning
              ? `Scanning... ${scanProgress.current}/${scanProgress.total}`
              : `Scan ${selectedChannels.length} Channel${selectedChannels.length > 1 ? 's' : ''}`}
          </button>
          {scanning && scanProgress.total > 0 && (
            <div style={{ marginTop: '8px' }}>
              {/* Progress bar */}
              <div style={{
                height: '6px', background: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: `${Math.round((scanProgress.current / scanProgress.total) * 100)}%`,
                  background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                  borderRadius: '3px',
                  transition: 'width 0.3s ease',
                }} />
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '6px' }}>
                {scanProgress.channelName && `Currently: ${scanProgress.channelName.substring(0, 50)}`}
                {scanProgress.current > 1 && ` · ~${Math.round((scanProgress.total - scanProgress.current) * 2)}s remaining`}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ChannelInput
