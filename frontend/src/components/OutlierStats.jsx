import React, { useState, useEffect } from 'react'

const OutlierStats = ({ outliers, channelsScanned, medianViews, channelMap, scannedChannelIds }) => {
  const [avgBaselineViews, setAvgBaselineViews] = useState(null)
  
  // A5: Calculate average baseline median views from database
  useEffect(() => {
    if (!medianViews && scannedChannelIds && scannedChannelIds.length > 0) {
      // Query database for average median_views
      const channelIdsParam = scannedChannelIds.join(',')
      fetch(`/api/channels/avg-median?channelIds=${encodeURIComponent(channelIdsParam)}`)
        .then(r => r.json())
        .then(data => {
          if (data.avgMedian && data.avgMedian > 0) {
            setAvgBaselineViews(data.avgMedian)
          }
        })
        .catch(err => console.error('Failed to fetch avg median:', err))
    } else if (medianViews) {
      setAvgBaselineViews(medianViews)
    }
  }, [medianViews, scannedChannelIds])

  if (!outliers || outliers.length === 0) return null

  const formatViews = (views) => {
    if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M'
    if (views >= 1000) return (views / 1000).toFixed(1) + 'K'
    return views.toString()
  }

  const avgMultiplier = (
    outliers.reduce((sum, o) => sum + o.multiplier, 0) / outliers.length
  ).toFixed(1)

  // Find optimal title length range (bracket with highest avg multiplier)
  const lengthBuckets = { '< 40': [], '40-60': [], '60-80': [], '80+': [] }
  outliers.forEach(o => {
    const len = o.title.length
    if (len < 40) lengthBuckets['< 40'].push(o)
    else if (len <= 60) lengthBuckets['40-60'].push(o)
    else if (len <= 80) lengthBuckets['60-80'].push(o)
    else lengthBuckets['80+'].push(o)
  })
  let bestBucket = ''
  let bestAvg = 0
  for (const [range, items] of Object.entries(lengthBuckets)) {
    if (items.length >= 2) {
      const avg = items.reduce((s, o) => s + o.multiplier, 0) / items.length
      if (avg > bestAvg) { bestAvg = avg; bestBucket = range }
    }
  }

  const stats = [
    { label: 'Total Outliers', value: outliers.length },
    { label: 'Avg Multiplier', value: avgMultiplier + 'x' },
    { label: 'Highest Multiplier', value: Math.max(...outliers.map(o => o.multiplier)).toFixed(1) + 'x' },
    { label: 'Channels Scanned', value: channelsScanned },
    { label: 'Avg Baseline Views', value: avgBaselineViews ? formatViews(avgBaselineViews) : 'Calculating...' },
    ...(bestBucket ? [{ label: 'Sweet Spot Length', value: bestBucket + ' chars' }] : []),
  ]

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
      gap: '16px',
      marginBottom: '32px',
    }}>
      {stats.map((stat, i) => (
        <div
          key={i}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '12px',
            padding: '20px',
            textAlign: 'center',
          }}
        >
          <div style={{
            fontSize: '28px',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px',
          }}>
            {stat.value}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600 }}>
            {stat.label}
          </div>
        </div>
      ))}
    </div>
  )
}

export default OutlierStats
