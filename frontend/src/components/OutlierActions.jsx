import React from 'react'

const OutlierActions = ({ 
  onUseInScorer, 
  onCopyTitle, 
  onSavePattern, 
  onAdapt,
  saveStatus 
}) => {
  const getSaveButtonText = () => {
    const states = {
      'saving': '💾 Saving...',
      'saved': '✅ Saved!',
      'already-saved': '✓ Saved',
      'idle': '💾 Save'
    }
    return states[saveStatus] || states.idle
  }

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      {onAdapt && (
        <button
          onClick={onAdapt}
          style={{
            background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
            color: '#fff',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          🔄 Adapt
        </button>
      )}
      <button
        onClick={onUseInScorer}
        style={{
          background: '#2a2a3e',
          color: '#e5e7eb',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '6px',
          fontSize: '14px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Use in Scorer
      </button>
      <button
        onClick={onCopyTitle}
        style={{
          background: '#2a2a3e',
          color: '#e5e7eb',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '6px',
          fontSize: '14px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Copy Title
      </button>
      <button
        onClick={onSavePattern}
        disabled={saveStatus === 'already-saved'}
        style={{
          background: saveStatus === 'already-saved' || saveStatus === 'saved' 
            ? '#10b981' 
            : '#2a2a3e',
          color: '#fff',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '6px',
          fontSize: '14px',
          fontWeight: 600,
          cursor: saveStatus === 'already-saved' ? 'default' : 'pointer',
          opacity: saveStatus === 'already-saved' ? 0.7 : 1,
        }}
      >
        {getSaveButtonText()}
      </button>
    </div>
  )
}

export default OutlierActions
