import React, { useState, useEffect } from 'react'

const RepeatWinners = () => {
  const [channels, setChannels] = useState([])
  const [formulas, setFormulas] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('channels') // 'channels' or 'formulas'
  const [expandedChannel, setExpandedChannel] = useState(null)
  const [expandedFormula, setExpandedFormula] = useState(null)
  const [minOutliers, setMinOutliers] = useState(3)
  const [days, setDays] = useState(90)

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

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Repeat Winners & Formula Catalog</h1>
        <p className="text-gray-400">
          Channels with multiple outliers & proven title formulas that work across niches
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-700">
        <button
          onClick={() => setActiveTab('channels')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'channels'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          Channel Leaderboard
        </button>
        <button
          onClick={() => setActiveTab('formulas')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'formulas'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          Title Formulas
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        {activeTab === 'channels' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Min Outliers:</label>
            <select
              value={minOutliers}
              onChange={(e) => setMinOutliers(parseInt(e.target.value))}
              className="bg-gray-800 text-white px-3 py-1 rounded"
            >
              <option value="3">3+</option>
              <option value="5">5+</option>
              <option value="10">10+</option>
            </select>
          </div>
        )}
        {activeTab === 'formulas' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Time Range:</label>
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              className="bg-gray-800 text-white px-3 py-1 rounded"
            >
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="180">Last 180 days</option>
            </select>
          </div>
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
                className="bg-gray-800 rounded-lg overflow-hidden"
              >
                {/* Channel Card Header */}
                <div
                  onClick={() => toggleChannel(channel.channel_id)}
                  className="p-5 cursor-pointer hover:bg-gray-750 transition-colors flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold text-white">{channel.channel_name}</h3>
                      <span className="px-3 py-1 bg-blue-600 text-white text-xs rounded-full">
                        {channel.niche}
                      </span>
                    </div>
                    <div className="flex gap-6 text-sm">
                      <div>
                        <span className="text-gray-400">Outliers: </span>
                        <span className="text-white font-bold">{channel.outlier_count}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Avg Multiplier: </span>
                        <span className="text-orange-400 font-bold">{channel.avg_multiplier}×</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-gray-400">
                    {expandedChannel === channel.channel_id ? '▼' : '▶'}
                  </div>
                </div>

                {/* Expanded: Show all outlier titles */}
                {expandedChannel === channel.channel_id && (
                  <div className="border-t border-gray-700 bg-gray-850 p-5">
                    <h4 className="text-sm font-semibold text-gray-300 mb-3">Outlier Videos:</h4>
                    <div className="space-y-3">
                      {channel.outlier_titles.map((video) => (
                        <div
                          key={video.video_id}
                          className="flex items-start justify-between gap-4 p-3 bg-gray-900 rounded"
                        >
                          <div className="flex-1">
                            <a
                              href={`https://youtube.com/watch?v=${video.video_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-white hover:text-blue-400 font-medium"
                            >
                              {video.title}
                            </a>
                            <div className="flex gap-4 mt-2 text-xs text-gray-400">
                              <span>{formatNumber(video.views)} views</span>
                              <span>{formatDate(video.published_at)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="text-orange-400 font-bold text-lg">
                              {video.multiplier.toFixed(1)}×
                            </span>
                            <span className={`px-2 py-1 text-xs rounded ${getTierBadgeColor(video.tier)}`}>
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
          {formulas.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              No title formulas found. Try adjusting the time range.
            </div>
          ) : (
            <div className="mb-4 text-sm text-gray-400">
              Found {formulas.length} proven title formulas
            </div>
          )}

          {formulas.map((formula, idx) => (
            <div
              key={idx}
              className="bg-gray-800 rounded-lg overflow-hidden"
            >
              {/* Formula Header */}
              <div
                onClick={() => toggleFormula(formula.formula_template)}
                className="p-5 cursor-pointer hover:bg-gray-750 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-bold text-white font-mono">
                    {formula.formula_template}
                  </h3>
                  <div className="text-gray-400">
                    {expandedFormula === formula.formula_template ? '▼' : '▶'}
                  </div>
                </div>
                <div className="flex gap-6 text-sm">
                  <div>
                    <span className="text-gray-400">Channels: </span>
                    <span className="text-blue-400 font-bold">{formula.channel_count}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Videos: </span>
                    <span className="text-white font-bold">{formula.video_count}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Avg Multiplier: </span>
                    <span className="text-orange-400 font-bold">{formula.avg_multiplier}×</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-3 flex-wrap">
                  {formula.niches.map((niche) => (
                    <span
                      key={niche}
                      className="px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded"
                    >
                      {niche}
                    </span>
                  ))}
                </div>
              </div>

              {/* Expanded: Show example titles */}
              {expandedFormula === formula.formula_template && (
                <div className="border-t border-gray-700 bg-gray-850 p-5">
                  <h4 className="text-sm font-semibold text-gray-300 mb-3">Example Titles:</h4>
                  <div className="space-y-3">
                    {formula.example_titles.map((video) => (
                      <div
                        key={video.video_id}
                        className="flex items-start justify-between gap-4 p-3 bg-gray-900 rounded"
                      >
                        <div className="flex-1">
                          <a
                            href={`https://youtube.com/watch?v=${video.video_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white hover:text-blue-400 font-medium"
                          >
                            {video.title}
                          </a>
                          <div className="flex gap-4 mt-2 text-xs text-gray-400">
                            <span>{video.channel_name}</span>
                            <span>{formatNumber(video.views)} views</span>
                          </div>
                        </div>
                        <span className="text-orange-400 font-bold text-lg">
                          {video.multiplier.toFixed(1)}×
                        </span>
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

export default RepeatWinners
