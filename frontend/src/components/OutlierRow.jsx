import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatViews, timeAgo } from '../utils/format'
import VideoActions from './VideoActions'
import OutlierActions from './OutlierActions'
import AdaptModal from './AdaptModal'
import { detectTitlePatterns, PATTERN_DEFINITIONS } from '../utils/patternDetector'
import { saveToSwipeFile, isTitleSaved } from '../utils/swipeFile'

const upgradeThumb = (url) => {
  if (!url) return url
  return url.replace(/\/(default|mqdefault|sddefault)\.(jpg|webp)/, '/hqdefault.$2')
}

const OutlierRow = ({ outlier, channelName, avgViews }) => {
  const navigate = useNavigate()
  const [hovering, setHovering] = useState(false)
  const [showAdapt, setShowAdapt] = useState(false)
  const [saveStatus, setSaveStatus] = useState(() => isTitleSaved(outlier.title) ? 'already-saved' : 'idle')
  const [pattern, setPattern] = useState(null)

  const multiplier = outlier.multiplier
  const tier = multiplier >= 10 ? 'mega' : multiplier >= 5 ? 'viral' : multiplier >= 3 ? 'strong' : 'notable'
  const tierLabel = { mega: 'Mega', viral: 'Viral', strong: 'Strong', notable: 'Notable' }
  
  const tierColors = {
    mega: 'var(--mega-outlier)',
    viral: 'var(--viral)',
    strong: 'var(--strong)',
    notable: 'var(--notable)',
  }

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

  React.useEffect(() => {
    const patterns = detectTitlePatterns(outlier.title)
    const firstPattern = patterns.length > 0 ? patterns[0] : null
    setPattern(firstPattern ? PATTERN_DEFINITIONS[firstPattern]?.name : '')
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
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-card)',
        padding: '16px 20px',
        display: 'grid',
        gridTemplateColumns: '100px 1fr auto',
        gap: '16px',
        alignItems: 'center',
        transition: 'all 200ms ease',
        cursor: 'pointer',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Thumbnail */}
      <a 
        href={videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none' }}
      >
        <img
          src={upgradeThumb(outlier.thumbnail)}
          alt={outlier.title}
          style={{
            width: '100%',
            height: 56,
            borderRadius: 'var(--radius-badge)',
            objectFit: 'cover',
          }}
        />
      </a>

      {/* Content */}
      <div style={{ minWidth: 0 }}>
        {/* Title */}
        <div
          style={{
            color: 'var(--text-primary)',
            fontWeight: 600,
            fontSize: '14px',
            marginBottom: '4px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
          }}
          onClick={() => navigate('/scorer', { state: { title: outlier.title } })}
          title={outlier.title}
        >
          {outlier.title}
        </div>
        
        {/* Meta info */}
        <div style={{
          color: 'var(--text-secondary)',
          fontSize: '12px',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}>
          <span>@{channelName}</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span>{formatViews(outlier.viewCount)} views</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span>{timeAgo(outlier.publishedAt || outlier.published_at)}</span>
        </div>

        {/* Actions (on hover) */}
        {hovering && (
          <div style={{
            marginTop: '8px',
            display: 'flex',
            gap: '8px',
            opacity: hovering ? 1 : 0,
            transition: 'opacity 150ms ease',
          }}>
            <OutlierActions
              onUseInScorer={() => navigate('/scorer', { state: { title: outlier.title } })}
              onCopyTitle={() => navigator.clipboard.writeText(outlier.title)}
              onSavePattern={handleSavePattern}
              onAdapt={() => setShowAdapt(true)}
              saveStatus={saveStatus}
            />
          </div>
        )}
      </div>

      {/* Badges */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        alignItems: 'flex-end',
      }}>
        {/* Multiplier badge */}
        <div style={{
          background: tierColors[tier],
          color: 'var(--text-primary)',
          padding: '4px 10px',
          borderRadius: 'var(--radius-pill)',
          fontWeight: 700,
          fontSize: '13px',
          fontFamily: 'var(--font-mono)',
          whiteSpace: 'nowrap',
        }}>
          {multiplier.toFixed(1)}× {tierLabel[tier]}
        </div>
        
        {/* Punch score badge */}
        {punchBadge && (
          <div style={{
            background: punchBadge.color,
            color: 'var(--text-primary)',
            padding: '3px 8px',
            borderRadius: 'var(--radius-pill)',
            fontWeight: 600,
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            whiteSpace: 'nowrap',
          }}>
            {punchBadge.emoji} {punchScore.toFixed(1)}×
          </div>
        )}
      </div>

      {showAdapt && (
        <AdaptModal
          title={outlier.title}
          channelName={channelName}
          multiplier={multiplier}
          onClose={() => setShowAdapt(false)}
        />
      )}
    </div>
  )
}

export default OutlierRow
