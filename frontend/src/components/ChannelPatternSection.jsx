import React, { useState } from 'react'
import PatternCard from './PatternCard'

const ChannelPatternSection = ({ channel, onSavePattern, savedPatterns }) => {
  const [expanded, setExpanded] = useState(true)

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '2px solid #10b981',
      borderRadius: 'var(--radius-card)',
      padding: 16,
    }}>
      <div 
        style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: expanded ? 16 : 0,
          cursor: 'pointer',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: 700, 
            color: 'var(--success)',
            marginBottom: 4,
          }}>
            {channel.channelName}
          </h3>
          <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            {channel.analysis.provenPatterns.length} proven pattern{channel.analysis.provenPatterns.length > 1 ? 's' : ''} • {channel.analysis.totalOutliers} outliers analyzed
          </div>
        </div>
        <div style={{ 
          color: 'var(--success)', 
          fontSize: '24px',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s',
        }}>
          ▼
        </div>
      </div>

      {expanded && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {channel.analysis.provenPatterns.map((pattern, idx) => (
            <PatternCard 
              key={`${pattern.value}-${idx}`}
              pattern={pattern}
              channelName={channel.channelName}
              onSave={() => onSavePattern(pattern, channel.channelName)}
              isSaved={savedPatterns.has(`${channel.channelName}:${pattern.value}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default ChannelPatternSection
