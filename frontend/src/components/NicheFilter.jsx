import React from 'react'

// Category ID mappings from YouTube API
export const NICHE_CATEGORIES = {
  all: { label: '🌐 All', ids: [] },
  tech: { label: '💻 Tech & Science', ids: ['28'] },
  gaming: { label: '🎮 Gaming', ids: ['20'] },
  education: { label: '📚 Education', ids: ['27'] },
  entertainment: { label: '🎬 Entertainment', ids: ['24'] },
  comedy: { label: '😂 Comedy', ids: ['23'] },
  music: { label: '🎵 Music', ids: ['10'] },
  news: { label: '📰 News & Politics', ids: ['25'] },
  howto: { label: '🛠️ Howto & Style', ids: ['26'] },
  sports: { label: '⚽ Sports', ids: ['17'] },
  people: { label: '👥 People & Blogs', ids: ['22'] },
  film: { label: '🎥 Film & Animation', ids: ['1'] },
  autos: { label: '🚗 Autos & Vehicles', ids: ['2'] },
  pets: { label: '🐾 Pets & Animals', ids: ['15'] },
  travel: { label: '✈️ Travel & Events', ids: ['19'] },
  nonprofit: { label: '🌍 Nonprofits & Activism', ids: ['29'] },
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
        color: '#9ca3af', 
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
                  : '#2a2a3e',
                color: isSelected ? '#fff' : '#9ca3af',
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
                  e.target.style.background = '#3a3a4e'
                  e.target.style.color = '#e5e7eb'
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.target.style.background = '#2a2a3e'
                  e.target.style.color = '#9ca3af'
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
          color: '#6b7280', 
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
