import React, { useState, useEffect } from 'react'
import { useFilters } from '../context/FilterContext'
import DualThumbSlider from './DualThumbSlider'

const FilterPanel = ({ isOpen, onClose, availableNiches = [] }) => {
  const { filters, updateFilters, applyFilters, resetFilters } = useFilters()
  
  const [localFilters, setLocalFilters] = useState(filters)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [presetName, setPresetName] = useState('')

  // Sync with context when panel opens
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(filters)
    }
  }, [isOpen, filters])

  const handleApply = () => {
    updateFilters(localFilters)
    applyFilters()
    onClose()
  }

  const handleReset = () => {
    resetFilters()
    setLocalFilters({
      minMultiplier: 3,
      maxMultiplier: 500,
      minViews: 1000,
      maxViews: 1000000000,
      minSubs: 0,
      maxSubs: 10000000,
      minPunch: 0,
      maxPunch: 50,
      dateRange: 'all',
      niches: [],
      layout: 'grid',
      columns: 4,
      videoType: 'longform',
      language: 'english',
      sortBy: 'multiplier',
      sortOrder: 'desc',
    })
  }

  const handleSavePreset = async () => {
    if (!presetName.trim()) return
    
    try {
      const response = await fetch('/api/saved-filters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: presetName.trim(),
          filter_config: JSON.stringify(localFilters),
        }),
      })
      
      if (response.ok) {
        setPresetName('')
        setShowSaveDialog(false)
        // Trigger refresh of saved filters
        window.dispatchEvent(new Event('filters-saved'))
      }
    } catch (error) {
      console.error('Failed to save filter preset:', error)
    }
  }

  const toggleNiche = (niche) => {
    setLocalFilters(prev => ({
      ...prev,
      niches: prev.niches.includes(niche)
        ? prev.niches.filter(n => n !== niche)
        : [...prev.niches, niche]
    }))
  }

  const formatViews = (num) => {
    if (num >= 1e9) return `${(num / 1e9).toFixed(1)}B`
    if (num >= 1e6) return `${(num / 1e6).toFixed(1)}M`
    if (num >= 1e3) return `${(num / 1e3).toFixed(0)}K`
    return num.toString()
  }

  const formatSubs = (num) => {
    if (num >= 1e6) return `${(num / 1e6).toFixed(1)}M`
    if (num >= 1e3) return `${(num / 1e3).toFixed(0)}K`
    return num.toString()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          zIndex: 999,
          animation: 'fadeIn 0.2s',
        }}
        onClick={onClose}
      />

      {/* Panel */}
      <div style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        maxWidth: 800,
        background: '#0d0d15',
        borderLeft: '1px solid #1e1e2e',
        zIndex: 1000,
        overflowY: 'auto',
        animation: 'slideInRight 0.3s',
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}>
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid #1e1e2e',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          background: '#0d0d15',
          zIndex: 10,
        }}>
          <div>
            <h2 style={{ 
              margin: 0, 
              fontSize: 24, 
              fontWeight: 700, 
              color: 'var(--text-primary)',
              marginBottom: 4 
            }}>
              🔍 Advanced Filters
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              Refine your outlier search
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 24,
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 8,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px', display: 'flex', gap: 24 }}>
          {/* Left Column: Search Filters */}
          <div style={{ flex: 1 }}>
            <h3 style={{ 
              fontSize: 16, 
              fontWeight: 700, 
              color: 'var(--text-primary)', 
              marginBottom: 20,
              marginTop: 0 
            }}>
              Search Filters
            </h3>

            {/* Multiplier Range */}
            <DualThumbSlider
              label="Multiplier Range"
              min={1}
              max={500}
              valueMin={localFilters.minMultiplier}
              valueMax={localFilters.maxMultiplier}
              onChange={(min, max) => setLocalFilters(prev => ({ 
                ...prev, 
                minMultiplier: min, 
                maxMultiplier: max 
              }))}
              formatLabel={(val) => `${val}x`}
              step={1}
            />

            {/* Views Range */}
            <DualThumbSlider
              label="Views Range"
              min={1000}
              max={1000000000}
              valueMin={localFilters.minViews}
              valueMax={localFilters.maxViews}
              onChange={(min, max) => setLocalFilters(prev => ({ 
                ...prev, 
                minViews: min, 
                maxViews: max 
              }))}
              formatLabel={formatViews}
              logarithmic={true}
            />

            {/* Subscriber Range */}
            <DualThumbSlider
              label="Subscriber Range"
              min={0}
              max={10000000}
              valueMin={localFilters.minSubs}
              valueMax={localFilters.maxSubs}
              onChange={(min, max) => setLocalFilters(prev => ({ 
                ...prev, 
                minSubs: min, 
                maxSubs: max 
              }))}
              formatLabel={formatSubs}
              logarithmic={false}
              step={10000}
            />

            {/* Punch Score Range */}
            <DualThumbSlider
              label="Punch Score Range"
              min={0}
              max={50}
              valueMin={localFilters.minPunch}
              valueMax={localFilters.maxPunch}
              onChange={(min, max) => setLocalFilters(prev => ({ 
                ...prev, 
                minPunch: min, 
                maxPunch: max 
              }))}
              formatLabel={(val) => `${val}x`}
              step={0.5}
            />

            {/* Publication Date */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: 'var(--text-secondary)', 
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Publication Date
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[
                  { value: 'all', label: 'All Time' },
                  { value: 'week', label: 'Last Week' },
                  { value: 'month', label: 'Last Month' },
                  { value: '3months', label: 'Last 3 Months' },
                  { value: '6months', label: 'Last 6 Months' },
                  { value: 'year', label: 'Last Year' },
                ].map(option => (
                  <button
                    key={option.value}
                    onClick={() => setLocalFilters(prev => ({ 
                      ...prev, 
                      dateRange: option.value 
                    }))}
                    style={{
                      background: localFilters.dateRange === option.value 
                        ? 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)' 
                        : 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      border: localFilters.dateRange === option.value 
                        ? '1px solid #a855f7' 
                        : '1px solid var(--border-default)',
                      padding: '8px 16px',
                      borderRadius: 'var(--radius-badge)',
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Niches */}
            {availableNiches.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <div style={{ 
                  fontSize: 13, 
                  fontWeight: 600, 
                  color: 'var(--text-secondary)', 
                  marginBottom: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Niches
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {availableNiches.map(niche => (
                    <button
                      key={niche}
                      onClick={() => toggleNiche(niche)}
                      style={{
                        background: localFilters.niches.includes(niche)
                          ? 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)'
                          : 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: localFilters.niches.includes(niche)
                          ? '1px solid #a855f7'
                          : '1px solid var(--border-default)',
                        padding: '8px 16px',
                        borderRadius: 'var(--radius-badge)',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      {niche}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: View Preferences */}
          <div style={{ width: 280 }}>
            <h3 style={{ 
              fontSize: 16, 
              fontWeight: 700, 
              color: 'var(--text-primary)', 
              marginBottom: 20,
              marginTop: 0 
            }}>
              View Preferences
            </h3>

            {/* Layout Toggle */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: 'var(--text-secondary)', 
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Layout
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setLocalFilters(prev => ({ ...prev, layout: 'grid' }))}
                  style={{
                    flex: 1,
                    background: localFilters.layout === 'grid' ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '10px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Grid
                </button>
                <button
                  onClick={() => setLocalFilters(prev => ({ ...prev, layout: 'list' }))}
                  style={{
                    flex: 1,
                    background: localFilters.layout === 'list' ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '10px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  List
                </button>
              </div>
            </div>

            {/* Columns */}
            {localFilters.layout === 'grid' && (
              <div style={{ marginBottom: 24 }}>
                <div style={{ 
                  fontSize: 13, 
                  fontWeight: 600, 
                  color: 'var(--text-secondary)', 
                  marginBottom: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Columns
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button
                    onClick={() => setLocalFilters(prev => ({ 
                      ...prev, 
                      columns: Math.max(2, prev.columns - 1) 
                    }))}
                    disabled={localFilters.columns <= 2}
                    style={{
                      background: 'var(--bg-elevated)',
                      color: localFilters.columns <= 2 ? '#4b5563' : 'var(--text-primary)',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: 'var(--radius-badge)',
                      fontSize: 18,
                      fontWeight: 600,
                      cursor: localFilters.columns <= 2 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    −
                  </button>
                  <span style={{ 
                    fontSize: 24, 
                    fontWeight: 700, 
                    color: 'var(--text-primary)',
                    minWidth: 40,
                    textAlign: 'center'
                  }}>
                    {localFilters.columns}
                  </span>
                  <button
                    onClick={() => setLocalFilters(prev => ({ 
                      ...prev, 
                      columns: Math.min(6, prev.columns + 1) 
                    }))}
                    disabled={localFilters.columns >= 6}
                    style={{
                      background: 'var(--bg-elevated)',
                      color: localFilters.columns >= 6 ? '#4b5563' : 'var(--text-primary)',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: 'var(--radius-badge)',
                      fontSize: 18,
                      fontWeight: 600,
                      cursor: localFilters.columns >= 6 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Video Type */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: 'var(--text-secondary)', 
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Video Type
              </div>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={localFilters.videoType === 'longform'}
                  onChange={(e) => setLocalFilters(prev => ({ 
                    ...prev, 
                    videoType: e.target.checked ? 'longform' : 'all' 
                  }))}
                  style={{ marginRight: 8, width: 18, height: 18 }}
                />
                <span style={{ color: 'var(--text-primary)', fontSize: 14 }}>Long form only</span>
              </label>
            </div>

            {/* Language */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: 'var(--text-secondary)', 
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Language
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setLocalFilters(prev => ({ ...prev, language: 'english' }))}
                  style={{
                    flex: 1,
                    background: localFilters.language === 'english' ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '10px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  English
                </button>
                <button
                  onClick={() => setLocalFilters(prev => ({ ...prev, language: 'all' }))}
                  style={{
                    flex: 1,
                    background: localFilters.language === 'all' ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '10px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  All
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{
          padding: '24px',
          borderTop: '1px solid #1e1e2e',
          display: 'flex',
          gap: 12,
          position: 'sticky',
          bottom: 0,
          background: '#0d0d15',
        }}>
          <button
            onClick={handleApply}
            style={{
              flex: 1,
              background: 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
              color: 'var(--text-primary)',
              border: 'none',
              padding: '14px',
              borderRadius: 'var(--radius-card)',
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
          >
            Apply Changes
          </button>
          
          <button
            onClick={handleReset}
            style={{
              background: 'transparent',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-default)',
              padding: '14px 24px',
              borderRadius: 'var(--radius-card)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reset Filters
          </button>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowSaveDialog(!showSaveDialog)}
              style={{
                background: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                padding: '14px 24px',
                borderRadius: 'var(--radius-card)',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              💾 Save
            </button>

            {showSaveDialog && (
              <div style={{
                position: 'absolute',
                bottom: '100%',
                right: 0,
                marginBottom: 8,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-card)',
                padding: 16,
                minWidth: 250,
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
              }}>
                <input
                  type="text"
                  placeholder="Preset name..."
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSavePreset()}
                  style={{
                    width: '100%',
                    background: '#0d0d15',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-badge)',
                    padding: '10px',
                    color: 'var(--text-primary)',
                    fontSize: 14,
                    marginBottom: 8,
                  }}
                  autoFocus
                />
                <button
                  onClick={handleSavePreset}
                  disabled={!presetName.trim()}
                  style={{
                    width: '100%',
                    background: presetName.trim() ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '8px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: presetName.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  Save Preset
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </>
  )
}

export default FilterPanel
