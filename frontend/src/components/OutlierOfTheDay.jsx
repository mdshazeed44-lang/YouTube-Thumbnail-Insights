import React from 'react'
import { useNavigate } from 'react-router-dom'
import { formatViews, timeAgo } from '../utils/format'

const OutlierOfTheDay = ({ outlier, channelName, avgViews }) => {
  const navigate = useNavigate()
  const multiplier = outlier.multiplier

  const handleClick = () => {
    navigate('/scorer', { state: { title: outlier.title } })
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a2e 0%, #2a1a3e 100%)',
      borderRadius: 16,
      padding: 24,
      marginBottom: 32,
      border: '2px solid transparent',
      backgroundImage: 'linear-gradient(135deg, #1a1a2e 0%, #2a1a3e 100%), linear-gradient(135deg, #fbbf24, #f59e0b)',
      backgroundOrigin: 'border-box',
      backgroundClip: 'padding-box, border-box',
      boxShadow: '0 8px 24px rgba(251, 191, 36, 0.2)',
    }}>
      <div style={{
        fontSize: 24,
        fontWeight: 800,
        marginBottom: 8,
        background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
      }}>
        🏆 Outlier of the Day
      </div>
      
      <div style={{
        display: 'flex',
        gap: 20,
        marginTop: 16,
      }}>
        <img
          src={outlier.thumbnail}
          alt={outlier.title}
          style={{
            width: 240,
            height: 135,
            borderRadius: 'var(--radius-card)',
            objectFit: 'cover',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          }}
        />
        
        <div style={{ flex: 1 }}>
          <div style={{
            color: 'var(--text-primary)',
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
            cursor: 'pointer',
            lineHeight: 1.3,
          }}
          onClick={handleClick}
          >
            {outlier.title}
          </div>
          
          <div style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 16 }}>
            {channelName} • {timeAgo(outlier.publishedAt)}
          </div>

          <div style={{
            background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
            color: 'var(--bg-card)',
            padding: '10px 24px',
            borderRadius: '24px',
            fontWeight: 800,
            fontSize: 20,
            display: 'inline-block',
            marginBottom: 16,
            boxShadow: '0 4px 12px rgba(251, 191, 36, 0.4)',
          }}>
            {multiplier.toFixed(1)}x average views
          </div>

          <div style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
            {formatViews(outlier.viewCount)} views vs {formatViews(avgViews)} avg
          </div>
        </div>
      </div>
    </div>
  )
}

export default OutlierOfTheDay
