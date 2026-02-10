import React from 'react'

const CHANNEL_SIZE_OPTIONS = [
  { id: 'all', label: 'All Sizes', min: 0, max: Infinity },
  { id: 'under-10k', label: 'Under 10K', min: 0, max: 10000 },
  { id: '10k-100k', label: '10K-100K', min: 10000, max: 100000 },
  { id: '100k-500k', label: '100K-500K', min: 100000, max: 500000 },
  { id: '500k-1m', label: '500K-1M', min: 500000, max: 1000000 },
  { id: '1m-plus', label: '1M+', min: 1000000, max: Infinity },
]

const ChannelSizeFilter = ({ value, onChange }) => {
  return (
    <div style={{ display: 'inline-block' }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          background: 'var(--bg-card)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          padding: '8px 12px',
          fontSize: 14,
          fontWeight: 600,
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        {CHANNEL_SIZE_OPTIONS.map(option => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export const filterByChannelSize = (items, sizeFilter) => {
  if (!sizeFilter || sizeFilter === 'all') return items

  const option = CHANNEL_SIZE_OPTIONS.find(o => o.id === sizeFilter)
  if (!option) return items

  return items.filter(item => {
    const subCount = item.subscriber_count || item.subscriberCount || 0
    return subCount >= option.min && subCount < option.max
  })
}

export { CHANNEL_SIZE_OPTIONS }
export default ChannelSizeFilter
