import React, { useState } from 'react';

const BENCHMARKS = [
  { time: '0-30s', target: 80, critical: 70 },
  { time: '30s-1m', target: 60, critical: 50 },
  { time: '1-2m', target: 50, critical: 40 },
  { time: '2-5m', target: 40, critical: 30 },
  { time: '5-10m', target: 30, critical: 20 },
  { time: '10m+', target: 20, critical: 15 }
];

const TACTICS = {
  '0-30s': [
    'Hook within first 3 seconds',
    'Show payoff immediately (result/transformation)',
    'Pattern interrupt (visual or statement)',
    'Eliminate intro fluff'
  ],
  '30s-1m': [
    'Deliver on thumbnail/title promise',
    'Tease what\'s coming next',
    'Use retention spikes (b-roll, music shift)',
    'Create curiosity loop'
  ],
  '1-2m': [
    'Introduce subplot or second hook',
    'Show progress toward promise',
    'Use pattern breaks every 20-30s',
    'Eliminate dead air'
  ],
  '2-5m': [
    'Escalate stakes or tension',
    'Layer in new information',
    'Use visual variety (angles, b-roll, graphics)',
    'Callback to opening hook'
  ],
  '5-10m': [
    'Build toward climax/payoff',
    'Strategic pacing (faster than setup)',
    'Loop back to title promise',
    'Tease conclusion value'
  ],
  '10m+': [
    'Deliver core payoff',
    'Surprise/bonus content',
    'Strong ending (not just fade)',
    'Tease next video for superfans'
  ]
};

export default function RetentionAnalyzer() {
  const [checkpoints, setCheckpoints] = useState([
    { time: '0-30s', value: '' },
    { time: '30s-1m', value: '' },
    { time: '1-2m', value: '' },
    { time: '2-5m', value: '' },
    { time: '5-10m', value: '' },
    { time: '10m+', value: '' }
  ]);

  const handleChange = (index, value) => {
    const num = parseFloat(value);
    if (value === '' || (!isNaN(num) && num >= 0 && num <= 100)) {
      const updated = [...checkpoints];
      updated[index].value = value;
      setCheckpoints(updated);
    }
  };

  const getStatus = (value, benchmark) => {
    if (!value) return 'empty';
    const num = parseFloat(value);
    if (num >= benchmark.target) return 'excellent';
    if (num >= benchmark.critical) return 'good';
    return 'warning';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'excellent': return '#22c55e';
      case 'good': return '#eab308';
      case 'warning': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const hasData = checkpoints.some(cp => cp.value !== '');

  const avgRetention = hasData 
    ? checkpoints
        .filter(cp => cp.value !== '')
        .reduce((sum, cp) => sum + parseFloat(cp.value), 0) / 
      checkpoints.filter(cp => cp.value !== '').length
    : 0;

  const problemAreas = checkpoints
    .map((cp, i) => ({
      ...cp,
      benchmark: BENCHMARKS[i],
      status: getStatus(cp.value, BENCHMARKS[i])
    }))
    .filter(cp => cp.status === 'warning');

  return (
    <div style={{
      marginTop: 32,
      padding: 24,
      background: '#1B1B1F',
      borderRadius: 12,
      border: '1px solid #303030'
    }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{
          fontSize: 24,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <span>📊</span>
          Retention Analyzer
        </h2>
        <p style={{ fontSize: 14, color: '#AAAAAA', lineHeight: 1.6 }}>
          Input your video's retention % at key checkpoints. Get instant benchmark comparison and improvement tactics.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
        {checkpoints.map((cp, i) => {
          const benchmark = BENCHMARKS[i];
          const status = getStatus(cp.value, benchmark);
          const statusColor = getStatusColor(status);

          return (
            <div 
              key={cp.time}
              style={{
                background: '#1B1B1F',
                border: `1px solid ${cp.value ? statusColor : '#2a2a2e'}`,
                borderRadius: '4px',
                padding: '1rem',
                display: 'grid',
                gridTemplateColumns: '100px 1fr 80px',
                gap: '1rem',
                alignItems: 'center'
              }}
            >
              <div style={{ fontWeight: '600', color: '#fff' }}>
                {cp.time}
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={cp.value}
                  onChange={(e) => handleChange(i, e.target.value)}
                  placeholder="Enter %"
                  style={{
                    width: '80px',
                    padding: '0.5rem',
                    background: '#141416',
                    border: '1px solid #2a2a2e',
                    borderRadius: '4px',
                    color: '#fff',
                    fontSize: '14px'
                  }}
                />
                <div style={{ 
                  flex: 1, 
                  height: '8px', 
                  background: '#141416',
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  {cp.value && (
                    <div 
                      style={{
                        width: `${Math.min(parseFloat(cp.value), 100)}%`,
                        height: '100%',
                        background: statusColor,
                        transition: 'all 0.3s ease'
                      }}
                    />
                  )}
                </div>
              </div>

              <div style={{ 
                fontSize: '12px', 
                color: '#888',
                textAlign: 'right'
              }}>
                Target: {benchmark.target}%
              </div>
            </div>
          );
        })}
      </div>

      {hasData && (
        <div style={{
          background: '#1B1B1F',
          border: '1px solid #2a2a2e',
          borderRadius: '4px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: problemAreas.length > 0 ? '1.5rem' : 0
          }}>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '0.25rem' }}>
                AVG RETENTION
              </div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: '#B58AF6' }}>
                {avgRetention.toFixed(1)}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '0.25rem' }}>
                PROBLEM AREAS
              </div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: problemAreas.length > 0 ? '#ef4444' : '#22c55e' }}>
                {problemAreas.length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#888', marginBottom: '0.25rem' }}>
                HEALTH
              </div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: avgRetention >= 45 ? '#22c55e' : avgRetention >= 35 ? '#eab308' : '#ef4444' }}>
                {avgRetention >= 45 ? 'Strong' : avgRetention >= 35 ? 'Fair' : 'Weak'}
              </div>
            </div>
          </div>

          {problemAreas.length > 0 && (
            <div style={{
              borderTop: '1px solid #2a2a2e',
              paddingTop: '1.5rem'
            }}>
              <div style={{ 
                fontSize: '14px', 
                fontWeight: '600',
                color: '#ef4444',
                marginBottom: '1rem'
              }}>
                ⚠️ Problem Areas Detected
              </div>
              
              {problemAreas.map(area => (
                <div 
                  key={area.time}
                  style={{
                    background: '#141416',
                    border: '1px solid #2a2a2e',
                    borderRadius: '4px',
                    padding: '1rem',
                    marginBottom: '1rem'
                  }}
                >
                  <div style={{ 
                    fontWeight: '600', 
                    color: '#fff',
                    marginBottom: '0.5rem'
                  }}>
                    {area.time} — {area.value}% (target: {area.benchmark.target}%)
                  </div>
                  <div style={{ fontSize: '14px', color: '#888', marginBottom: '0.75rem' }}>
                    Improvement tactics:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#B58AF6' }}>
                    {TACTICS[area.time].map((tactic, i) => (
                      <li key={i} style={{ marginBottom: '0.25rem', fontSize: '14px' }}>
                        {tactic}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{
        background: '#1B1B1F',
        border: '1px solid #2a2a2e',
        borderRadius: '4px',
        padding: '1rem',
        fontSize: '13px',
        color: '#888'
      }}>
        <strong style={{ color: '#B58AF6' }}>How to use:</strong> Enter retention % from YouTube Analytics at each checkpoint. 
        Green = exceeds target, yellow = meets minimum, red = needs improvement. 
        Get instant tactical suggestions for problem areas.
      </div>
    </div>
  );
}
