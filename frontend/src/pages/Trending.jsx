import React, { useState, useEffect } from 'react'
import { formatViews, timeAgo } from '../utils/format'
import ChannelSizeFilter, { filterByChannelSize } from '../components/ChannelSizeFilter'
import { useNavigate } from 'react-router-dom'
import { getNicheStyle, getMultiplierTier, getMultiplierBadgeBg } from '../utils/designHelpers'

const NICHE_ALL = 'All'

// Upgrade low-res YouTube thumbnails to hqdefault (480x360)
// Falls back to constructing URL from video ID if no thumbnail stored
const upgradeThumb = (url, videoId) => {
  if (!url && videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  if (!url) return null
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}

const Trending = () => {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedNiche, setSelectedNiche] = useState(NICHE_ALL)
  const [channelSizeFilter, setChannelSizeFilter] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true)
      else setLoading(true)
      const params = new URLSearchParams()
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

  useEffect(() => { fetchData() }, [])

  if (loading) {
    return (
      <div>
        <div style={{ marginBottom: 16 /* was 24px */ }}>
          <h1 style={{ margin: 0, marginBottom: 8 }}>
            Trending Now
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
            Trending Now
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
        bg: 'linear-gradient(135deg, #a855f7 0%, #B58AF6 100%)',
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
          Trending Now
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
          Videos going viral right now across YouTube
        </p>
      </div>

      {/* Filters */}
      <div style={{
        background: '#1B1B1F',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 'var(--radius-card)',
        padding: 16,
        marginBottom: 16,
      }}>
        <div style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: 12,
        }}>
          {/* Niche Filter */}
          <div>
            <label style={{ color: '#5A5A64', fontSize: 11, fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Niche
            </label>
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              style={{
                width: 'auto',
                minWidth: 120,
                maxWidth: 200,
                padding: '8px 12px',
                background: '#1B1B1F',
                border: '1px solid #3a3a4e',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                fontSize: 13,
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
          <div>
            <label style={{ color: '#5A5A64', fontSize: 11, fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Channel Size
            </label>
            <select
              value={channelSizeFilter}
              onChange={(e) => setChannelSizeFilter(e.target.value)}
              style={{
                width: 'auto',
                minWidth: 120,
                maxWidth: 200,
                padding: '8px 12px',
                background: '#1B1B1F',
                border: '1px solid #3a3a4e',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                fontSize: 13,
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

        {/* Stats & Refresh - inline */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0' }}>
          <p style={{ fontSize: 12, color: '#5A5A64', margin: 0 }}>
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
              padding: '4px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: refreshing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              if (!refreshing) e.target.style.background = '#B58AF6'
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
                background: '#1B1B1F',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 'var(--radius-card)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative',
              }}
              onClick={() => window.open(`https://youtube.com/watch?v=${outlier.id}`, '_blank')}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.3)'
                const button = e.currentTarget.querySelector('.score-button')
                if (button) button.style.opacity = '1'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
                const button = e.currentTarget.querySelector('.score-button')
                if (button) button.style.opacity = '0'
              }}
            >
              {/* Thumbnail */}
              <div style={{ position: 'relative', paddingBottom: '56.25%', background: '#1B1B1F' }}>
                  <img
                    src={upgradeThumb(outlier.thumbnail, outlier.id)}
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
                    background: getMultiplierBadgeBg(outlier.multiplier),
                    color: 'var(--text-primary)',
                    padding: '2px 8px',
                    borderRadius: 2,
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  }}>
                    {getMultiplierTier(outlier.multiplier)}
                  </div>
              </div>

              {/* Content */}
              <div style={{ padding: '8px 12px' }}>
                {/* Title with Heat Score */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                  <h3 style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    margin: 0,
                    lineHeight: 1.4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    flex: 1,
                  }}>
                    {outlier.title}
                  </h3>
                  {outlier.heat && (
                    <span style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#f59e0b',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}>
                      × {outlier.heat.toFixed(1)}
                    </span>
                  )}
                </div>

                {/* Badges */}
                {outlier.badges && outlier.badges.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                    {outlier.badges.map(badge => (
                      <span key={badge} style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: 2,
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        background: badge === 'OUTLIER' ? '#f59e0b' : '#8b5cf6',
                        color: badge === 'OUTLIER' ? '#000' : '#fff',
                      }}>
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                {/* Channel */}
                <p style={{
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  margin: '0 0 8px 0',
                }}>
                  {outlier.channelName}
                </p>

                {/* Stats Row - single line */}
                <div style={{
                  display: 'flex',
                  gap: 8,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}>
                  <span>👁 {formatViews(outlier.viewCount)}</span>
                  {publishedAgo && <span>📅 {publishedAgo}</span>}
                  {outlier.multiplier && (
                    <span style={{ color: '#fbbf24', fontWeight: 700 }}>
                      {outlier.multiplier.toFixed(1)}x
                    </span>
                  )}
                  {outlier.medianViews > 0 && (
                    <span>Channel avg: {formatViews(outlier.medianViews)}</span>
                  )}
                  {outlier.niche && (
                    <span style={getNicheStyle(outlier.niche)}>
                      {outlier.niche}
                    </span>
                  )}
                </div>

                {/* Score Button (only visible on hover) */}
                <button
                  className="score-button"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate('/scorer', { state: { title: outlier.title } })
                  }}
                  style={{
                    marginTop: 8,
                    width: '100%',
                    background: 'transparent',
                    color: '#8A8A94',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 'var(--radius-card)',
                    padding: '4px 12px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    opacity: 0,
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(255,255,255,0.05)'
                    e.target.style.color = 'var(--text-primary)'
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'transparent'
                    e.target.style.color = '#707070'
                  }}
                >
                  Score This Title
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
