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
          background: '#2d2d3f',
          color: '#9ca3af',
          border: 'none',
          borderRadius: 8,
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
          background: '#0f0f1a',
          borderRadius: 8,
          maxHeight: 400,
          overflow: 'auto',
        }}>
          <p style={{ 
            color: '#9ca3af', 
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
