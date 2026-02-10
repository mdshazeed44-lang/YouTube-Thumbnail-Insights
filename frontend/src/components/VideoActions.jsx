import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BookmarkButton from './BookmarkButton';

const VideoActions = ({ video, matchedFormula = null, style = {} }) => {
  const navigate = useNavigate();
  const [showSimilar, setShowSimilar] = useState(false);
  const [similarVideos, setSimilarVideos] = useState([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);

  const handleAdapt = () => {
    navigate('/generator', { 
      state: { 
        title: video.title, 
        formula: matchedFormula 
      } 
    });
  };

  const handleFindSimilar = async () => {
    if (showSimilar) {
      setShowSimilar(false);
      return;
    }

    setLoadingSimilar(true);
    try {
      const response = await fetch('/api/find-similar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: video.title, 
          video_id: video.id || video.video_id || video.videoId 
        }),
      });
      const data = await response.json();
      setSimilarVideos(data.similar || []);
      setShowSimilar(true);
    } catch (error) {
      console.error('Failed to find similar videos:', error);
      setSimilarVideos([]);
    } finally {
      setLoadingSimilar(false);
    }
  };

  const handleOpenYouTube = () => {
    const videoId = video.id || video.video_id || video.videoId;
    window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
  };

  return (
    <>
      <div style={{
        display: 'flex',
        gap: '6px',
        alignItems: 'center',
        ...style,
      }}>
        {/* Bookmark */}
        <BookmarkButton 
          videoId={video.id || video.video_id || video.videoId}
          videoData={video}
        />

        {/* Adapt → */}
        <button
          onClick={handleAdapt}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-pill)',
            padding: '6px 12px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--accent)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--bg-elevated)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          title="Adapt this title in the Generator"
        >
          <span>Adapt</span>
          <span>→</span>
        </button>

        {/* Find Similar */}
        <button
          onClick={handleFindSimilar}
          disabled={loadingSimilar}
          style={{
            background: showSimilar ? 'var(--accent)' : 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-pill)',
            padding: '6px 12px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            cursor: loadingSimilar ? 'wait' : 'pointer',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => {
            if (!loadingSimilar && !showSimilar) {
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }
          }}
          onMouseLeave={(e) => {
            if (!showSimilar) {
              e.currentTarget.style.background = 'var(--bg-elevated)';
            }
          }}
          title="Find similar videos"
        >
          {loadingSimilar ? '...' : showSimilar ? '✓ Similar' : 'Find Similar'}
        </button>

        {/* ↗ YouTube */}
        <button
          onClick={handleOpenYouTube}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-pill)',
            padding: '6px 12px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            cursor: 'pointer',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#FF0000';
            e.currentTarget.style.color = 'white';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--bg-elevated)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          title="Open on YouTube"
        >
          ↗ YouTube
        </button>
      </div>

      {/* Similar Videos Popover */}
      {showSimilar && (
        <div style={{
          marginTop: '12px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          padding: 'var(--padding-card)',
          maxHeight: '300px',
          overflowY: 'auto',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
          }}>
            <h4 style={{
              margin: 0,
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--text-primary)',
            }}>
              Similar Videos ({similarVideos.length})
            </h4>
            <button
              onClick={() => setShowSimilar(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '18px',
                padding: '0',
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>

          {similarVideos.length === 0 ? (
            <p style={{
              margin: 0,
              fontSize: '13px',
              color: 'var(--text-secondary)',
              fontStyle: 'italic',
            }}>
              No similar videos found
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {similarVideos.map((simVideo, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '8px',
                    background: 'var(--bg-card)',
                    borderRadius: 'var(--radius-badge)',
                    border: '1px solid var(--border-default)',
                  }}
                >
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    marginBottom: '4px',
                    lineHeight: 1.4,
                  }}>
                    {simVideo.title}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)',
                  }}>
                    {simVideo.channel_name} · {simVideo.multiplier.toFixed(1)}× multiplier
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default VideoActions;
