import React, { useState, useEffect } from 'react';

export default function NicheFormulaFinder() {
  const [selectedNiche, setSelectedNiche] = useState('');
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('score');
  const [expandedFormula, setExpandedFormula] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const niches = [
    { id: 'ai_programming', label: 'AI & Programming' },
    { id: 'business_finance', label: 'Business & Finance' },
    { id: 'cars', label: 'Cars' },
    { id: 'cooking', label: 'Cooking' },
    { id: 'entertainment', label: 'Entertainment' },
    { id: 'finance_investing', label: 'Finance & Investing' },
    { id: 'fitness', label: 'Fitness' },
    { id: 'gaming', label: 'Gaming' },
    { id: 'marketing_creator', label: 'Marketing & Creator Economy' },
    { id: 'motivation', label: 'Motivation' },
    { id: 'science', label: 'Science' },
    { id: 'self_improvement', label: 'Self-Improvement' },
    { id: 'tech_ai', label: 'Tech & AI' },
    { id: 'travel', label: 'Travel' }
  ];

  useEffect(() => {
    if (selectedNiche) {
      fetchFormulas();
    }
  }, [selectedNiche, sortBy]);

  const fetchFormulas = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const url = `/api/patterns/discovered?niche=${selectedNiche}&sort_by=${sortBy}&limit=50`;
      const response = await fetch(url);
      
      if (!response.ok) throw new Error('Failed to fetch formulas');
      
      const data = await response.json();
      setFormulas(data.patterns || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyFormula = (formula, id) => {
    navigator.clipboard.writeText(formula);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#F44336';
  };

  const getConfidenceColor = (confidence) => {
    if (confidence === 'cross-channel') return '#4CAF50';
    if (confidence === 'channel') return '#FF9800';
    return '#757575';
  };

  const formatMultiplier = (mult) => {
    return mult ? `${mult.toFixed(1)}×` : 'N/A';
  };

  const sectionTitleStyle = {
    fontSize: '28px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#fff',
    fontFamily: '"Bebas Neue", sans-serif',
    letterSpacing: '0.5px'
  };

  const containerStyle = {
    padding: '30px',
    maxWidth: '1200px',
    margin: '0 auto'
  };

  const introStyle = {
    fontSize: '14px',
    color: '#a0a0a0',
    marginBottom: '30px',
    lineHeight: '1.6'
  };

  const controlsStyle = {
    display: 'flex',
    gap: '15px',
    marginBottom: '30px',
    flexWrap: 'wrap'
  };

  const selectStyle = {
    flex: '1',
    minWidth: '200px',
    padding: '10px 15px',
    backgroundColor: '#1B1B1F',
    border: '1px solid #333',
    borderRadius: '6px',
    color: '#fff',
    fontSize: '14px',
    cursor: 'pointer'
  };

  const statsStyle = {
    display: 'flex',
    gap: '20px',
    marginBottom: '30px',
    flexWrap: 'wrap'
  };

  const statCardStyle = {
    flex: '1',
    minWidth: '150px',
    padding: '15px',
    backgroundColor: '#1B1B1F',
    borderRadius: '8px',
    border: '1px solid #333'
  };

  const statLabelStyle = {
    fontSize: '12px',
    color: '#888',
    marginBottom: '5px',
    textTransform: 'uppercase'
  };

  const statValueStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#B58AF6'
  };

  const formulaGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '20px'
  };

  const formulaCardStyle = {
    backgroundColor: '#1B1B1F',
    border: '1px solid #333',
    borderRadius: '8px',
    padding: '20px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  };

  const formulaCardHoverStyle = {
    borderColor: '#B58AF6',
    transform: 'translateY(-2px)'
  };

  const formulaHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '12px'
  };

  const formulaTextStyle = {
    fontSize: '15px',
    fontWeight: '600',
    color: '#fff',
    lineHeight: '1.4',
    flex: '1',
    marginRight: '10px'
  };

  const scoreTagStyle = (score) => ({
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 'bold',
    backgroundColor: getScoreColor(score) + '20',
    color: getScoreColor(score),
    border: `1px solid ${getScoreColor(score)}`
  });

  const metricsRowStyle = {
    display: 'flex',
    gap: '15px',
    marginTop: '12px',
    flexWrap: 'wrap'
  };

  const metricItemStyle = {
    fontSize: '12px',
    color: '#888'
  };

  const metricValueStyle = {
    color: '#fff',
    fontWeight: '600'
  };

  const confidenceTagStyle = (confidence) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '10px',
    fontSize: '11px',
    fontWeight: '600',
    backgroundColor: getConfidenceColor(confidence) + '20',
    color: getConfidenceColor(confidence),
    border: `1px solid ${getConfidenceColor(confidence)}`,
    marginTop: '8px'
  });

  const expandedSectionStyle = {
    marginTop: '15px',
    paddingTop: '15px',
    borderTop: '1px solid #333'
  };

  const exampleTitleStyle = {
    fontSize: '13px',
    color: '#e0e0e0',
    padding: '8px 12px',
    backgroundColor: '#141416',
    borderRadius: '4px',
    marginBottom: '8px',
    border: '1px solid #2a2a2a'
  };

  const buttonStyle = {
    padding: '8px 16px',
    backgroundColor: '#B58AF6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '10px'
  };

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#888'
  };

  const loadingStyle = {
    textAlign: 'center',
    padding: '40px',
    color: '#888'
  };

  const errorStyle = {
    padding: '20px',
    backgroundColor: '#3a1f1f',
    border: '1px solid #8b0000',
    borderRadius: '8px',
    color: '#ff6b6b',
    marginBottom: '20px'
  };

  return (
    <div style={containerStyle}>
      <h2 style={sectionTitleStyle}>🎯 Niche-Specific Formula Finder</h2>
      
      <p style={introStyle}>
        Find proven title formulas filtered by your niche. These patterns have driven viral performance 
        across multiple channels in your vertical — adapt them to your topics for data-backed title ideas.
      </p>

      <div style={controlsStyle}>
        <select
          value={selectedNiche}
          onChange={(e) => setSelectedNiche(e.target.value)}
          style={selectStyle}
        >
          <option value="">Select your niche...</option>
          {niches.map(niche => (
            <option key={niche.id} value={niche.id}>{niche.label}</option>
          ))}
        </select>

        {selectedNiche && (
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={selectStyle}
          >
            <option value="score">Sort by Best Score</option>
            <option value="multiplier">Sort by Avg Multiplier</option>
            <option value="title_count">Sort by Title Count</option>
          </select>
        )}
      </div>

      {error && (
        <div style={errorStyle}>
          ⚠️ {error}
        </div>
      )}

      {selectedNiche && !loading && formulas.length > 0 && (
        <div style={statsStyle}>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Formulas Found</div>
            <div style={statValueStyle}>{formulas.length}</div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Cross-Channel</div>
            <div style={statValueStyle}>
              {formulas.filter(f => f.confidence === 'cross-channel').length}
            </div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Avg Score</div>
            <div style={statValueStyle}>
              {(formulas.reduce((sum, f) => sum + (f.score || 0), 0) / formulas.length).toFixed(0)}
            </div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Top Multiplier</div>
            <div style={statValueStyle}>
              {formatMultiplier(Math.max(...formulas.map(f => f.avg_multiplier || 0)))}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div style={loadingStyle}>
          🔄 Loading formulas for {niches.find(n => n.id === selectedNiche)?.label}...
        </div>
      )}

      {!selectedNiche && !loading && (
        <div style={emptyStateStyle}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>🎯</div>
          <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px', color: '#fff' }}>
            Select Your Niche to Get Started
          </div>
          <div style={{ fontSize: '14px', color: '#888' }}>
            Choose from 14 niches to discover proven title formulas that work in your vertical
          </div>
        </div>
      )}

      {selectedNiche && !loading && formulas.length === 0 && (
        <div style={emptyStateStyle}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>📭</div>
          <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px', color: '#fff' }}>
            No Formulas Found
          </div>
          <div style={{ fontSize: '14px', color: '#888' }}>
            No proven patterns discovered yet for {niches.find(n => n.id === selectedNiche)?.label}
          </div>
        </div>
      )}

      {!loading && formulas.length > 0 && (
        <div style={formulaGridStyle}>
          {formulas.map((formula) => {
            const isExpanded = expandedFormula === formula.id;
            const isCopied = copiedId === formula.id;
            
            return (
              <div
                key={formula.id}
                style={{
                  ...formulaCardStyle,
                  ...(isExpanded ? formulaCardHoverStyle : {})
                }}
                onMouseEnter={(e) => {
                  if (!isExpanded) {
                    e.currentTarget.style.borderColor = '#B58AF6';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isExpanded) {
                    e.currentTarget.style.borderColor = '#333';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }
                }}
                onClick={() => setExpandedFormula(isExpanded ? null : formula.id)}
              >
                <div style={formulaHeaderStyle}>
                  <div style={formulaTextStyle}>{formula.label}</div>
                  <div style={scoreTagStyle(formula.score)}>
                    {formula.score || 0}
                  </div>
                </div>

                <div style={metricsRowStyle}>
                  <div style={metricItemStyle}>
                    <span style={metricValueStyle}>{formatMultiplier(formula.avg_multiplier)}</span> avg multiplier
                  </div>
                  <div style={metricItemStyle}>
                    <span style={metricValueStyle}>{formula.title_count || 0}</span> titles
                  </div>
                  <div style={metricItemStyle}>
                    <span style={metricValueStyle}>{formula.channel_count || 0}</span> channels
                  </div>
                </div>

                {formula.confidence && (
                  <div style={confidenceTagStyle(formula.confidence)}>
                    {formula.confidence === 'cross-channel' ? '✓ Cross-Channel Proven' : 'Single Channel'}
                  </div>
                )}

                {isExpanded && formula.examples && formula.examples.length > 0 && (
                  <div style={expandedSectionStyle}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#B58AF6', marginBottom: '10px' }}>
                      Example Titles from Your Niche:
                    </div>
                    {formula.examples.slice(0, 5).map((example, idx) => (
                      <div key={idx} style={exampleTitleStyle}>
                        {example.title || example}
                      </div>
                    ))}
                    
                    <button
                      style={buttonStyle}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyFormula(formula.label, formula.id);
                      }}
                    >
                      {isCopied ? '✓ Copied!' : '📋 Copy Formula'}
                    </button>
                  </div>
                )}

                {isExpanded && (!formula.examples || formula.examples.length === 0) && (
                  <div style={expandedSectionStyle}>
                    <div style={{ fontSize: '13px', color: '#888' }}>
                      No example titles available
                    </div>
                    
                    <button
                      style={buttonStyle}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyFormula(formula.label, formula.id);
                      }}
                    >
                      {isCopied ? '✓ Copied!' : '📋 Copy Formula'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
