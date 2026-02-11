import React, { useState, useCallback, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
import { useFilters } from '../../context/FilterContext'
import ChannelInput from '../../components/ChannelInput'
import OutlierCard from '../../components/OutlierCard'
import OutlierStats from '../../components/OutlierStats'
import PatternAnalysis from '../../components/PatternAnalysis'
import DiscoverSection from '../../components/DiscoverSection'
import OutlierOfTheDay from '../../components/OutlierOfTheDay'
import ThresholdControl from '../../components/ThresholdControl'
import ProvenPatterns from '../../components/ProvenPatterns'
import RepeatWinners from '../../components/RepeatWinners'
import CrossNicheOpportunities from '../../components/CrossNicheOpportunities'
import WordHeatmap from '../../components/WordHeatmap'
import TitleBlueprints from '../../components/TitleBlueprints'
import SwipeFileButton from '../../components/SwipeFileButton'
import SwipeFilePanel from '../../components/SwipeFilePanel'
import FilterPanel from '../../components/FilterPanel'
import AdvancedFilterPanel from '../../components/AdvancedFilterPanel'
import ActiveFilterPills from '../../components/ActiveFilterPills'
import SavedFilterPresets from '../../components/SavedFilterPresets'
import ChannelSizeFilter, { filterByChannelSize } from '../../components/ChannelSizeFilter'
import { NICHE_CATEGORIES } from '../../components/NicheFilter'
import { filterChannelsByNiche, extractUniqueChannels } from '../../utils/channelScanner'
import { calculateOutliers, filterOutliersByTime, sortOutliers } from '../../utils/outlierCalculator'
import { getSwipeFile } from '../../utils/swipeFile'
import ChannelImport from '../../components/ChannelImport'

const OutlierScanner = () => {
  const { niche: globalNiche } = useNiche()
  const { filters } = useFilters()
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
  const [scanMode, setScanMode] = useState('deep') // 'quick' or 'deep'
  const [timeFilter, setTimeFilter] = useState('all')
  const [sortBy, setSortBy] = useState('multiplier') // Default: Multiplier (highest first)
  const [channelSizeFilter, setChannelSizeFilter] = useState('all')
  const [medianViews, setMedianViews] = useState(null)
  const [swipeFileOpen, setSwipeFileOpen] = useState(false)
  const [swipeFileItems, setSwipeFileItems] = useState(() => getSwipeFile())
  const [userNiche, setUserNiche] = useState('')
  // BUGFIX #6: Scan summary state
  const [scanSummary, setScanSummary] = useState(null)
  // Scanner presets
  const [presets, setPresets] = useState([])
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [presetName, setPresetName] = useState('')
  // Filter panel state
  const [filterPanelOpen, setFilterPanelOpen] = useState(false)
  const [availableNiches, setAvailableNiches] = useState([])
  // Result tabs state
  const [activeResultTab, setActiveResultTab] = useState('videos')

  const refreshSwipeFile = useCallback(() => {
    setSwipeFileItems(getSwipeFile())
  }, [])

  // Listen for swipe file changes from any component (OutlierCard, ProvenPatterns, etc.)
  useEffect(() => {
    window.addEventListener('swipefile-changed', refreshSwipeFile)
    return () => window.removeEventListener('swipefile-changed', refreshSwipeFile)
  }, [refreshSwipeFile])

  // Pre-fill with global niche when it changes or on mount
  useEffect(() => {
    if (globalNiche) {
      setUserNiche(globalNiche)
    }
  }, [globalNiche])

  // Clear discovered channels when niche input is cleared
  useEffect(() => {
    if (!userNiche.trim()) {
      setSelectedChannels([])
      setAllOutliers([])
      setChannelMap({})
      setScanSummary(null)
    }
  }, [userNiche])

  // Extract unique niches from outliers for filter panel
  useEffect(() => {
    if (allOutliers.length > 0) {
      const niches = [...new Set(allOutliers.map(o => o.niche_id || o.niche).filter(Boolean))]
      setAvailableNiches(niches)
    }
  }, [allOutliers])

  const handleSearch = async () => {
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
  }

  const handleNicheSearch = async () => {
    if (!userNiche.trim()) return
    setScanning(true)
    setScanProgress({ current: 0, total: 0, channelName: `Searching for "${userNiche}" channels...` })

    try {
      // BUGFIX #2: Use ONLY YouTube channel search API - don't pull from generic trending
      // This ensures we get channels actually matching the niche keyword, not random trending content
      const channelRes = await fetch(`/api/channels/search?q=${encodeURIComponent(userNiche)}`)
      const channelData = await channelRes.json()
      const searchedChannels = (channelData.channels || []).map(ch => ({
        id: ch.id,
        title: ch.title,
        thumbnail: ch.thumbnail || '',
      }))

      if (searchedChannels.length === 0) {
        setScanProgress({ current: 0, total: 0, channelName: `No channels found for "${userNiche}"` })
        setTimeout(() => setScanning(false), 2000)
        return
      }

      setSelectedChannels(searchedChannels)
      await performScan(searchedChannels)
    } catch (error) {
      console.error('Niche search failed:', error)
      setScanning(false)
    }
  }

  const handleSelectChannel = (channel) => {
    if (!selectedChannels.find(c => c.id === channel.id)) {
      setSelectedChannels([...selectedChannels, channel])
    }
    setSearchResults([])
    setSearchQuery('')
  }

  const handleRemoveChannel = (channelId) => {
    setSelectedChannels(selectedChannels.filter(c => c.id !== channelId))
  }

  const [discoverError, setDiscoverError] = useState(null)

  const handleDiscover = async () => {
    setScanning(true)
    setDiscoverError(null)
    setScanProgress({ current: 0, total: 0, channelName: 'Finding channels...' })
    try {
      // STEP 1: Check if userNiche matches a saved preset pack (fastest)
      if (userNiche && presets.length > 0) {
        const matchingPreset = presets.find(p => 
          p.niche && p.niche.toLowerCase() === userNiche.toLowerCase()
        )
        if (matchingPreset) {
          console.log(`[discover] Found saved preset for "${userNiche}", using cached channels`)
          const channels = matchingPreset.channel_ids.map((id, idx) => ({
            id,
            title: matchingPreset.channel_names?.[idx] || id,
            thumbnail: '',
          }))
          setSelectedChannels(channels)
          await performCachedDiscover(channels)
          return
        }
      }

      // STEP 2: Query local database for channels matching selected niches
      const nicheLabels = selectedNiches.length > 0
        ? selectedNiches.map(key => {
            const niche = NICHE_CATEGORIES[key]
            return niche ? niche.label.replace(/[^\w\s&]/g, '').trim() : null
          }).filter(Boolean)
        : userNiche ? [userNiche] : []

      if (nicheLabels.length > 0) {
        let localChannels = []
        for (const label of nicheLabels) {
          try {
            const res = await fetch(`/api/channels/by-niche?niche=${encodeURIComponent(label)}`)
            const data = await res.json()
            if (data.channels && data.channels.length > 0) {
              localChannels.push(...data.channels.map(ch => ({
                id: ch.id,
                title: ch.title,
                thumbnail: '',
              })))
            }
          } catch (e) {
            console.warn(`[discover] Local DB query failed for "${label}":`, e)
          }
        }

        // Dedupe
        const seen = new Set()
        localChannels = localChannels.filter(ch => {
          if (seen.has(ch.id)) return false
          seen.add(ch.id)
          return true
        })

        if (localChannels.length > 0) {
          console.log(`[discover] Found ${localChannels.length} channels from local DB for niches: ${nicheLabels.join(', ')}`)
          setSelectedChannels(localChannels)
          await performCachedDiscover(localChannels)
          return
        }
      }

      // STEP 3: Fallback to YouTube trending API (only if local DB had nothing)
      let allVideos = []
      if (selectedNiches.length > 0) {
        const categoryIds = new Set()
        selectedNiches.forEach(nicheKey => {
          const niche = NICHE_CATEGORIES[nicheKey]
          if (niche && niche.ids) niche.ids.forEach(id => categoryIds.add(id))
        })
        const fetches = [...categoryIds].map(catId =>
          fetch(`/api/trending?category=${catId}`).then(r => r.json()).catch(() => ({ videos: [] }))
        )
        const results = await Promise.all(fetches)
        results.forEach(data => {
          allVideos.push(...(data.videos || []))
        })
      } else {
        const trendingRes = await fetch('/api/trending')
        const trendingData = await trendingRes.json()
        allVideos = trendingData.videos || []
      }

      let filteredVideos = allVideos.filter(v =>
        !['10', '1'].includes(v.categoryId) &&
        !/official\s*(music\s*)?video|trailer|teaser/i.test(v.title)
      )

      const channels = extractUniqueChannels(filteredVideos)

      if (channels.length === 0) {
        console.warn('[discover] No channels found')
        setDiscoverError('No trending outliers found for this niche. Try a preset pack instead.')
        setScanning(false)
        return
      }

      setSelectedChannels(channels)
      await performCachedDiscover(channels)
    } catch (error) {
      console.error('Discovery failed:', error)
      setDiscoverError(`Discovery failed: ${error.message}. Try a preset pack instead.`)
      setScanning(false)
    }
  }

  const handlePresetSelect = async (key, preset) => {
    const channels = preset.channels.map(c => ({
      id: c.id,
      title: c.title,
      thumbnail: ''
    }))
    setSelectedChannels(channels)
    setScanning(true)
    
    // FIX A: Use new preset-specific endpoint that reads from local DB (NO live API calls)
    await performPresetDiscover(key, channels)
  }
  
  // FIX A: New function for preset pack discovery - queries local DB only
  const performPresetDiscover = async (packId, channels) => {
    console.log('[preset-discover] Loading preset pack:', packId)
    setScanProgress({ current: 0, total: channels.length, channelName: `Loading ${packId} preset pack...` })
    
    try {
      // Query new preset-specific endpoint
      const response = await fetch(`/api/presets/${packId}/outliers?threshold=${threshold}&days=90`)
      const data = await response.json()
      
      console.log('[preset-discover] Response:', data)
      
      if (data.outliers && data.outliers.length > 0) {
        const channelData = {}
        
        // Build channel map from outliers
        for (const outlier of data.outliers) {
          if (!channelData[outlier.channelId]) {
            channelData[outlier.channelId] = {
              name: outlier.channelName,
              avgViews: outlier.medianViews || outlier.avgViews,
            }
          }
        }
        
        setAllOutliers(data.outliers.sort((a, b) => b.multiplier - a.multiplier))
        setChannelMap(channelData)
        
        setScanProgress({
          current: channels.length,
          total: channels.length,
          channelName: `✅ Loaded ${data.outliers.length} outliers from ${data.channelsScanned} channels (from local database — instant!)`,
        })
        
        setScanSummary({
          totalChannels: channels.length,
          successCount: data.channelsScanned,
          failedCount: 0,
          failedChannels: [],
          outliersFound: data.outliers.length,
          newOutliers: 0,
          cached: true,
          cachedCount: data.channelsScanned,
        })
        
        console.log(`[preset-discover] Success: ${data.outliers.length} outliers from cache, ${data.toScan?.length || 0} channels need scanning`)
      } else {
        setScanProgress({
          current: channels.length,
          total: channels.length,
          channelName: 'No outliers found for this preset pack',
        })
        
        setScanSummary({
          totalChannels: channels.length,
          successCount: 0,
          failedCount: 0,
          failedChannels: [],
          outliersFound: 0,
          newOutliers: 0,
          cached: true,
        })
      }
      
      setTimeout(() => setScanning(false), 1500)
    } catch (error) {
      console.error('[preset-discover] Error:', error)
      setScanProgress({
        current: 0,
        total: channels.length,
        channelName: `Failed to load preset: ${error.message}`,
      })
      setTimeout(() => setScanning(false), 2000)
    }
  }

  // Load presets on mount
  useEffect(() => {
    loadPresets()
  }, [])

  const loadPresets = async () => {
    try {
      const res = await fetch('/api/scan-presets')
      const data = await res.json()
      setPresets(data.presets || [])
    } catch (err) {
      console.error('Failed to load presets:', err)
    }
  }

  const handleSavePreset = async () => {
    if (!presetName.trim()) return
    
    try {
      const res = await fetch('/api/scan-presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: presetName.trim(),
          niche: userNiche || null,
          channel_ids: selectedChannels.map(c => c.id),
          channel_names: selectedChannels.map(c => c.title),
        }),
      })
      
      if (res.ok) {
        await loadPresets()
        setShowSaveDialog(false)
        setPresetName('')
      }
    } catch (err) {
      console.error('Failed to save preset:', err)
    }
  }

  const handleLoadPreset = async (preset) => {
    try {
      // Update last_used_at
      await fetch(`/api/scan-presets/${preset.id}/use`, { method: 'PUT' })
      
      // Load channels
      const channels = preset.channel_ids.map((id, idx) => ({
        id,
        title: preset.channel_names?.[idx] || id,
        thumbnail: '',
      }))
      
      setSelectedChannels(channels)
      setUserNiche(preset.niche || '')
      
      // Start scan
      setScanning(true)
      await performCachedDiscover(channels)
      
      // Reload presets to update last_used_at
      await loadPresets()
    } catch (err) {
      console.error('Failed to load preset:', err)
    }
  }

  const handleDeletePreset = async (presetId) => {
    if (!confirm('Delete this preset?')) return
    
    try {
      await fetch(`/api/scan-presets/${presetId}`, { method: 'DELETE' })
      await loadPresets()
    } catch (err) {
      console.error('Failed to delete preset:', err)
    }
  }

  const performCachedDiscover = async (channels) => {
    console.log('[discover] Checking cache for', channels.length, 'channels...')
    
    try {
      // Step 1: Check backend for cached data
      const discoverRes = await fetch('/api/outliers/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channels, threshold }),
      })
      const discoverData = await discoverRes.json()
      
      const { cached, toScan, channelsToScan } = discoverData
      
      console.log('[discover] Cached:', cached.length, 'Need scanning:', toScan)
      
      // Step 2: Display cached results immediately
      const cachedOutliers = []
      const channelData = {}
      
      for (const result of cached) {
        if (result.outliers && result.outliers.length > 0) {
          cachedOutliers.push(...result.outliers)
          channelData[result.channelId] = { 
            name: result.channelName, 
            avgViews: result.median 
          }
        }
      }
      
      if (cachedOutliers.length > 0) {
        console.log('[discover] Displaying', cachedOutliers.length, 'cached outliers immediately')
        setAllOutliers(cachedOutliers.sort((a, b) => b.multiplier - a.multiplier))
        setChannelMap(channelData)
      }
      
      // Step 3: If all channels were cached, we're done!
      if (toScan === 0) {
        setScanProgress({ 
          current: channels.length, 
          total: channels.length, 
          channelName: 'All results from cache — no API calls needed! 🎉' 
        })
        
        setScanSummary({
          totalChannels: channels.length,
          successCount: channels.length,
          failedCount: 0,
          failedChannels: [],
          outliersFound: cachedOutliers.length,
          newOutliers: 0,
          cached: true,
        })
        
        setTimeout(() => setScanning(false), 2000)
        return
      }
      
      // Step 4: Scan remaining channels (update progress to show only these)
      setScanProgress({ 
        current: 0, 
        total: toScan, 
        channelName: `${cached.length} from cache, scanning ${toScan} channels...` 
      })
      
      // Perform scan only for channels that need it
      const newOutliers = await performScanForChannels(channelsToScan, cached.length)
      
      // Step 5: Merge cached + newly scanned results
      const allResults = [...cachedOutliers, ...newOutliers]
      allResults.sort((a, b) => b.multiplier - a.multiplier)
      
      setAllOutliers(allResults)
      
    } catch (error) {
      console.error('[discover] Cache-first discover failed:', error)
      // Fallback to regular scan
      await performScan(channels)
    }
  }

  const performScanForChannels = async (channelsToScan, cachedCount) => {
    let allResults = []
    const channelData = {}
    let completed = 0
    const failedChannels = []
    
    const BATCH_SIZE = 5
    for (let i = 0; i < channelsToScan.length; i += BATCH_SIZE) {
      const batch = channelsToScan.slice(i, i + BATCH_SIZE)
      
      const batchPromises = batch.map(async (channel) => {
        try {
          const response = await fetchWithTimeout(
            scanMode === 'deep' 
              ? `/api/channels/${channel.id}/videos?maxVideos=200`
              : `/api/channels/${channel.id}/outliers?threshold=${threshold}`
          )
          const data = await response.json()
          
          completed++
          setScanProgress({ 
            current: completed, 
            total: channelsToScan.length, 
            channelName: `Scanned ${channel.title} (${cachedCount + completed}/${cachedCount + channelsToScan.length})` 
          })
          
          if (scanMode === 'deep') {
            if (data.videos && data.videos.length > 0) {
              const { medianViews: channelMedian, outliers } = calculateOutliers(data.videos, threshold)
              return { channel, channelMedian, outliers, success: true }
            }
            return { channel, success: true, outliers: [] }
          } else {
            return { channel, data, success: true }
          }
        } catch (error) {
          completed++
          setScanProgress({ 
            current: completed, 
            total: channelsToScan.length, 
            channelName: `Failed ${channel.title} (${cachedCount + completed}/${cachedCount + channelsToScan.length})` 
          })
          console.error(`Channel ${channel.title} failed:`, error.message)
          return { channel, error: error.message, success: false }
        }
      })
      
      const results = await Promise.allSettled(batchPromises)
      
      for (const result of results) {
        if (result.status === 'fulfilled') {
          const value = result.value
          if (!value.success) {
            failedChannels.push({ name: value.channel.title, error: value.error })
          } else if (scanMode === 'deep') {
            if (value.outliers && value.outliers.length > 0) {
              const newOutliers = value.outliers.map(outlier => ({
                ...outlier,
                channelId: value.channel.id,
                channelName: value.channel.title,
                avgViews: value.channelMedian,
                source: 'live_scan',
              }))
              allResults.push(...newOutliers)
              channelData[value.channel.id] = { name: value.channel.title, avgViews: value.channelMedian }
              
              // PROGRESSIVE UPDATE: Show results immediately (merge with existing cached results)
              setAllOutliers(prev => [...prev, ...newOutliers].sort((a, b) => b.multiplier - a.multiplier))
              setChannelMap(prev => ({...prev, ...channelData}))
            }
          } else {
            if (value.data.outliers && value.data.outliers.length > 0) {
              const newOutliers = value.data.outliers.map(outlier => ({
                ...outlier,
                channelId: value.channel.id,
                channelName: value.channel.title,
                avgViews: value.data.avgViews,
                source: 'live_scan',
              }))
              allResults.push(...newOutliers)
              channelData[value.channel.id] = { name: value.channel.title, avgViews: value.data.avgViews }
              
              // PROGRESSIVE UPDATE: Show results immediately (merge with existing cached results)
              setAllOutliers(prev => [...prev, ...newOutliers].sort((a, b) => b.multiplier - a.multiplier))
              setChannelMap(prev => ({...prev, ...channelData}))
            }
          }
        } else {
          failedChannels.push({ name: 'Unknown', error: result.reason?.message || 'Unknown error' })
        }
      }
    }
    
    const successCount = completed - failedChannels.length
    const summary = `Scanned ${successCount}/${completed} channels. ${
      failedChannels.length > 0 
        ? `${failedChannels.length} failed: ${failedChannels.map(f => f.name).join(', ')}`
        : 'All successful!'
    }`
    setScanProgress({ current: completed, total: channelsToScan.length, channelName: summary })
    
    setScanSummary({
      totalChannels: cachedCount + channelsToScan.length,
      successCount: cachedCount + successCount,
      failedCount: failedChannels.length,
      failedChannels: failedChannels.map(f => f.name),
      outliersFound: allResults.length,
      newOutliers: allResults.length,
      cached: cachedCount > 0,
      cachedCount,
    })
    
    setTimeout(() => setScanning(false), 2000)
    
    return allResults
  }

  const performScan = async (channels) => {
    setScanProgress({ current: 0, total: channels.length, channelName: '' })
    setScanSummary(null) // Clear previous scan summary
    
    if (scanMode === 'deep') {
      await performDeepScan(channels)
    } else {
      await performQuickScan(channels)
    }
  }

  // Helper: fetch with timeout
  const fetchWithTimeout = async (url, timeoutMs = 30000) => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetch(url, { signal: controller.signal })
      clearTimeout(timeoutId)
      return response
    } catch (error) {
      clearTimeout(timeoutId)
      if (error.name === 'AbortError') {
        throw new Error('Request timeout after 30 seconds')
      }
      throw error
    }
  }

  const performDeepScan = async (channels) => {
    let allResults = []
    const channelData = {}
    let totalMedianViews = 0
    let validChannels = 0
    let completed = 0
    const failedChannels = []

    // BUGFIX #3 & #7: Process in parallel batches but update progress after EACH channel
    const BATCH_SIZE = 5
    for (let i = 0; i < channels.length; i += BATCH_SIZE) {
      const batch = channels.slice(i, i + BATCH_SIZE)
      
      // Map each channel to a promise that updates progress when it completes
      const batchPromises = batch.map(async (channel) => {
        const startNum = completed + 1
        
        try {
          const response = await fetchWithTimeout(`/api/channels/${channel.id}/videos?maxVideos=200`)
          const data = await response.json()

          // Update progress immediately after this channel completes
          completed++
          setScanProgress({ 
            current: completed, 
            total: channels.length, 
            channelName: `Scanned ${channel.title} (${completed}/${channels.length})` 
          })

          if (data.videos && data.videos.length > 0) {
            const { medianViews: channelMedian, outliers } = calculateOutliers(data.videos, threshold)
            return { channel, channelMedian, outliers, success: true }
          }
          return { channel, success: true, outliers: [] }
        } catch (error) {
          // Update progress even on failure
          completed++
          setScanProgress({ 
            current: completed, 
            total: channels.length, 
            channelName: `Failed ${channel.title} (${completed}/${channels.length})` 
          })
          console.error(`Channel ${channel.title} failed:`, error.message)
          return { channel, error: error.message, success: false }
        }
      })
      
      const results = await Promise.allSettled(batchPromises)

      for (const result of results) {
        if (result.status === 'fulfilled') {
          const value = result.value
          if (!value.success) {
            failedChannels.push({ name: value.channel.title, error: value.error })
          } else if (value.outliers && value.outliers.length > 0) {
            const newOutliers = value.outliers.map(outlier => ({
              ...outlier,
              channelId: value.channel.id,
              channelName: value.channel.title,
              avgViews: value.channelMedian,
            }))
            allResults.push(...newOutliers)
            channelData[value.channel.id] = { name: value.channel.title, avgViews: value.channelMedian }
            totalMedianViews += value.channelMedian
            validChannels++
            
            // PROGRESSIVE UPDATE: Show results immediately after each batch
            setAllOutliers([...allResults].sort((a, b) => b.multiplier - a.multiplier))
            setChannelMap({...channelData})
          }
        } else {
          const channelName = 'Unknown'
          failedChannels.push({ name: channelName, error: result.reason?.message || 'Unknown error' })
          console.error('Channel scan rejected:', result.reason)
        }
      }
    }

    // BUGFIX #6: Show detailed scan summary
    const successCount = completed - failedChannels.length
    const summary = `Scanned ${successCount}/${completed} channels. ${
      failedChannels.length > 0 
        ? `${failedChannels.length} failed: ${failedChannels.map(f => f.name).join(', ')}`
        : 'All successful!'
    }`
    setScanProgress({ current: completed, total: channels.length, channelName: summary })
    
    if (failedChannels.length > 0) {
      console.warn('Failed channels:', failedChannels)
    }

    // Set scan summary for display
    setScanSummary({
      totalChannels: channels.length,
      successCount,
      failedCount: failedChannels.length,
      failedChannels: failedChannels.map(f => f.name),
      outliersFound: allResults.length,
      newOutliers: allResults.length, // All are "new" in this scan
    })

    setTimeout(() => {
      setMedianViews(validChannels > 0 ? Math.round(totalMedianViews / validChannels) : null)
      setScanning(false)
    }, 2000) // Show summary for 2 seconds
  }

  const performQuickScan = async (channels) => {
    let allResults = []
    const channelData = {}
    let completed = 0
    const failedChannels = []

    // BUGFIX #3 & #7: Update progress after EACH channel, not per batch
    const BATCH_SIZE = 5
    for (let i = 0; i < channels.length; i += BATCH_SIZE) {
      const batch = channels.slice(i, i + BATCH_SIZE)

      const batchPromises = batch.map(async (channel) => {
        try {
          const response = await fetchWithTimeout(`/api/channels/${channel.id}/outliers?threshold=${threshold}`)
          const data = await response.json()
          
          // Update progress immediately after this channel completes
          completed++
          setScanProgress({ 
            current: completed, 
            total: channels.length, 
            channelName: `Scanned ${channel.title} (${completed}/${channels.length})` 
          })
          
          return { channel, data, success: true }
        } catch (error) {
          // Update progress even on failure
          completed++
          setScanProgress({ 
            current: completed, 
            total: channels.length, 
            channelName: `Failed ${channel.title} (${completed}/${channels.length})` 
          })
          console.error(`Channel ${channel.title} failed:`, error.message)
          return { channel, error: error.message, success: false }
        }
      })

      const results = await Promise.allSettled(batchPromises)

      for (const result of results) {
        if (result.status === 'fulfilled') {
          const value = result.value
          if (!value.success) {
            failedChannels.push({ name: value.channel.title, error: value.error })
          } else if (value.data.outliers && value.data.outliers.length > 0) {
            const newOutliers = value.data.outliers.map(outlier => ({
              ...outlier,
              channelId: value.channel.id,
              channelName: value.channel.title,
              avgViews: value.data.avgViews,
            }))
            allResults.push(...newOutliers)
            channelData[value.channel.id] = { name: value.channel.title, avgViews: value.data.avgViews }
            
            // PROGRESSIVE UPDATE: Show results immediately after each batch
            setAllOutliers([...allResults].sort((a, b) => b.multiplier - a.multiplier))
            setChannelMap({...channelData})
          }
        } else {
          const channelName = 'Unknown'
          failedChannels.push({ name: channelName, error: result.reason?.message || 'Unknown error' })
          console.error('Channel scan rejected:', result.reason)
        }
      }
    }

    // BUGFIX #6: Show detailed scan summary
    const successCount = completed - failedChannels.length
    const summary = `Scanned ${successCount}/${completed} channels. ${
      failedChannels.length > 0 
        ? `${failedChannels.length} failed: ${failedChannels.map(f => f.name).join(', ')}`
        : 'All successful!'
    }`
    setScanProgress({ current: completed, total: channels.length, channelName: summary })
    
    if (failedChannels.length > 0) {
      console.warn('Failed channels:', failedChannels)
    }

    // Set scan summary for display
    setScanSummary({
      totalChannels: channels.length,
      successCount,
      failedCount: failedChannels.length,
      failedChannels: failedChannels.map(f => f.name),
      outliersFound: allResults.length,
      newOutliers: allResults.length,
    })

    setTimeout(() => {
      setMedianViews(null)
      setScanning(false)
    }, 2000) // Show summary for 2 seconds
  }

  const handleScanAll = async () => {
    if (selectedChannels.length === 0) return
    setScanning(true)
    await performScan(selectedChannels)
  }

  // Apply filters and sorting
  // BUGFIX: Deduplicate by video_id, then by title (safety net)
  const deduplicatedOutliers = (() => {
    const videoIdMap = new Map();
    const titleMap = new Map();

    // First: deduplicate by video_id
    for (const outlier of allOutliers) {
      const videoId = outlier.id || outlier.video_id || `${outlier.channelId}-${outlier.title}`;
      const existing = videoIdMap.get(videoId);
      if (!existing || (outlier.viewCount || 0) > (existing.viewCount || 0)) {
        videoIdMap.set(videoId, outlier);
      }
    }

    // Second: deduplicate by title (keep highest views/multiplier)
    for (const outlier of videoIdMap.values()) {
      const existing = titleMap.get(outlier.title);
      if (!existing || (outlier.viewCount || 0) > (existing.viewCount || 0)) {
        titleMap.set(outlier.title, outlier);
      }
    }

    return Array.from(titleMap.values());
  })();
  
  const filteredOutliers = sortOutliers(
    filterByChannelSize(
      filterOutliersByTime(deduplicatedOutliers, timeFilter),
      channelSizeFilter
    ),
    sortBy
  )

  const topOutlier = filteredOutliers.length > 0 ? filteredOutliers[0] : null

  // Calculate summary stats for result tabs
  const uniqueChannelsCount = new Set(filteredOutliers.map(o => o.channelId)).size
  const repeatWinnersCount = (() => {
    const channelCounts = {}
    filteredOutliers.forEach(o => {
      channelCounts[o.channelId] = (channelCounts[o.channelId] || 0) + 1
    })
    return Object.values(channelCounts).filter(count => count >= 2).length
  })()
  // Patterns count is approximated - actual ProvenPatterns component does the detailed calc
  const patternsCount = Math.min(15, Math.floor(filteredOutliers.length / 5))

  const resultTabs = [
    { id: 'videos', label: 'Videos', icon: '🎥' },
    { id: 'patterns', label: 'Patterns', icon: '🧬' },
    { id: 'analysis', label: 'Analysis', icon: '📊' },
    { id: 'words', label: 'Words & Topics', icon: '💬' },
  ]

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: '36px',
          fontWeight: 800,
          background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '8px',
        }}>
          🔍 Outlier Scanner
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '16px' }}>
          Find viral outlier videos from any channel — titles that massively outperformed
        </p>
      </div>

      {/* Channel Import */}
      <ChannelImport />

      {/* Saved Presets */}
      {presets.length > 0 && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid #1e1e2e',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
        }}>
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '12px' }}>
            📋 My Presets
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {presets.map(preset => {
              const formatLastUsed = (dateStr) => {
                if (!dateStr) return 'Never used';
                const date = new Date(dateStr);
                const now = Date.now();
                const diff = now - date.getTime();
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                if (days === 0) return 'Today';
                if (days === 1) return 'Yesterday';
                if (days < 7) return `${days}d ago`;
                return date.toLocaleDateString();
              };

              return (
                <div
                  key={preset.id}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent)'
                    e.currentTarget.style.background = '#a855f711'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--bg-elevated)'
                    e.currentTarget.style.background = 'var(--bg-primary)'
                  }}
                  onClick={() => handleLoadPreset(preset)}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {preset.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {preset.channel_ids?.length || 0} channels • Last used: {formatLastUsed(preset.last_used_at)}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeletePreset(preset.id)
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '16px',
                      cursor: 'pointer',
                      padding: '4px',
                      transition: 'color 0.2s',
                    }}
                    onMouseEnter={(e) => e.target.style.color = '#f87171'}
                    onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Niche Search */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          flexWrap: 'wrap',
        }}>
          <label style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap' }}>
            🎯 Niche:
          </label>
          <input
            type="text"
            value={userNiche}
            onChange={(e) => setUserNiche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !scanning) handleNicheSearch()
            }}
            placeholder="e.g. AI, fitness, cooking, crypto..."
            style={{
              flex: 1, minWidth: '200px', maxWidth: '400px',
              padding: '10px 14px',
              background: '#0f0f1e', border: '1px solid var(--border-default)',
              borderRadius: '8px', color: 'var(--text-primary)',
              fontSize: '14px', outline: 'none',
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--bg-elevated)'}
          />
          <button
            onClick={handleNicheSearch}
            disabled={!userNiche.trim() || scanning}
            style={{
              background: userNiche.trim() && !scanning
                ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                : 'var(--bg-elevated)',
              color: userNiche.trim() && !scanning ? 'var(--text-primary)' : 'var(--text-muted)',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: userNiche.trim() && !scanning ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            🔍 Find Outliers
          </button>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: 8, marginBottom: 0 }}>
          Searches YouTube channels + trending videos matching your niche • Press Enter or click Find Outliers
        </p>
      </div>

      {allOutliers.length === 0 && !scanning && (
        <>
          <DiscoverSection
            selectedNiches={selectedNiches}
            onNicheToggle={setSelectedNiches}
            onDiscover={handleDiscover}
            onPresetSelect={handlePresetSelect}
            scanning={scanning}
          />
          {discoverError && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginTop: '12px',
              color: '#fca5a5',
              fontSize: '13px',
            }}>
              ⚠️ {discoverError}
            </div>
          )}
        </>
      )}

      {allOutliers.length > 0 && !scanning && (
        <div style={{ marginBottom: '24px', textAlign: 'center' }}>
          <button
            onClick={() => {
              setAllOutliers([])
              setChannelMap({})
              setSelectedChannels([])
              setMedianViews(null)
              setScanSummary(null)
              // Keep userNiche since it's pre-filled from global context
            }}
            style={{
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid #3a3a4e',
              padding: '10px 24px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#3a3a4e'
              e.target.style.borderColor = 'var(--accent)'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--bg-elevated)'
              e.target.style.borderColor = '#3a3a4e'
            }}
          >
            ← New Scan
          </button>
        </div>
      )}

      <ChannelInput
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchResults={searchResults}
        searchLoading={searchLoading}
        selectedChannels={selectedChannels}
        scanning={scanning}
        scanProgress={scanProgress}
        onSearch={handleSearch}
        onSelectChannel={handleSelectChannel}
        onRemoveChannel={handleRemoveChannel}
        onScanAll={handleScanAll}
      />

      {selectedChannels.length > 0 && !scanning && (
        <>
          <ThresholdControl threshold={threshold} onThresholdChange={setThreshold} />
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '24px',
          }}>
            <label style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, marginRight: '12px' }}>
              Scan Mode:
            </label>
            <label style={{ color: 'var(--text-primary)', marginRight: '20px' }}>
              <input
                type="radio"
                value="deep"
                checked={scanMode === 'deep'}
                onChange={(e) => setScanMode(e.target.value)}
                style={{ marginRight: '6px' }}
              />
              Deep Scan (Median-based, more accurate)
            </label>
            <label style={{ color: 'var(--text-primary)' }}>
              <input
                type="radio"
                value="quick"
                checked={scanMode === 'quick'}
                onChange={(e) => setScanMode(e.target.value)}
                style={{ marginRight: '6px' }}
              />
              Quick Scan (Mean-based, faster)
            </label>
          </div>
        </>
      )}

