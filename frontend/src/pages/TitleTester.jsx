import React, { useState, useEffect } from 'react'

const fmt = (n) => {
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

const ago = (d) => {
  if (!d) return '—'
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000)
  if (days < 1) return 'today'
  if (days < 30) return `${days}d`
  if (days < 365) return `${Math.floor(days / 30)}mo`
  return `${Math.floor(days / 365)}y`
}

const s = {
  card: { background: '#111119', border: '1px solid #1e1e2e', borderRadius: 8, padding: '16px' },
  input: { width: '100%', background: '#1a1a2e', color: '#e5e7eb', border: '1px solid #2a2a3e', borderRadius: 6, padding: '10px 14px', fontSize: 14, fontFamily: 'inherit' },
  btn: (on) => ({ 
    background: on ? '#a855f7' : '#1a1a2a', 
    color: on ? '#fff' : '#9ca3af', 
    border: `1px solid ${on ? '#a855f7' : '#2a2a3e'}`, 
    padding: '8px 16px', 
    borderRadius: 6, 
    fontSize: 13, 
    fontWeight: 600, 
    cursor: 'pointer',
    transition: 'all 0.2s'
  }),
  btnPrimary: { 
    background: 'linear-gradient(135deg, #a855f7, #6366f1)', 
    color: '#fff', 
    border: 'none', 
    padding: '10px 20px', 
    borderRadius: 8, 
    fontSize: 14, 
    fontWeight: 700, 
    cursor: 'pointer' 
  },
  btnDanger: { 
    background: '#ff2d55', 
    color: '#fff', 
    border: 'none', 
    padding: '10px 20px', 
    borderRadius: 8, 
    fontSize: 14, 
    fontWeight: 700, 
    cursor: 'pointer' 
  },
  videoCard: { 
    ...{ background: '#111119', border: '1px solid #1e1e2e', borderRadius: 8, padding: '12px' },
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  badge: (color) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 700,
    background: `${color}22`,
    color
  })
}

