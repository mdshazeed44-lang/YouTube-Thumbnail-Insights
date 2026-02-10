import React from 'react'

const TitleInput = ({ title, setTitle, onSubmit, loading }) => {
  const charCount = title.length
  const isOptimalLength = charCount >= 40 && charCount <= 60
  const charCountColor = isOptimalLength ? 'var(--success)' : 'var(--danger)'

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <form onSubmit={onSubmit}>
        <textarea
          placeholder="Enter your YouTube title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          rows={3}
          style={{
            width: '100%',
            padding: 16,
            fontSize: '16px',
            background: 'var(--bg-elevated)',
            border: '2px solid var(--border-default)',
            borderRadius: 'var(--radius-card)',
            color: 'var(--text-primary)',
            resize: 'vertical',
            marginBottom: 12,
            fontFamily: 'var(--font-primary)',
            transition: 'border-color 150ms ease',
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--border-active)'}
          onBlur={(e) => e.target.style.borderColor = 'var(--border-default)'}
        />
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: 16 
        }}>
          <span style={{ 
            color: charCountColor, 
            fontWeight: 700,
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
          }}>
            {charCount} characters {isOptimalLength && '✓'}
          </span>
          <span style={{ 
            color: 'var(--text-muted)', 
            fontSize: 13,
          }}>
            Optimal: 40-60 characters
          </span>
        </div>
        <button 
          type="submit" 
          className="btn"
          disabled={loading || !title.trim()}
          style={{ 
            width: '100%',
            fontSize: 16,
            padding: '16px 32px',
          }}
        >
          {loading ? <div className="skeleton" style={{ width: 100, height: 20, margin: '0 auto' }} /> : '✨ Score Title'}
        </button>
      </form>
    </div>
  )
}

export default TitleInput
