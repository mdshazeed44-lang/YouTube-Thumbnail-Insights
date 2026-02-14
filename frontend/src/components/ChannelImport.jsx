import React, { useState } from 'react';

/**
 * ChannelImport — Manual single-channel import for Outlier Scanner
 * A compact, self-contained component with inline status feedback
 */
const ChannelImport = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleImport = async () => {
    if (!input.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch('/api/channels/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input: input.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || 'Failed to import channel');
        return;
      }

      setResult(data);
      setInput(''); // Clear input on success
    } catch (err) {
      setError('Network error — please try again');
      console.error('[ChannelImport] Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleImport();
    }
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toString();
  };

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-card)',
        padding: '12px 16px',
        marginBottom: '16px',
      }}
    >
      {/* Input row */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <label
          style={{
            color: 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          Add Channel:
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Paste channel ID, @handle, or URL"
          disabled={loading}
          style={{
            flex: 1,
            height: '36px',
            fontSize: '13px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '0 12px',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        />
        <button
          onClick={handleImport}
          disabled={loading || !input.trim()}
          style={{
            background: '#eab308',
            color: '#EAEAF0',
            fontSize: '12px',
            padding: '6px 16px',
            borderRadius: '2px',
            fontWeight: 600,
            border: 'none',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !input.trim() ? 0.5 : 1,
            whiteSpace: 'nowrap',
            height: '36px',
          }}
        >
          {loading ? 'Importing...' : 'Import'}
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div
          style={{
            marginTop: '12px',
            padding: '8px 12px',
            background: 'rgba(234, 179, 8, 0.1)',
            border: '1px solid rgba(234, 179, 8, 0.3)',
            borderRadius: '2px',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div
            style={{
              width: '14px',
              height: '14px',
              border: '2px solid rgba(234, 179, 8, 0.3)',
              borderTop: '2px solid #eab308',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span>Importing channel... fetching videos and analyzing outliers</span>
        </div>
      )}

      {/* Success state */}
      {result && result.success && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            background: result.already_existed
              ? 'rgba(59, 130, 246, 0.1)'
              : 'rgba(34, 197, 94, 0.1)',
            border: `1px solid ${
              result.already_existed ? 'rgba(59, 130, 246, 0.3)' : 'rgba(34, 197, 94, 0.3)'
            }`,
            borderRadius: '2px',
            fontSize: '12px',
            lineHeight: '1.5',
          }}
        >
          {result.already_existed ? (
            <div style={{ color: 'var(--text-primary)' }}>
              <span style={{ color: '#3b82f6', fontWeight: 700, marginRight: '6px' }}>
                ℹ️
              </span>
              <span style={{ fontWeight: 600 }}>{result.channel.name}</span> is already in the
              database —{' '}
              <span style={{ fontWeight: 600, color: '#3b82f6' }}>
                {result.outliers_found} outliers
              </span>{' '}
              stored
            </div>
          ) : (
            <div style={{ color: 'var(--text-primary)' }}>
              <span style={{ color: '#22c55e', fontWeight: 700, marginRight: '6px' }}>✓</span>
              <span style={{ fontWeight: 600 }}>Imported:</span>{' '}
              <span style={{ color: '#22c55e', fontWeight: 600 }}>{result.channel.name}</span>{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                ({result.channel.niche} · {formatNumber(result.channel.subscribers)} subs)
              </span>
              <br />
              <span style={{ color: 'var(--text-muted)', marginLeft: '22px' }}>
                Baseline: <strong>{formatNumber(result.median_views)}</strong> median views ·{' '}
                <strong style={{ color: '#22c55e' }}>{result.outliers_found} outliers</strong>
              </span>
              {result.top_outlier && (
                <>
                  <br />
                  <span style={{ color: 'var(--text-muted)', marginLeft: '22px' }}>
                    Top: "{result.top_outlier.title.substring(0, 60)}
                    {result.top_outlier.title.length > 60 ? '...' : ''}" at{' '}
                    <strong style={{ color: '#eab308' }}>
                      {result.top_outlier.multiplier}×
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '2px',
            color: 'var(--text-primary)',
            fontSize: '12px',
          }}
        >
          <span style={{ color: '#ef4444', fontWeight: 700, marginRight: '6px' }}>✕</span>
          {error}
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};

export default ChannelImport;