export default function TitleTester() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [stats, setStats] = useState(null)
  const [activeTests, setActiveTests] = useState([])
  const [completedResults, setCompletedResults] = useState([])
  
  // Video Selector
  const [channelId, setChannelId] = useState('')
  const [channelVideos, setChannelVideos] = useState([])
  const [channelInfo, setChannelInfo] = useState(null)
  const [sortBy, setSortBy] = useState('oldest')
  const [loadingVideos, setLoadingVideos] = useState(false)
  const [videoError, setVideoError] = useState(null)
  
  // Testing Pool
  const [poolVideos, setPoolVideos] = useState([])
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [alternatives, setAlternatives] = useState([])
  const [generatingAlts, setGeneratingAlts] = useState(false)
  const [showModal, setShowModal] = useState(false)
  
  // Results
  const [results, setResults] = useState([])
  
  // Change Log
  const [changeLog, setChangeLog] = useState([])

  useEffect(() => {
    loadDashboard()
    loadPool()
    loadChangeLog()
  }, [])

  const loadDashboard = async () => {
    try {
      const res = await fetch('/api/title-tester/status')
      if (res.ok) {
        const data = await res.json()
        setStats(data.stats)
        setActiveTests(data.active_tests || [])
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err)
    }
  }

  const loadPool = async () => {
    try {
      const res = await fetch('/api/title-tester/pool')
      if (res.ok) {
        const data = await res.json()
        setPoolVideos(data.videos || [])
      }
    } catch (err) {
      console.error('Failed to load pool:', err)
    }
  }

  const loadChangeLog = async () => {
    try {
      const res = await fetch('/api/title-tester/change-log?limit=50')
      if (res.ok) {
        const data = await res.json()
        setChangeLog(data.logs || [])
      }
    } catch (err) {
      console.error('Failed to load change log:', err)
    }
  }

  const fetchChannelVideos = async () => {
    if (!channelId.trim()) return
    
    setLoadingVideos(true)
    setVideoError(null)
    
    try {
      const res = await fetch(`/api/title-tester/channel-videos?channelId=${encodeURIComponent(channelId)}&sortBy=${sortBy}&limit=50`)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to fetch videos')
      }
      const data = await res.json()
      setChannelVideos(data.videos || [])
      setChannelInfo(data.channel)
    } catch (err) {
      setVideoError(err.message)
      setChannelVideos([])
      setChannelInfo(null)
    } finally {
      setLoadingVideos(false)
    }
  }

  const addVideoToPool = async (video) => {
    try {
      const res = await fetch('/api/title-tester/add-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: video.video_id,
          channel_id: video.channel_id,
          channel_title: video.channel_title,
          title: video.title,
          views: video.views,
          publish_date: video.publish_date,
          thumbnail_url: video.thumbnail_url,
          views_per_day: video.views_per_day
        })
      })
      
      if (!res.ok) {
        const err = await res.json()
        alert(err.error || 'Failed to add video')
        return
      }
      
      await loadPool()
      await loadDashboard()
      alert('✅ Video added to testing pool')
    } catch (err) {
      alert('Failed to add video: ' + err.message)
    }
  }

  const removeFromPool = async (videoId) => {
    if (!confirm('Remove this video from testing pool?')) return
    
    try {
      const res = await fetch(`/api/title-tester/pool/${videoId}`, { method: 'DELETE' })
      if (res.ok) {
        await loadPool()
        await loadDashboard()
      }
    } catch (err) {
      alert('Failed to remove video: ' + err.message)
    }
  }

  const openVideoModal = async (video) => {
    setSelectedVideo(video)
    setShowModal(true)
    
    // Load alternatives
    try {
      const res = await fetch(`/api/title-tester/alternatives/${video.video_id}`)
      if (res.ok) {
        const data = await res.json()
        setAlternatives(data.alternatives || [])
      }
    } catch (err) {
      console.error('Failed to load alternatives:', err)
    }
  }

  const generateAlternatives = async () => {
    if (!selectedVideo) return
    
    setGeneratingAlts(true)
    try {
      const res = await fetch('/api/title-tester/generate-alternatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: selectedVideo.video_id,
          original_title: selectedVideo.original_title,
          count: 5
        })
      })
      
      if (!res.ok) throw new Error('Generation failed')
      
      const data = await res.json()
      
      // Save alternatives
      for (const alt of data.alternatives) {
        await fetch('/api/title-tester/alternatives', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            video_id: selectedVideo.video_id,
            title_text: alt.title_text,
            score_data: alt.score_breakdown
          })
        })
      }
      
      // Reload alternatives
      const reloadRes = await fetch(`/api/title-tester/alternatives/${selectedVideo.video_id}`)
      if (reloadRes.ok) {
        const reloadData = await reloadRes.json()
        setAlternatives(reloadData.alternatives || [])
      }
      
    } catch (err) {
      alert('Failed to generate alternatives: ' + err.message)
    } finally {
      setGeneratingAlts(false)
    }
  }

  const revertAll = async () => {
    if (!confirm('⚠️ PANIC BUTTON: Revert ALL videos to original titles?\n\nThis will log revert actions for all modified videos.')) return
    
    try {
      const res = await fetch('/api/title-tester/revert-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      if (!res.ok) throw new Error('Revert failed')
      
      const data = await res.json()
      alert(data.message)
      
      await loadPool()
      await loadDashboard()
      await loadChangeLog()
    } catch (err) {
      alert('Failed to revert: ' + err.message)
    }
  }

  const tabs = ['dashboard', 'video-selector', 'testing-pool', 'results', 'change-log']
  const tabLabels = {
    'dashboard': '📊 Dashboard',
    'video-selector': '🎯 Video Selector',
    'testing-pool': '🧪 Testing Pool',
    'results': '📈 Results',
    'change-log': '📝 Change Log'
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: '#e5e7eb' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff', margin: 0 }}>🧪 Title Tester</h1>
          <p style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>A/B test video titles • {stats?.videos_in_pool || 0} in pool • {stats?.active_tests || 0}/3 active</p>
        </div>
        <button onClick={revertAll} style={s.btnDanger}>
          🚨 Revert All
        </button>
      </div>

      {/* Safety Warning */}
      {stats && stats.active_tests >= 3 && (
        <div style={{ ...s.card, marginBottom: 16, borderColor: '#ff9500', background: '#ff950011' }}>
          <span style={{ color: '#ff9500', fontWeight: 600 }}>⚠️ Maximum 3 simultaneous tests active. Complete or remove tests before adding more.</span>
        </div>
      )}

      {/* OAuth Placeholder */}
      <div style={{ ...s.card, marginBottom: 16, borderColor: '#a855f7', background: '#a855f711' }}>
        <span style={{ color: '#a855f7', fontWeight: 600 }}>🔐 YouTube OAuth not connected</span>
        <span style={{ color: '#9ca3af', marginLeft: 8 }}>— Title changes are logged but not applied. Connect OAuth to enable live title updates.</span>
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button 
            key={tab} 
            onClick={() => setActiveTab(tab)} 
            style={s.btn(activeTab === tab)}
          >
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div>
          {/* Stats Cards */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div style={s.card}>
                <div style={{ fontSize: 32, fontWeight: 700, color: '#fff' }}>{stats.videos_in_pool || 0}</div>
                <div style={{ fontSize: 12, color: '#6b7280', textTransform: 'uppercase' }}>Videos in Pool</div>
              </div>
              <div style={s.card}>
                <div style={{ fontSize: 32, fontWeight: 700, color: '#a855f7' }}>{stats.active_tests || 0}/3</div>
                <div style={{ fontSize: 12, color: '#6b7280', textTransform: 'uppercase' }}>Active Tests</div>
              </div>
              <div style={s.card}>
                <div style={{ fontSize: 32, fontWeight: 700, color: '#30d158' }}>{stats.completed_tests || 0}</div>
                <div style={{ fontSize: 12, color: '#6b7280', textTransform: 'uppercase' }}>Completed</div>
              </div>
            </div>
          )}

          {/* Active Tests */}
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 12 }}>⚡ Active Tests</h2>
          {activeTests.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 32 }}>
              No active tests. Add videos to the testing pool and start a test.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {activeTests.map((test, i) => (
                <div key={i} style={s.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, color: '#fff' }}>{test.video_title}</div>
                    <div style={{ fontSize: 12, color: '#a855f7', fontWeight: 600 }}>
                      {test.time_remaining || 'In progress'}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: '#9ca3af' }}>
                    Testing {test.variant_count || 0} variants • Started {ago(test.started_at)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent Completed */}
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 12 }}>✅ Recent Completed</h2>
          <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 32 }}>
            No completed tests yet. Results will appear here when tests finish.
          </div>
        </div>
      )}

      {/* Video Selector Tab */}
      {activeTab === 'video-selector' && (
        <div>
          <div style={{ ...s.card, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginTop: 0, marginBottom: 12 }}>Fetch Channel Videos</h3>
            <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
              <input 
                type="text" 
                placeholder="Enter Channel ID (e.g., UC...)"
                value={channelId}
                onChange={e => setChannelId(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && fetchChannelVideos()}
                style={s.input}
              />
              <select 
                value={sortBy} 
                onChange={e => setSortBy(e.target.value)}
                style={{ ...s.input, width: 'auto', minWidth: 150 }}
              >
                <option value="oldest">Oldest First</option>
                <option value="lowest-views">Lowest Views</option>
                <option value="lowest-vpd">Lowest VPD</option>
              </select>
              <button 
                onClick={fetchChannelVideos} 
                disabled={loadingVideos}
                style={{ ...s.btnPrimary, opacity: loadingVideos ? 0.6 : 1, cursor: loadingVideos ? 'wait' : 'pointer' }}
              >
                {loadingVideos ? '⏳ Loading...' : '🔍 Fetch'}
              </button>
            </div>
            {videoError && (
              <div style={{ padding: 10, background: '#ff2d5522', border: '1px solid #ff2d55', borderRadius: 6, color: '#ff2d55', fontSize: 13 }}>
                ❌ {videoError}
              </div>
            )}
          </div>

          {channelInfo && (
            <div style={{ ...s.card, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#fff', marginBottom: 4 }}>{channelInfo.title}</div>
              <div style={{ fontSize: 13, color: '#9ca3af' }}>
                {fmt(channelInfo.subscriber_count)} subscribers • {channelInfo.total_videos} videos
              </div>
            </div>
          )}

          {channelVideos.length > 0 && (
            <>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>
                Found {channelVideos.length} eligible videos (excludes Shorts & videos under 48h old)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
                {channelVideos.map(video => (
                  <div 
                    key={video.video_id} 
                    style={{
                      ...s.videoCard,
                      ...(video.recommended ? { borderColor: '#30d158', borderWidth: 2 } : {})
                    }}
                    onClick={() => addVideoToPool(video)}
                  >
                    <img 
                      src={video.thumbnail_url} 
                      alt="" 
                      style={{ width: '100%', borderRadius: 6, marginBottom: 8 }}
                    />
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 8, lineHeight: 1.4 }}>
                      {video.title}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                      {video.recommended && <span style={s.badge('#30d158')}>⭐ Recommended</span>}
                      {video.suggestions.includes('underperforming') && <span style={s.badge('#ff9500')}>Low Performance</span>}
                      {video.suggestions.includes('stable-baseline') && <span style={s.badge('#5ac8fa')}>Stable</span>}
                    </div>
                    <div style={{ fontSize: 12, color: '#9ca3af' }}>
                      {fmt(video.views)} views • {Math.round(video.views_per_day)} vpd • {ago(video.publish_date)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Testing Pool Tab */}
      {activeTab === 'testing-pool' && (
        <div>
          {poolVideos.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 48 }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No videos in testing pool</div>
              <div style={{ fontSize: 14 }}>Go to Video Selector to add videos</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {poolVideos.map(video => (
                <div key={video.video_id} style={{ ...s.card, cursor: 'pointer' }} onClick={() => openVideoModal(video)}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <img 
                      src={video.thumbnail_url} 
                      alt="" 
                      style={{ width: 120, height: 68, objectFit: 'cover', borderRadius: 6 }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, color: '#fff', marginBottom: 4, fontSize: 14 }}>
                        {video.original_title}
                      </div>
                      <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>
                        {video.channel_title} • {fmt(video.views)} views • {ago(video.publish_date)}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        Status: <span style={{ color: video.status === 'active' ? '#30d158' : '#9ca3af' }}>{video.status || 'ready'}</span>
                      </div>
                    </div>
                    <div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeFromPool(video.video_id); }}
                        style={{ ...s.btn(false), padding: '6px 12px', fontSize: 12 }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results Tab */}
      {activeTab === 'results' && (
        <div>
          <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 48 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📈</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No test results yet</div>
            <div style={{ fontSize: 14 }}>Complete active tests to see comparison results</div>
          </div>
        </div>
      )}

      {/* Change Log Tab */}
      {activeTab === 'change-log' && (
        <div>
          {changeLog.length === 0 ? (
            <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 48 }}>
              No title changes logged yet
            </div>
          ) : (
            <div style={{ ...s.card, padding: 0, overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#0a0a12', borderBottom: '1px solid #1e1e2e' }}>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Date</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Video</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>From → To</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Type</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {changeLog.map((log, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #111119', background: i % 2 ? '#0a0a12' : 'transparent' }}>
                      <td style={{ padding: 12, fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                        {new Date(log.changed_at).toLocaleDateString()}
                      </td>
                      <td style={{ padding: 12, fontSize: 12, color: '#9ca3af', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.video_id}
                      </td>
                      <td style={{ padding: 12, fontSize: 13 }}>
                        <div style={{ marginBottom: 4, color: '#e5e7eb', opacity: 0.6 }}>{log.from_title}</div>
                        <div style={{ color: '#a855f7' }}>→ {log.to_title}</div>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span style={s.badge(log.change_type === 'revert' ? '#ff2d55' : '#5ac8fa')}>
                          {log.change_type}
                        </span>
                      </td>
                      <td style={{ padding: 12, fontSize: 12 }}>
                        {log.success ? (
                          <span style={{ color: '#30d158' }}>✓ Applied</span>
                        ) : (
                          <span style={{ color: '#6b7280' }}>○ Logged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal for Video Details */}
      {showModal && selectedVideo && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20
          }}
          onClick={() => setShowModal(false)}
        >
          <div 
            style={{
              background: '#1a1a2e',
              borderRadius: 12,
              maxWidth: 800,
              width: '100%',
              maxHeight: '90vh',
              overflow: 'auto',
              padding: 24
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#fff', margin: 0 }}>Title Alternatives</h2>
              <button onClick={() => setShowModal(false)} style={{ ...s.btn(false), padding: '6px 12px' }}>✕</button>
            </div>

            <div style={{ ...s.card, marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4, textTransform: 'uppercase' }}>Original Title</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{selectedVideo.original_title}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', margin: 0 }}>Alternatives ({alternatives.length})</h3>
              <button 
                onClick={generateAlternatives}
                disabled={generatingAlts}
                style={{ ...s.btnPrimary, padding: '8px 16px', fontSize: 13, opacity: generatingAlts ? 0.6 : 1 }}
              >
                {generatingAlts ? '⏳ Generating...' : '✨ Generate Alternatives'}
              </button>
            </div>

            {alternatives.length === 0 ? (
              <div style={{ ...s.card, textAlign: 'center', color: '#6b7280', padding: 32 }}>
                No alternatives yet. Click "Generate Alternatives" to create AI-powered title variants.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {alternatives.map((alt, i) => (
                  <div key={alt.id || i} style={s.card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <div style={{ fontSize: 14, color: '#fff', flex: 1 }}>{alt.title_text}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#a855f7', marginLeft: 12 }}>
                        Score: {alt.score_data ? Math.round(JSON.parse(alt.score_data).totalScore || 0) : alt.score || '—'}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      Added {ago(alt.created_at)} • Source: {alt.source || 'AI'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 20 }}>
              <button style={{ ...s.btnPrimary, width: '100%' }}>
                🚀 Start Test with Selected Alternatives
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
