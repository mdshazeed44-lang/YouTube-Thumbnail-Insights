import React from 'react';

const PerformanceTrendChart = ({ iterations }) => {
  // Filter iterations with valid data
  const validIterations = iterations.filter(it => it.ctr || it.views);
  
  if (validIterations.length < 2) {
    return (
      <div style={styles.noData}>
        <span style={{ fontSize: '24px', marginBottom: '8px' }}>📈</span>
        <div style={{ fontSize: '14px', color: '#888' }}>
          Add at least 2 versions with CTR or view data to see trends
        </div>
      </div>
    );
  }

  // Chart dimensions
  const width = 800;
  const height = 300;
  const padding = { top: 20, right: 60, bottom: 40, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Prepare data points
  const dataPoints = validIterations.map((iteration, index) => ({
    x: index,
    ctr: iteration.ctr || null,
    views: iteration.views || null,
    label: `V${index + 1}`,
  }));

  // Calculate scales
  const maxCTR = Math.max(...dataPoints.map(d => d.ctr || 0));
  const minCTR = Math.min(...dataPoints.filter(d => d.ctr).map(d => d.ctr));
  const ctrRange = maxCTR - minCTR || 1;
  const ctrPadding = ctrRange * 0.2;

  const maxViews = Math.max(...dataPoints.map(d => d.views || 0));
  const minViews = Math.min(...dataPoints.filter(d => d.views).map(d => d.views));
  const viewsRange = maxViews - minViews || 1;
  const viewsPadding = viewsRange * 0.2;

  // Scale functions
  const scaleX = (index) => padding.left + (index / (dataPoints.length - 1)) * chartWidth;
  const scaleCTR = (ctr) => {
    if (!ctr) return null;
    const normalized = (ctr - (minCTR - ctrPadding)) / (ctrRange + 2 * ctrPadding);
    return height - padding.bottom - (normalized * chartHeight);
  };
  const scaleViews = (views) => {
    if (!views) return null;
    const normalized = (views - (minViews - viewsPadding)) / (viewsRange + 2 * viewsPadding);
    return height - padding.bottom - (normalized * chartHeight);
  };

  // Generate path data
  const generatePath = (scaleFunc, dataKey) => {
    const points = dataPoints
      .map((d, i) => {
        const y = scaleFunc(d[dataKey]);
        if (y === null) return null;
        return `${scaleX(i)},${y}`;
      })
      .filter(p => p !== null);
    
    if (points.length === 0) return '';
    return `M ${points.join(' L ')}`;
  };

  const ctrPath = generatePath(scaleCTR, 'ctr');
  const viewsPath = generatePath(scaleViews, 'views');

  // Format numbers for labels
  const formatViews = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div style={styles.container}>
      <div style={styles.legend}>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendDot, background: '#B58AF6' }}></div>
          <span>CTR %</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendDot, background: '#60A5FA' }}></div>
          <span>Views</span>
        </div>
      </div>

      <svg width={width} height={height} style={styles.svg}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padding.top + ratio * chartHeight;
          return (
            <line
              key={i}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="#2A2A2E"
              strokeWidth="1"
            />
          );
        })}

        {/* X-axis labels (version numbers) */}
        {dataPoints.map((d, i) => (
          <text
            key={i}
            x={scaleX(i)}
            y={height - padding.bottom + 20}
            fill="#888"
            fontSize="12"
            textAnchor="middle"
          >
            {d.label}
          </text>
        ))}

        {/* CTR line */}
        {ctrPath && (
          <>
            <path
              d={ctrPath}
              fill="none"
              stroke="#B58AF6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* CTR points */}
            {dataPoints.map((d, i) => {
              const y = scaleCTR(d.ctr);
              if (y === null) return null;
              return (
                <g key={i}>
                  <circle
                    cx={scaleX(i)}
                    cy={y}
                    r="5"
                    fill="#B58AF6"
                    stroke="#141416"
                    strokeWidth="2"
                  />
                  <text
                    x={scaleX(i)}
                    y={y - 12}
                    fill="#B58AF6"
                    fontSize="11"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    {d.ctr.toFixed(1)}%
                  </text>
                </g>
              );
            })}
          </>
        )}

        {/* Views line */}
        {viewsPath && (
          <>
            <path
              d={viewsPath}
              fill="none"
              stroke="#60A5FA"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.8"
            />
            {/* Views points */}
            {dataPoints.map((d, i) => {
              const y = scaleViews(d.views);
              if (y === null) return null;
              return (
                <g key={i}>
                  <circle
                    cx={scaleX(i)}
                    cy={y}
                    r="4"
                    fill="#60A5FA"
                    stroke="#141416"
                    strokeWidth="2"
                  />
                  <text
                    x={scaleX(i) + (i === 0 ? 10 : i === dataPoints.length - 1 ? -10 : 0)}
                    y={y + (d.ctr ? 18 : -12)}
                    fill="#60A5FA"
                    fontSize="10"
                    fontWeight="500"
                    textAnchor={i === 0 ? 'start' : i === dataPoints.length - 1 ? 'end' : 'middle'}
                  >
                    {formatViews(d.views)}
                  </text>
                </g>
              );
            })}
          </>
        )}

        {/* Y-axis labels (CTR - left side) */}
        {ctrPath && [0, 0.5, 1].map((ratio, i) => {
          const value = (minCTR - ctrPadding) + ratio * (ctrRange + 2 * ctrPadding);
          const y = height - padding.bottom - (ratio * chartHeight);
          return (
            <text
              key={i}
              x={padding.left - 10}
              y={y}
              fill="#B58AF6"
              fontSize="11"
              textAnchor="end"
              alignmentBaseline="middle"
            >
              {value.toFixed(1)}%
            </text>
          );
        })}

        {/* Y-axis labels (Views - right side) */}
        {viewsPath && [0, 0.5, 1].map((ratio, i) => {
          const value = (minViews - viewsPadding) + ratio * (viewsRange + 2 * viewsPadding);
          const y = height - padding.bottom - (ratio * chartHeight);
          return (
            <text
              key={i}
              x={width - padding.right + 10}
              y={y}
              fill="#60A5FA"
              fontSize="11"
              textAnchor="start"
              alignmentBaseline="middle"
            >
              {formatViews(value)}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

const styles = {
  container: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  legend: {
    display: 'flex',
    gap: '24px',
    marginBottom: '16px',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#E5E5E5',
  },
  legendDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
  },
  svg: {
    background: '#1B1B1F',
    borderRadius: '8px',
    maxWidth: '100%',
    height: 'auto',
  },
  noData: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    background: '#1B1B1F',
    borderRadius: '8px',
    textAlign: 'center',
  },
};

export default PerformanceTrendChart;
