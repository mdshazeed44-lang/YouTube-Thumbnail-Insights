import React, { useState, useEffect } from 'react'
import { formatViews, timeAgo } from '../utils/format'
import ChannelSizeFilter, { filterByChannelSize } from '../components/ChannelSizeFilter'
import { useNavigate } from 'react-router-dom'

const NICHE_ALL = 'All'

const Trending = () => {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedNiche, setSelectedNiche] = useState(NICHE_ALL)
  const [channelSizeFilter, setChannelSizeFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('7') // days
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true)
      else setLoading(true)
      const params = new URLSearchParams({
        days: timeFilter,
      })
      if (refresh) params.append('refresh', '1')
      const url = `/api/outliers/trending?${params}`
      const res = await fetch(url)
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      setData(json)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { fetchData() }, [timeFilter])

  if (loading) {
    return (
      <div>
        <div style={{ marginBottom: 16 /* was 24px */ }}>
          <h1 style={{ margin: 0, marginBottom: 8 }}>
            🔥 Trending Now
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            Videos going viral right now across YouTube
          </p>
        </div>
        {/* Skeleton loading */}
        <div style={{ display: 'grid', gap: 12, /* was 16px */ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
          {[1,2,3,4].map(i => (
            <div key={i} className="skeleton" style={{ height: 200 }} />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data?.outliers?.length) {
    return (
      <div>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, marginBottom: 8 }}>
            🔥 Trending Now
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            Videos going viral right now across YouTube
          </p>
        </div>
        <div style={{
          background: 'var(--bg-card)', borderRadius: 'var(--radius-card)', padding: '60px',
          textAlign: 'center', border: '1px solid var(--border-default)',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>😕</div>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>
            {error || 'No trending data available'}
          </p>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Try adjusting the time range or check back later
          </p>
        </div>
      </div>
    )
  }

  // Deduplicate by video_id
  const deduplicatedOutliers = (() => {
    const videoIdMap = new Map()
    for (const outlier of data.outliers) {
      const existing = videoIdMap.get(outlier.id)
      if (!existing || outlier.viewCount > existing.viewCount) {
        videoIdMap.set(outlier.id, outlier)
      }
    }
    return Array.from(videoIdMap.values())
  })()

  const niches = [NICHE_ALL, ...new Set(deduplicatedOutliers.map(o => o.niche).filter(Boolean))]
  
  // Apply filters
  let filtered = selectedNiche === NICHE_ALL
    ? deduplicatedOutliers
    : deduplicatedOutliers.filter(o => o.niche === selectedNiche)
  filtered = filterByChannelSize(filtered, channelSizeFilter)

  const lastUpdated = data.lastUpdated ? timeAgo(data.lastUpdated) : null

  const tierStyle = (tier) => {
    const tierMap = {
      'mega-viral': {
        bg: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        label: 'Mega Viral',
        shadow: '0 0 15px rgba(251,191,36,0.5)',
      },
      'viral': {
        bg: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
        label: 'Viral',
        shadow: '0 4px 12px rgba(168,85,247,0.4)',
      },
      'strong': {
        bg: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
        label: 'Strong Outlier',
        shadow: '0 4px 12px rgba(59,130,246,0.4)',
      },
      'notable': {
        bg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        label: 'Channel Outlier',
        shadow: '0 4px 12px rgba(16,185,129,0.4)',
      },
    }
    return tierMap[tier] || { bg: '#374151', label: 'Outlier', shadow: 'none' }
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: 'var(--text-primary)' }}>
      {/* Header */}
      <div style={{ marginBottom: 16 /* was 24px */ }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)', margin: 0, marginBottom: 8 }}>
          🔥 Trending Now
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
          Videos going viral right now across YouTube
        </p>
      </div>

      {/* Filters */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-card)',
        padding: 16, /* was 20px */
        marginBottom: 16, /* was 24px */
      }}>
        <div style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: 16,
        }}>
          {/* Time Filter */}
          <div style={{ flex: '1 1 200px', minWidth: 200 }}>
            <label style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 8 }}>
              Time Range
            </label>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                background: '#0f0f1e',
                border: '1px solid #3a3a4e',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="1">Last 24 hours</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </div>

          {/* Niche Filter */}
          <div style={{ flex: '1 1 200px', minWidth: 200 }}>
            <label style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 8 }}>
              Niche
            </label>
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                background: '#0f0f1e',
                border: '1px solid #3a3a4e',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {niches.map(niche => (
                <option key={niche} value={niche}>{niche}</option>
              ))}
            </select>
          </div>

          {/* Channel Size Filter */}
          <div style={{ flex: '1 1 200px', minWidth: 200 }}>
            <label style={{ color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, display: 'block', marginBottom: 8 }}>
              Channel Size
            </label>
            <select
              value={channelSizeFilter}
              onChange={(e) => setChannelSizeFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                background: '#0f0f1e',
                border: '1px solid #3a3a4e',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="all">All Sizes</option>
              <option value="under-10k">Under 10K</option>
              <option value="10k-100k">10K-100K</option>
              <option value="100k-500k">100K-500K</option>
              <option value="500k-1m">500K-1M</option>
              <option value="1m-plus">1M+</option>
            </select>
          </div>
        </div>

        {/* Stats & Refresh */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            {filtered.length} trending video{filtered.length !== 1 ? 's' : ''}
            {lastUpdated && ` · Updated ${lastUpdated}`}
          </p>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            style={{
              background: refreshing ? '#374151' : 'var(--accent)',
              color: 'var(--text-primary)',
              border: 'none',
              borderRadius: 'var(--radius-card)',
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              cursor: refreshing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              if (!refreshing) e.target.style.background = '#9333ea'
            }}
            onMouseLeave={(e) => {
              if (!refreshing) e.target.style.background = 'var(--accent)'
            }}
          >
            {refreshing ? '🔄 Refreshing...' : '🔄 Refresh'}
          </button>
        </div>
      </div>

      {/* Video Grid - Larger Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
        gap: 20,
      }}>
        {filtered.map((outlier, idx) => {
          const tier = tierStyle(outlier.tier)
          const publishedAgo = outlier.publishedAt ? timeAgo(outlier.publishedAt) : null
          
          return (
            <div
              key={outlier.id || idx}
              style={{
                background: 'var(--bg-card)',
                border: '2px solid var(--border-default)',
                borderRadius: 'var(--radius-card)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: tier.shadow,
              }}
              onClick={() => window.open(`https://youtube.com/watch?v=${outlier.id}`, '_blank')}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = `${tier.shadow}, 0 8px 20px rgba(0,0,0,0.3)`
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = tier.shadow
              }}
            >
              {/* Thumbnail */}
              {outlier.thumbnail && (
                <div style={{ position: 'relative', paddingBottom: '56.25%', background: 'var(--bg-primary)' }}>
                  <img
                    src={outlier.thumbnail}
                    alt={outlier.title}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  {/* Tier Badge */}
                  <div style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    background: tier.bg,
                    color: 'var(--text-primary)',
                    padding: '6px 12px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  }}>
                    {tier.label}
                  </div>
                </div>
              )}

              {/* Content */}
              <div style={{ padding: 16 }}>
                {/* Title */}
                <h3 style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  margin: '0 0 8px 0',
                  lineHeight: 1.4,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>
                  {outlier.title}
                </h3>

                {/* Channel */}
                <p style={{
                  fontSize: 14,
                  color: 'var(--text-secondary)',
                  margin: '0 0 12px 0',
                }}>
                  {outlier.channelName}
                </p>

                {/* Why Trending Section */}
                <div style={{
                  background: '#0f0f1e',
                  borderRadius: 'var(--radius-card)',
                  padding: 12,
                  marginBottom: 12,
                }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                    Why trending?
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                      <span style={{ color: '#fbbf24', fontWeight: 700 }}>
                        {outlier.multiplier.toFixed(1)}x
                      </span>{' '}
                      above channel average
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      Channel avg: {formatViews(outlier.channelMedian || 0)} views
                    </div>
                  </div>
                </div>

                {/* Stats Row */}
                <div style={{
                  display: 'flex',
                  gap: 12,
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  flexWrap: 'wrap',
                }}>
                  <span>👁 {formatViews(outlier.viewCount)}</span>
                  {publishedAgo && <span>📅 {publishedAgo}</span>}
                  {outlier.niche && (
                    <span style={{
                      background: 'var(--bg-elevated)',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-badge)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}>
                      {outlier.niche}
                    </span>
                  )}
                </div>

                {/* Score Button (if available) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate('/scorer', { state: { title: outlier.title } })
                  }}
                  style={{
                    marginTop: 12,
                    width: '100%',
                    background: 'var(--accent)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-card)',
                    padding: '10px',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#9333ea'}
                  onMouseLeave={(e) => e.target.style.background = 'var(--accent)'}
                >
                  📊 Score This Title
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Trending
