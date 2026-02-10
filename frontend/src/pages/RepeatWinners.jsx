import React, { useState, useEffect } from 'react'
import { formatViews, timeAgo } from '../utils/format'

const RepeatWinners = () => {
  const [channels, setChannels] = useState([])
  const [formulas, setFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('channels') // 'channels' or 'formulas'
  const [expandedChannel, setExpandedChannel] = useState(null)
  const [expandedFormula, setExpandedFormula] = useState(null)
  const [minOutliers, setMinOutliers] = useState(3)
  const [days, setDays] = useState(90)
  const [sortBy, setSortBy] = useState('channels') // 'channels', 'videos', 'multiplier'

  // Fetch repeat winners
  const fetchChannels = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/repeat-winners?min=${minOutliers}`)
      const data = await response.json()
      setChannels(data.channels || [])
    } catch (error) {
      console.error('Failed to fetch repeat winners:', error)
      setChannels([])
    } finally {
      setLoading(false)
    }
  }

  // Fetch title formulas
  const fetchFormulas = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/title-formulas?days=${days}`)
      const data = await response.json()
      setFormulas(data.formulas || [])
    } catch (error) {
      console.error('Failed to fetch title formulas:', error)
      setFormulas([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'channels') {
      fetchChannels()
    } else {
      fetchFormulas()
    }
  }, [activeTab, minOutliers, days])

  const toggleChannel = (channelId) => {
    setExpandedChannel(expandedChannel === channelId ? null : channelId)
  }

  const toggleFormula = (formula) => {
    setExpandedFormula(expandedFormula === formula ? null : formula)
  }

  const getTierBadgeColor = (tier) => {
    switch (tier) {
      case 'mega-viral': return 'bg-purple-600 text-white'
      case 'viral': return 'bg-red-600 text-white'
      case 'strong': return 'bg-orange-600 text-white'
      case 'notable': return 'bg-yellow-600 text-white'
      default: return 'bg-gray-600 text-white'
    }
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

  // Get multiplier color
  const getMultiplierColor = (multiplier) => {
    if (multiplier >= 8) return '#10b981' // green
    if (multiplier >= 5) return '#f59e0b' // yellow/orange
    return '#6b7280' // gray
  }

  // Niche pill colors - consistent pastel colors
  const getNichePillStyle = (niche) => {
    const colors = {
      'Gaming': { bg: '#3b82f6', text: '#fff' },
      'Tech & AI': { bg: '#8b5cf6', text: '#fff' },
      'Self-Improvement': { bg: '#10b981', text: '#fff' },
      'Business & Finance': { bg: '#f59e0b', text: '#fff' },
      'Health & Fitness': { bg: '#ec4899', text: '#fff' },
      'Entertainment': { bg: '#f43f5e', text: '#fff' },
      'Education': { bg: '#06b6d4', text: '#fff' },
      'Food & Cooking': { bg: '#84cc16', text: '#fff' },
      'Travel': { bg: '#14b8a6', text: '#fff' },
      'Fashion & Beauty': { bg: '#a855f7', text: '#fff' },
      'Music': { bg: '#f97316', text: '#fff' },
      'Sports': { bg: '#22c55e', text: '#fff' },
      'Science': { bg: '#0ea5e9', text: '#fff' },
      'DIY & Crafts': { bg: '#eab308', text: '#fff' },
      'News & Politics': { bg: '#ef4444', text: '#fff' },
    }
    
    // Fallback for unknown niches
    return colors[niche] || { bg: '#4b5563', text: '#fff' }
  }

  // Sort formulas
  const sortedFormulas = [...formulas].sort((a, b) => {
    switch (sortBy) {
      case 'channels':
        return b.channel_count - a.channel_count
      case 'videos':
        return b.video_count - a.video_count
      case 'multiplier':
        return parseFloat(b.avg_multiplier) - parseFloat(a.avg_multiplier)
      default:
        return 0
    }
  })

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Repeat Winners & Formula Catalog</h1>
        <p className="text-gray-400">
          Channels with multiple outliers & proven title formulas that work across niches
        </p>
      </div>

      {/* Tabs - Styled buttons */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setActiveTab('channels')}
          style={{
            padding: '12px 24px',
            fontWeight: 600,
            fontSize: '14px',
            borderRadius: '8px',
            border: activeTab === 'channels' ? 'none' : '1px solid #3a3a4e',
            background: activeTab === 'channels' 
              ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)' 
              : 'transparent',
            color: activeTab === 'channels' ? '#fff' : '#9ca3af',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            if (activeTab !== 'channels') {
              e.target.style.borderColor = '#a855f7'
              e.target.style.color = '#e5e7eb'
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'channels') {
              e.target.style.borderColor = '#3a3a4e'
              e.target.style.color = '#9ca3af'
            }
          }}
        >
          Channel Leaderboard
        </button>
        <button
          onClick={() => setActiveTab('formulas')}
          style={{
            padding: '12px 24px',
            fontWeight: 600,
            fontSize: '14px',
            borderRadius: '8px',
            border: activeTab === 'formulas' ? 'none' : '1px solid #3a3a4e',
            background: activeTab === 'formulas' 
              ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)' 
              : 'transparent',
            color: activeTab === 'formulas' ? '#fff' : '#9ca3af',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            if (activeTab !== 'formulas') {
              e.target.style.borderColor = '#a855f7'
              e.target.style.color = '#e5e7eb'
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'formulas') {
              e.target.style.borderColor = '#3a3a4e'
              e.target.style.color = '#9ca3af'
            }
          }}
        >
          Title Formulas
        </button>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '16px',
        marginBottom: '24px',
        background: '#1a1a2e',
        border: '1px solid #2a2a3e',
        borderRadius: '12px',
        padding: '16px',
        flexWrap: 'wrap',
      }}>
        {activeTab === 'channels' && (
          <div style={{ flex: '1 1 200px' }}>
            <label style={{ 
              display: 'block',
              color: '#9ca3af', 
              fontSize: '14px',
              fontWeight: 600,
              marginBottom: '8px',
            }}>
              Min Outliers:
            </label>
            <select
              value={minOutliers}
              onChange={(e) => setMinOutliers(parseInt(e.target.value))}
              style={{
                width: '100%',
                background: '#0f0f1e',
                color: '#e5e7eb',
                border: '1px solid #3a3a4e',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '14px',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="3">3+</option>
              <option value="5">5+</option>
              <option value="10">10+</option>
            </select>
          </div>
        )}
        
        {activeTab === 'formulas' && (
          <>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ 
                display: 'block',
                color: '#9ca3af', 
                fontSize: '14px',
                fontWeight: 600,
                marginBottom: '8px',
              }}>
                Time Range:
              </label>
              <select
                value={days}
                onChange={(e) => setDays(parseInt(e.target.value))}
                style={{
                  width: '100%',
                  background: '#0f0f1e',
                  color: '#e5e7eb',
                  border: '1px solid #3a3a4e',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="180">Last 180 days</option>
              </select>
            </div>

            <div style={{ flex: '1 1 200px' }}>
              <label style={{ 
                display: 'block',
                color: '#9ca3af', 
                fontSize: '14px',
                fontWeight: 600,
                marginBottom: '8px',
              }}>
                Sort By:
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  background: '#0f0f1e',
                  color: '#e5e7eb',
                  border: '1px solid #3a3a4e',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="channels">Channels (cross-niche reach)</option>
                <option value="videos">Videos (most examples)</option>
                <option value="multiplier">Avg Multiplier (highest first)</option>
              </select>
            </div>
          </>
        )}
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <p className="mt-4 text-gray-400">Loading...</p>
        </div>
      )}

      {/* Channel Leaderboard */}
      {!loading && activeTab === 'channels' && (
        <div className="space-y-4">
          {channels.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              No channels found with {minOutliers}+ outliers. Try lowering the threshold.
            </div>
          ) : (
            channels.map((channel) => (
              <div
                key={channel.channel_id}
                style={{
                  background: '#1a1a2e',
                  border: '1px solid #2a2a3e',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.2s',
                }}
              >
                {/* Channel Card Header */}
                <div
                  onClick={() => toggleChannel(channel.channel_id)}
                  style={{
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#1f1f35'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'flex-start', 
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                        <h3 style={{ 
                          fontSize: '20px', 
                          fontWeight: 700,
                          color: '#fff',
                          margin: 0,
                        }}>
                          {channel.channel_name}
                        </h3>
                        <span style={{
                          padding: '4px 12px',
                          background: '#3b82f6',
                          color: '#fff',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '12px',
                        }}>
                          {channel.niche}
                        </span>
                      </div>
                      
                      <div style={{ 
                        display: 'flex', 
                        gap: '20px', 
                        fontSize: '14px',
                        flexWrap: 'wrap',
                      }}>
                        <div>
                          <span style={{ color: '#9ca3af' }}>Outliers: </span>
                          <span style={{ color: '#fff', fontWeight: 700 }}>{channel.outlier_count}</span>
                        </div>
                        <div>
                          <span style={{ color: '#9ca3af' }}>Avg Multiplier: </span>
                          <span style={{ 
                            color: getMultiplierColor(parseFloat(channel.avg_multiplier)),
                            fontWeight: 700,
                          }}>
                            {channel.avg_multiplier}×
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Chevron icon */}
                    <div style={{ 
                      color: '#6b7280',
                      transition: 'transform 0.2s',
                      transform: expandedChannel === channel.channel_id ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Expanded: Show all outlier titles */}
                {expandedChannel === channel.channel_id && (
                  <div style={{ 
                    borderTop: '1px solid #2a2a3e',
                    background: '#0f0f1e',
                    padding: '20px',
                  }}>
                    <h4 style={{ 
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#9ca3af',
                      marginBottom: '16px',
                      marginTop: 0,
                    }}>
                      Outlier Videos:
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {channel.outlier_titles.map((video) => (
                        <div
                          key={video.video_id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: '16px',
                            padding: '16px',
                            background: '#1a1a2e',
                            border: '1px solid #2a2a3e',
                            borderRadius: '8px',
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <a
                              href={`https://youtube.com/watch?v=${video.video_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#e5e7eb',
                                fontWeight: 600,
                                fontSize: '15px',
                                textDecoration: 'none',
                                display: 'block',
                                marginBottom: '8px',
                                transition: 'color 0.2s',
                              }}
                              onMouseEnter={(e) => e.target.style.color = '#a855f7'}
                              onMouseLeave={(e) => e.target.style.color = '#e5e7eb'}
                            >
                              {video.title}
                            </a>
                            <div style={{ 
                              display: 'flex', 
                              gap: '12px', 
                              fontSize: '13px',
                              color: '#6b7280',
                              flexWrap: 'wrap',
                            }}>
                              <span>{formatNumber(video.views)} views</span>
                              <span>•</span>
                              <span>{formatDate(video.published_at)}</span>
                            </div>
                          </div>
                          
                          <div style={{ 
                            display: 'flex', 
                            flexDirection: 'column',
                            alignItems: 'flex-end',
                            gap: '8px',
                            flexShrink: 0,
                          }}>
                            <span style={{ 
                              color: getMultiplierColor(video.multiplier),
                              fontWeight: 700,
                              fontSize: '18px',
                            }}>
                              {video.multiplier.toFixed(1)}×
                            </span>
                            <span style={{
                              padding: '4px 10px',
                              fontSize: '11px',
                              fontWeight: 600,
                              borderRadius: '12px',
                              background: video.tier === 'mega-viral' ? '#9333ea' :
                                         video.tier === 'viral' ? '#dc2626' :
                                         video.tier === 'strong' ? '#f59e0b' : '#6b7280',
                              color: '#fff',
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
            ))
          )}
        </div>
      )}

      {/* Formula Catalog */}
      {!loading && activeTab === 'formulas' && (
        <div className="space-y-4">
          {sortedFormulas.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              No title formulas found. Try adjusting the time range.
            </div>
          ) : (
            <div style={{ marginBottom: '16px', fontSize: '14px', color: '#9ca3af' }}>
              Found {sortedFormulas.length} proven title formulas
            </div>
          )}

          {sortedFormulas.map((formula, idx) => {
            const isCrossNiche = formula.niches.length >= 5
            
            return (
              <div
                key={idx}
                style={{
                  background: '#1a1a2e',
                  border: isCrossNiche ? '2px solid #f59e0b' : '1px solid #2a2a3e',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.2s',
                  position: 'relative',
                }}
              >
                {isCrossNiche && (
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                    color: '#fff',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    boxShadow: '0 2px 8px rgba(251, 191, 36, 0.4)',
                  }}>
                    🔥 Cross-Niche Hit
                  </div>
                )}
                
                {/* Formula Header */}
                <div
                  onClick={() => toggleFormula(formula.formula_template)}
                  style={{
                    padding: '20px',
                    paddingRight: isCrossNiche ? '160px' : '20px',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#1f1f35'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ 
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '16px',
                    marginBottom: '16px',
                  }}>
                    <h3 style={{ 
                      fontSize: '22px',
                      fontWeight: 700,
                      color: '#fff',
                      fontFamily: 'monospace',
                      margin: 0,
                      flex: 1,
                      lineHeight: 1.4,
                    }}>
                      {formula.formula_template}
                    </h3>
                    
                    {/* Chevron icon */}
                    <div style={{ 
                      color: '#6b7280',
                      transition: 'transform 0.2s',
                      transform: expandedFormula === formula.formula_template ? 'rotate(180deg)' : 'rotate(0deg)',
                      flexShrink: 0,
                    }}>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  
                  <div style={{ 
                    display: 'flex',
                    gap: '20px',
                    fontSize: '14px',
                    marginBottom: '16px',
                    flexWrap: 'wrap',
                  }}>
                    <div>
                      <span style={{ color: '#9ca3af' }}>Channels: </span>
                      <span style={{ color: '#3b82f6', fontWeight: 700 }}>{formula.channel_count}</span>
                    </div>
                    <div>
                      <span style={{ color: '#9ca3af' }}>Videos: </span>
                      <span style={{ color: '#e5e7eb', fontWeight: 700 }}>{formula.video_count}</span>
                    </div>
                    <div>
                      <span style={{ color: '#9ca3af' }}>Avg: </span>
                      <span style={{ 
                        color: getMultiplierColor(parseFloat(formula.avg_multiplier)),
                        fontWeight: 700,
                      }}>
                        {formula.avg_multiplier}×
                      </span>
                    </div>
                  </div>
                  
                  {/* Niche pills */}
                  <div style={{ 
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}>
                    {formula.niches.map((niche) => {
                      const pillStyle = getNichePillStyle(niche)
                      return (
                        <span
                          key={niche}
                          style={{
                            padding: '6px 12px',
                            background: pillStyle.bg,
                            color: pillStyle.text,
                            fontSize: '12px',
                            fontWeight: 600,
                            borderRadius: '14px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {niche}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {/* Expanded: Show example titles grouped by channel */}
                {expandedFormula === formula.formula_template && (
                  <div style={{ 
                    borderTop: '1px solid #2a2a3e',
                    background: '#0f0f1e',
                    padding: '20px',
                  }}>
                    <h4 style={{ 
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#9ca3af',
                      marginBottom: '16px',
                      marginTop: 0,
                    }}>
                      Example Titles:
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {formula.example_titles.map((video) => (
                        <div
                          key={video.video_id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: '16px',
                            padding: '16px',
                            background: '#1a1a2e',
                            border: '1px solid #2a2a3e',
                            borderRadius: '8px',
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <a
                              href={`https://youtube.com/watch?v=${video.video_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#e5e7eb',
                                fontWeight: 600,
                                fontSize: '15px',
                                textDecoration: 'none',
                                display: 'block',
                                marginBottom: '8px',
                                transition: 'color 0.2s',
                              }}
                              onMouseEnter={(e) => e.target.style.color = '#a855f7'}
                              onMouseLeave={(e) => e.target.style.color = '#e5e7eb'}
                            >
                              {video.title}
                            </a>
                            <div style={{ 
                              display: 'flex',
                              gap: '12px',
                              fontSize: '13px',
                              color: '#6b7280',
                              flexWrap: 'wrap',
                            }}>
                              <span style={{ fontWeight: 600 }}>{video.channel_name}</span>
                              <span>•</span>
                              <span>{formatViews ? formatViews(video.views) : formatNumber(video.views)} views</span>
                              <span>•</span>
                              <span>{timeAgo ? timeAgo(video.published_at) : formatDate(video.published_at)}</span>
                            </div>
                          </div>
                          
                          <span style={{ 
                            color: getMultiplierColor(video.multiplier),
                            fontWeight: 700,
                            fontSize: '18px',
                            flexShrink: 0,
                          }}>
                            {video.multiplier.toFixed(1)}×
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default RepeatWinners
