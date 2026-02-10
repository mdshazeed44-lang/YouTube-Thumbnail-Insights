import React, { useState } from 'react'

const TranscriptPreview = ({ transcriptData }) => {
  const [showTranscript, setShowTranscript] = useState(false)

  if (!transcriptData) return null

  return (
    <div className="card">
      <button
        onClick={() => setShowTranscript(!showTranscript)}
        style={{
          width: '100%',
          padding: '12px',
          background: 'var(--border-default)',
          color: 'var(--text-secondary)',
          border: 'none',
          borderRadius: 'var(--radius-card)',
          cursor: 'pointer',
          fontSize: '1rem',
          textAlign: 'left',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>📝 Transcript Preview ({transcriptData.transcriptLength} chars)</span>
        <span>{showTranscript ? '▼' : '▶'}</span>
      </button>
      {showTranscript && (
        <div style={{ 
          marginTop: 16, 
          padding: 16,
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-card)',
          maxHeight: 400,
          overflow: 'auto',
        }}>
          <p style={{ 
            color: 'var(--text-secondary)', 
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
          }}>
            {transcriptData.transcript?.slice(0, 1000)}
            {transcriptData.transcript?.length > 1000 && '...'}
          </p>
        </div>
      )}
    </div>
  )
}

export default TranscriptPreview
