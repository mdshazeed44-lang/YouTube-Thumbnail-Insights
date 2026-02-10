import React, { createContext, useContext, useState, useCallback } from 'react'

const FilterContext = createContext()

const DEFAULT_FILTERS = {
  // Search Filters
  minMultiplier: 3,
  maxMultiplier: 500,
  minViews: 1000,
  maxViews: 1000000000,
  minSubs: 0,
  maxSubs: 10000000,
  minPunch: 0,
  maxPunch: 50,
  dateRange: 'all', // all | 7d | 30d | 90d | 6mo | 1yr
  duration: 'all', // all | <5 | 5-15 | 15-30 | 30-60 | 60+
  niches: [], // array of niche strings
  
  // View Preferences
  layout: 'grid',
  columns: 4,
  videoType: 'longform',
  language: 'english',
  
  // Sorting
  sortBy: 'multiplier',
  sortOrder: 'desc',
}

export const FilterProvider = ({ children }) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [activeFilters, setActiveFilters] = useState({})

  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  const applyFilters = useCallback(() => {
    // Track which filters are active (different from defaults)
    const active = {}
    
    if (filters.minMultiplier !== DEFAULT_FILTERS.minMultiplier) {
      active.minMultiplier = filters.minMultiplier
    }
    if (filters.maxMultiplier !== DEFAULT_FILTERS.maxMultiplier) {
      active.maxMultiplier = filters.maxMultiplier
    }
    if (filters.minViews !== DEFAULT_FILTERS.minViews) {
      active.minViews = filters.minViews
    }
    if (filters.maxViews !== DEFAULT_FILTERS.maxViews) {
      active.maxViews = filters.maxViews
    }
    if (filters.minSubs !== DEFAULT_FILTERS.minSubs) {
      active.minSubs = filters.minSubs
    }
    if (filters.maxSubs !== DEFAULT_FILTERS.maxSubs) {
      active.maxSubs = filters.maxSubs
    }
    if (filters.minPunch !== DEFAULT_FILTERS.minPunch) {
      active.minPunch = filters.minPunch
    }
    if (filters.maxPunch !== DEFAULT_FILTERS.maxPunch) {
      active.maxPunch = filters.maxPunch
    }
    if (filters.dateRange !== DEFAULT_FILTERS.dateRange) {
      active.dateRange = filters.dateRange
    }
    if (filters.duration !== DEFAULT_FILTERS.duration) {
      active.duration = filters.duration
    }
    if (filters.niches.length > 0) {
      active.niches = filters.niches
    }
    
    setActiveFilters(active)
  }, [filters])

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setActiveFilters({})
  }, [])

  const removeFilter = useCallback((filterKey) => {
    if (filterKey === 'niches') {
      setFilters(prev => ({ ...prev, niches: [] }))
      setActiveFilters(prev => {
        const updated = { ...prev }
        delete updated.niches
        return updated
      })
    } else if (filterKey === 'dateRange') {
      setFilters(prev => ({ ...prev, dateRange: 'all' }))
      setActiveFilters(prev => {
        const updated = { ...prev }
        delete updated.dateRange
        return updated
      })
    } else if (filterKey === 'duration') {
      setFilters(prev => ({ ...prev, duration: 'all' }))
      setActiveFilters(prev => {
        const updated = { ...prev }
        delete updated.duration
        return updated
      })
    } else {
      setFilters(prev => ({ ...prev, [filterKey]: DEFAULT_FILTERS[filterKey] }))
      setActiveFilters(prev => {
        const updated = { ...prev }
        delete updated[filterKey]
        return updated
      })
    }
  }, [])

  const value = {
    filters,
    activeFilters,
    updateFilters,
    applyFilters,
    resetFilters,
    removeFilter,
    hasActiveFilters: Object.keys(activeFilters).length > 0,
  }

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
}

export const useFilters = () => {
  const context = useContext(FilterContext)
  if (!context) {
    throw new Error('useFilters must be used within a FilterProvider')
  }
  return context
}
