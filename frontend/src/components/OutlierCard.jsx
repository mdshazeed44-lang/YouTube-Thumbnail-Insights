import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatViews, timeAgo } from '../utils/format'
import { saveToSwipeFile, isTitleSaved } from '../utils/swipeFile'
import { detectTitlePatterns, PATTERN_DEFINITIONS } from '../utils/patternDetector'

const upgradeThumb = (url) => {
  if (!url) return url
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}
import OutlierActions from './OutlierActions'
import AdaptModal from './AdaptModal'
import VideoActions from './VideoActions'

const OutlierCard = ({ outlier, channelName, avgViews, userNiche }) => {
  const navigate = useNavigate()
  const [score, setScore] = useState(null)
  const [loadingScore, setLoadingScore] = useState(false)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [showAdapt, setShowAdapt] = useState(false)
  const [pattern, setPattern] = useState(null)
  const [hovering, setHovering] = useState(false)

  const multiplier = outlier.multiplier
  const tier = multiplier >= 10 ? 'mega' : multiplier >= 5 ? 'viral' : multiplier >= 3 ? 'strong' : 'notable'
  const tierLabel = { mega: 'Mega', viral: 'Viral', strong: 'Strong', notable: 'Notable' }
  
  const tierColors = {
    mega: 'var(--mega-outlier)',
    viral: 'var(--viral)',
    strong: 'var(--strong)',
    notable: 'var(--notable)',
  }

  const tierBorderColors = {
    mega: 'var(--mega-outlier)',
    viral: 'var(--viral)',
    strong: 'var(--strong)',
    notable: 'var(--border-default)',
  }

  // Punch score badge
  const punchScore = outlier.punch_score
  const getPunchBadge = () => {
    if (!punchScore || punchScore < 2) return null
    
    if (punchScore >= 10) {
      return { emoji: '🥊', label: 'Knockout', color: 'var(--danger)' }
    } else if (punchScore >= 5) {
      return { emoji: '💪', label: 'Heavy', color: 'var(--warning)' }
    } else if (punchScore >= 2) {
      return { emoji: '👊', label: 'Above Avg', color: 'var(--success)' }
    }
    return null
  }
  
  const punchBadge = getPunchBadge()

  const videoUrl = `https://www.youtube.com/watch?v=${outlier.id || outlier.videoId}`

  const fetchScore = async () => {
    if (score || loadingScore) return
    setLoadingScore(true)
    try {
      const response = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: outlier.title }),
      })
      const data = await response.json()
      setScore(data)
    } catch (error) {
      console.error('Failed to score title:', error)
    } finally {
      setLoadingScore(false)
    }
  }

  useEffect(() => {
    const patterns = detectTitlePatterns(outlier.title)
    const firstPattern = patterns.length > 0 ? patterns[0] : null
    setPattern(firstPattern ? PATTERN_DEFINITIONS[firstPattern]?.name : '')
    if (isTitleSaved(outlier.title)) {
      setSaveStatus('already-saved')
    }
  }, [outlier.title])

  const handleSavePattern = () => {
    if (saveStatus === 'already-saved' || saveStatus === 'saved') return
    
    setSaveStatus('saving')
    const patterns = detectTitlePatterns(outlier.title)
    const firstKey = patterns[0]
    const patternDef = firstKey ? PATTERN_DEFINITIONS[firstKey] : null
    const result = saveToSwipeFile({
      title: outlier.title,
      channelName: channelName,
      multiplier: multiplier,
      patternType: patternDef?.name || '',
      patternIcon: patternDef?.icon || '',
    })
    
    if (result.alreadySaved) {
      setSaveStatus('already-saved')
    } else if (result.success) {
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } else {
      setSaveStatus('idle')
    }
  }

  return (
    <div 
      style={{
        background: hovering ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        borderRadius: 'var(--radius-card)',
        padding: 'var(--padding-card)',
        display: 'flex',
        gap: '12px',
        border: '1px solid var(--border-default)',
        borderLeft: `2px solid ${tierBorderColors[tier]}`,
        transition: 'all 150ms ease',
        position: 'relative',
        transform: hovering ? 'translateY(-1px)' : 'translateY(0)',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Thumbnail */}
      <a 
        href={videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none', flexShrink: 0 }}
      >
        <img
          src={upgradeThumb(outlier.thumbnail)}
          alt={outlier.title}
          style={{
            width: 120,
            height: 68,
            borderRadius: 'var(--radius-badge)',
            objectFit: 'cover',
          }}
        />
      </a>
      
      {/* Content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {/* Title */}
        <div 
          style={{
            color: 'var(--text-primary)',
            fontWeight: 700,
            fontSize: '16px',
            lineHeight: '1.4',
            cursor: 'pointer',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            paddingRight: '120px', // Space for badges
          }}
          onClick={() => navigate('/scorer', { state: { title: outlier.title } })}
        >
          {outlier.title}
        </div>
        
        {/* Channel info */}
        <div style={{ 
          color: 'var(--text-secondary)', 
          fontSize: '13px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <span>@{channelName}</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span>{timeAgo(outlier.publishedAt || outlier.published_at)}</span>
        </div>

        {/* Stats */}
        <div style={{ 
          color: 'var(--text-secondary)', 
          fontSize: '13px',
          fontFamily: 'var(--font-mono)',
        }}>
          {formatViews(outlier.viewCount)} views vs {formatViews(avgViews)} avg
        </div>

        {/* Actions (only on hover) */}
        {hovering && (
          <div style={{ 
            marginTop: '8px',
            opacity: hovering ? 1 : 0,
            transition: 'opacity 150ms ease',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}>
            <OutlierActions
              onUseInScorer={() => navigate('/scorer', { state: { title: outlier.title } })}
              onCopyTitle={() => navigator.clipboard.writeText(outlier.title)}
              onSavePattern={handleSavePattern}
              onAdapt={() => setShowAdapt(true)}
              saveStatus={saveStatus}
            />
            <VideoActions 
              video={{
                id: outlier.id || outlier.videoId,
                video_id: outlier.id || outlier.videoId,
                title: outlier.title,
              }}
              matchedFormula={pattern}
            />
          </div>
        )}
      </div>

      {/* Badges - Top Right */}
      <div style={{
        position: 'absolute',
        top: 'var(--padding-card)',
        right: 'var(--padding-card)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '6px',
      }}>
        {/* Multiplier badge */}
        <div style={{
          background: tierColors[tier],
          color: tier === 'notable' ? 'var(--text-primary)' : 'var(--text-primary)',
          padding: '6px 12px',
          borderRadius: 'var(--radius-pill)',
          fontWeight: 700,
          fontSize: '14px',
          fontFamily: 'var(--font-mono)',
          boxShadow: tier === 'mega' ? '0 0 16px rgba(245,158,11,0.4)' : 'none',
          transition: 'transform 150ms ease',
          transform: hovering ? 'scale(1.02)' : 'scale(1)',
        }}>
          {multiplier.toFixed(1)}× {tierLabel[tier]}
        </div>
        
        {/* Punch score badge */}
        {punchBadge && (
          <div style={{
            background: punchBadge.color,
            color: 'var(--text-primary)',
            padding: '4px 10px',
            borderRadius: 'var(--radius-pill)',
            fontWeight: 600,
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
          }}>
            {punchBadge.emoji} {punchScore.toFixed(1)}×
          </div>
        )}

        {/* Score badge */}
        {loadingScore ? (
          <div style={{ 
            color: 'var(--text-muted)', 
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
          }}>
            ...
          </div>
        ) : score ? (
          <div style={{
            background: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            padding: '4px 10px',
            borderRadius: 'var(--radius-badge)',
            fontSize: '12px',
            fontWeight: 600,
            fontFamily: 'var(--font-mono)',
            border: '1px solid var(--border-default)',
          }}>
            {score.score}/100
          </div>
        ) : null}
      </div>

      {showAdapt && (
        <AdaptModal
          title={outlier.title}
          channelName={channelName}
          multiplier={multiplier}
          niche={userNiche}
          onClose={() => setShowAdapt(false)}
        />
      )}
    </div>
  )
}

export default OutlierCard
