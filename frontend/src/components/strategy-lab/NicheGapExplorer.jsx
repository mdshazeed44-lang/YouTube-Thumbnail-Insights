import React, { useState } from 'react';

const NICHES = [
  'AI & Tech', 'Investing & Finance', 'Business & Entrepreneurship', 'Health & Fitness',
  'Personal Development', 'Education & Learning', 'Entertainment', 'Gaming',
  'News & Politics', 'Science & Technology', 'Travel & Adventure', 'Food & Cooking',
  'DIY & Crafts', 'Sports'
];

export default function NicheGapExplorer() {
  const [selectedNiche, setSelectedNiche] = useState('');
  const [gaps, setGaps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedGap, setExpandedGap] = useState(null);

  const findGaps = async () => {
    if (!selectedNiche) {
      setError('Please select your niche first');
      return;
    }

    setLoading(true);
    setError(null);
    setGaps([]);

    try {
      const response = await fetch(`/api/scanner/niche-gaps?niche=${encodeURIComponent(selectedNiche)}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch niche gaps');
      }
      const data = await response.json();
      setGaps(data.gaps || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (gapId) => {
    setExpandedGap(expandedGap === gapId ? null : gapId);
  };

  const copyFormula = (formula) => {
    navigator.clipboard.writeText(formula);
  };

  return (
    <div style={{
      background: '#1B1B1F',
      borderRadius: '2px',
      padding: '32px',
      marginBottom: '24px'
    }}>
      <h2 style={{
        fontSize: '32px',
        fontWeight: '700',
        marginBottom: '12px',
        color: '#FFFFFF',
        fontFamily: '"Bebas Neue", sans-serif'
      }}>
        🎯 Niche Gap Explorer
      </h2>
      <p style={{ color: '#AAAAAA', marginBottom: '24px', lineHeight: '1.6' }}>
        Discover proven title formulas from other niches that are untapped opportunities in yours. 
        These are cross-channel winners with little or no usage in your niche — low-hanging fruit for differentiation.
      </p>

      {/* Niche Selector */}
      <div style={{ marginBottom: '24px' }}>
        <label style={{
          display: 'block',
          color: '#B58AF6',
          fontSize: '14px',
          fontWeight: '600',
          marginBottom: '8px'
        }}>
          YOUR NICHE
        </label>
        <select
          value={selectedNiche}
          onChange={(e) => setSelectedNiche(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '400px',
            padding: '12px',
            background: '#141416',
            border: '1px solid #333',
            borderRadius: '2px',
            color: '#FFFFFF',
            fontSize: '16px',
            cursor: 'pointer'
          }}
        >
          <option value="">Select your niche...</option>
          {NICHES.map(niche => (
            <option key={niche} value={niche}>{niche}</option>
          ))}
        </select>
      </div>

      {/* Find Gaps Button */}
      <button
        onClick={findGaps}
        disabled={loading || !selectedNiche}
        style={{
          background: selectedNiche ? '#B58AF6' : '#444',
          color: '#FFFFFF',
          border: 'none',
          padding: '12px 24px',
          borderRadius: '2px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: selectedNiche ? 'pointer' : 'not-allowed',
          marginBottom: '24px'
        }}
      >
        {loading ? 'Finding Gaps...' : 'Find Untapped Opportunities'}
      </button>

      {/* Error Display */}
      {error && (
        <div style={{
          background: '#2A1515',
          border: '1px solid #5A2020',
          borderRadius: '2px',
          padding: '16px',
          color: '#FF6B6B',
          marginBottom: '24px'
        }}>
          {error}
        </div>
      )}

      {/* Results */}
      {gaps.length > 0 && (
        <>
          <div style={{
            color: '#B58AF6',
            fontSize: '14px',
            fontWeight: '600',
            marginBottom: '16px'
          }}>
            FOUND {gaps.length} UNTAPPED {gaps.length === 1 ? 'OPPORTUNITY' : 'OPPORTUNITIES'}
          </div>

          <div style={{
            display: 'grid',
            gap: '16px'
          }}>
            {gaps.map((gap, idx) => {
              const gapId = `gap-${idx}`;
              const isExpanded = expandedGap === gapId;

              return (
                <div
                  key={gapId}
                  style={{
                    background: '#141416',
                    border: '1px solid #2A2A2E',
                    borderRadius: '2px',
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'border-color 0.2s'
                  }}
                  onClick={() => toggleExpanded(gapId)}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#B58AF6'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2A2A2E'}
                >
                  {/* Header Row */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '12px'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: '18px',
                        fontWeight: '600',
                        color: '#FFFFFF',
                        marginBottom: '8px',
                        fontFamily: 'monospace'
                      }}>
                        {gap.formula}
                      </div>
                      <div style={{
                        display: 'flex',
                        gap: '12px',
                        flexWrap: 'wrap'
                      }}>
                        <span style={{
                          background: gap.confidence === 'cross-channel' ? '#1B4B1F' : '#1B1B2F',
                          color: gap.confidence === 'cross-channel' ? '#7FFF7F' : '#7F7FFF',
                          padding: '4px 8px',
                          borderRadius: '2px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {gap.confidence === 'cross-channel' ? 'CROSS-CHANNEL PROVEN' : 'SINGLE CHANNEL'}
                        </span>
                        <span style={{
                          background: '#2A1B1F',
                          color: '#FF7F7F',
                          padding: '4px 8px',
                          borderRadius: '2px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          GAP: {gap.gapType}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', marginLeft: '16px' }}>
                      <div style={{
                        fontSize: '24px',
                        fontWeight: '700',
                        color: '#B58AF6'
                      }}>
                        {gap.score}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#888',
                        fontWeight: '600'
                      }}>
                        SCORE
                      </div>
                    </div>
                  </div>

                  {/* Summary Stats */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: '12px',
                    marginBottom: isExpanded ? '16px' : '0'
                  }}>
                    <div>
                      <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>
                        Proven In
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: '#FFFFFF' }}>
                        {gap.provenNiches.length} {gap.provenNiches.length === 1 ? 'niche' : 'niches'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>
                        Avg Multiplier
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: '#7FFF7F' }}>
                        {gap.avgMultiplier}×
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>
                        Usage in {selectedNiche}
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: '#FF7F7F' }}>
                        {gap.usageInYourNiche} titles
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div style={{
                      borderTop: '1px solid #2A2A2E',
                      paddingTop: '16px',
                      marginTop: '16px'
                    }}>
                      {/* Proven In Section */}
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{
                          fontSize: '12px',
                          color: '#B58AF6',
                          fontWeight: '600',
                          marginBottom: '8px'
                        }}>
                          PROVEN IN THESE NICHES:
                        </div>
                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px'
                        }}>
                          {gap.provenNiches.map((niche, i) => (
                            <span
                              key={i}
                              style={{
                                background: '#1B4B1F',
                                color: '#7FFF7F',
                                padding: '4px 8px',
                                borderRadius: '2px',
                                fontSize: '12px'
                              }}
                            >
                              {niche}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Example Titles */}
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{
                          fontSize: '12px',
                          color: '#B58AF6',
                          fontWeight: '600',
                          marginBottom: '8px'
                        }}>
                          EXAMPLE TITLES (from other niches):
                        </div>
                        <div style={{
                          display: 'grid',
                          gap: '8px'
                        }}>
                          {gap.exampleTitles.slice(0, 3).map((title, i) => (
                            <div
                              key={i}
                              style={{
                                background: '#1B1B2F',
                                padding: '12px',
                                borderRadius: '2px',
                                color: '#AAAAAA',
                                fontSize: '14px',
                                fontStyle: 'italic'
                              }}
                            >
                              "{title}"
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Why It's a Gap */}
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{
                          fontSize: '12px',
                          color: '#B58AF6',
                          fontWeight: '600',
                          marginBottom: '8px'
                        }}>
                          WHY THIS IS AN OPPORTUNITY:
                        </div>
                        <div style={{
                          background: '#2A1B1F',
                          padding: '12px',
                          borderRadius: '2px',
                          color: '#FFFFFF',
                          fontSize: '14px',
                          lineHeight: '1.6'
                        }}>
                          {gap.opportunity}
                        </div>
                      </div>

                      {/* Actions */}
                      <div style={{
                        display: 'flex',
                        gap: '12px'
                      }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyFormula(gap.formula);
                          }}
                          style={{
                            background: '#B58AF6',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '2px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          📋 Copy Formula
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* No Results */}
      {!loading && gaps.length === 0 && selectedNiche && !error && (
        <div style={{
          background: '#1B1B2F',
          border: '1px solid #2A2A4E',
          borderRadius: '2px',
          padding: '24px',
          textAlign: 'center',
          color: '#AAAAAA'
        }}>
          No significant gaps found for {selectedNiche}. Either the database needs more channels, 
          or your niche already uses most proven formulas!
        </div>
      )}
    </div>
  );
}
