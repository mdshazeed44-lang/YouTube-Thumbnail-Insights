import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

const GlobalFiltersContext = createContext()

const STORAGE_KEY = 'yta_global_filters'

const RECENCY_OPTIONS = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 365, label: '1 year' },
  { value: 0, label: 'All time' },
]

const VIEW_RANGE_OPTIONS = [
  { value: 'any', label: 'Any views', min: 0, max: null },
  { value: 'under-100k', label: 'Under 100K', min: 0, max: 100000 },
  { value: '100k-500k', label: '100K–500K', min: 100000, max: 500000 },
  { value: '500k-1m', label: '500K–1M', min: 500000, max: 1000000 },
  { value: '1m-5m', label: '1M–5M', min: 1000000, max: 5000000 },
  { value: '5m-plus', label: '5M+', min: 5000000, max: null },
]

const DEFAULTS = {
  recency: 0, // all time
  viewRange: 'any',
}

export const GlobalFiltersProvider = ({ children }) => {
  const [recency, setRecencyState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
      return saved?.recency ?? DEFAULTS.recency
    } catch { return DEFAULTS.recency }
  })

  const [viewRange, setViewRangeState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
      return saved?.viewRange ?? DEFAULTS.viewRange
    } catch { return DEFAULTS.viewRange }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ recency, viewRange }))
  }, [recency, viewRange])

  const setRecency = useCallback((val) => setRecencyState(val), [])
  const setViewRange = useCallback((val) => setViewRangeState(val), [])

  // Helper: get min/max views for the current viewRange
  const getViewBounds = useCallback(() => {
    const opt = VIEW_RANGE_OPTIONS.find(o => o.value === viewRange) || VIEW_RANGE_OPTIONS[0]
    return { minViews: opt.min, maxViews: opt.max }
  }, [viewRange])

  // Helper: build query string params for API calls
  const toQueryParams = useCallback(() => {
    const params = new URLSearchParams()
    if (recency > 0) params.set('days', recency)
    const { minViews, maxViews } = getViewBounds()
    if (minViews > 0) params.set('min_views', minViews)
    if (maxViews) params.set('max_views', maxViews)
    return params.toString()
  }, [recency, getViewBounds])

  // Helper: append global filter params to an existing URL
  const appendToUrl = useCallback((url) => {
    const extra = toQueryParams()
    if (!extra) return url
    const sep = url.includes('?') ? '&' : '?'
    return url + sep + extra
  }, [toQueryParams])

  const isDefault = recency === DEFAULTS.recency && viewRange === DEFAULTS.viewRange

  const reset = useCallback(() => {
    setRecencyState(DEFAULTS.recency)
    setViewRangeState(DEFAULTS.viewRange)
  }, [])

  return (
    <GlobalFiltersContext.Provider value={{
      recency, setRecency,
      viewRange, setViewRange,
      getViewBounds, toQueryParams, appendToUrl,
      isDefault, reset,
      RECENCY_OPTIONS, VIEW_RANGE_OPTIONS,
    }}>
      {children}
    </GlobalFiltersContext.Provider>
  )
}

export const useGlobalFilters = () => {
  const ctx = useContext(GlobalFiltersContext)
  if (!ctx) throw new Error('useGlobalFilters must be used within GlobalFiltersProvider')
  return ctx
}
