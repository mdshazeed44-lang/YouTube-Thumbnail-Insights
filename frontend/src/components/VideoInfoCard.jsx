import React from 'react'

const VideoInfoCard = ({ videoData }) => {
  if (!videoData) return null

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {videoData.thumbnail && (
          <img 
            src={videoData.thumbnail} 
            alt="Video thumbnail"
            style={{ 
              width: 200, 
              height: 112, 
              objectFit: 'cover',
              borderRadius: 'var(--radius-card)' 
            }}
          />
        )}
        <div style={{ flex: 1, minWidth: 250 }}>
          <h3 style={{ 
            fontSize: '1.3rem', 
            marginBottom: 8,
            color: 'var(--text-primary)' 
          }}>
            {videoData.title}
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>
            by <strong>{videoData.channelTitle}</strong>
          </p>
          <div style={{ 
            display: 'flex', 
            gap: 12, 
            fontSize: '0.9rem',
            color: 'var(--text-muted)' 
          }}>
            <span>👁️ {videoData.viewCount?.toLocaleString()} views</span>
            <span>👍 {videoData.likeCount?.toLocaleString()} likes</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default VideoInfoCard
