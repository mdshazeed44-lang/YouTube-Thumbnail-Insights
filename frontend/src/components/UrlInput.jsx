import React from 'react'

const UrlInput = ({ url, setUrl, onSubmit, loading, progress }) => {
  return (
    <form onSubmit={onSubmit} style={{ marginBottom: 32 }}>
      <div className="card">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a YouTube URL..."
          disabled={loading}
          style={{
            width: '100%',
            padding: '16px',
            fontSize: '1.1rem',
            background: 'var(--bg-card)',
            border: '2px solid #2d2d3f',
            borderRadius: 'var(--radius-card)',
            color: 'var(--text-primary)',
            marginBottom: 16,
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          style={{
            width: '100%',
            padding: '16px 32px',
            fontSize: '1.1rem',
            fontWeight: 'bold',
            background: loading 
              ? '#4b5563' 
              : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-card)',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {loading ? progress || 'Analyzing...' : 'Analyze Video'}
        </button>
      </div>
    </form>
  )
}

export default UrlInput
