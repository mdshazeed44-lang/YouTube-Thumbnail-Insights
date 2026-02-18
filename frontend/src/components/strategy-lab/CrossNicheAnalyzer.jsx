import React, { useState, useEffect } from 'react';

export default function CrossNicheAnalyzer() {
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('score');
  const [confidenceFilter, setConfidenceFilter] = useState('all');
  const [matchRate, setMatchRate] = useState('0%');
  const [selectedPattern, setSelectedPattern] = useState(null);

  useEffect(() => {
    fetchPatterns();
  }, [sortBy, confidenceFilter]);

  const fetchPatterns = async () => {
    setLoading(true);
    setError(null);
    
    try {
      let url = `/api/patterns/discovered?sort_by=${sortBy}&limit=100`;
      if (confidenceFilter !== 'all') {
        url += `&confidence=${confidenceFilter}`;
      }
      
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch patterns');
      
      const data = await response.json();
      setPatterns(data.patterns || []);
      setMatchRate(data.match_rate || '0%');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence === 'cross-channel') return '#4CAF50';
    if (confidence === 'channel') return '#FF9800';
    return '#757575';
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#F44336';
  };

  const containerStyle = {
    background: '#1B1B1F',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px'
  };

  const headerStyle = {
    marginBottom: '20px'
  };

  const titleStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: '8px'
  };

  const subtitleStyle = {
    color: '#999',
    fontSize: '14px',
    lineHeight: '1.6'
  };

  const controlsStyle = {
    display: 'flex',
    gap: '16px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  };

  const selectStyle = {
    background: '#141416',
    color: '#fff',
    border: '1px solid #333',
    borderRadius: '4px',
    padding: '8px 12px',
    fontSize: '14px'
  };

  const statsBarStyle = {
    display: 'flex',
    gap: '24px',
    padding: '12px 16px',
    background: '#141416',
    borderRadius: '4px',
    marginBottom: '20px',
    fontSize: '13px'
  };

  const statStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  };

  const statLabelStyle = {
    color: '#888',
    fontSize: '11px',
    textTransform: 'uppercase'
  };

  const statValueStyle = {
    color: '#fff',
    fontSize: '16px',
    fontWeight: 'bold'
  };

  const patternListStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '12px'
  };

  const patternCardStyle = {
    background: '#141416',
    padding: '16px',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    border: '1px solid transparent'
  };

  const patternCardHoverStyle = {
    border: '1px solid #B58AF6'
  };

  const patternHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '12px'
  };

  const patternLabelStyle = {
    fontSize: '15px',
    fontWeight: 'bold',
    color: '#fff',
    lineHeight: '1.4',
    flex: 1
  };

  const scoreStyle = (score) => ({
    fontSize: '20px',
    fontWeight: 'bold',
    color: getScoreColor(score),
    marginLeft: '8px'
  });

  const metricsRowStyle = {
    display: 'flex',
    gap: '12px',
    marginTop: '8px',
    fontSize: '12px'
  };

  const metricStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  };

  const metricLabelStyle = {
    color: '#666',
    fontSize: '10px',
    textTransform: 'uppercase'
  };

  const metricValueStyle = {
    color: '#fff',
    fontWeight: '600'
  };

  const confidenceBadgeStyle = (confidence) => ({
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: 'bold',
    background: getConfidenceColor(confidence) + '22',
    color: getConfidenceColor(confidence),
    marginTop: '8px'
  });

  const modalOverlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '20px'
  };

  const modalStyle = {
    background: '#1B1B1F',
    padding: '24px',
    borderRadius: '8px',
    maxWidth: '700px',
    width: '100%',
    maxHeight: '90vh',
    overflowY: 'auto'
  };

  const modalHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px'
  };

  const closeButtonStyle = {
    background: 'transparent',
    border: 'none',
    color: '#999',
    fontSize: '24px',
    cursor: 'pointer',
    padding: '0',
    marginLeft: '16px'
  };

  const exampleTitleStyle = {
    background: '#141416',
    padding: '10px 12px',
    borderRadius: '4px',
    fontSize: '13px',
    color: '#fff',
    marginBottom: '8px',
    borderLeft: '3px solid #B58AF6'
  };

  const nicheListStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    marginTop: '12px'
  };

  const nicheBadgeStyle = {
    padding: '4px 8px',
    background: '#B58AF622',
    color: '#B58AF6',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: '500'
  };

  const sectionTitleStyle = {
    fontWeight: 'bold',
    marginTop: '20px',
    marginBottom: '10px',
    textTransform: 'uppercase',
    fontSize: '11px',
    color: '#888'
  };

  // Niche ID to name mapping (from knowledge base)
  const nicheNames = {
    'ai-tech': 'AI & Tech',
    'finance': 'Finance',
    'health-fitness': 'Health & Fitness',
    'business': 'Business',
    'education': 'Education',
    'entertainment': 'Entertainment',
    'lifestyle': 'Lifestyle',
    'gaming': 'Gaming'
  };

  const crossNichePatterns = patterns.filter(p => p.niche_count >= 2);
  const singleNichePatterns = patterns.filter(p => p.niche_count === 1);

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <h2 style={titleStyle}>🔍 Cross-Niche Pattern Analyzer</h2>
        <p style={subtitleStyle}>
          Discover title formulas proven to work across multiple niches. Cross-niche patterns are the most reliable — 
          what works in AI/Tech AND Finance AND Health is a universal click truth, not a fluke.
        </p>
      </div>

      <div style={controlsStyle}>
        <div>
          <label style={{ color: '#888', fontSize: '12px', display: 'block', marginBottom: '4px' }}>
            Sort By
          </label>
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            style={selectStyle}
          >
            <option value="score">Best Score</option>
            <option value="multiplier">Highest Multiplier</option>
            <option value="title_count">Most Titles</option>
            <option value="punch_score">Punch Score</option>
          </select>
        </div>

        <div>
          <label style={{ color: '#888', fontSize: '12px', display: 'block', marginBottom: '4px' }}>
            Confidence Level
          </label>
          <select 
            value={confidenceFilter} 
            onChange={(e) => setConfidenceFilter(e.target.value)}
            style={selectStyle}
          >
            <option value="all">All Patterns</option>
            <option value="cross-channel">Cross-Channel Only</option>
            <option value="channel">Single Channel</option>
          </select>
        </div>
      </div>

      <div style={statsBarStyle}>
        <div style={statStyle}>
          <span style={statLabelStyle}>Total Patterns</span>
          <span style={statValueStyle}>{patterns.length}</span>
        </div>
        <div style={statStyle}>
          <span style={statLabelStyle}>Cross-Niche</span>
          <span style={statValueStyle}>{crossNichePatterns.length}</span>
        </div>
        <div style={statStyle}>
          <span style={statLabelStyle}>Single-Niche</span>
          <span style={statValueStyle}>{singleNichePatterns.length}</span>
        </div>
        <div style={statStyle}>
          <span style={statLabelStyle}>Match Rate</span>
          <span style={statValueStyle}>{matchRate}</span>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          Loading patterns...
        </div>
      )}

      {error && (
        <div style={{ padding: '16px', background: '#F4433622', color: '#F44336', borderRadius: '4px' }}>
          Error: {error}
        </div>
      )}

      {!loading && !error && (
        <div style={patternListStyle}>
          {patterns.map(pattern => (
            <div 
              key={pattern.id}
              style={patternCardStyle}
              onMouseEnter={(e) => e.currentTarget.style.border = '1px solid #B58AF6'}
              onMouseLeave={(e) => e.currentTarget.style.border = '1px solid transparent'}
              onClick={() => setSelectedPattern(pattern)}
            >
              <div style={patternHeaderStyle}>
                <div style={patternLabelStyle}>{pattern.label}</div>
                <div style={scoreStyle(pattern.score)}>{pattern.score}</div>
              </div>

              <div style={metricsRowStyle}>
                <div style={metricStyle}>
                  <span style={metricLabelStyle}>Multiplier</span>
                  <span style={metricValueStyle}>{pattern.avg_multiplier.toFixed(1)}×</span>
                </div>
                <div style={metricStyle}>
                  <span style={metricLabelStyle}>Titles</span>
                  <span style={metricValueStyle}>{pattern.title_count}</span>
                </div>
                <div style={metricStyle}>
                  <span style={metricLabelStyle}>Channels</span>
                  <span style={metricValueStyle}>{pattern.channel_count}</span>
                </div>
                <div style={metricStyle}>
                  <span style={metricLabelStyle}>Niches</span>
                  <span style={metricValueStyle}>{pattern.niche_count}</span>
                </div>
              </div>

              <div style={confidenceBadgeStyle(pattern.confidence)}>
                {pattern.confidence === 'cross-channel' ? '✓ Cross-Channel' : 'Single Channel'}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && patterns.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          No patterns found. Try adjusting your filters.
        </div>
      )}

      {selectedPattern && (
        <div style={modalOverlayStyle} onClick={() => setSelectedPattern(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <div>
                <h3 style={{ ...titleStyle, fontSize: '20px', marginBottom: '8px' }}>
                  {selectedPattern.label}
                </h3>
                <div style={{ fontSize: '13px', color: '#888' }}>
                  Score: <span style={{ color: getScoreColor(selectedPattern.score), fontWeight: 'bold' }}>
                    {selectedPattern.score}
                  </span>
                  {' • '}
                  {selectedPattern.avg_multiplier.toFixed(1)}× avg multiplier
                  {' • '}
                  {selectedPattern.title_count} titles across {selectedPattern.channel_count} channels
                </div>
              </div>
              <button 
                onClick={() => setSelectedPattern(null)}
                style={closeButtonStyle}
              >
                ×
              </button>
            </div>

            <div style={confidenceBadgeStyle(selectedPattern.confidence)}>
              {selectedPattern.confidence === 'cross-channel' ? '✓ Proven Across Channels' : 'Single Channel Pattern'}
            </div>

            {selectedPattern.niche_ids && selectedPattern.niche_ids.length > 0 && (
              <>
                <div style={sectionTitleStyle}>Proven In These Niches</div>
                <div style={nicheListStyle}>
                  {selectedPattern.niche_ids.map((nicheId, idx) => (
                    <span key={idx} style={nicheBadgeStyle}>
                      {nicheNames[nicheId] || nicheId}
                    </span>
                  ))}
                </div>
              </>
            )}

            {selectedPattern.examples && selectedPattern.examples.length > 0 && (
              <>
                <div style={sectionTitleStyle}>Example Titles ({selectedPattern.examples.length})</div>
                <div>
                  {selectedPattern.examples.slice(0, 10).map((example, idx) => (
                    <div key={idx} style={exampleTitleStyle}>
                      {example}
                    </div>
                  ))}
                  {selectedPattern.examples.length > 10 && (
                    <div style={{ color: '#666', fontSize: '12px', marginTop: '8px' }}>
                      + {selectedPattern.examples.length - 10} more examples
                    </div>
                  )}
                </div>
              </>
            )}

            <div style={{ marginTop: '20px', padding: '12px', background: '#B58AF622', borderRadius: '4px' }}>
              <div style={{ fontSize: '12px', color: '#B58AF6', fontWeight: 'bold', marginBottom: '4px' }}>
                💡 How to Use This Pattern
              </div>
              <div style={{ fontSize: '13px', color: '#ccc', lineHeight: '1.6' }}>
                {selectedPattern.niche_count >= 2 
                  ? `This formula works across ${selectedPattern.niche_count} different niches. It's a universal click truth — adapt it to your content with confidence.`
                  : 'This pattern has only been proven in one niche so far. Test it carefully and track results.'
                }
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
