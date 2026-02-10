import React, { useState } from 'react';
import { useFilters } from '../context/FilterContext';
import DualThumbSlider from './DualThumbSlider';

const AdvancedFilterPanel = () => {
  const { filters, updateFilters, applyFilters, resetFilters } = useFilters();
  const [isOpen, setIsOpen] = useState(false);

  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: '6mo', label: '6 months' },
    { value: '1yr', label: '1 year' },
  ];

  const durationOptions = [
    { value: 'all', label: 'All' },
    { value: '<5', label: '<5min' },
    { value: '5-15', label: '5-15min' },
    { value: '15-30', label: '15-30min' },
    { value: '30-60', label: '30-60min' },
    { value: '60+', label: '60min+' },
  ];

  const handleDateRangeChange = (value) => {
    updateFilters({ dateRange: value });
  };

  const handleDurationChange = (value) => {
    updateFilters({ duration: value });
  };

  const handleSubsRangeChange = (min, max) => {
    updateFilters({ minSubs: min, maxSubs: max });
  };

  const handleViewsRangeChange = (min, max) => {
    updateFilters({ minViews: min, maxViews: max });
  };

  const handleMultiplierRangeChange = (min, max) => {
    updateFilters({ minMultiplier: min, maxMultiplier: max });
  };

  const handleApply = () => {
    applyFilters();
    setIsOpen(false);
  };

  const handleReset = () => {
    resetFilters();
  };

  // Convert logarithmic position to actual value for subscribers
  const subsLogToValue = (pos) => {
    // pos: 0-100
    // range: 1K to 10M+
    const minLog = Math.log10(1000);
    const maxLog = Math.log10(10000000);
    const valueLog = minLog + (pos / 100) * (maxLog - minLog);
    return Math.round(Math.pow(10, valueLog));
  };

  const subsValueToLog = (value) => {
    const minLog = Math.log10(1000);
    const maxLog = Math.log10(10000000);
    const valueLog = Math.log10(Math.max(1000, value));
    return ((valueLog - minLog) / (maxLog - minLog)) * 100;
  };

  // Convert logarithmic position to actual value for views
  const viewsLogToValue = (pos) => {
    const minLog = Math.log10(1000);
    const maxLog = Math.log10(100000000);
    const valueLog = minLog + (pos / 100) * (maxLog - minLog);
    return Math.round(Math.pow(10, valueLog));
  };

  const viewsValueToLog = (value) => {
    const minLog = Math.log10(1000);
    const maxLog = Math.log10(100000000);
    const valueLog = Math.log10(Math.max(1000, value));
    return ((valueLog - minLog) / (maxLog - minLog)) * 100;
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num.toString();
  };

  return (
    <div style={{
      marginTop: '16px',
      borderRadius: 'var(--radius-card)',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
    }}>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          padding: '12px 16px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'var(--text-primary)',
          fontWeight: 600,
          fontSize: '14px',
        }}
      >
        <span>⚙️ Advanced Filters</span>
        <span style={{ 
          transition: 'transform 200ms ease',
          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          ▼
        </span>
      </button>

      {/* Filter Panel */}
      <div style={{
        maxHeight: isOpen ? '1000px' : '0',
        overflow: 'hidden',
        transition: 'max-height 300ms ease',
      }}>
        <div style={{
          padding: '0 16px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}>
          {/* Subscriber Range */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
            }}>
              Subscriber Range
            </label>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontFamily: 'var(--font-mono)',
            }}>
              <span>{formatNumber(filters.minSubs || 0)}</span>
              <span>{formatNumber(filters.maxSubs || 10000000)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={subsValueToLog(filters.minSubs || 1000)}
              onChange={(e) => {
                const newMin = subsLogToValue(Number(e.target.value));
                handleSubsRangeChange(newMin, filters.maxSubs);
              }}
              style={{ width: '100%', marginBottom: '4px' }}
            />
            <input
              type="range"
              min="0"
              max="100"
              value={subsValueToLog(filters.maxSubs || 10000000)}
              onChange={(e) => {
                const newMax = subsLogToValue(Number(e.target.value));
                handleSubsRangeChange(filters.minSubs, newMax);
              }}
              style={{ width: '100%' }}
            />
          </div>

          {/* View Count Range */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
            }}>
              View Count Range
            </label>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontFamily: 'var(--font-mono)',
            }}>
              <span>{formatNumber(filters.minViews || 1000)}</span>
              <span>{formatNumber(filters.maxViews || 100000000)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={viewsValueToLog(filters.minViews || 1000)}
              onChange={(e) => {
                const newMin = viewsLogToValue(Number(e.target.value));
                handleViewsRangeChange(newMin, filters.maxViews);
              }}
              style={{ width: '100%', marginBottom: '4px' }}
            />
            <input
              type="range"
              min="0"
              max="100"
              value={viewsValueToLog(filters.maxViews || 100000000)}
              onChange={(e) => {
                const newMax = viewsLogToValue(Number(e.target.value));
                handleViewsRangeChange(filters.minViews, newMax);
              }}
              style={{ width: '100%' }}
            />
          </div>

          {/* Multiplier Range */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
            }}>
              Multiplier Range
            </label>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontFamily: 'var(--font-mono)',
            }}>
              <span>{(filters.minMultiplier || 2).toFixed(1)}×</span>
              <span>{(filters.maxMultiplier || 100).toFixed(0)}×</span>
            </div>
            <input
              type="range"
              min="2"
              max="100"
              step="0.5"
              value={filters.minMultiplier || 2}
              onChange={(e) => handleMultiplierRangeChange(Number(e.target.value), filters.maxMultiplier)}
              style={{ width: '100%', marginBottom: '4px' }}
            />
            <input
              type="range"
              min="2"
              max="100"
              step="1"
              value={filters.maxMultiplier || 100}
              onChange={(e) => handleMultiplierRangeChange(filters.minMultiplier, Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          {/* Publication Date */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
            }}>
              Publication Date
            </label>
            <div style={{
              display: 'flex',
              gap: '8px',
              flexWrap: 'wrap',
            }}>
              {dateRangeOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => handleDateRangeChange(option.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-default)',
                    background: (filters.dateRange || 'all') === option.value ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 600,
                    transition: 'all 150ms ease',
                  }}
                  onMouseEnter={(e) => {
                    if ((filters.dateRange || 'all') !== option.value) {
                      e.currentTarget.style.background = 'var(--bg-card-hover)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if ((filters.dateRange || 'all') !== option.value) {
                      e.currentTarget.style.background = 'var(--bg-elevated)';
                    }
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
            }}>
              Duration
            </label>
            <div style={{
              display: 'flex',
              gap: '8px',
              flexWrap: 'wrap',
            }}>
              {durationOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => handleDurationChange(option.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-default)',
                    background: (filters.duration || 'all') === option.value ? 'var(--accent)' : 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 600,
                    transition: 'all 150ms ease',
                  }}
                  onMouseEnter={(e) => {
                    if ((filters.duration || 'all') !== option.value) {
                      e.currentTarget.style.background = 'var(--bg-card-hover)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if ((filters.duration || 'all') !== option.value) {
                      e.currentTarget.style.background = 'var(--bg-elevated)';
                    }
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{
            display: 'flex',
            gap: '8px',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-default)',
          }}>
            <button
              onClick={handleApply}
              style={{
                flex: 1,
                padding: '10px 16px',
                borderRadius: 'var(--radius-button)',
                border: 'none',
                background: 'var(--accent)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
                transition: 'opacity 150ms ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              Apply Filters
            </button>
            <button
              onClick={handleReset}
              style={{
                padding: '10px 16px',
                borderRadius: 'var(--radius-button)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
                transition: 'all 150ms ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--danger)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--bg-elevated)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              Reset All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedFilterPanel;
