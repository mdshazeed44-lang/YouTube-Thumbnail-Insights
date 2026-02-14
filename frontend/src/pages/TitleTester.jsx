import React, { useState, useEffect } from 'react'

const s = {
  card: { background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-card)', padding: '14px 16px', marginBottom: 16, transition: 'all 0.15s ease' },
  input: { background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-badge)', padding: '8px 12px', fontSize: 14, width: '100%', fontFamily: 'var(--font-primary)', transition: 'all 0.15s ease' },
  btn: (variant = 'primary') => ({
    background: variant === 'primary' ? 'var(--accent)' : variant === 'danger' ? 'var(--danger)' : 'var(--bg-elevated)',
    color: variant === 'primary' || variant === 'danger' ? 'var(--text-primary)' : 'var(--text-secondary)',
    border: `1px solid ${variant === 'primary' ? 'var(--accent)' : variant === 'danger' ? 'var(--danger)' : 'var(--border-default)'}`,
    padding: '10px 20px',
    borderRadius: 'var(--radius-badge)',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    opacity: 1,
    transition: 'all 0.15s ease',
    fontFamily: 'var(--font-primary)'
  }),
  badge: (color = 'var(--text-muted)') => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 'var(--radius-badge)',
    fontSize: 11,
    fontWeight: 600,
    background: color === 'var(--text-muted)' ? 'var(--bg-elevated)' : color + '22',
    color,
    fontFamily: 'var(--font-primary)'
  }),
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12, fontFamily: 'var(--font-primary)' }
}

