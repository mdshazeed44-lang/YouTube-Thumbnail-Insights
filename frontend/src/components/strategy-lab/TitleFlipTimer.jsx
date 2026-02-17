import React, { useState, useEffect } from 'react';

/**
 * TitleFlipTimer — Set a title, get reminded to flip from curiosity→SEO after 48-72hrs
 * Stores timers in localStorage, shows countdown, notifies when it's time to flip
 */
export default function TitleFlipTimer() {
  const [timers, setTimers] = useState([]);
  const [titleInput, setTitleInput] = useState('');
  const [hoursInput, setHoursInput] = useState('48');
  const [showForm, setShowForm] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Load timers from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('title-flip-timers');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setTimers(parsed.filter(t => !t.completed));
      } catch (e) {
        console.error('Failed to parse timers:', e);
      }
    }
  }, []);

  // Save timers to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('title-flip-timers', JSON.stringify(timers));
  }, [timers]);

  // Update "now" every 30 seconds for countdown updates
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  const addTimer = () => {
    if (!titleInput.trim()) return;
    const hours = parseInt(hoursInput) || 48;
    const newTimer = {
      id: Date.now(),
      title: titleInput.trim(),
      createdAt: Date.now(),
      flipAt: Date.now() + (hours * 60 * 60 * 1000),
      hours,
      completed: false
    };
    setTimers([newTimer, ...timers]);
    setTitleInput('');
    setHoursInput('48');
    setShowForm(false);
  };

  const markFlipped = (id) => {
    setTimers(timers.map(t => 
      t.id === id ? { ...t, completed: true } : t
    ).filter(t => !t.completed));
  };

  const deleteTimer = (id) => {
    setTimers(timers.filter(t => t.id !== id));
  };

  const formatTimeRemaining = (flipAt) => {
    const diff = flipAt - now;
    if (diff <= 0) return 'Time to flip!';
    
    const hours = Math.floor(diff / (60 * 60 * 1000));
    const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return `${days}d ${remainingHours}h`;
    }
    return `${hours}h ${minutes}m`;
  };

  const isReady = (flipAt) => flipAt <= now;

  return (
    <div style={{
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '24px',
      marginBottom: '24px'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
      }}>
        <div>
          <h3 style={{
            fontSize: '20px',
            fontWeight: '600',
            color: '#E8E8E8',
            marginBottom: '6px'
          }}>📅 Title Flip Timer</h3>
          <p style={{
            fontSize: '14px',
            color: '#9B9B9B',
            margin: 0
          }}>
            Curiosity hooks get clicks early. SEO keywords sustain long-tail views. 
            Set a reminder to flip after 48-72 hours.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            background: showForm ? '#2A2A2E' : '#B58AF6',
            color: showForm ? '#9B9B9B' : '#FFFFFF',
            border: 'none',
            borderRadius: '6px',
            padding: '10px 18px',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          {showForm ? 'Cancel' : '+ New Timer'}
        </button>
      </div>

      {showForm && (
        <div style={{
          background: '#141416',
          borderRadius: '6px',
          padding: '20px',
          marginBottom: '20px',
          border: '1px solid #2A2A2E'
        }}>
          <label style={{
            display: 'block',
            fontSize: '13px',
            color: '#9B9B9B',
            marginBottom: '8px',
            fontWeight: '500'
          }}>
            Video Title (current curiosity version)
          </label>
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="e.g., This Changes Everything About Tesla..."
            style={{
              width: '100%',
              background: '#1B1B1F',
              border: '1px solid #2A2A2E',
              borderRadius: '4px',
              padding: '10px 12px',
              fontSize: '14px',
              color: '#E8E8E8',
              marginBottom: '16px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#B58AF6'}
            onBlur={(e) => e.target.style.borderColor = '#2A2A2E'}
          />

          <label style={{
            display: 'block',
            fontSize: '13px',
            color: '#9B9B9B',
            marginBottom: '8px',
            fontWeight: '500'
          }}>
            Flip reminder after (hours)
          </label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            {['24', '48', '72', '96'].map(h => (
              <button
                key={h}
                onClick={() => setHoursInput(h)}
                style={{
                  flex: 1,
                  background: hoursInput === h ? '#B58AF6' : '#1B1B1F',
                  color: hoursInput === h ? '#FFFFFF' : '#9B9B9B',
                  border: '1px solid',
                  borderColor: hoursInput === h ? '#B58AF6' : '#2A2A2E',
                  borderRadius: '4px',
                  padding: '8px',
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {h}h
              </button>
            ))}
          </div>

          <button
            onClick={addTimer}
            disabled={!titleInput.trim()}
            style={{
              width: '100%',
              background: titleInput.trim() ? '#B58AF6' : '#2A2A2E',
              color: titleInput.trim() ? '#FFFFFF' : '#5A5A5E',
              border: 'none',
              borderRadius: '4px',
              padding: '10px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: titleInput.trim() ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s'
            }}
          >
            Set Timer
          </button>
        </div>
      )}

      {timers.length === 0 && !showForm && (
        <div style={{
          textAlign: 'center',
          padding: '40px 20px',
          color: '#5A5A5E'
        }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏰</div>
          <p style={{ margin: 0, fontSize: '14px' }}>
            No active timers. Click "+ New Timer" to track a title flip.
          </p>
        </div>
      )}

      {timers.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {timers.map(timer => {
            const ready = isReady(timer.flipAt);
            return (
              <div
                key={timer.id}
                style={{
                  background: ready ? '#2A1F3F' : '#141416',
                  border: '1px solid',
                  borderColor: ready ? '#B58AF6' : '#2A2A2E',
                  borderRadius: '6px',
                  padding: '16px',
                  position: 'relative'
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: '14px',
                      color: '#E8E8E8',
                      marginBottom: '8px',
                      lineHeight: '1.4'
                    }}>
                      {timer.title}
                    </div>
                    <div style={{
                      fontSize: '13px',
                      color: ready ? '#B58AF6' : '#9B9B9B',
                      fontWeight: ready ? '600' : '400'
                    }}>
                      {ready ? '🔔 Ready to flip!' : `⏳ ${formatTimeRemaining(timer.flipAt)} remaining`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => markFlipped(timer.id)}
                      style={{
                        background: ready ? '#B58AF6' : '#2A2A2E',
                        color: ready ? '#FFFFFF' : '#9B9B9B',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      ✓ Flipped
                    </button>
                    <button
                      onClick={() => deleteTimer(timer.id)}
                      style={{
                        background: 'transparent',
                        color: '#5A5A5E',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '6px 10px',
                        fontSize: '16px',
                        cursor: 'pointer',
                        transition: 'color 0.2s'
                      }}
                      onMouseEnter={(e) => e.target.style.color = '#E85D5D'}
                      onMouseLeave={(e) => e.target.style.color = '#5A5A5E'}
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{
        marginTop: '20px',
        padding: '12px',
        background: '#141416',
        borderRadius: '4px',
        fontSize: '12px',
        color: '#9B9B9B',
        lineHeight: '1.5'
      }}>
        <strong style={{ color: '#B58AF6' }}>💡 Why flip?</strong> Curiosity-driven titles 
        ("This Changes Everything") maximize early CTR. After 48-72 hours, most views come 
        from search/suggested, where SEO keywords ("Tesla Battery Breakthrough Explained") perform better. 
        Flipping optimizes for both phases.
      </div>
    </div>
  );
}
