import React from 'react';
import { formatViews } from '../utils/format';

const OptimizerStats = ({ channel, summary }) => {
  return (
    <div style={{
      background: 'var(--bg-card)',
      padding: 24,
      borderRadius: 'var(--radius-card)',
      marginBottom: 16,
    }}>
      {/* Channel Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <img
          src={channel.thumbnail}
          alt={channel.title}
          style={{ width: 80, height: 80, borderRadius: '50%' }}
        />
        <div>
          <h2 style={{ fontSize: '1.8rem', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>
            {channel.title}
          </h2>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', margin: 0 }}>
            {formatViews(channel.subscriberCount)} subscribers • {formatViews(channel.totalVideos)} videos
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 12,
      }}>
        <StatCard label="Average Score" value={summary.avgScore} color="var(--accent)" />
        <StatCard label="Videos Analyzed" value={summary.totalVideos} color="var(--info)" />
        <StatCard label="Needs Work" value={summary.underperformers} color="var(--danger)" />
        <StatCard label="Potential CTR Lift" value={`+${summary.potentialLift}%`} color="var(--success)" />
      </div>

      {/* Score Distribution */}
      <div style={{ marginTop: 20 }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 8 }}>Score Distribution</div>
        <div style={{ display: 'flex', gap: 8, fontSize: '0.85rem', flexWrap: 'wrap' }}>
          <span style={{ color: '#dc2626' }}>🔴 Critical: {summary.scoreDistribution.critical}</span>
          <span style={{ color: 'var(--danger)' }}>🟠 Needs Work: {summary.scoreDistribution.needsWork}</span>
          <span style={{ color: 'var(--warning)' }}>🟡 Okay: {summary.scoreDistribution.okay}</span>
          <span style={{ color: 'var(--success)' }}>🟢 Good: {summary.scoreDistribution.good}</span>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, color }) => (
  <div style={{
    background: '#0f0f1e',
    padding: 16,
    borderRadius: 'var(--radius-card)',
    border: '1px solid #374151',
  }}>
    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
    <div style={{ fontSize: '2rem', fontWeight: 700, color }}>{value}</div>
  </div>
);

export default OptimizerStats;
