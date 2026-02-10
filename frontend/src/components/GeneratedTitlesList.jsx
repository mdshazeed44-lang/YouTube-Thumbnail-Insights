import React from 'react'
import GeneratedTitleCard from './GeneratedTitleCard'

const GeneratedTitlesList = ({ 
  generatedTitles, 
  sortByScore, 
  setSortByScore, 
  onUseInScorer, 
  onCopy 
}) => {
  if (!generatedTitles) return null

  const sortedTitles = generatedTitles.titles 
    ? [...generatedTitles.titles].sort((a, b) => 
        sortByScore ? b.score - a.score : 0
      )
    : []

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16 
      }}>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>
          Generated Titles ({sortedTitles.length})
        </h2>
        <label style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 8,
          cursor: 'pointer',
          color: 'var(--text-secondary)' 
        }}>
          <input
            type="checkbox"
            checked={sortByScore}
            onChange={(e) => setSortByScore(e.target.checked)}
          />
          Sort by score
        </label>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {sortedTitles.map((item, idx) => (
          <GeneratedTitleCard
            key={idx}
            item={item}
            onUseInScorer={onUseInScorer}
            onCopy={onCopy}
          />
        ))}
      </div>

      {/* Top Keywords */}
      {generatedTitles.topKeywords && generatedTitles.topKeywords.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 12, color: 'var(--text-primary)' }}>
            Key Topics
          </h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {generatedTitles.topKeywords.map((keyword, idx) => (
              <span
                key={idx}
                style={{
                  padding: '6px 12px',
                  background: 'var(--border-default)',
                  color: 'var(--text-secondary)',
                  borderRadius: 'var(--radius-badge)',
                  fontSize: '0.9rem',
                }}
              >
                {typeof keyword === 'string' ? keyword : keyword.word || keyword.text}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default GeneratedTitlesList
