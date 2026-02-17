import React, { useState, useCallback, useEffect } from 'react'
import { useNiche } from '../../context/NicheContext'
// Global filters removed — using local inline filters only
import OutlierCard from '../../components/OutlierCard'
import OutlierRow from '../../components/OutlierRow'
import OutlierStats from '../../components/OutlierStats'
import PatternAnalysis from '../../components/PatternAnalysis'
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
import NicheFilter, { NICHE_CATEGORIES } from '../../components/NicheFilter'
import PresetPacks from '../../components/PresetPacks'
import { useNavigate } from 'react-router-dom'
import OutliersPatternsRevamped from './OutliersPatternsRevamped'
import { filterChannelsByNiche, extractUniqueChannels } from '../../utils/channelScanner'
import { calculateOutliers, filterOutliersByTime, sortOutliers } from '../../utils/outlierCalculator'
import { getSwipeFile } from '../../utils/swipeFile'

const ScannerFormulas = ({ channelIds }) => {
  const navigate = useNavigate()
  const [formulas, setFormulas] = useState([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('best')

  useEffect(() => {
    const fetchFormulas = async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/title-formulas')
        const data = await res.json()
        setFormulas(data.formulas || data || [])
      } catch (err) {
        console.error('Failed to fetch formulas:', err)
      }
      setLoading(false)
    }
    fetchFormulas()
  }, [channelIds])

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>Loading patterns...</div>
  }

  if (formulas.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px' }}>
        <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 8 }}>No patterns found for scanned channels</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Scan more channels or check the Title Formulas tab for all patterns across the database.
        </p>
      </div>
    )
  }

  const sorted = [...formulas]
  if (sortBy === 'best') sorted.sort((a, b) => (b.best_score || 0) - (a.best_score || 0))
  else if (sortBy === 'multiplier') sorted.sort((a, b) => b.avg_multiplier - a.avg_multiplier)
  else if (sortBy === 'videos') sorted.sort((a, b) => b.video_count - a.video_count)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Title Formulas ({sorted.length})
        </h3>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 2,
            padding: '6px 10px',
            fontSize: 12,
          }}
        >
          <option value="best">Best</option>
          <option value="multiplier">Highest Multiplier</option>
          <option value="videos">Most Videos</option>
        </select>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
        {sorted.map(formula => {
          const displayNiches = formula.niches?.slice(0, 2) || []
          const extraNiches = (formula.niches?.length || 0) - 2
          return (
            <div
              key={formula.formula_template}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 2,
                padding: '18px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                borderLeft: formula.best_score >= 70 ? '3px solid #eab308' : undefined,
                opacity: formula.best_score < 40 ? 0.75 : 1,
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                {formula.formula_template}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                <span style={{
                  background: formula.avg_multiplier >= 20 ? 'rgba(239,68,68,0.2)' : formula.avg_multiplier >= 10 ? 'rgba(234,179,8,0.2)' : 'rgba(34,197,94,0.2)',
                  color: formula.avg_multiplier >= 20 ? '#ef4444' : formula.avg_multiplier >= 10 ? '#eab308' : '#22c55e',
                  padding: '2px 8px',
                  borderRadius: 20,
                  fontWeight: 700,
                }}>
                  {formula.avg_multiplier}×
                </span>
                <span>{formula.video_count} videos · {formula.channel_count} channels</span>
              </div>
              {formula.example_titles?.[0] && (
                <div style={{ fontSize: 13, color: '#5A5A64', fontStyle: 'italic' }}>
                  "{formula.example_titles[0].title}"
                </div>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {displayNiches.map(n => (
                  <span key={n} style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 20,
                    background: 'rgba(255,255,255,0.06)',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                  }}>{n}</span>
                ))}
                {extraNiches > 0 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{extraNiches} more</span>}
              </div>
              {formula.niches?.length >= 3 && formula.channel_count >= 3 ? (
                <span style={{ fontSize: 11, color: '#eab308', fontWeight: 700 }}>🔥 Proven cross-niche</span>
              ) : (formula.channel_count >= 2 || formula.niches?.length >= 2) ? (
                <span style={{ fontSize: 11, color: 'var(--text-primary)', fontWeight: 600 }}>✓ Multi-source</span>
              ) : (
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>📌 Single channel</span>
              )}
              <button
                onClick={() => navigate('/generator', { state: { formula: formula.formula_template } })}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-secondary)',
                  padding: '5px 10px',
                  borderRadius: 2,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginTop: 'auto',
                  alignSelf: 'flex-start',
                }}
              >
                → Generate
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const SC_MULTIPLIER_PILLS = [
  { key: 'notable', label: '3-5×', min: 3, max: 5, color: '#22c55e' },
  { key: 'strong', label: '5-10×', min: 5, max: 10, color: '#3b82f6' },
  { key: 'viral', label: '10-20×', min: 10, max: 20, color: '#a855f7' },
  { key: 'mega', label: '20×+', min: 20, max: Infinity, color: '#eab308' },
]
const scToggleBtnStyle = (active, activeColor) => ({
  padding: '4px 10px', fontSize: 11, fontWeight: 600,
  border: '1px solid ' + (active ? (activeColor || '#B58AF6') : '#2A2A30'),
  borderRadius: 5, background: active ? (activeColor || '#B58AF6') : 'transparent',
  color: active ? '#fff' : '#8A8A94', cursor: 'pointer',
  transition: 'all 0.15s', whiteSpace: 'nowrap',
})
const scGroupLabelStyle = { fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }

const OutlierScanner = () => {
  const { niche: globalNiche } = useNiche()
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
  // Discovery error state
  const [discoverError, setDiscoverError] = useState(null)
  // B3: Collapsible "Find New Channels" section
  const [customScanExpanded, setCustomScanExpanded] = useState(false)
  // A3: Store scanned channel IDs for filtering tabs
  const [scannedChannelIds, setScannedChannelIds] = useState([])
  // UI Enhancement: Compact/Expanded view for Videos tab
  const [viewMode, setViewMode] = useState('auto') // 'auto', 'compact', 'expanded'
  // Local inline filters (replacing global)
  const [localMultiplierRange, setLocalMultiplierRange] = useState([])
  const [localNicheFilter, setLocalNicheFilter] = useState('all')
  // Scan All Niches state
  const [scanningAllNiches, setScanningAllNiches] = useState(false)
  const [allNicheProgress, setAllNicheProgress] = useState({ current: 0, total: 0, nicheName: '' })

  const refreshSwipeFile = useCallback(() => {
    setSwipeFileItems(getSwipeFile())
  }, [])

  // Listen for swipe file changes from any component (OutlierCard, ProvenPatterns, etc.)
  useEffect(() => {
    window.addEventListener('swipefile-changed', refreshSwipeFile)
    return () => window.removeEventListener('swipefile-changed', refreshSwipeFile)
  }, [refreshSwipeFile])

  // Extract unique niches from outliers for filter panel
  useEffect(() => {
    if (allOutliers.length > 0) {
      const niches = [...new Set(allOutliers.map(o => o.niche_id || o.niche).filter(Boolean))]
      setAvailableNiches(niches)
    }
  }, [allOutliers])

  const handleDiscover = async () => {
    setScanning(true)
    setDiscoverError(null)
    setScanProgress({ current: 0, total: 0, channelName: 'Finding channels...' })
    try {
      // Query local database for channels matching selected niches
      const nicheLabels = selectedNiches.length > 0
        ? selectedNiches.map(key => {
            const niche = NICHE_CATEGORIES[key]
            return niche ? niche.label.replace(/[^\w\s&]/g, '').trim() : null
          }).filter(Boolean)
        : []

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

      // Fallback to YouTube trending API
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
    // A1: Use dynamic channel IDs from database
    const channelIds = preset.channelIds || []
    if (channelIds.length === 0) {
      console.warn('[preset-select] No channels in this preset')
      return
    }
    
    const channels = channelIds.map((id, idx) => ({
      id,
      title: preset.exampleChannels?.[idx] || id,
      thumbnail: ''
    }))
    setSelectedChannels(channels)
    setScannedChannelIds(channelIds) // A3: Store for filtering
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
      
      // A3: Store scanned channel IDs for tab filtering
      if (data.scannedChannelIds) {
        setScannedChannelIds(data.scannedChannelIds)
      }
      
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
        
        // A2: Improved scan coverage message
        const coverageMsg = `${data.totalChannels} channels queried • ${data.channelsWithOutliers || 0} with outliers • ${data.channelsWithoutOutliers || 0} with no outliers above ${threshold}x threshold`
        
        setScanProgress({
          current: data.totalChannels,
          total: data.totalChannels,
          channelName: `✅ Loaded ${data.outliers.length} outlier${data.outliers.length !== 1 ? 's' : ''} from local database — instant!`,
        })
        
        setScanSummary({
          totalChannels: data.totalChannels,
          successCount: data.channelsScanned,
          channelsWithOutliers: data.channelsWithOutliers || 0,
          channelsWithoutOutliers: data.channelsWithoutOutliers || 0,
          failedCount: 0,
          failedChannels: [],
          outliersFound: data.outliers.length,
          newOutliers: 0,
          cached: true,
          cachedCount: data.channelsScanned,
          coverageMessage: coverageMsg,
        })
        
        console.log(`[preset-discover] Success: ${data.outliers.length} outliers from cache, ${data.toScan?.length || 0} channels need scanning`)
      } else {
        setScanProgress({
          current: data.totalChannels || channels.length,
          total: data.totalChannels || channels.length,
          channelName: 'No outliers found for this preset pack',
        })
        
        setScanSummary({
          totalChannels: data.totalChannels || channels.length,
          successCount: data.channelsScanned || 0,
          channelsWithOutliers: 0,
          channelsWithoutOutliers: data.totalChannels || channels.length,
          failedCount: 0,
          failedChannels: [],
          outliersFound: 0,
          newOutliers: 0,
          cached: true,
          coverageMessage: `${data.totalChannels || channels.length} channels queried • 0 with outliers • ${data.totalChannels || channels.length} with no outliers above ${threshold}x threshold`,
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
          niche: null,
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
          channelName: 'All results from cache — no API calls needed' 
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
  
  // Apply local scanner filters only (no global filters)
  const filteredOutliers = (() => {
    let result = sortOutliers(
      filterByChannelSize(
        filterOutliersByTime(deduplicatedOutliers, timeFilter),
        channelSizeFilter
      ),
      sortBy
    )

    // Local multiplier filter
    if (localMultiplierRange.length > 0) {
      result = result.filter(o => {
        const m = o.multiplier || 0
        return localMultiplierRange.some(key => {
          const pill = SC_MULTIPLIER_PILLS.find(p => p.key === key)
          return pill && m >= pill.min && m < pill.max
        })
      })
    }

    // Local niche filter
    if (localNicheFilter !== 'all') {
      result = result.filter(o => (o.niche_id || o.niche) === localNicheFilter)
    }

    return result
  })()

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

  // Calculate tab counts
  const getTabCounts = () => {
    const videosCount = filteredOutliers.length
    
    // Patterns count - count unique patterns detected
    const patternsSet = new Set()
    filteredOutliers.forEach(o => {
      const patterns = o.patterns || []
      patterns.forEach(p => patternsSet.add(p))
    })
    const patternsCount = null // Actual count comes from API, shown in component
    
    // Analysis count - number of unique channels
    const analysisCount = new Set(filteredOutliers.map(o => o.channelId)).size
    
    // Words count - approximate unique significant words
    const wordsCount = Math.min(50, Math.floor(filteredOutliers.length * 2)) // Approximate
    
    return {
      videos: videosCount,
      patterns: patternsCount,
      analysis: analysisCount,
      words: wordsCount,
    }
  }

  const tabCounts = filteredOutliers.length > 0 ? getTabCounts() : { videos: 0, patterns: 0, analysis: 0, words: 0 }

  const resultTabs = [
    { id: 'videos', label: 'Videos', icon: '', count: tabCounts.videos },
    { id: 'patterns', label: 'Patterns', icon: '', count: tabCounts.patterns },
    { id: 'analysis', label: 'Analysis', icon: '', count: tabCounts.analysis },
    { id: 'words', label: 'Words & Topics', icon: '', count: tabCounts.words },
  ]

  return (
    <div>
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 800,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
          marginBottom: '12px',
        }}>
          Outlier Scanner
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '17px' }}>
          Pick a niche, see outliers instantly — titles that massively outperformed
        </p>
      </div>

      {allOutliers.length === 0 && !scanning && (
        <>
          {/* 1. PRESET PACKS — Primary action, most prominent (B1: removed duplicate header) */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '2px',
            padding: '32px',
            marginBottom: '48px',
          }}>
            <div style={{ textAlign: 'center', marginBottom: '48px' }}>
              <h2 style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '12px',
              }}>
                Preset Packs
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
                Curated channel collections for instant outlier discovery — no API calls needed!
              </p>
            </div>
            <PresetPacks 
              onSelectPreset={handlePresetSelect} 
              disabled={scanning}
            />
          </div>

          {/* 2. FIND NEW CHANNELS — Collapsible (B3) */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: '2px',
            marginBottom: '24px',
          }}>
            <button
              onClick={() => setCustomScanExpanded(!customScanExpanded)}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                padding: '20px 24px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{ textAlign: 'left' }}>
                <h2 style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '4px',
                  margin: 0,
                }}>
                  Find New Channels
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0 }}>
                  Discover outliers from today's trending videos
                </p>
              </div>
              <div style={{
                fontSize: '20px',
                color: 'var(--text-secondary)',
                transform: customScanExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}>
                ▶
              </div>
            </button>
            
            {customScanExpanded && (
              <div style={{ padding: '0 24px 24px', borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ marginTop: '20px' }}>
                  <NicheFilter 
                    selectedNiches={selectedNiches} 
                    onNicheToggle={setSelectedNiches} 
                  />
                  
                  <div style={{ textAlign: 'center', marginTop: '16px' }}>
                    <button 
                      onClick={handleDiscover}
                      disabled={scanning}
                      style={{ 
                        padding: '12px 32px', 
                        fontSize: '17px',
                        fontWeight: 600,
                        background: scanning 
                          ? 'var(--bg-elevated)' 
                          : 'linear-gradient(135deg, #a855f7, #ec4899)',
                        color: scanning ? 'var(--text-muted)' : 'var(--text-primary)',
                        border: 'none',
                        borderRadius: '2px',
                        cursor: scanning ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      Discover from Trending
                    </button>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '12px' }}>
                      {selectedNiches.length === 0 
                        ? 'Scans ~30-40 channels • Excludes music & trailers • Takes ~1 minute'
                        : `Scanning ${selectedNiches.map(n => NICHE_CATEGORIES[n].label).join(', ')} channels`
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {discoverError && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '2px',
              padding: '12px 16px',
              marginBottom: '24px',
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
            }}
            style={{
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid #3a3a4e',
              padding: '10px 24px',
              borderRadius: '2px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#2A2A30'
              e.target.style.borderColor = 'var(--accent)'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--bg-elevated)'
              e.target.style.borderColor = '#2A2A30'
            }}
          >
            ← New Scan
          </button>
        </div>
      )}

      {/* Scan progress indicator */}
      {scanning && (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: '2px',
          padding: '24px',
          marginBottom: '24px',
          textAlign: 'center',
        }}>
          <div style={{
            width: 48,
            height: 48,
            border: '4px solid var(--bg-elevated)',
            borderTop: '4px solid var(--accent)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 16px',
          }} />
          <div style={{ color: 'var(--text-primary)', fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
            {scanProgress.channelName || 'Scanning...'}
          </div>
          {scanProgress.total > 0 && (
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {scanProgress.current} / {scanProgress.total} channels
            </div>
          )}
          <style>
            {`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}
          </style>
        </div>
      )}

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
                  borderRadius: '2px',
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
                Filters
              </button>
              <button
                onClick={handleScanAll}
                disabled={scanning}
                style={{
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid #3a3a4e',
                  padding: '8px 16px',
                  borderRadius: '2px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: scanning ? 'not-allowed' : 'pointer',
                  opacity: scanning ? 0.5 : 1,
                }}
              >
                Scan Again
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
            borderRadius: '2px',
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
                  background: '#1B1B1F',
                  border: '1px solid #3a3a4e',
                  borderRadius: '2px',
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
                  background: '#1B1B1F',
                  border: '1px solid #3a3a4e',
                  borderRadius: '2px',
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
                  background: '#1B1B1F',
                  border: '1px solid #3a3a4e',
                  borderRadius: '2px',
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

          {/* Inline Multiplier + Niche Filters */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16, padding: '10px 14px', background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}>
            <span style={scGroupLabelStyle}>MULTIPLIER</span>
            {SC_MULTIPLIER_PILLS.map(p => (
              <button key={p.key} onClick={() => setLocalMultiplierRange(prev => prev.includes(p.key) ? prev.filter(k => k !== p.key) : [...prev, p.key])}
                style={scToggleBtnStyle(localMultiplierRange.includes(p.key), p.color)}>{p.label}</button>
            ))}
            <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
            <span style={scGroupLabelStyle}>NICHE</span>
            <select value={localNicheFilter} onChange={e => setLocalNicheFilter(e.target.value)}
              style={{ padding: '4px 8px', fontSize: 11, fontWeight: 600, background: '#111114', color: '#8A8A94', border: '1px solid #2A2A30', borderRadius: 5, cursor: 'pointer' }}>
              <option value="all">All</option>
              {availableNiches.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          {/* Summary Bar (A2: improved scan coverage) */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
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
            {scanSummary && scanSummary.coverageMessage ? (
              <span>{scanSummary.coverageMessage}</span>
            ) : (
              <>
                <span>{uniqueChannelsCount} channel{uniqueChannelsCount !== 1 ? 's' : ''} queried</span>
                <span style={{ color: 'var(--border-default)' }}>·</span>
                <span style={{ color: '#eab308' }}>{filteredOutliers.length} outlier{filteredOutliers.length !== 1 ? 's' : ''} found</span>
                <span style={{ color: 'var(--border-default)' }}>·</span>
                <span>{repeatWinnersCount} repeat winner{repeatWinnersCount !== 1 ? 's' : ''}</span>
                <span style={{ color: 'var(--border-default)' }}>·</span>
                <span>{patternsCount} pattern{patternsCount !== 1 ? 's' : ''} detected</span>
              </>
            )}
          </div>

          {/* Collapsible Scan Details (C1: collapsed by default to reduce scrolling) */}
          {scanSummary && (
            <details style={{ marginBottom: '16px' }}>
              <summary style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '2px',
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
                    <span style={{ color: '#22c55e' }}>⚡ Loaded from cache:</span>{' '}
                    <strong>{scanSummary.cachedCount}</strong> channel{scanSummary.cachedCount !== 1 ? 's' : ''} (no API calls)
                  </div>
                )}
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Channels scanned:</strong>{' '}
                  {scanSummary.successCount}/{scanSummary.totalChannels}
                </div>
                {/* A2: Show breakdown of channels with/without outliers */}
                {scanSummary.channelsWithOutliers !== undefined && (
                  <div style={{ marginBottom: '10px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Coverage:</strong>{' '}
                    <span style={{ color: '#22c55e' }}>{scanSummary.channelsWithOutliers} with outliers</span>
                    {' • '}
                    <span style={{ color: 'var(--text-muted)' }}>{scanSummary.channelsWithoutOutliers} with no outliers above {threshold}x</span>
                  </div>
                )}
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Total outliers found:</strong>{' '}
                  <span style={{ color: '#eab308' }}>{scanSummary.outliersFound}</span>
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
                    <strong>⚠️ Failed channel{scanSummary.failedCount !== 1 ? 's' : ''} ({scanSummary.failedCount}):</strong>{' '}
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
                            borderRadius: '2px',
                          }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{data.name}</span>
                            <span style={{ color: '#eab308', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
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

          {/* Scan All Niches Button */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '24px',
          }}>
            <button
              onClick={async () => {
                setScanningAllNiches(true)
                setAllNicheProgress({ current: 0, total: 0, nicheName: 'Loading preset packs...' })
                
                try {
                  // Fetch all available preset packs
                  const presetsResponse = await fetch('/api/scanner/presets')
                  const presetsData = await presetsResponse.json()
                  const presetPacks = presetsData.presets || {}
                  const presetKeys = Object.keys(presetPacks)
                  
                  if (presetKeys.length === 0) {
                    setAllNicheProgress({ current: 0, total: 0, nicheName: '❌ No preset packs available' })
                    setTimeout(() => setScanningAllNiches(false), 2000)
                    return
                  }
                  
                  setAllNicheProgress({ current: 0, total: presetKeys.length, nicheName: 'Starting scan...' })
                  
                  let allResults = []
                  const allChannelData = {}
                  let totalChannelsScanned = 0
                  
                  for (let i = 0; i < presetKeys.length; i++) {
                    const packKey = presetKeys[i]
                    const pack = presetPacks[packKey]
                    setAllNicheProgress({ 
                      current: i + 1, 
                      total: presetKeys.length, 
                      nicheName: `${pack.emoji} ${pack.label}...`
                    })
                    
                    try {
                      // Use the preset-specific endpoint (same as handlePresetSelect)
                      const response = await fetch(`/api/presets/${packKey}/outliers?threshold=${threshold}&days=90`)
                      const data = await response.json()
                      
                      if (data.outliers && data.outliers.length > 0) {
                        // Tag each outlier with its niche/pack
                        allResults.push(...data.outliers.map(o => ({ 
                          ...o, 
                          niche: pack.label,
                          niche_id: packKey 
                        })))
                        
                        // Build channel map
                        for (const outlier of data.outliers) {
                          if (!allChannelData[outlier.channelId]) {
                            allChannelData[outlier.channelId] = {
                              name: outlier.channelName,
                              avgViews: outlier.medianViews || outlier.avgViews,
                            }
                          }
                        }
                        
                        totalChannelsScanned += (data.totalChannels || 0)
                      }
                    } catch (error) {
                      console.error(`Failed to scan ${pack.label}:`, error)
                    }
                  }
                  
                  // Sort by multiplier
                  allResults.sort((a, b) => b.multiplier - a.multiplier)
                  setAllOutliers(allResults)
                  setChannelMap(allChannelData)
                  
                  setAllNicheProgress({ 
                    current: presetKeys.length, 
                    total: presetKeys.length, 
                    nicheName: `✅ Complete! ${allResults.length} outliers from ${totalChannelsScanned} channels across ${presetKeys.length} niches`
                  })
                  
                  // Set scan summary
                  setScanSummary({
                    totalChannels: totalChannelsScanned,
                    successCount: totalChannelsScanned,
                    channelsWithOutliers: new Set(allResults.map(o => o.channelId)).size,
                    channelsWithoutOutliers: totalChannelsScanned - new Set(allResults.map(o => o.channelId)).size,
                    failedCount: 0,
                    failedChannels: [],
                    outliersFound: allResults.length,
                    newOutliers: 0,
                    cached: true,
                    cachedCount: totalChannelsScanned,
                    coverageMessage: `${presetKeys.length} niches scanned • ${totalChannelsScanned} channels queried • ${allResults.length} outliers found`,
                  })
                  
                  setTimeout(() => setScanningAllNiches(false), 2000)
                } catch (error) {
                  console.error('Failed to scan all niches:', error)
                  setAllNicheProgress({ current: 0, total: 0, nicheName: `❌ Error: ${error.message}` })
                  setTimeout(() => setScanningAllNiches(false), 2000)
                }
              }}
              disabled={scanning || scanningAllNiches}
              style={{
                background: (scanning || scanningAllNiches)
                  ? 'var(--bg-elevated)'
                  : 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
                color: (scanning || scanningAllNiches) ? 'var(--text-muted)' : 'var(--text-primary)',
                border: 'none',
                padding: '12px 32px',
                borderRadius: '2px',
                fontSize: '17px',
                fontWeight: 700,
                cursor: (scanning || scanningAllNiches) ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                boxShadow: (scanning || scanningAllNiches) ? 'none' : '0 4px 16px rgba(59, 130, 246, 0.3)',
              }}
              onMouseEnter={(e) => {
                if (!scanning && !scanningAllNiches) {
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)'
                }
              }}
              onMouseLeave={(e) => {
                if (!scanning && !scanningAllNiches) {
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = '0 4px 16px rgba(59, 130, 246, 0.3)'
                }
              }}
            >
              {scanningAllNiches ? 'Scanning All Niches...' : 'Scan All Niches'}
            </button>
          </div>

          {/* Scan All Niches Progress */}
          {scanningAllNiches && (
            <div style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: '2px',
              padding: '20px',
              marginBottom: '24px',
              textAlign: 'center',
            }}>
              <div style={{
                width: 40,
                height: 40,
                border: '3px solid var(--bg-elevated)',
                borderTop: '3px solid #3b82f6',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 12px',
              }} />
              <div style={{ color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>
                {allNicheProgress.nicheName}
              </div>
              {allNicheProgress.total > 0 && (
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  {allNicheProgress.current} / {allNicheProgress.total} niches
                </div>
              )}
            </div>
          )}

          {/* Result Tabs - Underline Style with Count Badges */}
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
                  color: activeResultTab === tab.id ? '#eab308' : '#999999',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  fontFamily: 'var(--font-primary)',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
                onMouseEnter={(e) => {
                  if (activeResultTab !== tab.id) {
                    e.target.style.color = '#707070'
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeResultTab !== tab.id) {
                    e.target.style.color = '#999999'
                  }
                }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span style={{
                    background: activeResultTab === tab.id ? '#eab308' : '#2A2A30',
                    color: activeResultTab === tab.id ? '#000000' : '#707070',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '11px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    transition: 'all 150ms ease',
                  }}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Videos Tab */}
          {activeResultTab === 'videos' && (
            <div className="tab-content">
              {filteredOutliers.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '64px 24px',
                  color: 'var(--text-secondary)',
                }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎥</div>
                  <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                    No videos found
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                    Try adjusting your filters or scanning more channels
                  </p>
                </div>
              ) : (
                <>
                  {/* View mode toggle */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px',
                  }}>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      {filteredOutliers.length} outlier{filteredOutliers.length !== 1 ? 's' : ''}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>View:</span>
                      <button
                        onClick={() => setViewMode('expanded')}
                        style={{
                          background: (viewMode === 'expanded' || (viewMode === 'auto' && filteredOutliers.length <= 20)) ? '#eab308' : 'var(--bg-elevated)',
                          color: (viewMode === 'expanded' || (viewMode === 'auto' && filteredOutliers.length <= 20)) ? '#000000' : 'var(--text-secondary)',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '6px 0 0 6px',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 150ms ease',
                        }}
                      >
                        Expanded
                      </button>
                      <button
                        onClick={() => setViewMode('compact')}
                        style={{
                          background: (viewMode === 'compact' || (viewMode === 'auto' && filteredOutliers.length > 20)) ? '#eab308' : 'var(--bg-elevated)',
                          color: (viewMode === 'compact' || (viewMode === 'auto' && filteredOutliers.length > 20)) ? '#000000' : 'var(--text-secondary)',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '0 6px 6px 0',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 150ms ease',
                        }}
                      >
                        Compact
                      </button>
                    </div>
                  </div>

                  {/* Determine actual view mode */}
                  {(() => {
                    const actualViewMode = viewMode === 'auto' 
                      ? (filteredOutliers.length > 20 ? 'compact' : 'expanded')
                      : viewMode

                    if (actualViewMode === 'compact') {
                      // Compact view - table-like rows
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {filteredOutliers.map((outlier, i) => {
                            const uniqueKey = outlier.video_id || outlier.id || `${outlier.channelId}-${outlier.title}-${i}`
                            return (
                              <OutlierRow
                                key={uniqueKey}
                                outlier={outlier}
                                channelName={outlier.channelName}
                                avgViews={outlier.avgViews}
                              />
                            )
                          })}
                        </div>
                      )
                    } else {
                      // Expanded view - full cards with OutlierOfTheDay
                      return (
                        <>
                          {topOutlier && (
                            <OutlierOfTheDay 
                              outlier={topOutlier}
                              channelName={topOutlier.channelName}
                              avgViews={topOutlier.avgViews}
                            />
                          )}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '48px' }}>
                            {filteredOutliers.slice(1).map((outlier, i) => {
                              const uniqueKey = outlier.video_id || outlier.id || `${outlier.channelId}-${outlier.title}-${i}`
                              return (
                                <OutlierCard
                                  key={uniqueKey}
                                  outlier={outlier}
                                  channelName={outlier.channelName}
                                  avgViews={outlier.avgViews}
                                />
                              )
                            })}
                          </div>
                        </>
                      )
                    }
                  })()}
                </>
              )}
            </div>
          )}

          {/* Patterns Tab — uses same Title Formulas engine */}
          {activeResultTab === 'patterns' && (
            <div className="tab-content">
              <ScannerFormulas channelIds={scannedChannelIds} />
            </div>
          )}

          {/* Analysis Tab (A5: calculate average baseline median views) */}
          {activeResultTab === 'analysis' && (
            <div className="tab-content">
              {filteredOutliers.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '64px 24px',
                  color: 'var(--text-secondary)',
                }}>
                  <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                    No analysis data available
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                    Scan channels to see performance metrics and comparisons
                  </p>
                </div>
              ) : (
                <>
                  {/* Niche Comparison (if 2+ niches detected) */}
                  {(() => {
                    const nicheGroups = {}
                    filteredOutliers.forEach(o => {
                      const niche = o.niche_id || o.niche || 'Unknown'
                      if (!nicheGroups[niche]) nicheGroups[niche] = []
                      nicheGroups[niche].push(o)
                    })
                    const niches = Object.keys(nicheGroups)
                    
                    if (niches.length >= 2) {
                      return (
                        <div style={{ marginBottom: '48px' }}>
                          <h3 style={{
                            fontSize: '20px',
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            marginBottom: '16px',
                          }}>
                            🔀 Niche Comparison
                          </h3>
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                            gap: '16px',
                          }}>
                            {niches.slice(0, 3).map(niche => {
                              const nicheOutliers = nicheGroups[niche]
                              const avgMultiplier = (nicheOutliers.reduce((sum, o) => sum + o.multiplier, 0) / nicheOutliers.length).toFixed(1)
                              const topOutlier = nicheOutliers.reduce((max, o) => o.multiplier > max.multiplier ? o : max)
                              
                              // Find most common pattern
                              const patternCounts = {}
                              nicheOutliers.forEach(o => {
                                const patterns = o.patterns || []
                                patterns.forEach(p => {
                                  patternCounts[p] = (patternCounts[p] || 0) + 1
                                })
                              })
                              const topPattern = Object.entries(patternCounts).sort((a, b) => b[1] - a[1])[0]
                              
                              return (
                                <div
                                  key={niche}
                                  style={{
                                    background: 'var(--bg-card)',
                                    border: '1px solid var(--border-default)',
                                    borderRadius: '2px',
                                    padding: '20px',
                                  }}
                                >
                                  <div style={{
                                    fontSize: '17px',
                                    fontWeight: 700,
                                    color: 'var(--text-primary)',
                                    marginBottom: '12px',
                                  }}>
                                    {niche === 'Unknown' ? 'General' : niche}
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                                    <div>
                                      <span style={{ color: 'var(--text-muted)' }}>Outliers:</span>{' '}
                                      <span style={{ color: '#eab308', fontWeight: 700 }}>{nicheOutliers.length}</span>
                                    </div>
                                    <div>
                                      <span style={{ color: 'var(--text-muted)' }}>Avg Multiplier:</span>{' '}
                                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{avgMultiplier}×</span>
                                    </div>
                                    <div>
                                      <span style={{ color: 'var(--text-muted)' }}>Top Multiplier:</span>{' '}
                                      <span style={{ color: 'var(--success)', fontWeight: 700 }}>{topOutlier.multiplier.toFixed(1)}×</span>
                                    </div>
                                    {topPattern && (
                                      <div style={{ 
                                        marginTop: '8px',
                                        paddingTop: '12px',
                                        borderTop: '1px solid var(--border-subtle)',
                                      }}>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '4px' }}>
                                          Top Pattern:
                                        </div>
                                        <div style={{
                                          background: 'var(--bg-elevated)',
                                          padding: '6px 10px',
                                          borderRadius: '2px',
                                          fontSize: '13px',
                                          color: 'var(--text-primary)',
                                        }}>
                                          {topPattern[0]} ({topPattern[1]} times)
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    }
                    return null
                  })()}

                  {/* Channel & Performance Breakdown */}
                  <div style={{ 
                    padding: '24px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '2px',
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
                      channelMap={channelMap}
                      scannedChannelIds={scannedChannelIds}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Words & Topics Tab */}
          {activeResultTab === 'words' && (
            <div className="tab-content">
              {filteredOutliers.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '64px 24px',
                  color: 'var(--text-secondary)',
                }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>💬</div>
                  <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                    No word analysis available
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                    Scan channels to see trending words and topics
                  </p>
                </div>
              ) : (
                <WordHeatmap outliers={filteredOutliers} />
              )}
            </div>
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
            background: 'rgba(0, 0, 0, 0.4)',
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
              borderRadius: '2px',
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
                borderRadius: '2px',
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
                  borderRadius: '2px',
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
                  borderRadius: '2px',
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

      {/* Tab transition animations */}
      <style>
        {`
          .tab-content {
            animation: fadeInUp 0.3s ease forwards;
          }
          
          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translateY(8px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
    </div>
  )
}

export default OutlierScanner
