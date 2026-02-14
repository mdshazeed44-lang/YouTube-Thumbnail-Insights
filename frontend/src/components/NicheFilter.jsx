import React from 'react'

// Niche categories matching database (outlier-scanner.db niches table)
// Maps to YouTube API category IDs for trending discovery
// FIX B: Corrected category mappings based on actual YouTube category IDs
// Finance/Business don't have dedicated categories, so they use SEARCH instead
export const NICHE_CATEGORIES = {
  all: { label: '🌐 All', ids: [] },
  ai_programming: { label: '🤖 AI & Programming', ids: ['28'], useSearch: true }, // Tech & Science (but AI is better via search)
  business_finance: { label: '💼 Business & Finance', ids: [], useSearch: true }, // No dedicated category - use search
  finance_investing: { label: '💰 Finance & Investing', ids: [], useSearch: true }, // No dedicated category - use search
  fitness: { label: '💪 Fitness', ids: ['17', '26'] }, // Sports + Howto & Style
  gaming: { label: '🎮 Gaming', ids: ['20'] }, // Gaming
  marketing_creator: { label: '📢 Marketing & Creator Economy', ids: ['22'], useSearch: true }, // People & Blogs (but better via search)
  self_improvement: { label: '🌱 Self-Improvement', ids: ['22', '27'] }, // People & Blogs + Education
  tech_ai: { label: '💻 Tech & AI', ids: ['28'] }, // Tech & Science
}

const NicheFilter = ({ selectedNiches, onNicheToggle }) => {
  const handleNicheClick = (nicheKey) => {
    if (nicheKey === 'all') {
      onNicheToggle([])
    } else {
      const isSelected = selectedNiches.includes(nicheKey)
      if (isSelected) {
        onNicheToggle(selectedNiches.filter(n => n !== nicheKey))
      } else {
        onNicheToggle([...selectedNiches, nicheKey])
      }
    }
  }

  const isAllSelected = selectedNiches.length === 0

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ 
        color: 'var(--text-secondary)', 
        fontSize: '14px', 
        marginBottom: 8,
        fontWeight: 600 
      }}>
        Filter by niche:
      </div>
      <div style={{ 
        display: 'flex', 
        gap: 8, 
        flexWrap: 'wrap' 
      }}>
        {Object.entries(NICHE_CATEGORIES)
          .sort(([keyA, a], [keyB, b]) => {
            // Keep "all" first
            if (keyA === 'all') return -1;
            if (keyB === 'all') return 1;
            // Sort rest alphabetically by label (strip emoji)
            const labelA = a.label.replace(/[^\w\s]/g, '').trim();
            const labelB = b.label.replace(/[^\w\s]/g, '').trim();
            return labelA.localeCompare(labelB);
          })
          .map(([key, { label }]) => {
          const isSelected = key === 'all' ? isAllSelected : selectedNiches.includes(key)
          
          return (
            <button
              key={key}
              onClick={() => handleNicheClick(key)}
              style={{
                background: isSelected 
                  ? 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)'
                  : 'var(--bg-elevated)',
                color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: isSelected ? '0 2px 8px rgba(168, 85, 247, 0.3)' : 'none',
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.target.style.background = '#2A2A30'
                  e.target.style.color = 'var(--text-primary)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.target.style.background = 'var(--bg-elevated)'
                  e.target.style.color = 'var(--text-secondary)'
                }
              }}
            >
              {label}
            </button>
          )
        })}
      </div>
      {selectedNiches.length > 0 && (
        <div style={{ 
          color: 'var(--text-muted)', 
          fontSize: '12px', 
          marginTop: 8 
        }}>
          {selectedNiches.length} niche{selectedNiches.length > 1 ? 's' : ''} selected
        </div>
      )}
    </div>
  )
}

export default NicheFilter
