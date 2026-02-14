import React, { useState } from 'react';
import { formatViews, timeAgo } from '../utils/format';

const OptimizerVideoRow = ({ video, onOptimize }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const colors = getScoreColor(video.score);

  return (
    <div style={{
      background: colors.bg,
      border: `1px solid ${colors.border}`,
      borderRadius: 'var(--radius-card)',
      padding: 16,
      transition: 'all 0.2s',
    }}>
      {/* Main Row */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <img
          src={video.thumbnail}
          alt={video.title}
          style={{
            width: 120,
            height: 68,
            borderRadius: 'var(--radius-badge)',
            objectFit: 'cover',
            flexShrink: 0,
          }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Title & Score Badge */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
            <h4 style={{
              fontSize: '1rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              margin: 0,
              flex: 1,
            }}>
              {video.title}
            </h4>
            <span style={{
              padding: '4px 12px',
              borderRadius: 'var(--radius-card)',
              fontSize: '0.85rem',
              fontWeight: 700,
              background: getGradeBadge(video.grade),
              color: 'var(--text-primary)',
              flexShrink: 0,
            }}>
              {video.score} • {video.grade}
            </span>
          </div>

          {/* Stats */}
          <div style={{
            display: 'flex',
            gap: 12,
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            marginBottom: 8,
            flexWrap: 'wrap',
          }}>
            <span>👁️ {formatViews(video.viewCount)} views</span>
            <span>👍 {formatViews(video.likeCount)} likes</span>
            <span>💬 {formatViews(video.commentCount)} comments</span>
            <span>📅 {timeAgo(video.publishedAt)}</span>
          </div>

          {/* Issues */}
          {video.issues && video.issues.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {video.issues.map((issue, idx) => (
                <span
                  key={idx}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: '0.75rem',
                    background: issue.type === 'warning' ? '#dc262620' : '#3b82f620',
                    color: issue.type === 'warning' ? 'var(--danger)' : '#60a5fa',
                    border: `1px solid ${issue.type === 'warning' ? '#dc2626' : 'var(--info)'}`,
                  }}
                >
                  {issue.text}
                </span>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => onOptimize(video.title)}
              style={{
                padding: '6px 16px',
                background: 'linear-gradient(135deg, #7D5ECF 0%, #a855f7 100%)',
                border: 'none',
                borderRadius: 'var(--radius-badge)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ✨ Optimize in Scorer
            </button>
            {video.suggestions && video.suggestions.length > 0 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                style={{
                  padding: '6px 16px',
                  background: '#1B1B1F',
                  border: '1px solid #374151',
                  borderRadius: 'var(--radius-badge)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {isExpanded ? '▲' : '▼'} {video.suggestions.length} Suggestions
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expanded Suggestions */}
      {isExpanded && video.suggestions && video.suggestions.length > 0 && (
        <div style={{
          marginTop: 16,
          paddingTop: 16,
          borderTop: '1px solid #374151',
        }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent)', marginBottom: 12 }}>
            💡 Optimized Title Suggestions
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {video.suggestions.map((suggestion, idx) => (
              <div
                key={idx}
                style={{
                  background: '#1B1B1F',
                  padding: 12,
                  borderRadius: 'var(--radius-badge)',
                  border: '1px solid #374151',
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-badge)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: 'var(--success)',
                    color: 'var(--text-primary)',
                  }}>
                    {suggestion.score}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                    +{suggestion.improvement} points
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    • {suggestion.reason}
                  </span>
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  {suggestion.title}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Helper functions
const getScoreColor = (score) => {
  if (score >= 75) return { bg: 'rgba(5, 150, 105, 0.1)', border: '#059669' };
  if (score >= 60) return { bg: 'rgba(217, 119, 6, 0.1)', border: '#d97706' };
  if (score >= 40) return { bg: 'rgba(239, 68, 68, 0.1)', border: 'var(--danger)' };
  return { bg: 'rgba(220, 38, 38, 0.15)', border: '#dc2626' };
};

const getGradeBadge = (grade) => {
  const gradeColors = {
    'A+': 'var(--success)', 'A': 'var(--success)', 'A-': 'var(--success)',
    'B+': 'var(--info)', 'B': 'var(--info)', 'B-': 'var(--info)',
    'C+': 'var(--warning)', 'C': 'var(--warning)', 'C-': 'var(--warning)',
    'D+': 'var(--danger)', 'D': 'var(--danger)', 'D-': 'var(--danger)',
    'F': '#dc2626'
  };
  return gradeColors[grade] || 'var(--text-muted)';
};

export default OptimizerVideoRow;
