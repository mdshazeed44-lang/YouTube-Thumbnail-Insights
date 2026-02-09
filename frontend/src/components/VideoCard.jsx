import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatViews, timeAgo } from '../utils/format';

const VideoCard = ({ video, score }) => {
  const navigate = useNavigate();

  const handleTitleClick = () => {
    navigate('/scorer', { state: { title: video.title } });
  };

  const getScoreBadgeColor = (score) => {
    if (score === null || score === undefined) {
      return { bg: '#374151', color: '#9ca3af' };
    }
    if (score >= 80) return { bg: '#059669', color: '#ffffff' };
    if (score >= 60) return { bg: '#d97706', color: '#ffffff' };
    return { bg: '#dc2626', color: '#ffffff' };
  };

  const badgeColors = getScoreBadgeColor(score);

  return (
    <div style={{
      background: '#1a1a2e',
      borderRadius: 12,
      overflow: 'hidden',
      transition: 'all 0.3s ease',
      cursor: 'pointer',
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)';
      e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.4)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = 'none';
    }}
    >
      {/* Thumbnail */}
      <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%', background: '#0f0f1e' }}>
        <img 
          src={video.thumbnail} 
          alt={video.title}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        <div style={{
          position: 'absolute',
          top: 8,
          right: 8,
          padding: '4px 8px',
          borderRadius: 12,
          fontSize: '0.75rem',
          fontWeight: 600,
          backgroundColor: badgeColors.bg,
          color: badgeColors.color,
        }}>
          {score === null || score === undefined ? '...' : score}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 16 }}>
        <h3 
          onClick={handleTitleClick}
          onMouseEnter={(e) => e.currentTarget.style.color = '#3b82f6'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#ffffff'}
          style={{
            fontSize: '1rem',
            fontWeight: 600,
            color: '#ffffff',
            margin: '0 0 8px 0',
            cursor: 'pointer',
            transition: 'color 0.2s',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {video.title}
        </h3>

        <p style={{
          fontSize: '0.875rem',
          color: '#9ca3af',
          margin: '0 0 8px 0',
        }}>
          {video.channelTitle}
        </p>

        <div style={{
          display: 'flex',
          gap: 8,
          fontSize: '0.875rem',
          color: '#6b7280',
          marginBottom: 4,
        }}>
          <span>{formatViews(video.viewCount)} views</span>
          <span>•</span>
          <span>{formatViews(video.likeCount)} likes</span>
        </div>

        <p style={{
          fontSize: '0.75rem',
          color: '#6b7280',
          margin: 0,
        }}>
          {timeAgo(video.publishedAt)}
        </p>
      </div>
    </div>
  );
};

export default VideoCard;
