import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatViews, timeAgo } from '../utils/format';
import VideoActions from './VideoActions';

const VideoCard = ({ video, score }) => {
  const navigate = useNavigate();
  const [hovering, setHovering] = useState(false);

  const handleTitleClick = () => {
    navigate('/scorer', { state: { title: video.title } });
  };

  const getScoreBadgeColor = (score) => {
    if (score === null || score === undefined) {
      return { bg: 'var(--bg-elevated)', color: 'var(--text-muted)' };
    }
    if (score >= 80) return { bg: 'var(--success)', color: 'var(--text-primary)' };
    if (score >= 60) return { bg: 'var(--warning)', color: 'var(--text-primary)' };
    return { bg: 'var(--danger)', color: 'var(--text-primary)' };
  };

  const badgeColors = getScoreBadgeColor(score);

  return (
    <div style={{
      background: hovering ? 'var(--bg-card-hover)' : 'var(--bg-card)',
      borderRadius: 'var(--radius-card)',
      overflow: 'hidden',
      transition: 'all 150ms ease',
      cursor: 'pointer',
      border: '1px solid var(--border-default)',
      transform: hovering ? 'translateY(-1px)' : 'translateY(0)',
      position: 'relative',
    }}
    onMouseEnter={() => setHovering(true)}
    onMouseLeave={() => setHovering(false)}
    >
      {/* Thumbnail */}
      <div style={{ 
        position: 'relative', 
        width: '100%', 
        paddingTop: '56.25%', 
        background: 'var(--bg-primary)' 
      }}>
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
          padding: '4px 10px',
          borderRadius: 'var(--radius-badge)',
          fontSize: '12px',
          fontWeight: 700,
          fontFamily: 'var(--font-mono)',
          backgroundColor: badgeColors.bg,
          color: badgeColors.color,
        }}>
          {score === null || score === undefined ? '...' : score}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 'var(--padding-card)' }}>
        <h3 
          onClick={handleTitleClick}
          style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: '0 0 8px 0',
            cursor: 'pointer',
            transition: 'color 150ms ease',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            lineHeight: 1.4,
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
        >
          {video.title}
        </h3>

        <p style={{
          fontSize: '13px',
          color: 'var(--text-secondary)',
          margin: '0 0 8px 0',
        }}>
          {video.channelTitle}
        </p>

        <div style={{
          display: 'flex',
          gap: 8,
          fontSize: '13px',
          color: 'var(--text-secondary)',
          marginBottom: 4,
          fontFamily: 'var(--font-mono)',
        }}>
          <span>{formatViews(video.viewCount)} views</span>
          <span style={{ color: 'var(--text-muted)' }}>•</span>
          <span>{formatViews(video.likeCount)} likes</span>
        </div>

        <p style={{
          fontSize: '12px',
          color: 'var(--text-muted)',
          margin: 0,
        }}>
          {timeAgo(video.publishedAt)}
        </p>

        {/* Video Actions - show on hover */}
        {hovering && (
          <div style={{
            marginTop: '12px',
            opacity: hovering ? 1 : 0,
            transition: 'opacity 150ms ease',
          }}>
            <VideoActions 
              video={{
                id: video.id || video.video_id || video.videoId,
                video_id: video.id || video.video_id || video.videoId,
                title: video.title,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoCard;
