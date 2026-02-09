import { useState, useCallback } from 'react'
import { calculateOutliers } from '../utils/outlierCalculator'
import { NICHE_CATEGORIES } from '../components/NicheFilter'
import { filterChannelsByNiche, extractUniqueChannels } from '../utils/channelScanner'

const BATCH_SIZE = 5

/**
 * Custom hook encapsulating all outlier scan state and logic.
 */
export function useOutlierScan() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [selectedChannels, setSelectedChannels] = useState([])
  const [scanning, setScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0, channelName: '' })
  const [allOutliers, setAllOutliers] = useState([])
  const [channelMap, setChannelMap] = useState({})
  const [threshold, setThreshold] = useState(2)
  const [selectedNiches, setSelectedNiches] = useState([])
  const [scanMode, setScanMode] = useState('deep')
  const [medianViews, setMedianViews] = useState(null)

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return
    setSearchLoading(true)
    try {
      const response = await fetch(`/api/channels/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      setSearchResults(data.channels || [])
    } catch (error) {
      console.error('Search failed:', error)
      setSearchResults([])
    } finally {
      setSearchLoading(false)
    }
  }, [searchQuery])

  const handleSelectChannel = useCallback((channel) => {
    setSelectedChannels(prev => {
      if (prev.find(c => c.id === channel.id)) return prev
      return [...prev, channel]
    })
    setSearchResults([])
    setSearchQuery('')
  }, [])

  const handleRemoveChannel = useCallback((channelId) => {
    setSelectedChannels(prev => prev.filter(c => c.id !== channelId))
  }, [])

  const performDeepScan = async (channels, thresh) => {
    const allResults = []
    const channelData = {}
    let totalMedianViews = 0
    let validChannels = 0
    let completed = 0

    for (let i = 0; i < channels.length; i += BATCH_SIZE) {
      const batch = channels.slice(i, i + BATCH_SIZE)
      setScanProgress({ current: completed + 1, total: channels.length, channelName: batch.map(c => c.title).join(', ') })

      const results = await Promise.allSettled(batch.map(async (channel) => {
        const response = await fetch(`/api/channels/${channel.id}/videos?maxVideos=200`)
        const data = await response.json()
        if (data.videos && data.videos.length > 0) {
          const { medianViews: channelMedian, outliers } = calculateOutliers(data.videos, thresh)
          return { channel, channelMedian, outliers }
        }
        return null
      }))

      for (const result of results) {
        completed++
        if (result.status === 'fulfilled' && result.value) {
          const { channel, channelMedian, outliers } = result.value
          if (outliers.length > 0) {
            allResults.push(...outliers.map(o => ({ ...o, channelId: channel.id, channelName: channel.title, avgViews: channelMedian })))
            channelData[channel.id] = { name: channel.title, avgViews: channelMedian }
            totalMedianViews += channelMedian
            validChannels++
          }
        }
      }
      setScanProgress({ current: completed, total: channels.length, channelName: '' })
    }

    allResults.sort((a, b) => b.multiplier - a.multiplier)
    setAllOutliers(allResults)
    setChannelMap(channelData)
    setMedianViews(validChannels > 0 ? Math.round(totalMedianViews / validChannels) : null)
    setScanning(false)
  }

  const performQuickScan = async (channels, thresh) => {
    const allResults = []
    const channelData = {}
    let completed = 0

    for (let i = 0; i < channels.length; i += BATCH_SIZE) {
      const batch = channels.slice(i, i + BATCH_SIZE)
      setScanProgress({ current: completed + 1, total: channels.length, channelName: batch.map(c => c.title).join(', ') })

      const results = await Promise.allSettled(batch.map(async (channel) => {
        const response = await fetch(`/api/channels/${channel.id}/outliers?threshold=${thresh}`)
        return { channel, data: await response.json() }
      }))

      for (const result of results) {
        completed++
        if (result.status === 'fulfilled') {
          const { channel, data } = result.value
          if (data.outliers?.length > 0) {
            allResults.push(...data.outliers.map(o => ({ ...o, channelId: channel.id, channelName: channel.title, avgViews: data.avgViews })))
            channelData[channel.id] = { name: channel.title, avgViews: data.avgViews }
          }
        }
      }
      setScanProgress({ current: completed, total: channels.length, channelName: '' })
    }

    allResults.sort((a, b) => b.multiplier - a.multiplier)
    setAllOutliers(allResults)
    setChannelMap(channelData)
    setMedianViews(null)
    setScanning(false)
  }

  const performScan = useCallback(async (channels) => {
    setScanProgress({ current: 0, total: channels.length, channelName: '' })
    if (scanMode === 'deep') {
      await performDeepScan(channels, threshold)
    } else {
      await performQuickScan(channels, threshold)
    }
  }, [scanMode, threshold])

  const handleDiscover = useCallback(async () => {
    setScanning(true)
    setScanProgress({ current: 0, total: 0, channelName: 'Fetching trending channels...' })
    try {
      const trendingRes = await fetch('/api/trending')
      const trendingData = await trendingRes.json()
      let filteredVideos = (trendingData.videos || []).filter(v =>
        !['10', '1'].includes(v.categoryId) &&
        !/official\s*(music\s*)?video|trailer|teaser/i.test(v.title)
      )
      filteredVideos = filterChannelsByNiche(filteredVideos, selectedNiches, NICHE_CATEGORIES)
      const channels = extractUniqueChannels(filteredVideos)
      setSelectedChannels(channels)
      setScanProgress({ current: 0, total: channels.length, channelName: '' })
      if (scanMode === 'deep') await performDeepScan(channels, threshold)
      else await performQuickScan(channels, threshold)
    } catch (error) {
      console.error('Discovery failed:', error)
      setScanning(false)
    }
  }, [selectedNiches, scanMode, threshold])

  const handlePresetSelect = useCallback(async (key, preset) => {
    const channels = preset.channels.map(c => ({ id: c.id, title: c.title, thumbnail: '' }))
    setSelectedChannels(channels)
    setScanning(true)
    setScanProgress({ current: 0, total: channels.length, channelName: '' })
    if (scanMode === 'deep') await performDeepScan(channels, threshold)
    else await performQuickScan(channels, threshold)
  }, [scanMode, threshold])

  const handleScanAll = useCallback(async () => {
    if (selectedChannels.length === 0) return
    setScanning(true)
    setScanProgress({ current: 0, total: selectedChannels.length, channelName: '' })
    if (scanMode === 'deep') await performDeepScan(selectedChannels, threshold)
    else await performQuickScan(selectedChannels, threshold)
  }, [selectedChannels, scanMode, threshold])

  return {
    // Search
    searchQuery, setSearchQuery, searchResults, searchLoading,
    handleSearch, handleSelectChannel, handleRemoveChannel,
    // Channels
    selectedChannels, setSelectedChannels,
    // Scan config
    threshold, setThreshold, scanMode, setScanMode,
    selectedNiches, setSelectedNiches,
    // Scan state
    scanning, scanProgress, allOutliers, channelMap, medianViews,
    // Actions
    handleDiscover, handlePresetSelect, handleScanAll, performScan,
  }
}
