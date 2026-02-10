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
            background: 'var(--accent)',
            color: 'var(--text-primary)',
            border: 'none',
            padding: '8px 16px',
            borderRadius: 'var(--radius-badge)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => e.target.style.background = 'var(--accent-hover)'}
          onMouseLeave={(e) => e.target.style.background = 'var(--accent)'}
        >
          🔄 Adapt
        </button>
      )}
      <button
        onClick={onUseInScorer}
        style={{
          background: 'var(--bg-elevated)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-default)',
          padding: '8px 16px',
          borderRadius: 'var(--radius-badge)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
          fontFamily: 'var(--font-primary)',
          transition: 'all 150ms ease',
        }}
        onMouseEnter={(e) => {
          e.target.style.background = 'var(--bg-card-hover)'
          e.target.style.borderColor = 'var(--border-active)'
        }}
        onMouseLeave={(e) => {
          e.target.style.background = 'var(--bg-elevated)'
          e.target.style.borderColor = 'var(--border-default)'
        }}
      >
        Use in Scorer
      </button>
      <button
        onClick={onCopyTitle}
        style={{
          background: 'var(--bg-elevated)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-default)',
          padding: '8px 16px',
          borderRadius: 'var(--radius-badge)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
          fontFamily: 'var(--font-primary)',
          transition: 'all 150ms ease',
        }}
        onMouseEnter={(e) => {
          e.target.style.background = 'var(--bg-card-hover)'
          e.target.style.borderColor = 'var(--border-active)'
        }}
        onMouseLeave={(e) => {
          e.target.style.background = 'var(--bg-elevated)'
          e.target.style.borderColor = 'var(--border-default)'
        }}
      >
        Copy Title
      </button>
      <button
        onClick={onSavePattern}
        disabled={saveStatus === 'already-saved'}
        style={{
          background: saveStatus === 'already-saved' || saveStatus === 'saved' 
            ? 'var(--success)' 
            : 'var(--bg-elevated)',
          color: saveStatus === 'already-saved' || saveStatus === 'saved'
            ? 'var(--text-primary)'
            : 'var(--text-primary)',
          border: saveStatus === 'already-saved' || saveStatus === 'saved'
            ? 'none'
            : '1px solid var(--border-default)',
          padding: '8px 16px',
          borderRadius: 'var(--radius-badge)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: saveStatus === 'already-saved' ? 'default' : 'pointer',
          opacity: saveStatus === 'already-saved' ? 0.7 : 1,
          fontFamily: 'var(--font-primary)',
          transition: 'all 150ms ease',
        }}
        onMouseEnter={(e) => {
          if (saveStatus !== 'already-saved') {
            e.target.style.background = 'var(--bg-card-hover)'
            e.target.style.borderColor = 'var(--border-active)'
          }
        }}
        onMouseLeave={(e) => {
          if (saveStatus !== 'already-saved') {
            e.target.style.background = saveStatus === 'saved' ? 'var(--success)' : 'var(--bg-elevated)'
            e.target.style.borderColor = 'var(--border-default)'
          }
        }}
      >
        {getSaveButtonText()}
      </button>
    </div>
  )
}

export default OutlierActions
