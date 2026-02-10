import React, { useState, useEffect } from 'react';
import { formatViews, timeAgo } from '../utils/format';

const AlertsPanel = () => {
  const [alerts, setAlerts] = useState([]);
  const [watches, setWatches] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWatch, setNewWatch] = useState({
    keyword: '',
    min_views: 100000,
    niche: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAlerts();
    loadWatches();
  }, []);

  const loadAlerts = async () => {
    try {
      const response = await fetch('/api/alerts');
      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    }
  };

  const loadWatches = async () => {
    try {
      const response = await fetch('/api/watches');
      const data = await response.json();
      setWatches(data.watches || []);
    } catch (error) {
      console.error('Failed to load watches:', error);
    }
  };

  const handleAddWatch = async (e) => {
    e.preventDefault();
    if (!newWatch.keyword.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/watches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWatch),
      });

      if (response.ok) {
        const data = await response.json();
        setWatches([data, ...watches]);
        setNewWatch({ keyword: '', min_views: 100000, niche: '' });
        setShowAddForm(false);
        // Trigger check
        await handleCheckAlerts();
      }
    } catch (error) {
      console.error('Failed to add watch:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveWatch = async (id) => {
    try {
      const response = await fetch(`/api/watches/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setWatches(watches.filter(w => w.id !== id));
      }
    } catch (error) {
      console.error('Failed to remove watch:', error);
    }
  };

  const handleDismissAlert = async (id) => {
    try {
      const response = await fetch(`/api/alerts/${id}/dismiss`, {
        method: 'POST',
      });

      if (response.ok) {
        setAlerts(alerts.filter(a => a.id !== id));
      }
    } catch (error) {
      console.error('Failed to dismiss alert:', error);
    }
  };

  const handleCheckAlerts = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/alerts/check', {
        method: 'POST',
      });

      if (response.ok) {
        await loadAlerts();
      }
    } catch (error) {
      console.error('Failed to check alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-card)',
      padding: 'var(--padding-card)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
      }}>
        <h2 style={{
          margin: 0,
          fontSize: '18px',
          fontWeight: 700,
          color: 'var(--text-primary)',
        }}>
          🔔 Trend Alerts
        </h2>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleCheckAlerts}
            disabled={loading}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-button)',
              padding: '6px 12px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              cursor: loading ? 'wait' : 'pointer',
              transition: 'all 150ms ease',
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--bg-elevated)';
            }}
          >
            {loading ? '...' : '🔄 Check Now'}
          </button>
          
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            style={{
              background: showAddForm ? 'var(--accent)' : 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-button)',
              padding: '6px 12px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              cursor: 'pointer',
              transition: 'all 150ms ease',
            }}
          >
            {showAddForm ? '✕ Cancel' : '+ Add Watch'}
          </button>
        </div>
      </div>

      {/* Add Watch Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddWatch}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-card)',
            padding: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input
              type="text"
              value={newWatch.keyword}
              onChange={(e) => setNewWatch({ ...newWatch, keyword: e.target.value })}
              placeholder="Keyword to watch..."
              style={{
                flex: 1,
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: '13px',
                color: 'var(--text-primary)',
              }}
            />
            
            <select
              value={newWatch.min_views}
              onChange={(e) => setNewWatch({ ...newWatch, min_views: parseInt(e.target.value) })}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-badge)',
                padding: '8px 12px',
                fontSize: '13px',
                color: 'var(--text-primary)',
              }}
            >
              <option value="50000">50K+ views</option>
              <option value="100000">100K+ views</option>
              <option value="500000">500K+ views</option>
              <option value="1000000">1M+ views</option>
            </select>
          </div>
          
          <button
            type="submit"
            disabled={!newWatch.keyword.trim() || loading}
            style={{
              background: 'var(--success)',
              border: 'none',
              borderRadius: 'var(--radius-badge)',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              cursor: newWatch.keyword.trim() && !loading ? 'pointer' : 'not-allowed',
              opacity: newWatch.keyword.trim() ? 1 : 0.5,
            }}
          >
            Add Watch
          </button>
        </form>
      )}

      {/* Active Watches */}
      {watches.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '8px',
          }}>
            Active Watches
          </div>
          
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {watches.map(watch => (
              <div
                key={watch.id}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-pill)',
                  padding: '6px 12px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {watch.keyword}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                  {(watch.min_views / 1000).toFixed(0)}K+
                </span>
                {watch.alert_count > 0 && (
                  <span style={{
                    background: 'var(--danger)',
                    color: 'var(--text-primary)',
                    borderRadius: '50%',
                    width: '18px',
                    height: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: 700,
                  }}>
                    {watch.alert_count}
                  </span>
                )}
                <button
                  onClick={() => handleRemoveWatch(watch.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '16px',
                    padding: 0,
                    lineHeight: 1,
                  }}
                  title="Remove watch"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Alerts */}
      <div>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          marginBottom: '8px',
        }}>
          Recent Matches
        </div>
        
        {alerts.length === 0 ? (
          <div style={{
            padding: '24px',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '13px',
            fontStyle: 'italic',
          }}>
            {watches.length === 0 
              ? 'Add a watch to start tracking trending keywords'
              : 'No matches yet. Try checking for new alerts.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {alerts.map(alert => (
              <div
                key={alert.id}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-card)',
                  padding: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '12px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    marginBottom: '4px',
                    lineHeight: 1.4,
                  }}>
                    {alert.title}
                  </div>
                  
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    marginBottom: '4px',
                  }}>
                    {alert.channel_name}
                  </div>
                  
                  <div style={{
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}>
                    {formatViews(alert.views)} views · Keyword: "{alert.keyword}" · {timeAgo(alert.detected_at)}
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => window.open(`https://youtube.com/watch?v=${alert.video_id}`, '_blank')}
                    style={{
                      background: 'var(--accent)',
                      border: 'none',
                      borderRadius: 'var(--radius-badge)',
                      padding: '4px 8px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    View
                  </button>
                  
                  <button
                    onClick={() => handleDismissAlert(alert.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '18px',
                      padding: '0 4px',
                      lineHeight: 1,
                    }}
                    title="Dismiss"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;
