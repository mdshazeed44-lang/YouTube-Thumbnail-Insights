import React, { useState, useEffect, useMemo } from 'react'
import { useNiche } from '../../context/NicheContext'
import { filterByChannelSize } from '../../components/ChannelSizeFilter'
import { getNicheColor, getNicheStyle } from '../../utils/designHelpers'
import { detectPatterns } from '../../utils/patternDetector'

const TIER_COLORS = {
  'mega-viral': '#ff2d55',
  viral: '#ff9500',
  strong: '#30d158',
  notable: '#5ac8fa',
}

const formatNumber = (num) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const formatDate = (dateStr) => {
  if (!dateStr) return 'Unknown'
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return 'Never'
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return `${Math.floor(diffDays / 30)}mo ago`
}

const ChannelTopFormats = ({ outlierTitles }) => {
  const [expanded, setExpanded] = useState(false)
  
  const formats = useMemo(() => {
    if (!outlierTitles || outlierTitles.length < 2) return []
    // detectPatterns expects objects with .title and .multiplier
    const patterns = detectPatterns(outlierTitles)
    // Only show patterns with 2+ matches, take top 3
    return patterns.filter(p => p.count >= 2).slice(0, 3)
  }, [outlierTitles])

  if (formats.length === 0) return null

  const multiplierColor = (m) => {
    if (m >= 10) return '#eab308'
    if (m >= 5) return '#a855f7'
    return '#38bdf8'
  }

  return (
    <div style={{
      background: '#111827',
      border: '1px solid rgba(234, 179, 8, 0.15)',
      borderRadius: 10,
      marginBottom: 16,
      overflow: 'hidden',
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          padding: '12px 16px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14 }}>🧬</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#eab308' }}>Top Formats</span>
          <span style={{ fontSize: 12, color: '#64748b' }}>{formats.length} winning pattern{formats.length !== 1 ? 's' : ''}</span>
        </div>
        <svg
          width="14" height="14" viewBox="0 0 20 20" fill="#64748b"
          style={{ transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </div>

      {/* Always show top 3 as compact rows */}
      <div style={{ padding: '0 16px 12px' }}>
        {formats.map((fmt, i) => {
          const topExample = fmt.outliers?.sort((a, b) => b.multiplier - a.multiplier)[0]
          return (
            <div key={fmt.key} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 0',
              borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              gap: 10,
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <span style={{ fontSize: 13 }}>{fmt.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{fmt.name}</span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>{fmt.count}×</span>
                </div>
                {topExample && (
                  <div style={{
                    fontSize: 12, color: '#94a3b8', paddingLeft: 19,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    "{topExample.title}"
                  </div>
                )}
              </div>
              <span style={{
                background: multiplierColor(fmt.avgMultiplier) + '22',
                color: multiplierColor(fmt.avgMultiplier),
                padding: '3px 8px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                flexShrink: 0,
              }}>
                avg {fmt.avgMultiplier.toFixed(1)}×
              </span>
            </div>
          )
        })}
      </div>

      {/* Expanded: show all matching videos per format */}
      {expanded && (
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.06)',
          padding: '12px 16px',
          background: 'rgba(0,0,0,0.2)',
        }}>
          {formats.map((fmt) => (
            <div key={fmt.key} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#eab308', marginBottom: 6 }}>
                {fmt.icon} {fmt.name} — {fmt.count} videos, avg {fmt.avgMultiplier.toFixed(1)}×
              </div>
              {fmt.outliers.sort((a, b) => b.multiplier - a.multiplier).map((v, j) => (
                <div key={j} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '4px 0', fontSize: 12, gap: 8,
                  borderBottom: j < fmt.outliers.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none',
                }}>
                  <span style={{ color: '#e2e8f0', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {v.title}
                  </span>
                  <span style={{ color: '#64748b', flexShrink: 0 }}>{formatNumber(v.views)}</span>
                  <span style={{
                    color: multiplierColor(v.multiplier),
                    fontWeight: 700, fontFamily: 'var(--font-mono)', flexShrink: 0, minWidth: 36, textAlign: 'right',
                  }}>
                    {v.multiplier.toFixed(1)}×
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const OutliersRepeatWinners = () => {
  const { niche: globalNiche } = useNiche()
  const [allChannels, setAllChannels] = useState([])
  const [loading, setLoading] = useState(false)
  const [expandedChannel, setExpandedChannel] = useState(null)
  const [minOutliers, setMinOutliers] = useState(3)
  const [sortBy, setSortBy] = useState('outliers') // 'outliers' or 'multiplier'
  const [selectedNiche, setSelectedNiche] = useState('')
  const [channelSizeFilter, setChannelSizeFilter] = useState('all')
  const [availableNiches, setAvailableNiches] = useState([])

  // Set selected niche from global context on mount/change
  useEffect(() => {
    if (globalNiche) {
      setSelectedNiche(globalNiche)
    }
  }, [globalNiche])

  useEffect(() => {
    fetchChannels()
  }, [minOutliers])

  const fetchChannels = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/repeat-winners?min=${minOutliers}`)
      const data = await response.json()
      let channelData = data.channels || []
      
      // Extract unique niches for filter
      const niches = [...new Set(channelData.map(ch => ch.niche).filter(Boolean))]
      setAvailableNiches(niches)
      
      // Sort channels
      if (sortBy === 'multiplier') {
        channelData = channelData.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
      } else {
        channelData = channelData.sort((a, b) => b.outlier_count - a.outlier_count)
      }
      
      setAllChannels(channelData)
    } catch (error) {
      console.error('Failed to fetch repeat winners:', error)
      setAllChannels([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Re-sort when sortBy changes
    if (allChannels.length > 0) {
      const sorted = [...allChannels]
      if (sortBy === 'multiplier') {
        sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
      } else {
        sorted.sort((a, b) => b.outlier_count - a.outlier_count)
      }
      setAllChannels(sorted)
    }
  }, [sortBy])

  // Filter channels by selected niche and channel size
  let channels = selectedNiche
    ? allChannels.filter(ch => ch.niche === selectedNiche)
    : allChannels
  channels = filterByChannelSize(channels, channelSizeFilter)

  const toggleChannel = (channelId) => {
    setExpandedChannel(expandedChannel === channelId ? null : channelId)
  }

  const getTierBadgeColor = (tier) => {
    return TIER_COLORS[tier] || 'var(--text-muted)'
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '4px solid #1e1e2e',
          borderTop: '4px solid #a855f7',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)' }}>Loading channels...</p>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    )
  }

  return (
    <div>
      {/* Header & Filters */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Niche:</label>
            <select
              value={selectedNiche}
              onChange={(e) => setSelectedNiche(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="">All Niches</option>
              {availableNiches.map(niche => (
                <option key={niche} value={niche}>{niche}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Min Outliers:</label>
            <select
              value={minOutliers}
              onChange={(e) => setMinOutliers(parseInt(e.target.value))}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="3">3+</option>
              <option value="5">5+</option>
              <option value="10">10+</option>
              <option value="15">15+</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="outliers">Most Outliers</option>
              <option value="multiplier">Highest Multiplier</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Channel Size:</label>
            <select
              value={channelSizeFilter}
              onChange={(e) => setChannelSizeFilter(e.target.value)}
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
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
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          {channels.length} channel{channels.length !== 1 ? 's' : ''} with {minOutliers}+ outliers
          {selectedNiche && ` in ${selectedNiche}`}
        </p>
      </div>

      {/* Channel List */}
      {channels.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'var(--bg-card)',
          border: '1px solid #1e1e2e',
          borderRadius: 'var(--radius-card)',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>
            No channels found
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Try lowering the minimum outliers threshold
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {channels.map((channel, index) => (
            <div
              key={channel.channel_id}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid #1e1e2e',
                borderRadius: 'var(--radius-card)',
                overflow: 'hidden',
                transition: 'border-color 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--bg-elevated)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--bg-elevated)'}
            >
              {/* Channel Card Header */}
              <div
                onClick={() => toggleChannel(channel.channel_id)}
                style={{
                  padding: 20,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <span style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      minWidth: 32,
                    }}>
                      #{index + 1}
                    </span>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      {channel.channel_name}
                    </h3>
                    <span style={getNicheStyle(channel.niche)}>
                      {channel.niche}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 20, fontSize: 14, flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Outliers: </span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{channel.outlier_count}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Avg Multiplier: </span>
                      <span style={{ color: 'var(--success)', fontWeight: 700 }}>{channel.avg_multiplier}×</span>
                    </div>
                    {channel.last_scanned_at && (
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Last scanned: </span>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{formatTimeAgo(channel.last_scanned_at)}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div style={{
                  fontSize: 20,
                  color: 'var(--text-muted)',
                  transition: 'transform 0.2s',
                  transform: expandedChannel === channel.channel_id ? 'rotate(180deg)' : 'rotate(0deg)',
                }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>

              {/* Expanded: Top Formats + Outlier titles */}
              {expandedChannel === channel.channel_id && (
                <div style={{
                  borderTop: '1px solid #1e1e2e',
                  background: 'var(--bg-primary)',
                  padding: 20,
                }}>
                  <ChannelTopFormats outlierTitles={channel.outlier_titles} />
                  <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Outlier Videos:
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {channel.outlier_titles.map((video) => (
                      <div
                        key={video.video_id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: 16,
                          padding: 16,
                          background: 'var(--bg-card)',
                          border: '1px solid #1e1e2e',
                          borderRadius: 'var(--radius-badge)',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <a
                            href={`https://youtube.com/watch?v=${video.video_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontSize: 15,
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              textDecoration: 'none',
                              display: 'block',
                              marginBottom: 8,
                            }}
                            onMouseEnter={(e) => e.target.style.color = 'var(--accent)'}
                            onMouseLeave={(e) => e.target.style.color = 'var(--text-primary)'}
                          >
                            {video.title}
                          </a>
                          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                            <span>{formatNumber(video.views)} views</span>
                            <span>{formatDate(video.published_at)}</span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                          <span style={{
                            fontSize: 20,
                            fontWeight: 700,
                            color: 'var(--success)',
                          }}>
                            {video.multiplier.toFixed(1)}×
                          </span>
                          <span style={{
                            fontSize: 10,
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-badge)',
                            fontWeight: 700,
                            background: getTierBadgeColor(video.tier) + '22',
                            color: getTierBadgeColor(video.tier),
                            textTransform: 'uppercase',
                          }}>
                            {video.tier}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default OutliersRepeatWinners
