import React from 'react'

const TitleInput = ({ title, setTitle, onSubmit, loading }) => {
  const charCount = title.length
  const isOptimalLength = charCount >= 40 && charCount <= 60
  const charCountColor = isOptimalLength ? '#10b981' : '#ef4444'

  return (
    <div className="card" style={{ marginBottom: 32 }}>
      <form onSubmit={onSubmit}>
        <textarea
          placeholder="Enter your YouTube title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          rows={3}
          style={{
            width: '100%',
            padding: 16,
            fontSize: '1.2rem',
            background: '#16213e',
            border: '2px solid #2a2a3e',
            borderRadius: 8,
            color: '#fff',
            resize: 'vertical',
            marginBottom: 12,
            fontFamily: 'inherit'
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ color: charCountColor, fontWeight: 'bold' }}>
            {charCount} characters {isOptimalLength && '✓'}
          </span>
          <span style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            Optimal: 40-60 characters
          </span>
        </div>
        <button 
          type="submit" 
          className="btn"
          disabled={loading || !title.trim()}
          style={{ 
            width: '100%',
            fontSize: '1.2rem',
            padding: '16px 32px',
            background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)'
          }}
        >
          {loading ? <span className="loading" /> : '✨ Score Title'}
        </button>
      </form>
    </div>
  )
}

export default TitleInput
