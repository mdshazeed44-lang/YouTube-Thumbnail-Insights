import React, { useState, useEffect } from 'react'
import { formatViews, timeAgo } from '../utils/format'
import { useNavigate } from 'react-router-dom'
import { getNicheStyle, getMultiplierTier, getMultiplierBadgeBg, getMultiplierColor } from '../utils/designHelpers'
// Global filters removed — using local inline filters instead

// Upgrade low-res YouTube thumbnails to hqdefault (480x360)
const upgradeThumb = (url, videoId) => {
  if (!url && videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  if (!url) return null
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}

// --- Feature 1: Title Pattern Detection ---
function detectTitleSignals(title) {
  const signals = []
  if (/\(.*?\)/.test(title)) signals.push({ label: 'Parenthetical', color: '#f59e0b' })
  if (/\d/.test(title)) signals.push({ label: 'Number', color: '#3b82f6' })
  if (/\?/.test(title)) signals.push({ label: 'Question', color: '#8b5cf6' })
  if (/\b(how to|how i)\b/i.test(title)) signals.push({ label: 'How-To', color: '#10b981' })
  if (/\b(why|what|when|where)\b/i.test(title) && /\?/.test(title)) signals.push({ label: 'W-Question', color: '#6366f1' })
  if (/\b(stop|don't|never|worst|mistake)\b/i.test(title)) signals.push({ label: 'Negative', color: '#ef4444' })
  if (/\b(best|top|ultimate|perfect|amazing)\b/i.test(title)) signals.push({ label: 'Superlative', color: '#22c55e' })
  if (/\b(you|your)\b/i.test(title)) signals.push({ label: 'Direct Address', color: '#ec4899' })
  if (/\b(secret|truth|revealed|exposed|nobody)\b/i.test(title)) signals.push({ label: 'Reveal', color: '#f97316' })
  if (/\.\.\.|…/.test(title)) signals.push({ label: 'Ellipsis', color: '#a855f7' })
  if (/\b(vs|versus|compared)\b/i.test(title)) signals.push({ label: 'Versus', color: '#14b8a6' })
  if (title.length <= 45) signals.push({ label: 'Short', color: '#6b7280' })
  else if (title.length >= 70) signals.push({ label: 'Long', color: '#6b7280' })
  return signals
}

function parseDetectedPatterns(video) {
  if (!video.detected_patterns) return []
  try {
    const parsed = typeof video.detected_patterns === 'string'
      ? JSON.parse(video.detected_patterns)
      : video.detected_patterns
    if (Array.isArray(parsed)) return parsed
  } catch {}
  return []
}

const PATTERN_COLORS = {
  'How-To': '#10b981', 'Listicle': '#3b82f6', 'Numbers': '#3b82f6',
  'Brackets': '#f59e0b', 'CAPS': '#ef4444', 'Story': '#a855f7',
  'Reveal': '#f97316', 'Question': '#8b5cf6', 'Challenge': '#ec4899', 'Emoji': '#facc15',
}

function getAllSignals(video) {
  const dbPatterns = parseDetectedPatterns(video)
  const dbSignals = dbPatterns.map(p => ({
    label: p,
    color: PATTERN_COLORS[p] || '#6b7280',
  }))
  const clientSignals = detectTitleSignals(video.title || '')
  // Merge, dedup by label
  const seen = new Set(dbSignals.map(s => s.label))
  const merged = [...dbSignals]
  for (const s of clientSignals) {
    if (!seen.has(s.label)) { merged.push(s); seen.add(s.label) }
  }
  return merged
}

// --- Feature 2: Insight Generator ---
function generateInsight(title, signals) {
  const parts = []
  const signalNames = signals.map(s => s.label)
  if (signalNames.includes('Number') || signalNames.includes('Numbers')) parts.push('Number-led hook grabs attention')
  if (signalNames.includes('Parenthetical') || signalNames.includes('Brackets')) parts.push('parenthetical aside (+38% CTR)')
  if (signalNames.includes('Negative')) parts.push('negative framing outperforms positive')
  if (signalNames.includes('Direct Address')) parts.push('"you/your" creates personal stakes (+37%)')
  if (signalNames.includes('Ellipsis')) parts.push('ellipsis creates curiosity gap (+9.7% CTR)')
  if (signalNames.includes('Question')) parts.push('question format — but note: questions avg -31% vs statements')
  if (signalNames.includes('Reveal')) parts.push('reveal/secret language triggers FOMO')
  if (signalNames.includes('How-To')) parts.push('how-to format promises clear value')
  if (signalNames.includes('Superlative')) parts.push('superlative claims raise stakes')
  if (signalNames.includes('Short')) parts.push('short title = easy to scan on mobile')
  if (signalNames.includes('CAPS')) parts.push('ALL CAPS words add visual punch')
  if (signalNames.includes('Emoji')) parts.push('emoji adds visual interest in feed')
  if (signalNames.includes('Story')) parts.push('story framing creates narrative pull')
  if (signalNames.includes('Challenge')) parts.push('challenge format drives engagement')
  if (signalNames.includes('Versus') || signalNames.includes('vs')) parts.push('versus framing creates tension')
  if (parts.length === 0) parts.push('Clean, direct title without obvious formula tricks')
  return parts.join(' · ')
}

function titleLengthAnalysis(title) {
  const len = title.length
  let range = 'within'
  if (len < 40) range = 'below'
  else if (len > 70) range = 'above'
  return `${len} chars — ${range} optimal range (40–70 chars)`
}

function getFirstWords(title, count = 3) {
  return title.split(/\s+/).slice(0, count).join(' ')
}

// --- Pill Tag Component ---
const PatternPill = ({ label, color, size = 'small' }) => {
  const isLarge = size === 'large'
  return (
    <span style={{
      fontSize: isLarge ? 12 : 10,
      padding: isLarge ? '3px 10px' : '2px 6px',
      borderRadius: 3,
      background: color + '22',
      color: color,
      fontWeight: 600,
      whiteSpace: 'nowrap',
      lineHeight: 1,
    }}>
      {label}
    </span>
  )
}

// --- Detail View ---
const VideoDetail = ({ video, onBack, navigate }) => {
  const [copied, setCopied] = useState(false)
  const signals = getAllSignals(video)
  const publishedAgo = video.publishedAt ? timeAgo(video.publishedAt) : null

  const copyTitle = () => {
    navigator.clipboard.writeText(video.title)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Back button */}
      <button
        onClick={onBack}
        style={{
          background: 'transparent', border: 'none', color: '#8A8A94',
          fontSize: 14, fontWeight: 600, cursor: 'pointer', padding: '4px 0',
          marginBottom: 20, display: 'flex', alignItems: 'center', gap: 6,
        }}
        onMouseEnter={e => e.target.style.color = '#fff'}
        onMouseLeave={e => e.target.style.color = '#8A8A94'}
      >
        ← Back to Trending
      </button>

      {/* Hero */}
      <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 24, position: 'relative' }}>
        <div style={{ position: 'relative', paddingBottom: '56.25%', background: '#1B1B1F' }}>
          <img
            src={upgradeThumb(video.thumbnail, video.id)}
            alt={video.title}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{
            position: 'absolute', top: 16, right: 16,
            background: getMultiplierBadgeBg(video.multiplier),
            color: '#fff', padding: '4px 12px', borderRadius: 4,
            fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px',
          }}>
            {getMultiplierTier(video.multiplier)}
          </div>
        </div>
      </div>

      <h1 style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.3, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
        {video.title}
      </h1>

      {video.multiplier && (
        <span style={{
          display: 'inline-block', fontSize: 20, fontWeight: 800,
          color: getMultiplierColor(video.multiplier), marginBottom: 20,
        }}>
          {video.multiplier.toFixed(1)}× their average
        </span>
      )}

      {/* Stats Bar */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 16, padding: '16px 0',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        marginBottom: 28, fontSize: 14, color: 'var(--text-secondary)',
      }}>
        <span>👁 {formatViews(video.viewCount)} views</span>
        {publishedAgo && <span>📅 {publishedAgo}</span>}
        {video.channelName && <span>📺 {video.channelName}</span>}
        {video.medianViews > 0 && <span>📊 Avg: {formatViews(video.medianViews)}</span>}
        {video.subscriberCount > 0 && <span>👥 {formatViews(video.subscriberCount)} subs</span>}
        {video.niche && <span style={getNicheStyle(video.niche)}>{video.niche}</span>}
      </div>

      {/* Why This Works */}
      <div style={{
        background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 12, padding: 28, marginBottom: 24,
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 16px 0', color: '#B58AF6' }}>
          🧠 Why This Works
        </h2>

        {/* Pattern tags */}
        {signals.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {signals.map((s, i) => <PatternPill key={i} label={s.label} color={s.color} size="large" />)}
          </div>
        )}

        {/* Insight */}
        <p style={{
          fontSize: 15, lineHeight: 1.6, color: 'var(--text-secondary)',
          margin: '0 0 16px 0', fontStyle: 'italic',
        }}>
          {generateInsight(video.title, signals)}
        </p>

        {/* Title length */}
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
          📏 <strong>{titleLengthAnalysis(video.title)}</strong>
        </div>

        {/* First 3 words */}
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          🔤 Opens with: <strong>"{getFirstWords(video.title)}"</strong>
        </div>
      </div>

      {/* Channel Context */}
      {video.medianViews > 0 && video.multiplier && (
        <div style={{
          background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 12, padding: 24, marginBottom: 24,
        }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text-primary)' }}>
            📺 Channel Context
          </h3>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            This video got <strong style={{ color: getMultiplierColor(video.multiplier) }}>{video.multiplier.toFixed(1)}×</strong> their average.
            Their typical video gets <strong>{formatViews(video.medianViews)}</strong> views.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button
          onClick={() => navigate('/generator', { state: { title: video.title } })}
          style={{
            background: '#B58AF6', color: '#fff', border: 'none', borderRadius: 8,
            padding: '10px 20px', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.target.style.background = '#c9a5f8'}
          onMouseLeave={e => e.target.style.background = '#B58AF6'}
        >
          ✨ Generate titles like this →
        </button>
        <a
          href={`https://youtube.com/watch?v=${video.id}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            background: 'transparent', color: 'var(--text-secondary)',
            border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8,
            padding: '10px 20px', fontSize: 14, fontWeight: 600, textDecoration: 'none',
            transition: 'all 0.2s', display: 'inline-block',
          }}
          onMouseEnter={e => { e.target.style.borderColor = 'rgba(255,255,255,0.3)'; e.target.style.color = '#fff' }}
          onMouseLeave={e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; e.target.style.color = 'var(--text-secondary)' }}
        >
          ▶ Watch on YouTube
        </a>
        <button
          onClick={copyTitle}
          style={{
            background: 'transparent', color: copied ? '#22c55e' : 'var(--text-secondary)',
            border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8,
            padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {copied ? '✓ Copied!' : '📋 Copy title'}
        </button>
      </div>
    </div>
  )
}

const MULTIPLIER_PILLS = [
  { key: 'notable', label: '3-5×', min: 3, max: 5, color: '#22c55e' },
  { key: 'strong', label: '5-10×', min: 5, max: 10, color: '#3b82f6' },
  { key: 'viral', label: '10-20×', min: 10, max: 20, color: '#a855f7' },
  { key: 'mega', label: '20×+', min: 20, max: Infinity, color: '#eab308' },
]

const TIME_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: '1d', label: '24h', days: 1 },
  { key: '7d', label: '7d', days: 7 },
  { key: '30d', label: '30d', days: 30 },
  { key: '90d', label: '90d', days: 90 },
  { key: '1y', label: '1y', days: 365 },
]

const SORT_OPTIONS = [
  { key: 'multiplier', label: 'Multiplier ↓' },
  { key: 'views', label: 'Views ↓' },
  { key: 'newest', label: 'Newest' },
]

const toggleBtnStyle = (active, activeColor) => ({
  padding: '4px 10px', fontSize: 11, fontWeight: 600,
  border: '1px solid ' + (active ? (activeColor || '#B58AF6') : '#2A2A30'),
  borderRadius: 5, background: active ? (activeColor || '#B58AF6') : 'transparent',
  color: active ? '#fff' : '#8A8A94', cursor: 'pointer',
  transition: 'all 0.15s', whiteSpace: 'nowrap',
})

const groupLabelStyle = { fontSize: 10, color: '#5A5A64', fontWeight: 600, marginRight: 2 }

const Trending = () => {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedVideo, setSelectedVideo] = useState(null)
  // Local inline filters
  const [timeRange, setTimeRange] = useState('all')
  const [multiplierRange, setMultiplierRange] = useState([])
  const [nicheFilter, setNicheFilter] = useState('all')
  const [sortBy, setSortBy] = useState('multiplier')
  const [searchQuery, setSearchQuery] = useState('')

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
        <div style={{ marginBottom: 16 }}>
          <h1 style={{ margin: 0, marginBottom: 8 }}>Trending Now</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            Videos going viral right now across YouTube
          </p>
        </div>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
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
          <h1 style={{ margin: 0, marginBottom: 8 }}>Trending Now</h1>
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

  // Compute unique niches for dropdown
  const uniqueNiches = [...new Set(deduplicatedOutliers.map(o => o.niche).filter(Boolean))].sort()

  // Apply LOCAL filters
  const filtered = (() => {
    let result = [...deduplicatedOutliers]

    // Time range
    if (timeRange !== 'all') {
      const opt = TIME_OPTIONS.find(t => t.key === timeRange)
      if (opt && opt.days) {
        const cutoff = Date.now() - opt.days * 86400000
        result = result.filter(o => o.publishedAt && new Date(o.publishedAt).getTime() >= cutoff)
      }
    }

    // Multiplier
    if (multiplierRange.length > 0) {
      result = result.filter(o => {
        const m = o.multiplier || 0
        return multiplierRange.some(key => {
          const pill = MULTIPLIER_PILLS.find(p => p.key === key)
          return pill && m >= pill.min && m < pill.max
        })
      })
    }

    // Niche
    if (nicheFilter !== 'all') {
      result = result.filter(o => o.niche === nicheFilter)
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(o =>
        (o.title || '').toLowerCase().includes(q) ||
        (o.channelName || '').toLowerCase().includes(q)
      )
    }

    // Sort
    if (sortBy === 'multiplier') result.sort((a, b) => (b.multiplier || 0) - (a.multiplier || 0))
    else if (sortBy === 'views') result.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
    else if (sortBy === 'newest') result.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))

    return result
  })()

  const lastUpdated = data.lastUpdated ? timeAgo(data.lastUpdated) : null

  // --- Feature 2: Detail View ---
  if (selectedVideo) {
    return (
      <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: 'var(--text-primary)' }}>
        <VideoDetail
          video={selectedVideo}
          onBack={() => setSelectedVideo(null)}
          navigate={navigate}
        />
      </div>
    )
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", color: 'var(--text-primary)' }}>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', margin: 0, marginBottom: 8 }}>
          Trending Now
        </h1>
        <p style={{ fontSize: 15, color: 'var(--text-muted)', margin: 0 }}>
          Videos going viral right now across YouTube
        </p>
      </div>

      {/* Stats & Refresh */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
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
          onMouseEnter={(e) => { if (!refreshing) e.target.style.background = '#B58AF6' }}
          onMouseLeave={(e) => { if (!refreshing) e.target.style.background = 'var(--accent)' }}
        >
          {refreshing ? '🔄 Refreshing...' : '🔄 Refresh'}
        </button>
      </div>

      {/* Inline Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16, padding: '10px 14px', background: '#1B1B1F', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8 }}>
        <span style={groupLabelStyle}>TIME</span>
        {TIME_OPTIONS.map(t => (
          <button key={t.key} onClick={() => setTimeRange(t.key)} style={toggleBtnStyle(timeRange === t.key)}>{t.label}</button>
        ))}

        <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
        <span style={groupLabelStyle}>MULTIPLIER</span>
        {MULTIPLIER_PILLS.map(p => (
          <button key={p.key} onClick={() => setMultiplierRange(prev => prev.includes(p.key) ? prev.filter(k => k !== p.key) : [...prev, p.key])}
            style={toggleBtnStyle(multiplierRange.includes(p.key), p.color)}>{p.label}</button>
        ))}

        <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
        <span style={groupLabelStyle}>NICHE</span>
        <select value={nicheFilter} onChange={e => setNicheFilter(e.target.value)}
          style={{ padding: '4px 8px', fontSize: 11, fontWeight: 600, background: '#111114', color: '#8A8A94', border: '1px solid #2A2A30', borderRadius: 5, cursor: 'pointer' }}>
          <option value="all">All</option>
          {uniqueNiches.map(n => <option key={n} value={n}>{n}</option>)}
        </select>

        <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
        <span style={groupLabelStyle}>SORT</span>
        {SORT_OPTIONS.map(s => (
          <button key={s.key} onClick={() => setSortBy(s.key)} style={toggleBtnStyle(sortBy === s.key)}>{s.label}</button>
        ))}

        <span style={{ width: 1, height: 18, background: '#2A2A30', margin: '0 4px' }} />
        <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search titles..."
          style={{ padding: '4px 10px', fontSize: 11, fontWeight: 600, background: '#111114', color: '#ccc', border: '1px solid #2A2A30', borderRadius: 5, width: 140, outline: 'none' }} />
      </div>

      {/* Video Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
        gap: 20,
      }}>
        {filtered.map((outlier, idx) => {
          const publishedAgo = outlier.publishedAt ? timeAgo(outlier.publishedAt) : null
          const signals = getAllSignals(outlier)
          
          return (
            <div
              key={outlier.id || idx}
              style={{
                background: '#1B1B1F',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 'var(--radius-card)',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'all 0.25s',
                position: 'relative',
              }}
              onClick={() => setSelectedVideo(outlier)}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3), 0 0 0 1px rgba(181,138,246,0.15)'
                const genBtn = e.currentTarget.querySelector('.generate-button')
                if (genBtn) genBtn.style.opacity = '1'
                const scoreBtn = e.currentTarget.querySelector('.score-button')
                if (scoreBtn) scoreBtn.style.opacity = '1'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
                const genBtn = e.currentTarget.querySelector('.generate-button')
                if (genBtn) genBtn.style.opacity = '0'
                const scoreBtn = e.currentTarget.querySelector('.score-button')
                if (scoreBtn) scoreBtn.style.opacity = '0'
              }}
            >
              {/* Thumbnail */}
              <div style={{ position: 'relative', paddingBottom: '56.25%', background: '#1B1B1F' }}>
                <img
                  src={upgradeThumb(outlier.thumbnail, outlier.id)}
                  alt={outlier.title}
                  style={{
                    position: 'absolute', top: 0, left: 0,
                    width: '100%', height: '100%', objectFit: 'cover',
                  }}
                />
                <div style={{
                  position: 'absolute', top: 12, right: 12,
                  background: getMultiplierBadgeBg(outlier.multiplier),
                  color: 'var(--text-primary)',
                  padding: '2px 8px', borderRadius: 2,
                  fontSize: 10, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.5px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                }}>
                  {getMultiplierTier(outlier.multiplier)}
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: '8px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                  <h3 style={{
                    fontSize: 16, fontWeight: 700, color: 'var(--text-primary)',
                    margin: 0, lineHeight: 1.4,
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden', flex: 1,
                  }}>
                    {outlier.title}
                  </h3>
                  {outlier.heat && (
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#f59e0b', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      × {outlier.heat.toFixed(1)}
                    </span>
                  )}
                </div>

                {/* Feature 1: Pattern Tags */}
                {signals.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                    {signals.slice(0, 4).map((s, i) => (
                      <PatternPill key={i} label={s.label} color={s.color} />
                    ))}
                  </div>
                )}

                {outlier.badges && outlier.badges.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                    {outlier.badges.map(badge => (
                      <span key={badge} style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 2,
                        fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px',
                        background: badge === 'OUTLIER' ? '#f59e0b' : '#8b5cf6',
                        color: badge === 'OUTLIER' ? '#000' : '#fff',
                      }}>
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
                  {outlier.channelName}
                </p>

                <div style={{
                  display: 'flex', gap: 8, fontSize: 12,
                  color: 'var(--text-secondary)', flexWrap: 'wrap', alignItems: 'center',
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
                    <span style={getNicheStyle(outlier.niche)}>{outlier.niche}</span>
                  )}
                </div>

                {/* Feature 3: Generate Button + Score Button */}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button
                    className="generate-button"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate('/generator', { state: { title: outlier.title } })
                    }}
                    style={{
                      flex: 1,
                      background: 'transparent', color: '#B58AF6',
                      border: '1px solid rgba(181,138,246,0.25)',
                      borderRadius: 'var(--radius-card)',
                      padding: '4px 12px', fontSize: 12, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.2s', opacity: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'rgba(181,138,246,0.1)'
                      e.target.style.borderColor = 'rgba(181,138,246,0.5)'
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'transparent'
                      e.target.style.borderColor = 'rgba(181,138,246,0.25)'
                    }}
                  >
                    ✨ Generate
                  </button>
                  <button
                    className="score-button"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate('/scorer', { state: { title: outlier.title } })
                    }}
                    style={{
                      flex: 1,
                      background: 'transparent', color: '#8A8A94',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 'var(--radius-card)',
                      padding: '4px 12px', fontSize: 12, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.2s', opacity: 0,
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
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Trending
