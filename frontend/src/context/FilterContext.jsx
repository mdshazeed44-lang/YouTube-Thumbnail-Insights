import React, { createContext, useContext, useState, useCallback, useMemo } from 'react'

const FilterContext = createContext()

const DEFAULT_FILTERS = {
  timeRange: 'all',
  multiplierRange: [],
  viewRange: 'all',
  niche: 'all',
  channelSize: 'all',
  sortBy: 'multiplier',
  searchQuery: '',
}

const MULTIPLIER_TIERS = {
  notable: { min: 3, max: 5 },
  strong: { min: 5, max: 10 },
  viral: { min: 10, max: 20 },
  mega: { min: 20, max: Infinity },
}

const TIME_RANGE_DAYS = {
  '1d': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '1y': 365,
}

const VIEW_RANGE_BOUNDS = {
  'under-100k': { min: 0, max: 100000 },
  '100k-500k': { min: 100000, max: 500000 },
  '500k-1m': { min: 500000, max: 1000000 },
  '1m+': { min: 1000000, max: Infinity },
}

const CHANNEL_SIZE_BOUNDS = {
  'under-100k': { min: 0, max: 100000 },
  '100k-500k': { min: 100000, max: 500000 },
  '500k-1m': { min: 500000, max: 1000000 },
  '1m-5m': { min: 1000000, max: 5000000 },
  '5m+': { min: 5000000, max: Infinity },
}

export const NICHE_LABELS = {
  tech_ai: 'Tech & AI',
  ai_programming: 'AI & Programming',
  business_finance: 'Business & Finance',
  marketing_creator: 'Marketing & Creator',
  cooking: 'Cooking',
  fitness: 'Fitness',
  finance_investing: 'Finance & Investing',
  self_improvement: 'Self Improvement',
  gaming: 'Gaming',
  travel: 'Travel',
  science: 'Science',
  cars: 'Cars',
  motivation: 'Motivation',
}

/**
 * Apply global filters to an array of video/outlier objects.
 * Handles missing fields gracefully — if a field is undefined, the item is NOT filtered out.
 */
export const applyGlobalFilters = (items, filters) => {
  if (!items || !Array.isArray(items)) return []

  let result = [...items]

  // Time range filter
  if (filters.timeRange && filters.timeRange !== 'all') {
    const days = TIME_RANGE_DAYS[filters.timeRange]
    if (days) {
      const cutoff = Date.now() - days * 86400000
      result = result.filter(item => {
        const dateStr = item.publishedAt || item.published_at
        if (!dateStr) return true // don't filter out items without date
        return new Date(dateStr).getTime() >= cutoff
      })
    }
  }

  // Multiplier range filter (multi-select OR logic)
  if (filters.multiplierRange && filters.multiplierRange.length > 0) {
    result = result.filter(item => {
      const m = item.multiplier
      if (m == null) return true // don't filter out items without multiplier
      return filters.multiplierRange.some(tierKey => {
        const tier = MULTIPLIER_TIERS[tierKey]
        return tier && m >= tier.min && m < tier.max
      })
    })
  }

  // View range filter
  if (filters.viewRange && filters.viewRange !== 'all') {
    const bounds = VIEW_RANGE_BOUNDS[filters.viewRange]
    if (bounds) {
      result = result.filter(item => {
        const v = item.views ?? item.viewCount
        if (v == null) return true
        return v >= bounds.min && v < bounds.max
      })
    }
  }

  // Niche filter
  if (filters.niche && filters.niche !== 'all') {
    result = result.filter(item => {
      const itemNiche = item.niche_id || item.niche || item.detected_niche
      if (!itemNiche) return true
      // Match against niche_id or label
      const nicheLabel = NICHE_LABELS[filters.niche]
      return itemNiche === filters.niche || 
             itemNiche === nicheLabel ||
             itemNiche.toLowerCase() === (nicheLabel || '').toLowerCase()
    })
  }

  // Channel size filter
  if (filters.channelSize && filters.channelSize !== 'all') {
    const bounds = CHANNEL_SIZE_BOUNDS[filters.channelSize]
    if (bounds) {
      result = result.filter(item => {
        const subs = item.subscriber_count ?? item.channel_subscribers ?? item.subscriberCount
        if (subs == null) return true
        return subs >= bounds.min && subs < bounds.max
      })
    }
  }

  // Search query
  if (filters.searchQuery && filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase().trim()
    result = result.filter(item => {
      const title = item.title || ''
      return title.toLowerCase().includes(q)
    })
  }

  // Sort
  if (filters.sortBy) {
    result.sort((a, b) => {
      switch (filters.sortBy) {
        case 'multiplier': return (b.multiplier || 0) - (a.multiplier || 0)
        case 'views': return (b.views ?? b.viewCount ?? 0) - (a.views ?? a.viewCount ?? 0)
        case 'newest': return new Date(b.publishedAt || b.published_at || 0) - new Date(a.publishedAt || a.published_at || 0)
        case 'oldest': return new Date(a.publishedAt || a.published_at || 0) - new Date(b.publishedAt || b.published_at || 0)
        default: return 0
      }
    })
  }

  return result
}

export const FilterProvider = ({ children }) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
  }, [])

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.timeRange !== 'all') count++
    if (filters.multiplierRange.length > 0) count++
    if (filters.viewRange !== 'all') count++
    if (filters.niche !== 'all') count++
    if (filters.channelSize !== 'all') count++
    if (filters.sortBy !== 'multiplier') count++
    if (filters.searchQuery.trim()) count++
    return count
  }, [filters])

  const value = {
    filters,
    updateFilter,
    resetFilters,
    activeFilterCount,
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
