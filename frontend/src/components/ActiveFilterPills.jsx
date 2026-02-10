import React from 'react'
import { useFilters } from '../context/FilterContext'

const ActiveFilterPills = () => {
  const { activeFilters, removeFilter, resetFilters, hasActiveFilters } = useFilters()

  if (!hasActiveFilters) return null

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

  const getFilterLabel = (key, value) => {
    switch (key) {
      case 'minMultiplier':
        return `Multiplier: ${value}x+`
      case 'maxMultiplier':
        return `Multiplier: Under ${value}x`
      case 'minViews':
        return `Views: ${formatViews(value)}+`
      case 'maxViews':
        return `Views: Under ${formatViews(value)}`
      case 'minSubs':
        return `Subs: ${formatSubs(value)}+`
      case 'maxSubs':
        return `Subs: Under ${formatSubs(value)}`
      case 'minPunch':
        return `Punch: ${value}x+`
      case 'maxPunch':
        return `Punch: Under ${value}x`
      case 'dateRange':
        const labels = {
          week: 'Last Week',
          month: 'Last Month',
          '3months': 'Last 3 Months',
          '6months': 'Last 6 Months',
          year: 'Last Year',
        }
        return labels[value] || value
      case 'niches':
        return `Niches: ${value.join(', ')}`
      default:
        return `${key}: ${value}`
    }
  }

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8,
      alignItems: 'center',
      marginBottom: 16,
      padding: '12px 16px',
      background: 'var(--bg-card)',
      border: '1px solid #1e1e2e',
      borderRadius: 'var(--radius-card)',
    }}>
      <span style={{ 
        fontSize: 13, 
        fontWeight: 600, 
        color: 'var(--text-muted)',
        marginRight: 4,
      }}>
        Active Filters:
      </span>

      {Object.entries(activeFilters).map(([key, value]) => (
        <div
          key={key}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
            color: 'var(--text-primary)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-badge)',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <span>{getFilterLabel(key, value)}</span>
          <button
            onClick={() => removeFilter(key)}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: 'var(--text-primary)',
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
          >
            ×
          </button>
        </div>
      ))}

      <button
        onClick={resetFilters}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--text-secondary)',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          textDecoration: 'underline',
          marginLeft: 8,
        }}
      >
        Clear all
      </button>
    </div>
  )
}

export default ActiveFilterPills
