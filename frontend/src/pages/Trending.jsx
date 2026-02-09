import React, { useState, useEffect } from 'react';
import VideoCard from '../components/VideoCard';

const Trending = () => {
  const [videos, setVideos] = useState([]);
  const [filteredVideos, setFilteredVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filterText, setFilterText] = useState('');
  const [sortBy, setSortBy] = useState('views-desc');
  const [scores, setScores] = useState({});

  // Auto-load on mount
  useEffect(() => { loadTrending(); }, []);

  // Fetch trending videos
  const loadTrending = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/trending');
      if (!response.ok) throw new Error('Failed to fetch trending videos');
      const data = await response.json();
      setVideos(data.videos || []);
      setFilteredVideos(data.videos || []);
      // Score all videos in batches
      if (data.videos && data.videos.length > 0) {
        scoreVideos(data.videos);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Score videos in batches
  const scoreVideos = async (videosToScore) => {
    const batchSize = 5;
    for (let i = 0; i < videosToScore.length; i += batchSize) {
      const batch = videosToScore.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (video) => {
          if (scores[video.id] !== undefined) return; // Already scored
          try {
            const response = await fetch('/api/score', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: video.title })
            });
            if (response.ok) {
              const data = await response.json();
              setScores(prev => ({ ...prev, [video.id]: data.score }));
            }
          } catch (err) {
            console.error(`Failed to score video ${video.id}:`, err);
          }
        })
      );
      // Small delay between batches
      if (i + batchSize < videosToScore.length) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
  };

  // Categories to exclude: 10=Music, 1=Film & Animation
  const EXCLUDED_CATEGORIES = ['10', '1'];
  const isTrailer = (v) => /\b(trailer|teaser|official\s*(music\s*)?video)\b/i.test(v.title);
  const isShort = (v) => v.title?.includes('#Shorts') || v.title?.includes('#shorts') || (v.duration && v.duration <= 60);
  const [hideMusic, setHideMusic] = useState(true);

  // Filter and sort videos
  useEffect(() => {
    let filtered = videos.filter(video => {
      if (hideMusic && (EXCLUDED_CATEGORIES.includes(video.categoryId) || isTrailer(video) || isShort(video))) return false;
      return video.title.toLowerCase().includes(filterText.toLowerCase());
    });
    
    // Sort filtered videos
    const sorted = [...filtered];
    switch (sortBy) {
      case 'views-desc':
        sorted.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
        break;
      case 'views-asc':
        sorted.sort((a, b) => (a.viewCount || 0) - (b.viewCount || 0));
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
        break;
      case 'score':
        sorted.sort((a, b) => {
          const scoreA = scores[a.id] || 0;
          const scoreB = scores[b.id] || 0;
          return scoreB - scoreA;
        });
        break;
    }
    setFilteredVideos(sorted);
  }, [filterText, sortBy, videos, scores]);

  // Score any unscored videos (e.g. after re-render)
  useEffect(() => {
    if (videos.length > 0) {
      const unscoredVideos = videos.filter(v => scores[v.id] === undefined);
      if (unscoredVideos.length > 0 && unscoredVideos.length < videos.length) {
        const timer = setTimeout(() => {
          scoreVideos(unscoredVideos);
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [videos, scores]);

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: 24 }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: '2.5rem', margin: '0 0 8px 0', color: '#ffffff' }}>
          🔥 Trending Now
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#9ca3af', margin: 0 }}>
          Discover and analyze today's hottest video titles
        </p>
      </div>

      {/* Controls Bar */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 10,
        background: 'rgba(15, 15, 30, 0.95)', backdropFilter: 'blur(10px)',
        padding: 16, borderRadius: 12, marginBottom: 24,
      }}>
        {/* Row 1: Refresh + Search */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
          <button onClick={loadTrending} disabled={loading}
            className="btn" style={{ padding: '10px 20px', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {loading ? 'Loading...' : '🔄 Refresh'}
          </button>
          <input type="text" placeholder="Filter by title..." value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            style={{ width: '100%', padding: '10px 16px', background: '#1a1a2e',
              border: '1px solid #374151', borderRadius: 8, color: 'white', fontSize: '0.95rem' }}
          />
        </div>
        {/* Row 2: Sort + Filter toggle + Count */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
            style={{ padding: '8px 12px', background: '#1a1a2e', border: '1px solid #374151',
              borderRadius: 8, color: 'white', fontSize: '0.85rem', cursor: 'pointer', flexShrink: 0 }}>
            <option value="views-desc">Views ↓</option>
            <option value="views-asc">Views ↑</option>
            <option value="newest">Newest</option>
            <option value="score">Title Score</option>
          </select>
          <button onClick={() => setHideMusic(!hideMusic)}
            style={{ padding: '8px 12px', background: hideMusic ? '#7c3aed30' : '#1a1a2e',
              border: `1px solid ${hideMusic ? '#7c3aed' : '#374151'}`,
              borderRadius: 8, color: hideMusic ? '#a855f7' : '#9ca3af',
              fontSize: '0.85rem', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {hideMusic ? '✅' : '⬜'} Hide Music/Trailers/Shorts
          </button>
          <span style={{ color: '#9ca3af', fontSize: '0.85rem', marginLeft: 'auto', whiteSpace: 'nowrap', flexShrink: 0 }}>
            {filteredVideos.length} of {videos.length} videos
          </span>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          background: '#7f1d1d',
          color: '#fecaca',
          padding: 16,
          borderRadius: 8,
          marginBottom: 24,
          textAlign: 'center',
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Video Grid */}
      <div className="video-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: 24,
      }}>
        {filteredVideos.map(video => (
          <VideoCard 
            key={video.id} 
            video={video} 
            score={scores[video.id]}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredVideos.length === 0 && !loading && videos.length > 0 && (
        <div style={{
          textAlign: 'center',
          padding: '64px 24px',
          color: '#9ca3af',
          fontSize: '1.1rem',
        }}>
          No videos match your filter
        </div>
      )}

      {/* Responsive Grid Media Queries */}
      <style>{`
        @media (min-width: 768px) {
          .video-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (min-width: 1024px) {
          .video-grid {
            grid-template-columns: repeat(3, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Trending;