const fmt = (n) => {
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

export default function TitleTester() {
  const [channels, setChannels] = useState([])
  const [selectedChannel, setSelectedChannel] = useState(null)
  const [channelInput, setChannelInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  
  // Video candidates
  const [candidates, setCandidates] = useState([])
  const [loadingVideos, setLoadingVideos] = useState(false)
  
  // Test pool
  const [poolVideos, setPoolVideos] = useState([])
  const [expandedVideo, setExpandedVideo] = useState(null)
  const [alternatives, setAlternatives] = useState({})
  const [customTitleInput, setCustomTitleInput] = useState({})
  
  // Tests & results
  const [tests, setTests] = useState([])
  const [results, setResults] = useState([])
  const [aggregate, setAggregate] = useState(null)
  const [auditLog, setAuditLog] = useState([])
  
  // Status
  const [status, setStatus] = useState(null)
  
  // Active tab within page
  const [activeTab, setActiveTab] = useState('setup') // setup, pool, tests, results, audit

  useEffect(() => {
    loadChannels()
    loadStatus()
    loadTests()
    loadResults()
    loadPoolVideos()
  }, [])

  const loadChannels = async () => {
    try {
      const res = await fetch('/api/tester/channels')
      if (res.ok) {
        const data = await res.json()
        setChannels(data.channels || [])
      }
    } catch (e) {
      console.error('Failed to load channels:', e)
    }
  }

  const loadStatus = async () => {
    try {
      const res = await fetch('/api/tester/status')
      if (res.ok) {
        const data = await res.json()
        setStatus(data)
      }
    } catch (e) {
      console.error('Failed to load status:', e)
    }
  }

  const loadTests = async () => {
    try {
      const res = await fetch('/api/tester/pool')
      if (res.ok) {
        const data = await res.json()
        setTests(data.tests || [])
      }
    } catch (e) {
      console.error('Failed to load tests:', e)
    }
  }

  const loadResults = async () => {
    try {
      const [resRes, aggRes] = await Promise.all([
        fetch('/api/tester/results'),
        fetch('/api/tester/results/aggregate')
      ])
      if (resRes.ok) {
        const data = await resRes.json()
        setResults(data.results || [])
      }
      if (aggRes.ok) {
        const data = await aggRes.json()
        setAggregate(data)
      }
    } catch (e) {
      console.error('Failed to load results:', e)
    }
  }

  const loadPoolVideos = async () => {
    try {
      const res = await fetch("/api/tester/pool")
      if (res.ok) {
        const data = await res.json()
        setPoolVideos(data.videos || [])
      }
    } catch (e) {
      console.error("Failed to load pool videos:", e)
    }
  }

  const addChannel = async () => {
    if (!channelInput.trim()) return
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/tester/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: channelInput })
      })
      const data = await res.json()
      if (res.ok) {
        setMessage({ type: 'success', text: `Added ${data.channel.channel_name}` })
        setChannelInput('')
        loadChannels()
        loadStatus()
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to add channel' })
      }
    } catch (e) {
      setMessage({ type: 'error', text: 'Failed to add channel' })
    } finally {
      setLoading(false)
    }
  }

  const removeChannel = async (channelId) => {
    if (!confirm('Remove this channel?')) return
    try {
      const res = await fetch(`/api/tester/channels/${channelId}`, { method: 'DELETE' })
      if (res.ok) {
        loadChannels()
        loadStatus()
        if (selectedChannel === channelId) {
          setSelectedChannel(null)
          setCandidates([])
        }
      }
    } catch (e) {
      console.error('Failed to remove channel:', e)
    }
  }

  const fetchVideos = async (channelId) => {
    setLoadingVideos(true)
    setCandidates([])
    try {
      const res = await fetch(`/api/tester/channels/${channelId}/videos`)
      const data = await res.json()
      if (res.ok) {
        setCandidates(data.videos || [])
        setVideoLastSynced(data.last_synced)
        setVideoDataSource(data.data_source)
      } else if (res.status === 404 && data.error?.includes('No eligible videos')) {
        // No cached videos yet — need a sync
        setMessage({ type: 'info', text: 'No cached videos yet. Click "Sync Videos" to fetch from Supadata.' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to load videos' })
      }
    } catch (e) {
      console.error('Failed to fetch videos:', e)
      setMessage({ type: 'error', text: 'Failed to fetch videos' })
    } finally {
      setLoadingVideos(false)
    }
  }

  const [videoLastSynced, setVideoLastSynced] = useState(null)
  const [videoDataSource, setVideoDataSource] = useState(null)
  const [syncing, setSyncing] = useState(false)

  const syncVideos = async (channelId) => {
    setSyncing(true)
    setMessage({ type: 'info', text: 'Syncing videos from Supadata... this may take a minute for large channels.' })
    try {
      const res = await fetch(`/api/tester/channels/${channelId}/sync`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        setCandidates(data.videos || [])
        setVideoLastSynced(data.last_synced)
        setVideoDataSource(data.data_source)
        setMessage({ type: 'success', text: `Synced ${data.total} videos from ${data.data_source}` })
      } else {
        const err = await res.json()
        setMessage({ type: 'error', text: err.error || 'Sync failed' })
      }
    } catch (e) {
      setMessage({ type: 'error', text: 'Sync failed' })
    } finally {
      setSyncing(false)
    }
  }

  const refreshChannel = async (channelId) => {
    try {
      const res = await fetch(`/api/tester/channels/${channelId}/refresh`, { method: 'POST' })
      if (res.ok) {
        loadChannels()
        setMessage({ type: 'success', text: 'Channel info refreshed' })
      }
    } catch (e) {
      console.error('Failed to refresh channel:', e)
    }
  }

  const addToPool = async (video) => {
    try {
      const res = await fetch(`/api/tester/videos/${video.video_id}/pool`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(video)
      })
      if (res.ok) {
        setMessage({ type: 'success', text: 'Added to test pool' })
        loadStatus()
        // Remove from candidates
        setCandidates(prev => prev.filter(v => v.video_id !== video.video_id))
      }
    } catch (e) {
      console.error('Failed to add to pool:', e)
    }
  }

  const addTopCandidates = () => {
    const top10 = candidates.slice(0, 10)
    top10.forEach(video => addToPool(video))
  }

  const generateAlternatives = async (videoId) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/tester/videos/${videoId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      if (res.ok) {
        const data = await res.json()
        setAlternatives(prev => ({ ...prev, [videoId]: data.alternatives }))
        if (!data.has_higher_scoring) {
          setMessage({ type: 'info', text: data.message })
        }
      }
    } catch (e) {
      console.error('Failed to generate alternatives:', e)
    } finally {
      setLoading(false)
    }
  }

  const addCustomAlternative = async (videoId) => {
    const title = customTitleInput[videoId]
    if (!title || !title.trim()) return
    
    try {
      const res = await fetch(`/api/tester/videos/${videoId}/alternatives`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      })
      if (res.ok) {
        const data = await res.json()
        setAlternatives(prev => ({
          ...prev,
          [videoId]: [...(prev[videoId] || []), data]
        }))
        setCustomTitleInput(prev => ({ ...prev, [videoId]: '' }))
      }
    } catch (e) {
      console.error('Failed to add alternative:', e)
    }
  }

  const removeAlternative = async (videoId, altId) => {
    try {
      const res = await fetch(`/api/tester/alternatives/${altId}`, { method: 'DELETE' })
      if (res.ok) {
        setAlternatives(prev => ({
          ...prev,
          [videoId]: (prev[videoId] || []).filter(a => a.alt_id !== altId)
        }))
      }
    } catch (e) {
      console.error('Failed to remove alternative:', e)
    }
  }

  const queueForTesting = async (videoId) => {
    try {
      const res = await fetch(`/api/tester/videos/${videoId}/queue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await res.json()
      if (res.ok) {
        setMessage({ type: 'success', text: `Queued ${data.queued} test rounds` })
        loadTests()
        loadStatus()
      } else {
        setMessage({ type: 'error', text: data.error })
      }
    } catch (e) {
      console.error('Failed to queue tests:', e)
    }
  }

  const revertAll = async () => {
    if (!confirm('REVERT ALL active tests? This will log revert actions for all active tests.')) return
    
    try {
      const res = await fetch('/api/tester/revert-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await res.json()
      if (res.ok) {
        setMessage({ type: 'success', text: `Reverted ${data.reverted} tests` })
        loadTests()
      }
    } catch (e) {
      console.error('Failed to revert all:', e)
    }
  }

  const opportunityColor = (score) => {
    if (score >= 60) return 'var(--danger)'
    if (score >= 40) return 'var(--warning)'
    return 'var(--text-muted)'
  }

  return (
    <div style={{ fontFamily: 'var(--font-primary)', color: 'var(--text-primary)' }}>
      {/* Header with panic button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-primary)' }}>🧪 Title A/B Tester</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'var(--font-primary)' }}>
            Test title variations scientifically • {status?.channels || 0} channels • {status?.pool_videos || 0} in pool • {status?.queued_tests || 0} queued
          </p>
        </div>
        <button onClick={revertAll} style={{ ...s.btn('danger'), fontSize: 12 }}>
          🚨 REVERT ALL
        </button>
      </div>

      {/* Message banner */}
      {message && (
        <div style={{
          ...s.card,
          borderColor: message.type === 'success' ? 'var(--success)' : message.type === 'error' ? 'var(--danger)' : 'var(--warning)',
          marginBottom: 16
        }}>
          <span style={{ color: message.type === 'success' ? 'var(--success)' : message.type === 'error' ? 'var(--danger)' : 'var(--warning)' }}>
            {message.text}
          </span>
          <button onClick={() => setMessage(null)} style={{ float: 'right', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 28, borderBottom: '1px solid var(--border-default)', paddingBottom: 12 }}>
        {[
          { id: 'setup', label: '⚙️ Setup' },
          { id: 'pool', label: '📋 Test Pool' },
          { id: 'tests', label: '🔬 Active Tests' },
          { id: 'results', label: '📊 Results' },
          { id: 'audit', label: '📜 Audit Log' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              ...s.btn(),
              background: activeTab === tab.id ? 'var(--accent)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: activeTab === tab.id ? '1px solid var(--accent)' : '1px solid transparent'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: Setup (Channel Manager + Candidate Finder) */}
      {activeTab === 'setup' && (
        <>
          {/* SECTION 1: Channel Manager */}
          <div style={s.section}>
            <h2 style={s.sectionTitle}>📺 Channel Manager</h2>
            <div style={s.card}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  placeholder="Channel ID (UC...) or @handle (e.g. @mkbhd)"
                  value={channelInput}
                  onChange={e => setChannelInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addChannel()}
                  style={{ ...s.input, flex: 1 }}
                />
                <button onClick={addChannel} disabled={loading} style={s.btn('primary')}>
                  {loading ? 'Adding...' : 'Add Channel'}
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {channels.length === 0 && (
                  <div style={{ color: 'var(--text-muted)', fontSize: 13, fontFamily: 'var(--font-primary)' }}>No channels yet. Add one to get started.</div>
                )}
                {channels.map(ch => (
                  <div
                    key={ch.channel_id}
                    onClick={() => {
                      setSelectedChannel(ch.channel_id)
                      setMessage(null)
                      fetchVideos(ch.channel_id)
                    }}
                    style={{
                      ...s.card,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      cursor: 'pointer',
                      border: selectedChannel === ch.channel_id ? '2px solid var(--accent)' : '1px solid var(--border-default)',
                      marginBottom: 0
                    }}
                  >
                    {ch.channel_thumbnail && (
                      <img src={ch.channel_thumbnail} alt="" style={{ width: 32, height: 32, borderRadius: '50%' }} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{ch.channel_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {fmt(ch.subscriber_count)} subs
                        {ch.last_sync && ` · Synced ${new Date(ch.last_sync).toLocaleDateString()}`}
                      </div>
                    </div>
                    <span style={s.badge('var(--text-muted)')}>Read Only</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); refreshChannel(ch.channel_id) }}
                      title="Refresh channel info"
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 14, transition: 'all 0.15s ease' }}
                    >
                      🔄
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeChannel(ch.channel_id) }}
                      style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 16, transition: 'all 0.15s ease' }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 12, padding: 8, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-badge)', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>
                💡 Future: "Connect for Testing" button will enable OAuth to actually change titles. For now, this is read-only analysis mode.
              </div>
            </div>
          </div>

          {/* SECTION 2: Candidate Finder */}
          {selectedChannel && (
            <div style={s.section}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ ...s.sectionTitle, marginBottom: 0 }}>🔍 Candidate Finder</h2>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {videoLastSynced && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      Last synced: {new Date(videoLastSynced).toLocaleString()} ({videoDataSource})
                    </span>
                  )}
                  <button
                    onClick={() => syncVideos(selectedChannel)}
                    disabled={syncing}
                    style={s.btn('secondary')}
                  >
                    {syncing ? '⏳ Syncing...' : '🔄 Sync Videos'}
                  </button>
                </div>
              </div>
              {loadingVideos || syncing ? (
                <div style={{ ...s.card, textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  ⏳ {syncing ? 'Syncing videos from Supadata...' : 'Loading videos from cache...'}
                </div>
              ) : candidates.length === 0 ? (
                <div style={{ ...s.card, textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  No cached videos. Click <strong>🔄 Sync Videos</strong> to fetch from Supadata.
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <button onClick={addTopCandidates} style={s.btn('primary')}>
                      ⚡ Add Top 10 Candidates to Pool
                    </button>
                  </div>
                  <div style={{ ...s.card, padding: 0, overflow: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ background: 'var(--bg-primary)' }}>
                        <tr>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Title (Score)</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>Views</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>VPD</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>vs Avg</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>Engagement</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-primary)' }}>Opportunity</th>
                          <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-primary)' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map((video, i) => {
                          const bgTint = video.opportunity_score >= 60 ? 'rgba(239, 68, 68, 0.1)' :
                                         video.opportunity_score >= 40 ? 'rgba(245, 158, 11, 0.1)' : 'transparent'
                          return (
                            <tr key={video.video_id} style={{ background: i % 2 ? 'var(--bg-primary)' : bgTint || 'transparent', transition: 'all 0.15s ease' }}>
                              <td style={{ padding: '10px', maxWidth: 300 }}>
                                <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{video.current_title}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                                  Score: <span style={{ color: video.title_score < 50 ? 'var(--danger)' : video.title_score < 70 ? 'var(--warning)' : 'var(--success)' }}>
                                    {video.title_score}
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: '10px', textAlign: 'right', fontSize: 13, fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                                {fmt(video.total_views)}
                              </td>
                              <td style={{ padding: '10px', textAlign: 'right', fontSize: 13, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)' }}>
                                {video.vpd.toFixed(0)}
                              </td>
                              <td style={{ padding: '10px', textAlign: 'right', fontSize: 13, fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)' }}>
                                <span style={{ color: video.performance_ratio < 0.75 ? 'var(--danger)' : video.performance_ratio < 1 ? 'var(--warning)' : 'var(--success)' }}>
                                  {(video.performance_ratio * 100).toFixed(0)}%
                                </span>
                              </td>
                              <td style={{ padding: '10px', textAlign: 'right', fontSize: 13, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)' }}>
                                {(video.engagement_ratio * 100).toFixed(2)}%
                              </td>
                              <td style={{ padding: '10px', textAlign: 'center' }}>
                                <span style={{
                                  ...s.badge(opportunityColor(video.opportunity_score)),
                                  fontSize: 13,
                                  fontWeight: 700
                                }}>
                                  {video.opportunity_score}
                                </span>
                              </td>
                              <td style={{ padding: '10px', textAlign: 'center' }}>
                                <button onClick={() => addToPool(video)} style={{ ...s.btn(), fontSize: 11, padding: '4px 8px' }}>
                                  Add to Pool
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* TAB: Test Pool */}
      {activeTab === 'pool' && (
        <div style={s.section}>
          <h2 style={s.sectionTitle}>📋 Test Pool & Title Generation</h2>
          {poolVideos.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              No videos in test pool yet. Add candidates from the Setup tab.
            </div>
          ) : (
            poolVideos.map(video => (
              <div key={video.video_id} style={s.card}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => setExpandedVideo(expandedVideo === video.video_id ? null : video.video_id)}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{video.current_title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                      Current Score: <span style={{ color: 'var(--accent)' }}>{video.current_title_score || 'N/A'}</span>
                    </div>
                  </div>
                  <div style={{ fontSize: 18, color: 'var(--text-secondary)' }}>{expandedVideo === video.video_id ? '▼' : '▶'}</div>
                </div>

                {expandedVideo === video.video_id && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
                    <button
                      onClick={() => generateAlternatives(video.video_id)}
                      disabled={loading}
                      style={{ ...s.btn('primary'), marginBottom: 12 }}
                    >
                      {loading ? 'Generating...' : '✨ Generate Alternatives'}
                    </button>

                    {alternatives[video.video_id] && alternatives[video.video_id].length > 0 && (
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8, fontFamily: 'var(--font-primary)' }}>Generated Alternatives:</div>
                        {alternatives[video.video_id].map((alt, i) => (
                          <div key={i} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            background: 'var(--bg-elevated)',
                            borderRadius: 'var(--radius-badge)',
                            marginBottom: 6,
                            transition: 'all 0.15s ease'
                          }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{alt.title}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                                Score: <span style={{ color: 'var(--success)' }}>{alt.score}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => removeAlternative(video.video_id, alt.alt_id)}
                              style={{ ...s.btn(), fontSize: 11, padding: '4px 8px' }}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8, fontFamily: 'var(--font-primary)' }}>Add Custom Alternative:</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          placeholder="Enter alternative title..."
                          value={customTitleInput[video.video_id] || ''}
                          onChange={e => setCustomTitleInput(prev => ({ ...prev, [video.video_id]: e.target.value }))}
                          onKeyDown={e => e.key === 'Enter' && addCustomAlternative(video.video_id)}
                          style={{ ...s.input, flex: 1 }}
                        />
                        <button
                          onClick={() => addCustomAlternative(video.video_id)}
                          style={s.btn('primary')}
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => queueForTesting(video.video_id)}
                      style={{ ...s.btn('primary'), width: '100%' }}
                    >
                      ▶ Queue for Testing →
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Active Tests */}
      {activeTab === 'tests' && (
        <div style={s.section}>
          <h2 style={s.sectionTitle}>🔬 Test Schedule & Active Tests</h2>
          
          <div style={{ ...s.card, marginBottom: 16, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 8, fontFamily: 'var(--font-primary)' }}>
              <strong>Test Timeline:</strong> Round 1 → Change title → 48hr re-index → 7-day measurement → evaluate → Round 2...
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>
              Max 3 active tests per channel. Tests require OAuth connection to actually change titles.
            </div>
          </div>

          <div style={s.card}>
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--warning)', fontFamily: 'var(--font-mono)' }}>{status?.queued_tests || 0}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Queued</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{status?.active_tests || 0}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Active</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>{status?.complete_tests || 0}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Complete</div>
              </div>
            </div>
          </div>

          {tests.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              No tests yet. Queue videos from the Test Pool tab.
            </div>
          ) : (
            tests.map(test => (
              <div key={test.round_id} style={s.card}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {test.channel_thumbnail && (
                    <img src={test.channel_thumbnail} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4, fontFamily: 'var(--font-primary)' }}>
                      {test.channel_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontFamily: 'var(--font-primary)' }}>
                      <strong>Original:</strong> {test.original_title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--font-primary)' }}>
                      <strong>Testing:</strong> {test.test_title}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, fontFamily: 'var(--font-primary)' }}>
                      Status: <span style={s.badge(test.status === 'active' ? 'var(--accent)' : test.status === 'complete' ? 'var(--success)' : 'var(--warning)')}>
                        {test.status === 'queued' ? '⏳ Waiting for channel connection' : test.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Results */}
      {activeTab === 'results' && (
        <div style={s.section}>
          <h2 style={s.sectionTitle}>📊 Results & History</h2>
          
          {aggregate && (
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <div style={{ ...s.card, flex: 1, minWidth: 120 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{aggregate.total_tests}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Total Tests</div>
              </div>
              <div style={{ ...s.card, flex: 1, minWidth: 120 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>{aggregate.win_rate}%</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Win Rate</div>
              </div>
              <div style={{ ...s.card, flex: 1, minWidth: 120 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{aggregate.avg_lift?.toFixed(1) || 0}%</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Avg Lift</div>
              </div>
              <div style={{ ...s.card, flex: 1, minWidth: 120 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--warning)', fontFamily: 'var(--font-mono)' }}>{fmt(aggregate.total_extra_views)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>Extra Views</div>
              </div>
            </div>
          )}

          {results.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              No completed tests yet. Results will appear here after test rounds finish.
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 12 }}>
                <a href="/api/tester/results/export" download style={{ ...s.btn(), textDecoration: 'none', display: 'inline-block' }}>
                  📥 Export CSV
                </a>
              </div>
              <div style={{ ...s.card, padding: 0, overflow: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ background: 'var(--bg-primary)' }}>
                    <tr>
                      <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Original Title</th>
                      <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Test Title</th>
                      <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>Lift %</th>
                      <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'var(--font-primary)' }}>Extra Views</th>
                      <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-primary)' }}>Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result, i) => (
                      <tr key={result.result_id} style={{ background: i % 2 ? 'var(--bg-primary)' : 'transparent', transition: 'all 0.15s ease' }}>
                        <td style={{ padding: '10px', fontSize: 13, fontFamily: 'var(--font-primary)', color: 'var(--text-primary)' }}>{result.original_title}</td>
                        <td style={{ padding: '10px', fontSize: 13, fontFamily: 'var(--font-primary)', color: 'var(--text-primary)' }}>{result.test_title}</td>
                        <td style={{ padding: '10px', fontSize: 13, textAlign: 'right', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                          <span style={{ color: result.lift_percent > 0 ? 'var(--success)' : result.lift_percent < 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
                            {result.lift_percent > 0 ? '+' : ''}{result.lift_percent?.toFixed(1) || 0}%
                          </span>
                        </td>
                        <td style={{ padding: '10px', fontSize: 13, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                          {fmt(result.lift_views)}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'center' }}>
                          <span style={s.badge(result.lift_percent > 0 ? 'var(--success)' : 'var(--text-muted)')}>
                            {result.verdict || 'N/A'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: Audit Log */}
      {activeTab === 'audit' && (
        <div style={s.section}>
          <h2 style={s.sectionTitle}>📜 Audit Log & Safety</h2>
          
          <div style={{ ...s.card, background: 'var(--bg-elevated)', marginBottom: 16 }}>
            <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 8, fontFamily: 'var(--font-primary)' }}>
              <strong>Safety Features:</strong>
            </div>
            <ul style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, paddingLeft: 20, fontFamily: 'var(--font-primary)' }}>
              <li>Original titles are locked (write-once, never overwritten)</li>
              <li>Maximum 3 active tests per channel</li>
              <li>All mutations logged to audit trail</li>
              <li>Panic "REVERT ALL" button always available</li>
              <li>Auto-flag if test shows &gt;25% decline</li>
            </ul>
          </div>

          <div style={{ ...s.card, padding: 0, overflow: 'auto', maxHeight: 500 }}>
            {auditLog.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontFamily: 'var(--font-primary)' }}>
                Audit log is empty. Actions will be logged here.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: 'var(--bg-primary)', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Timestamp</th>
                    <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Action</th>
                    <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>Old Value</th>
                    <th style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', textAlign: 'left', fontFamily: 'var(--font-primary)' }}>New Value</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLog.map((log, i) => (
                    <tr key={log.log_id} style={{ background: i % 2 ? 'var(--bg-primary)' : 'transparent', transition: 'all 0.15s ease' }}>
                      <td style={{ padding: '10px', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td style={{ padding: '10px', fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-primary)' }}>{log.action}</td>
                      <td style={{ padding: '10px', fontSize: 11, color: 'var(--text-secondary)', maxWidth: 200, fontFamily: 'var(--font-primary)' }}>
                        {log.old_value || '—'}
                      </td>
                      <td style={{ padding: '10px', fontSize: 11, color: 'var(--text-secondary)', maxWidth: 200, fontFamily: 'var(--font-primary)' }}>
                        {log.new_value || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
