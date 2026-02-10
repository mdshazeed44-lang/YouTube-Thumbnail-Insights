import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatViews, timeAgo } from '../utils/format'
import { saveToSwipeFile, isTitleSaved } from '../utils/swipeFile'
import { detectTitlePatterns, PATTERN_DEFINITIONS } from '../utils/patternDetector'
import OutlierActions from './OutlierActions'
import AdaptModal from './AdaptModal'

const OutlierCard = ({ outlier, channelName, avgViews, userNiche }) => {
  const navigate = useNavigate()
  const [score, setScore] = useState(null)
  const [loadingScore, setLoadingScore] = useState(false)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [showAdapt, setShowAdapt] = useState(false)
  const [pattern, setPattern] = useState(null)

  const multiplier = outlier.multiplier
  const tier = multiplier >= 10 ? 'gold' : multiplier >= 5 ? 'purple' : 'blue'
  const tierLabel = { gold: 'Mega Outlier', purple: 'Viral', blue: 'Strong' }
  
  const tierColors = {
    gold: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
    purple: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
    blue: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
  }

  // Punch score badge
  const punchScore = outlier.punch_score
  const getPunchBadge = () => {
    if (!punchScore || punchScore < 2) return null
    
    if (punchScore >= 10) {
      return {
        emoji: '🥊',
        label: 'Knockout',
        color: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        shadow: '0 0 12px rgba(239, 68, 68, 0.5)',
      }
    } else if (punchScore >= 5) {
      return {
        emoji: '💪',
        label: 'Heavy Hitter',
        color: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
        shadow: '0 2px 8px rgba(249, 115, 22, 0.4)',
      }
    } else if (punchScore >= 2) {
      return {
        emoji: '👊',
        label: 'Above Weight',
        color: 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)',
        shadow: '0 2px 8px rgba(132, 204, 22, 0.4)',
      }
    }
    return null
  }
  
  const punchBadge = getPunchBadge()

  const videoUrl = `https://www.youtube.com/watch?v=${outlier.id || outlier.videoId}`

  // Score on-demand only — not auto-fired (saves API calls with 50+ outliers)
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
    <div style={{
      background: '#1a1a2e',
      borderRadius: '12px',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      border: '1px solid #2a2a3e',
    }}>
      <div style={{ display: 'flex', gap: '16px' }}>
        <img
          src={outlier.thumbnail}
          alt={outlier.title}
          style={{
            width: 168,
            height: 94,
            borderRadius: '8px',
            objectFit: 'cover',
            flexShrink: 0,
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
            <div 
              style={{
                color: '#e5e7eb',
                fontWeight: 700,
                fontSize: '16px',
                cursor: 'pointer',
                flex: 1,
              }}
              onClick={() => navigate('/scorer', { state: { title: outlier.title } })}
            >
              {outlier.title}
            </div>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open on YouTube"
              style={{
                color: '#6b7280',
                fontSize: '16px',
                textDecoration: 'none',
                flexShrink: 0,
                lineHeight: 1,
                padding: '2px',
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#a855f7'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#6b7280'}
            >
              🔗
            </a>
          </div>
          
          <div style={{ color: '#9ca3af', fontSize: '14px', marginBottom: '12px' }}>
            {channelName} • {timeAgo(outlier.publishedAt || outlier.published_at)}
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div style={{
              background: tierColors[tier],
              color: '#fff',
              padding: '6px 16px',
              borderRadius: '20px',
              fontWeight: 700,
              fontSize: '15px',
              boxShadow: tier === 'gold'
                ? '0 0 12px rgba(251, 191, 36, 0.5), 0 0 24px rgba(245, 158, 11, 0.3)'
                : '0 2px 8px rgba(0,0,0,0.3)',
              animation: tier === 'gold' ? 'goldGlow 2s ease-in-out infinite alternate' : 'none',
            }}>
              {multiplier.toFixed(1)}x · {tierLabel[tier]}
            </div>
            
            {punchBadge && (
              <div style={{
                background: punchBadge.color,
                color: '#fff',
                padding: '6px 16px',
                borderRadius: '20px',
                fontWeight: 700,
                fontSize: '15px',
                boxShadow: punchBadge.shadow,
              }}>
                {punchBadge.emoji} {punchScore.toFixed(1)}× {punchBadge.label}
              </div>
            )}
            {outlier.source === 'cache' && (
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600,
                border: '1px solid rgba(16, 185, 129, 0.3)',
              }}>
                ⚡ From cache
              </div>
            )}
            {outlier.source === 'live_scan' && (
              <div style={{
                background: 'rgba(59, 130, 246, 0.15)',
                color: '#3b82f6',
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600,
                border: '1px solid rgba(59, 130, 246, 0.3)',
              }}>
                🔄 Live scan
              </div>
            )}
            {outlier.isSeries && (
              <div style={{
                background: '#2a2a3e', color: '#9ca3af',
                padding: '4px 10px', borderRadius: '12px',
                fontSize: '12px', fontWeight: 600,
              }}>
                📺 Series
              </div>
            )}
            
            {loadingScore ? (
              <div style={{ color: '#9ca3af', fontSize: '14px' }}>Scoring...</div>
            ) : score ? (
              <div style={{
                background: '#2a2a3e',
                color: '#e5e7eb',
                padding: '6px 12px',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: 600,
              }}>
                Score: {score.score}/100 ({score.grade})
              </div>
            ) : (
              <button
                onClick={fetchScore}
                style={{
                  background: '#2a2a3e',
                  color: '#9ca3af',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                📊 Score
              </button>
            )}
          </div>

          <div style={{ color: '#9ca3af', fontSize: '14px', marginBottom: '12px' }}>
            {formatViews(outlier.viewCount)} views · Channel median: {formatViews(avgViews)}
          </div>

          <OutlierActions
            onUseInScorer={() => navigate('/scorer', { state: { title: outlier.title } })}
            onCopyTitle={() => navigator.clipboard.writeText(outlier.title)}
            onSavePattern={handleSavePattern}
            onAdapt={() => setShowAdapt(true)}
            saveStatus={saveStatus}
          />
        </div>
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
      <style>{`
        @keyframes goldGlow {
          from { box-shadow: 0 0 8px rgba(251,191,36,0.4), 0 0 16px rgba(245,158,11,0.2); }
          to { box-shadow: 0 0 16px rgba(251,191,36,0.6), 0 0 32px rgba(245,158,11,0.35); }
        }
      `}</style>
    </div>
  )
}

export default OutlierCard
