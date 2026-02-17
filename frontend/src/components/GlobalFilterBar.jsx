import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useFilters, NICHE_LABELS } from '../context/FilterContext'

const TIME_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: '1d', label: '24h' },
  { key: '7d', label: '7d' },
  { key: '30d', label: '30d' },
  { key: '90d', label: '90d' },
  { key: '1y', label: '1y' },
]

const MULTIPLIER_OPTIONS = [
  { key: 'notable', label: '3-5×', color: '#22c55e' },
  { key: 'strong', label: '5-10×', color: '#3b82f6' },
  { key: 'viral', label: '10-20×', color: '#a855f7' },
  { key: 'mega', label: '20×+', color: '#eab308' },
]

const VIEW_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'under-100k', label: '<100K' },
  { key: '100k-500k', label: '100K-500K' },
  { key: '500k-1m', label: '500K-1M' },
  { key: '1m+', label: '1M+' },
]

const CHANNEL_SIZE_OPTIONS = [
  { value: 'all', label: 'All Sizes' },
  { value: 'under-100k', label: 'Under 100K' },
  { value: '100k-500k', label: '100K-500K' },
  { value: '500k-1m', label: '500K-1M' },
  { value: '1m-5m', label: '1M-5M' },
  { value: '5m+', label: '5M+' },
]

const SORT_OPTIONS = [
  { value: 'multiplier', label: 'Multiplier ↓' },
  { value: 'views', label: 'Views ↓' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
]

const NICHE_OPTIONS = Object.entries(NICHE_LABELS).map(([id, label]) => ({ value: id, label }))

const toggleBtnBase = {
  padding: '4px 10px',
  fontSize: 11,
  fontWeight: 600,
  border: '1px solid #2A2A30',
  borderRadius: 5,
  background: 'transparent',
  color: '#8A8A94',
  cursor: 'pointer',
  transition: 'all 0.15s',
  whiteSpace: 'nowrap',
}

const selectStyle = {
  padding: '6px 10px',
  fontSize: 12,
  fontWeight: 600,
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 5,
  color: '#EAEAF0',
  cursor: 'pointer',
  outline: 'none',
  minWidth: 120,
}

const GlobalFilterBar = () => {
  const { filters, updateFilter, resetFilters, activeFilterCount } = useFilters()
  const [localSearch, setLocalSearch] = useState(filters.searchQuery)
  const debounceRef = useRef(null)

  // Debounced search
  const debouncedUpdate = useCallback((val) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateFilter('searchQuery', val)
    }, 300)
  }, [updateFilter])

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [])

  // Sync local search when filters reset
  useEffect(() => {
    setLocalSearch(filters.searchQuery)
  }, [filters.searchQuery])

  const handleSearchChange = (e) => {
    const val = e.target.value
    setLocalSearch(val)
    debouncedUpdate(val)
  }

  const toggleMultiplier = (key) => {
    const current = filters.multiplierRange
    const next = current.includes(key)
      ? current.filter(k => k !== key)
      : [...current, key]
    updateFilter('multiplierRange', next)
  }

  return (
    <div style={{
      background: '#141416',
      border: '1px solid #2A2A30',
      borderRadius: 8,
      padding: '10px 14px',
      marginBottom: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    }}>
      {/* Row 1: Toggle buttons */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Time Range */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }}>TIME</span>
          {TIME_OPTIONS.map(opt => (
            <button
              key={opt.key}
              onClick={() => updateFilter('timeRange', opt.key)}
              style={{
                ...toggleBtnBase,
                ...(filters.timeRange === opt.key ? {
                  background: '#B58AF6',
                  borderColor: '#B58AF6',
                  color: '#fff',
                } : {}),
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Multiplier */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }}>MULT</span>
          <button
            onClick={() => updateFilter('multiplierRange', [])}
            style={{
              ...toggleBtnBase,
              ...(filters.multiplierRange.length === 0 ? {
                background: '#B58AF6',
                borderColor: '#B58AF6',
                color: '#fff',
              } : {}),
            }}
          >
            All
          </button>
          {MULTIPLIER_OPTIONS.map(opt => {
            const active = filters.multiplierRange.includes(opt.key)
            return (
              <button
                key={opt.key}
                onClick={() => toggleMultiplier(opt.key)}
                style={{
                  ...toggleBtnBase,
                  ...(active ? {
                    background: opt.color,
                    borderColor: opt.color,
                    color: '#fff',
                  } : {}),
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        {/* View Range */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }}>VIEWS</span>
          {VIEW_OPTIONS.map(opt => (
            <button
              key={opt.key}
              onClick={() => updateFilter('viewRange', opt.key)}
              style={{
                ...toggleBtnBase,
                ...(filters.viewRange === opt.key ? {
                  background: '#B58AF6',
                  borderColor: '#B58AF6',
                  color: '#fff',
                } : {}),
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 2: Dropdowns + Search + Reset */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={filters.niche}
          onChange={(e) => updateFilter('niche', e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Niches</option>
          {NICHE_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <select
          value={filters.channelSize}
          onChange={(e) => updateFilter('channelSize', e.target.value)}
          style={selectStyle}
        >
          {CHANNEL_SIZE_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <select
          value={filters.sortBy}
          onChange={(e) => updateFilter('sortBy', e.target.value)}
          style={selectStyle}
        >
          {SORT_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 140 }}>
          <span style={{
            position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
            fontSize: 13, color: '#5A5A64', pointerEvents: 'none',
          }}>🔍</span>
          <input
            type="text"
            placeholder="Search titles..."
            value={localSearch}
            onChange={handleSearchChange}
            style={{
              width: '100%',
              padding: '6px 10px 6px 28px',
              fontSize: 12,
              background: '#1B1B1F',
              border: '1px solid #2A2A30',
              borderRadius: 5,
              color: '#EAEAF0',
              outline: 'none',
            }}
          />
        </div>

        {/* Reset */}
        {activeFilterCount > 0 && (
          <button
            onClick={() => { resetFilters(); setLocalSearch('') }}
            style={{
              position: 'relative',
              padding: '5px 12px',
              fontSize: 11,
              fontWeight: 600,
              background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 5,
              color: '#f87171',
              cursor: 'pointer',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            Reset
            <span style={{
              position: 'absolute',
              top: -6,
              right: -6,
              background: '#ef4444',
              color: '#fff',
              fontSize: 9,
              fontWeight: 700,
              width: 16,
              height: 16,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {activeFilterCount}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

export default GlobalFilterBar
