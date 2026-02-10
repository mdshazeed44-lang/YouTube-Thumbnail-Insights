import React, { useState, useEffect } from 'react'
import { useFilters } from '../context/FilterContext'

const SavedFilterPresets = () => {
  const { updateFilters, applyFilters } = useFilters()
  const [presets, setPresets] = useState([])
  const [loading, setLoading] = useState(true)

  const loadPresets = async () => {
    try {
      const response = await fetch('/api/saved-filters')
      if (response.ok) {
        const data = await response.json()
        setPresets(data.filters || [])
      }
    } catch (error) {
      console.error('Failed to load presets:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPresets()

    // Listen for new presets being saved
    const handleFiltersSaved = () => loadPresets()
    window.addEventListener('filters-saved', handleFiltersSaved)
    return () => window.removeEventListener('filters-saved', handleFiltersSaved)
  }, [])

  const handleApplyPreset = (preset) => {
    try {
      const config = JSON.parse(preset.filter_config)
      updateFilters(config)
      applyFilters()
    } catch (error) {
      console.error('Failed to apply preset:', error)
    }
  }

  const handleDeletePreset = async (id, e) => {
    e.stopPropagation()
    
    if (!confirm('Delete this filter preset?')) return

    try {
      const response = await fetch(`/api/saved-filters/${id}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        setPresets(prev => prev.filter(p => p.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete preset:', error)
    }
  }

  if (loading) return null
  if (presets.length === 0) return null

  return (
    <div style={{
      marginBottom: 16,
      padding: '12px 16px',
      background: 'var(--bg-card)',
      border: '1px solid #1e1e2e',
      borderRadius: 'var(--radius-card)',
    }}>
      <div style={{ 
        fontSize: 13, 
        fontWeight: 600, 
        color: 'var(--text-muted)',
        marginBottom: 10,
      }}>
        💾 Saved Presets:
      </div>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {presets.map(preset => (
          <div
            key={preset.id}
            onClick={() => handleApplyPreset(preset)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-primary)',
              padding: '8px 12px',
              borderRadius: 'var(--radius-badge)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--bg-card-hover)'
              e.currentTarget.style.borderColor = '#3a3a4e'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--bg-elevated)'
              e.currentTarget.style.borderColor = 'var(--bg-elevated)'
            }}
          >
            <span>{preset.name}</span>
            <button
              onClick={(e) => handleDeletePreset(preset.id, e)}
              style={{
                background: 'rgba(239, 68, 68, 0.2)',
                border: 'none',
                color: 'var(--danger)',
                width: 18,
                height: 18,
                borderRadius: '50%',
                cursor: 'pointer',
                fontSize: 12,
                lineHeight: 1,
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SavedFilterPresets