{/* Removed large scan complete card — replaced with collapsible details below results */}

      {filteredOutliers.length > 0 && (
        <>
          <div id="outlier-results" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              Found {filteredOutliers.length} outlier{filteredOutliers.length !== 1 ? 's' : ''} across {selectedChannels.length} channels
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setFilterPanelOpen(true)}
                style={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
                  color: 'var(--text-primary)',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.4)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = 'none'
                }}
              >
                🔍 Filters
              </button>
              <button
                onClick={handleScanAll}
                disabled={scanning}
                style={{
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid #3a3a4e',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: scanning ? 'not-allowed' : 'pointer',
                  opacity: scanning ? 0.5 : 1,
                }}
              >
                🔄 Scan Again
              </button>
            </div>
          </div>

          <SavedFilterPresets />
          <ActiveFilterPills />
          <AdvancedFilterPanel />

          <div style={{
            display: 'flex',
            gap: '16px',
            marginBottom: '24px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '12px',
            padding: '16px',
          }}>
            <div style={{ flex: 1 }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Time Filter
              </label>
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#0f0f1e',
                  border: '1px solid #3a3a4e',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                <option value="all">All Time</option>
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="3months">Last 3 Months</option>
                <option value="year">Last Year</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#0f0f1e',
                  border: '1px solid #3a3a4e',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                <option value="multiplier">Multiplier (highest first)</option>
                <option value="punch">🥊 Punch Score (highest first)</option>
                <option value="views">Views (highest first)</option>
                <option value="recent">Date (newest first)</option>
                <option value="channelName">Channel Name (A-Z)</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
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
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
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

          {/* Summary Bar */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '16px',
            fontSize: '13px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              Scan complete:
            </span>
            <span>{uniqueChannelsCount} channel{uniqueChannelsCount !== 1 ? 's' : ''}</span>
            <span style={{ color: 'var(--border-default)' }}>·</span>
            <span style={{ color: 'var(--accent)' }}>{filteredOutliers.length} outliers found</span>
            <span style={{ color: 'var(--border-default)' }}>·</span>
            <span>{repeatWinnersCount} repeat winners</span>
            <span style={{ color: 'var(--border-default)' }}>·</span>
            <span>{patternsCount} patterns detected</span>
          </div>

          {/* Collapsible Scan Details */}
          {scanSummary && (
            <details style={{ marginBottom: '16px' }}>
              <summary style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '10px 14px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                userSelect: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-medium)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
              >
                <span>▶</span>
                <span>Scan Details</span>
              </summary>
              <div style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderTop: 'none',
                borderRadius: '0 0 8px 8px',
                padding: '14px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginTop: '-8px',
              }}>
                {scanSummary.cached && scanSummary.cachedCount > 0 && (
                  <div style={{ marginBottom: '10px' }}>
                    <span style={{ color: 'var(--success)' }}>⚡ Loaded from cache:</span>{' '}
                    <strong>{scanSummary.cachedCount}</strong> channels (no API calls)
                  </div>
                )}
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Channels scanned:</strong>{' '}
                  {scanSummary.successCount}/{scanSummary.totalChannels}
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Total outliers found:</strong>{' '}
                  <span style={{ color: 'var(--accent)' }}>{scanSummary.outliersFound}</span>
                </div>
                {selectedChannels.length > 0 && (
                  <div style={{ marginBottom: '10px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Channels included:</strong>
                    <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {selectedChannels.slice(0, 10).map(ch => (
                        <span key={ch.id} style={{
                          background: 'var(--bg-card)',
                          padding: '3px 8px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                        }}>
                          {ch.title}
                        </span>
                      ))}
                      {selectedChannels.length > 10 && (
                        <span style={{
                          color: 'var(--text-muted)',
                          fontSize: '11px',
                          padding: '3px 8px',
                        }}>
                          +{selectedChannels.length - 10} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {scanSummary.failedCount > 0 && (
                  <div style={{ color: '#f87171' }}>
                    <strong>⚠️ Failed channels ({scanSummary.failedCount}):</strong>{' '}
                    {scanSummary.failedChannels.join(', ')}
                  </div>
                )}
                {/* Outliers per channel breakdown */}
                {Object.keys(channelMap).length > 0 && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                    <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                      Outliers per channel:
                    </strong>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '6px', fontSize: '12px' }}>
                      {Object.entries(channelMap).map(([channelId, data]) => {
                        const outlierCount = filteredOutliers.filter(o => o.channelId === channelId).length
                        return (
                          <div key={channelId} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '4px 8px',
                            background: 'var(--bg-card)',
                            borderRadius: '4px',
                          }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{data.name}</span>
                            <span style={{ color: 'var(--accent)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                              {outlierCount}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </details>
          )}

          {/* Result Tabs - Underline Style */}
          <div style={{
            display: 'flex',
            gap: 0,
            borderBottom: '1px solid var(--border-default)',
            marginBottom: 24,
          }}>
            {resultTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveResultTab(tab.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeResultTab === tab.id ? '2px solid #eab308' : '2px solid transparent',
                  padding: '10px 16px',
                  color: activeResultTab === tab.id ? '#eab308' : '#64748b',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  fontFamily: 'var(--font-primary)',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  if (activeResultTab !== tab.id) {
                    e.target.style.color = '#94a3b8'
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeResultTab !== tab.id) {
                    e.target.style.color = '#64748b'
                  }
                }}
              >
                <span style={{ marginRight: 6 }}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Videos Tab */}
          {activeResultTab === 'videos' && (
            <>
              {topOutlier && (
            <OutlierOfTheDay 
              outlier={topOutlier}
              channelName={topOutlier.channelName}
              avgViews={topOutlier.avgViews}
            />
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
            {filteredOutliers.slice(1).map((outlier, i) => {
              const uniqueKey = outlier.video_id || outlier.id || `${outlier.channelId}-${outlier.title}-${i}`
              return (
                <OutlierCard
                  key={uniqueKey}
                  outlier={outlier}
                  channelName={outlier.channelName}
                  avgViews={outlier.avgViews}
                  userNiche={userNiche}
                />
              )
            })}
          </div>
            </>
          )}

          {/* Patterns Tab */}
          {activeResultTab === 'patterns' && (
            <>
              <RepeatWinners outliers={filteredOutliers} userNiche={userNiche} />
              {userNiche && <CrossNicheOpportunities outliers={filteredOutliers} userNiche={userNiche} />}
              <ProvenPatterns outliers={filteredOutliers} onSwipeFileChange={refreshSwipeFile} />
              <PatternAnalysis outliers={filteredOutliers} />
              <TitleBlueprints outliers={filteredOutliers} />
            </>
          )}

          {/* Analysis Tab */}
          {activeResultTab === 'analysis' && (
            <div style={{ 
              padding: '24px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: '12px',
            }}>
              <h3 style={{ 
                fontSize: '18px', 
                fontWeight: 700, 
                marginTop: 0,
                marginBottom: '20px',
                color: 'var(--text-primary)' 
              }}>
                Channel & Performance Breakdown
              </h3>
              <OutlierStats 
                outliers={filteredOutliers} 
                channelsScanned={selectedChannels.length}
                medianViews={medianViews}
              />
            </div>
          )}

          {/* Words & Topics Tab */}
          {activeResultTab === 'words' && (
            <>
              <WordHeatmap outliers={filteredOutliers} />
            </>
          )}
        </>
      )}

      <SwipeFileButton count={swipeFileItems.length} onClick={() => setSwipeFileOpen(true)} />
      {swipeFileOpen && (
        <SwipeFilePanel
          items={swipeFileItems}
          onClose={() => setSwipeFileOpen(false)}
          onUpdate={refreshSwipeFile}
        />
      )}

      {/* Save Preset Dialog */}
      {showSaveDialog && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
          onClick={() => setShowSaveDialog(false)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '400px',
              width: '90%',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{
              fontSize: '18px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '16px',
              marginTop: 0,
            }}>
              💾 Save Scan Preset
            </h3>
            <p style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              marginBottom: '16px',
            }}>
              Save these {selectedChannels.length} channels for quick access later
            </p>
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSavePreset()
                if (e.key === 'Escape') setShowSaveDialog(false)
              }}
              placeholder="e.g. My weekly Fitness scan"
              autoFocus
              style={{
                width: '100%',
                padding: '12px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontSize: '14px',
                outline: 'none',
                marginBottom: '16px',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--bg-elevated)'}
            />
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowSaveDialog(false)}
                style={{
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSavePreset}
                disabled={!presetName.trim()}
                style={{
                  background: presetName.trim()
                    ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                    : 'var(--bg-elevated)',
                  color: presetName.trim() ? 'var(--text-primary)' : 'var(--text-muted)',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: presetName.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                Save Preset
              </button>
            </div>
          </div>
        </div>
      )}

      <FilterPanel 
        isOpen={filterPanelOpen}
        onClose={() => setFilterPanelOpen(false)}
        availableNiches={availableNiches}
      />
    </div>
  )
}

export default OutlierScanner
