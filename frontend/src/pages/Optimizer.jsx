import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import OptimizerStats from '../components/OptimizerStats';
import OptimizerVideoRow from '../components/OptimizerVideoRow';

const Optimizer = () => {
  const navigate = useNavigate();
  const [channelInput, setChannelInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!channelInput.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`/api/optimizer/scan?channel=${encodeURIComponent(channelInput)}&maxVideos=50`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to scan channel');
      }
      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = (title) => {
    navigate('/scorer', { state: { title } });
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: 24 }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{
          fontSize: '2.5rem',
          margin: '0 0 8px 0',
          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          🔧 Title Optimizer
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', margin: 0 }}>
          Find and fix underperforming titles in any channel
        </p>
      </div>

      {/* Channel Input */}
      <form onSubmit={handleScan} style={{
        background: 'var(--bg-card)',
        padding: 24,
        borderRadius: 'var(--radius-card)',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Paste a YouTube channel URL, @handle, or channel name..."
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            disabled={loading}
            style={{
              flex: '1 1 300px',
              padding: '12px 16px',
              background: '#0f0f1e',
              border: '1px solid #374151',
              borderRadius: 'var(--radius-card)',
              color: 'var(--text-primary)',
              fontSize: '1rem',
            }}
          />
          <button
            type="submit"
            disabled={loading || !channelInput.trim()}
            className="btn"
            style={{
              padding: '12px 32px',
              background: loading ? 'var(--text-muted)' : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
              border: 'none',
              borderRadius: 'var(--radius-card)',
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {loading ? 'Scanning...' : 'Scan Channel'}
          </button>
        </div>
        {loading && (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 12, marginBottom: 0 }}>
            📊 Scanning channel videos and analyzing titles...
          </p>
        )}
      </form>

      {/* Error Message */}
      {error && (
        <div style={{
          background: '#7f1d1d',
          color: '#fecaca',
          padding: 16,
          borderRadius: 'var(--radius-card)',
          marginBottom: 24,
          textAlign: 'center',
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          <OptimizerStats channel={result.channel} summary={result.summary} />

          {/* Video List */}
          <div style={{
            background: 'var(--bg-card)',
            padding: 24,
            borderRadius: 'var(--radius-card)',
          }}>
            <h3 style={{ fontSize: '1.4rem', margin: '0 0 16px 0', color: 'var(--text-primary)' }}>
              Videos Ranked by Optimization Priority
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Showing videos that need the most help first (worst scores + high view potential)
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.videos.map((video) => (
                <OptimizerVideoRow
                  key={video.id}
                  video={video}
                  onOptimize={handleOptimize}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {/* Empty State */}
      {!result && !loading && (
        <div style={{
          textAlign: 'center',
          padding: '64px 24px',
          color: 'var(--text-secondary)',
        }}>
          <div style={{ fontSize: '4rem', marginBottom: 16 }}>🔍</div>
          <p style={{ fontSize: '1.2rem', marginBottom: 8 }}>
            Enter a channel to get started
          </p>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>
            Try @mkbhd, @mrbeast, or paste any YouTube channel URL
          </p>
        </div>
      )}
    </div>
  );
};

export default Optimizer;
