import React from 'react'
import NicheFilter, { NICHE_CATEGORIES } from './NicheFilter'
import PresetPacks from './PresetPacks'

const DiscoverSection = ({ 
  selectedNiches, 
  onNicheToggle, 
  onDiscover, 
  onPresetSelect, 
  scanning 
}) => {
  return (
    <div className="card" style={{ marginBottom: 24, padding: 32 }}>
      <h2 style={{ fontSize: '1.3rem', marginBottom: 8, textAlign: 'center' }}>
        🔥 Quick Discover
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 16, textAlign: 'center' }}>
        Auto-scan channels from today's trending to find the best outlier titles
      </p>
      
      <NicheFilter 
        selectedNiches={selectedNiches} 
        onNicheToggle={onNicheToggle} 
      />
      
      <div style={{ textAlign: 'center' }}>
        <button 
          className="btn" 
          onClick={onDiscover}
          style={{ 
            padding: '12px 32px', 
            fontSize: '1.1rem', 
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            marginTop: 8,
          }}
        >
          🔍 Discover Outliers from Trending
        </button>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 12 }}>
          {selectedNiches.length === 0 
            ? 'Scans ~30-40 channels • Excludes music & trailers • Takes ~1 minute'
            : `Scanning ${selectedNiches.map(n => NICHE_CATEGORIES[n].label).join(', ')} channels`
          }
        </p>
      </div>

      <PresetPacks 
        onSelectPreset={onPresetSelect} 
        disabled={scanning}
      />
    </div>
  )
}

export default DiscoverSection
