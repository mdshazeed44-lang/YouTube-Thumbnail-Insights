import React, { useState, useEffect } from 'react'
import { formatViews, timeAgo } from '../utils/format'

const NICHE_ALL = 'All'

const ViralRightNow = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedNiche, setSelectedNiche] = useState(NICHE_ALL)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true)
      else setLoading(true)
      const url = refresh ? '/api/outliers/trending?refresh=1' : '/api/outliers/trending'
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
      <div style={{
        background: 'var(--bg-card)', borderRadius: '16px', padding: '40px',
        textAlign: 'center', marginBottom: '32px', border: '1px solid var(--border-default)',
      }}>
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔥</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>Loading what's viral right now...</div>
      </div>
    )
  }

  if (error || !data?.outliers?.length) {
    return null // Silently hide if no data — discovery section shows below
  }

  // BUGFIX: Deduplicate by video_id, then by title (safety net)
  const deduplicatedOutliers = (() => {
    const videoIdMap = new Map();
    const titleMap = new Map();

    // First: deduplicate by video_id
    for (const outlier of data.outliers) {
      const existing = videoIdMap.get(outlier.id);
      if (!existing || outlier.viewCount > existing.viewCount) {
        videoIdMap.set(outlier.id, outlier);
      }
    }

    // Second: deduplicate by title (keep highest views)
    for (const outlier of videoIdMap.values()) {
      const existing = titleMap.get(outlier.title);
      if (!existing || outlier.viewCount > existing.viewCount) {
        titleMap.set(outlier.title, outlier);
      }
    }

    return Array.from(titleMap.values());
  })();

  const niches = [NICHE_ALL, ...new Set(deduplicatedOutliers.map(o => o.niche).filter(Boolean))]
  const filtered = selectedNiche === NICHE_ALL
    ? deduplicatedOutliers
    : deduplicatedOutliers.filter(o => o.niche === selectedNiche)

  const lastUpdated = data.lastUpdated ? timeAgo(data.lastUpdated) : null

  const tierStyle = (tier) => {
    // Use tier from backend (which now includes view thresholds)
    const tierMap = {
      'mega-viral': {
        bg: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        label: 'Mega Viral',
        shadow: '0 0 10px rgba(251,191,36,0.4)',
      },
      'viral': {
        bg: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
        label: 'Viral',
        shadow: '0 2px 8px rgba(168,85,247,0.3)',
      },
      'strong': {
        bg: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
        label: 'Strong Outlier',
        shadow: '0 2px 8px rgba(59,130,246,0.3)',
      },
      'notable': {
        bg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        label: 'Channel Outlier',
        shadow: '0 2px 8px rgba(16,185,129,0.3)',
      },
    };
    return tierMap[tier] || tierMap['notable'];
  }

  return (
    <div style={{ marginBottom: '32px' }}>
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        marginBottom: '16px', flexWrap: 'wrap', gap: '12px',
      }}>
        <div>
          <h2 style={{
            fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)',
            margin: 0, display: 'flex', alignItems: 'center', gap: '8px',
          }}>
            🔥 Viral Right Now
          </h2>
          <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            Outlier titles across {data.channelsScanned} channels
            {lastUpdated && <> · Updated {lastUpdated}</>}
          </div>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          style={{
            background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid #3a3a4e',
            padding: '8px 14px', borderRadius: '8px', fontSize: '13px',
            fontWeight: 600, cursor: refreshing ? 'not-allowed' : 'pointer',
            opacity: refreshing ? 0.5 : 1,
          }}
        >
          {refreshing ? '⏳ Refreshing...' : '🔄 Refresh'}
        </button>
      </div>

      {/* Niche pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {niches.map(niche => (
          <button
            key={niche}
            onClick={() => setSelectedNiche(niche)}
            style={{
              background: selectedNiche === niche
                ? 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)'
                : 'var(--bg-elevated)',
              color: selectedNiche === niche ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none', padding: '6px 14px', borderRadius: '16px',
              fontSize: '13px', fontWeight: 600, cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {niche}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '14px',
        maxHeight: '520px',
        overflowY: 'auto',
        paddingRight: '4px',
      }}>
        {filtered.slice(0, 24).map((outlier) => {
          const tier = tierStyle(outlier.tier)
          return (
            <a
              key={outlier.id}
              href={`https://www.youtube.com/watch?v=${outlier.id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '10px', overflow: 'hidden', textDecoration: 'none',
                transition: 'border-color 0.15s, transform 0.15s',
                display: 'flex', flexDirection: 'column',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent)'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--bg-elevated)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              {/* Thumbnail */}
              <div style={{ position: 'relative' }}>
                {outlier.thumbnail ? (
                  <img
                    src={outlier.thumbnail}
                    alt=""
                    style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }}
                    loading="lazy"
                  />
                ) : (
                  <div style={{
                    width: '100%', aspectRatio: '16/9', background: 'var(--bg-elevated)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--text-muted)', fontSize: '24px',
                  }}>▶</div>
                )}
                {/* Multiplier badge overlay */}
                <div style={{
                  position: 'absolute', top: '8px', right: '8px',
                  background: tier.bg, color: 'var(--text-primary)',
                  padding: '3px 10px', borderRadius: '12px',
                  fontSize: '12px', fontWeight: 700,
                  boxShadow: tier.shadow,
                }}>
                  {outlier.multiplier.toFixed(1)}x · {tier.label}
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: '12px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{
                  color: 'var(--text-primary)', fontSize: '14px', fontWeight: 600,
                  lineHeight: '1.35', marginBottom: '8px',
                  display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden',
                }}>
                  {outlier.title}
                </div>

                <div style={{ marginTop: 'auto' }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', gap: '8px',
                  }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500 }}>
                      {outlier.channelName}
                    </span>
                    <span style={{
                      background: 'var(--bg-elevated)', color: 'var(--text-secondary)',
                      padding: '2px 8px', borderRadius: '8px',
                      fontSize: '11px', fontWeight: 600, flexShrink: 0,
                    }}>
                      {outlier.niche}
                    </span>
                  </div>
                  <div style={{
                    color: 'var(--text-muted)', fontSize: '12px', marginTop: '6px',
                    display: 'flex', justifyContent: 'space-between',
                  }}>
                    <span>{formatViews(outlier.viewCount)} views</span>
                    <span>{timeAgo(outlier.publishedAt)}</span>
                  </div>
                </div>
              </div>
            </a>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div style={{
          background: 'var(--bg-card)', borderRadius: '10px', padding: '32px',
          textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px',
        }}>
          No outliers found in {selectedNiche} right now
        </div>
      )}
    </div>
  )
}

export default ViralRightNow
