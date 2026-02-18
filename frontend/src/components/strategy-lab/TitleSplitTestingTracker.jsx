import React, { useState, useEffect } from 'react';

const TitleSplitTestingTracker = () => {
  const [tests, setTests] = useState([]);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showAddTest, setShowAddTest] = useState(false);
  const [showAddVariant, setShowAddVariant] = useState(false);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('titleSplitTests');
    if (saved) {
      setTests(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (tests.length > 0) {
      localStorage.setItem('titleSplitTests', JSON.stringify(tests));
    }
  }, [tests]);

  const addTest = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newTest = {
      id: Date.now().toString(),
      videoName: formData.get('videoName'),
      videoUrl: formData.get('videoUrl') || null,
      createdAt: Date.now(),
      variants: [],
      status: 'active'
    };
    setTests([...tests, newTest]);
    setSelectedTest(newTest.id);
    setShowAddTest(false);
    e.target.reset();
  };

  const addVariant = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newVariant = {
      id: Date.now().toString(),
      title: formData.get('title'),
      impressions: parseInt(formData.get('impressions')) || 0,
      clicks: parseInt(formData.get('clicks')) || 0,
      views: parseInt(formData.get('views')) || 0,
      addedAt: Date.now()
    };

    setTests(tests.map(test => {
      if (test.id === selectedTest) {
        return {
          ...test,
          variants: [...test.variants, newVariant]
        };
      }
      return test;
    }));
    setShowAddVariant(false);
    e.target.reset();
  };

  const updateVariantMetrics = (testId, variantId, field, value) => {
    setTests(tests.map(test => {
      if (test.id === testId) {
        return {
          ...test,
          variants: test.variants.map(variant => {
            if (variant.id === variantId) {
              return { ...variant, [field]: parseInt(value) || 0 };
            }
            return variant;
          })
        };
      }
      return test;
    }));
  };

  const deleteTest = (testId) => {
    if (!confirm('Delete this test and all its variants?')) return;
    setTests(tests.filter(t => t.id !== testId));
    if (selectedTest === testId) setSelectedTest(null);
  };

  const deleteVariant = (testId, variantId) => {
    if (!confirm('Delete this variant?')) return;
    setTests(tests.map(test => {
      if (test.id === testId) {
        return {
          ...test,
          variants: test.variants.filter(v => v.id !== variantId)
        };
      }
      return test;
    }));
  };

  const markAsComplete = (testId) => {
    setTests(tests.map(test => {
      if (test.id === testId) {
        return { ...test, status: 'completed' };
      }
      return test;
    }));
  };

  const calculateCTR = (clicks, impressions) => {
    if (!impressions || impressions === 0) return 0;
    return ((clicks / impressions) * 100).toFixed(2);
  };

  const getWinner = (variants) => {
    if (variants.length < 2) return null;
    const withValidData = variants.filter(v => v.impressions > 0);
    if (withValidData.length === 0) return null;
    
    return withValidData.reduce((best, current) => {
      const bestCTR = calculateCTR(best.clicks, best.impressions);
      const currentCTR = calculateCTR(current.clicks, current.impressions);
      return parseFloat(currentCTR) > parseFloat(bestCTR) ? current : best;
    });
  };

  const analyzePatterns = (variants) => {
    if (variants.length < 2) return [];
    
    const winner = getWinner(variants);
    if (!winner) return [];
    
    const patterns = [];
    const winnerTitle = winner.title.toLowerCase();
    
    // Check for numbers
    if (/\d+/.test(winnerTitle)) {
      patterns.push({ pattern: 'Numbers/Specificity', reason: 'Winner includes specific numbers' });
    }
    
    // Check for questions
    if (winnerTitle.includes('?')) {
      patterns.push({ pattern: 'Question Hook', reason: 'Winner uses question format' });
    }
    
    // Check for parentheses
    if (winnerTitle.includes('(')) {
      patterns.push({ pattern: 'Parenthetical Aside', reason: 'Winner includes aside in parentheses' });
    }
    
    // Check for power words
    const powerWords = ['stop', 'never', 'always', 'secret', 'truth', 'revealed', 'exposed', 'how', 'why'];
    const foundPowerWords = powerWords.filter(word => winnerTitle.includes(word));
    if (foundPowerWords.length > 0) {
      patterns.push({ pattern: 'Power Words', reason: `Winner uses: ${foundPowerWords.join(', ')}` });
    }
    
    // Check length
    const winnerLength = winner.title.length;
    if (winnerLength >= 50 && winnerLength <= 70) {
      patterns.push({ pattern: 'Optimal Length', reason: 'Winner is 50-70 characters (sweet spot)' });
    }
    
    return patterns;
  };

  const currentTest = tests.find(t => t.id === selectedTest);

  const containerStyle = {
    padding: '30px',
    maxWidth: '1400px',
    margin: '0 auto'
  };

  const headerStyle = {
    marginBottom: '30px'
  };

  const titleStyle = {
    fontSize: '32px',
    fontWeight: '700',
    color: '#fff',
    marginBottom: '8px'
  };

  const subtitleStyle = {
    fontSize: '16px',
    color: '#888',
    lineHeight: '1.5'
  };

  const layoutStyle = {
    display: 'grid',
    gridTemplateColumns: '300px 1fr',
    gap: '20px',
    marginTop: '20px'
  };

  const sidebarStyle = {
    background: '#1B1B1F',
    borderRadius: '8px',
    padding: '20px',
    height: 'fit-content'
  };

  const sidebarHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px'
  };

  const sidebarTitleStyle = {
    fontSize: '14px',
    fontWeight: '600',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  };

  const addButtonStyle = {
    background: '#B58AF6',
    color: '#000',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  const testListStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  };

  const testItemStyle = (isSelected, status) => ({
    background: isSelected ? 'rgba(181, 138, 246, 0.15)' : 'transparent',
    border: `1px solid ${isSelected ? '#B58AF6' : '#333'}`,
    borderRadius: '6px',
    padding: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  });

  const testNameStyle = {
    fontSize: '14px',
    fontWeight: '600',
    color: '#fff',
    marginBottom: '4px'
  };

  const testMetaStyle = {
    fontSize: '12px',
    color: '#888',
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  };

  const statusBadgeStyle = (status) => ({
    display: 'inline-block',
    padding: '2px 6px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: '600',
    background: status === 'active' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(100, 116, 139, 0.2)',
    color: status === 'active' ? '#22c55e' : '#94a3b8'
  });

  const mainContentStyle = {
    background: '#1B1B1F',
    borderRadius: '8px',
    padding: '30px'
  };

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#888'
  };

  const variantsHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  };

  const variantsSectionTitleStyle = {
    fontSize: '18px',
    fontWeight: '600',
    color: '#fff'
  };

  const variantsGridStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  };

  const variantCardStyle = (isWinner) => ({
    background: isWinner ? 'rgba(181, 138, 246, 0.1)' : '#141416',
    border: `2px solid ${isWinner ? '#B58AF6' : '#2A2A2E'}`,
    borderRadius: '8px',
    padding: '20px'
  });

  const variantHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '15px'
  };

  const variantTitleStyle = {
    fontSize: '16px',
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    marginRight: '15px'
  };

  const winnerBadgeStyle = {
    background: 'linear-gradient(135deg, #B58AF6 0%, #8B5CF6 100%)',
    color: '#000',
    padding: '4px 10px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '700',
    marginBottom: '10px',
    display: 'inline-block'
  };

  const metricsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '15px',
    marginBottom: '15px'
  };

  const metricBoxStyle = {
    background: '#1B1B1F',
    padding: '12px',
    borderRadius: '6px'
  };

  const metricLabelStyle = {
    fontSize: '11px',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '4px'
  };

  const metricInputStyle = {
    width: '100%',
    background: '#141416',
    border: '1px solid #333',
    borderRadius: '4px',
    padding: '8px',
    color: '#fff',
    fontSize: '14px',
    fontWeight: '600'
  };

  const metricValueStyle = {
    fontSize: '18px',
    fontWeight: '700',
    color: '#fff'
  };

  const ctrStyle = (ctr) => {
    const value = parseFloat(ctr);
    let color = '#888';
    if (value >= 8) color = '#22c55e';
    else if (value >= 5) color = '#eab308';
    else if (value >= 2) color = '#f97316';
    return { fontSize: '18px', fontWeight: '700', color };
  };

  const deleteVariantButtonStyle = {
    background: 'rgba(239, 68, 68, 0.2)',
    color: '#ef4444',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  const insightsStyle = {
    marginTop: '30px',
    background: '#141416',
    border: '1px solid #2A2A2E',
    borderRadius: '8px',
    padding: '20px'
  };

  const insightsTitleStyle = {
    fontSize: '16px',
    fontWeight: '600',
    color: '#fff',
    marginBottom: '15px'
  };

  const patternListStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  };

  const patternItemStyle = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px'
  };

  const patternBadgeStyle = {
    background: 'rgba(181, 138, 246, 0.2)',
    color: '#B58AF6',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600',
    whiteSpace: 'nowrap'
  };

  const patternReasonStyle = {
    fontSize: '14px',
    color: '#ccc'
  };

  const modalOverlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  };

  const modalStyle = {
    background: '#1B1B1F',
    borderRadius: '8px',
    padding: '30px',
    maxWidth: '500px',
    width: '90%'
  };

  const modalTitleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: '#fff',
    marginBottom: '20px'
  };

  const formGroupStyle = {
    marginBottom: '15px'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#ccc',
    marginBottom: '6px'
  };

  const inputStyle = {
    width: '100%',
    background: '#141416',
    border: '1px solid #333',
    borderRadius: '4px',
    padding: '10px',
    color: '#fff',
    fontSize: '14px'
  };

  const formActionsStyle = {
    display: 'flex',
    gap: '10px',
    justifyContent: 'flex-end',
    marginTop: '20px'
  };

  const cancelButtonStyle = {
    background: 'transparent',
    border: '1px solid #333',
    color: '#ccc',
    padding: '10px 20px',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  const submitButtonStyle = {
    background: '#B58AF6',
    color: '#000',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  const testActionsStyle = {
    display: 'flex',
    gap: '10px',
    marginTop: '20px'
  };

  const actionButtonStyle = (variant) => ({
    background: variant === 'complete' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
    color: variant === 'complete' ? '#22c55e' : '#ef4444',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer'
  });

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={titleStyle}>Title Split Testing Tracker</div>
        <div style={subtitleStyle}>
          Track multiple title variations for the same video. Compare CTR performance, identify winning patterns, and make data-driven decisions.
        </div>
      </div>

      {tests.length === 0 ? (
        <div style={emptyStateStyle}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>📊</div>
          <div style={{ fontSize: '18px', fontWeight: '600', color: '#fff', marginBottom: '8px' }}>
            No Split Tests Yet
          </div>
          <div style={{ fontSize: '14px', marginBottom: '20px' }}>
            Create your first split test to start tracking title variations and their performance.
          </div>
          <button style={addButtonStyle} onClick={() => setShowAddTest(true)}>
            Create Test
          </button>
        </div>
      ) : (
        <div style={layoutStyle}>
          {/* Sidebar */}
          <div style={sidebarStyle}>
            <div style={sidebarHeaderStyle}>
              <div style={sidebarTitleStyle}>Tests</div>
              <button style={addButtonStyle} onClick={() => setShowAddTest(true)}>
                + New
              </button>
            </div>
            <div style={testListStyle}>
              {tests.map(test => (
                <div
                  key={test.id}
                  style={testItemStyle(selectedTest === test.id, test.status)}
                  onClick={() => setSelectedTest(test.id)}
                >
                  <div style={testNameStyle}>{test.videoName}</div>
                  <div style={testMetaStyle}>
                    <span style={statusBadgeStyle(test.status)}>{test.status}</span>
                    <span>{test.variants.length} variants</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div style={mainContentStyle}>
            {currentTest ? (
              <>
                <div style={variantsHeaderStyle}>
                  <div>
                    <div style={variantsSectionTitleStyle}>{currentTest.videoName}</div>
                    {currentTest.videoUrl && (
                      <a 
                        href={currentTest.videoUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ fontSize: '13px', color: '#B58AF6', textDecoration: 'none' }}
                      >
                        View Video →
                      </a>
                    )}
                  </div>
                  <button style={addButtonStyle} onClick={() => setShowAddVariant(true)}>
                    + Add Variant
                  </button>
                </div>

                {currentTest.variants.length === 0 ? (
                  <div style={{ ...emptyStateStyle, padding: '40px 20px' }}>
                    <div style={{ fontSize: '14px', color: '#888' }}>
                      No title variants yet. Add your first variant to start tracking.
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={variantsGridStyle}>
                      {currentTest.variants.map(variant => {
                        const winner = getWinner(currentTest.variants);
                        const isWinner = winner && winner.id === variant.id;
                        const ctr = calculateCTR(variant.clicks, variant.impressions);
                        
                        return (
                          <div key={variant.id} style={variantCardStyle(isWinner)}>
                            {isWinner && (
                              <div style={winnerBadgeStyle}>🏆 WINNING VARIANT</div>
                            )}
                            <div style={variantHeaderStyle}>
                              <div style={variantTitleStyle}>{variant.title}</div>
                              <button 
                                style={deleteVariantButtonStyle}
                                onClick={() => deleteVariant(currentTest.id, variant.id)}
                              >
                                Delete
                              </button>
                            </div>
                            
                            <div style={metricsGridStyle}>
                              <div style={metricBoxStyle}>
                                <div style={metricLabelStyle}>Impressions</div>
                                <input
                                  type="number"
                                  value={variant.impressions}
                                  onChange={(e) => updateVariantMetrics(currentTest.id, variant.id, 'impressions', e.target.value)}
                                  style={metricInputStyle}
                                />
                              </div>
                              <div style={metricBoxStyle}>
                                <div style={metricLabelStyle}>Clicks</div>
                                <input
                                  type="number"
                                  value={variant.clicks}
                                  onChange={(e) => updateVariantMetrics(currentTest.id, variant.id, 'clicks', e.target.value)}
                                  style={metricInputStyle}
                                />
                              </div>
                              <div style={metricBoxStyle}>
                                <div style={metricLabelStyle}>CTR</div>
                                <div style={ctrStyle(ctr)}>{ctr}%</div>
                              </div>
                              <div style={metricBoxStyle}>
                                <div style={metricLabelStyle}>Views</div>
                                <input
                                  type="number"
                                  value={variant.views}
                                  onChange={(e) => updateVariantMetrics(currentTest.id, variant.id, 'views', e.target.value)}
                                  style={metricInputStyle}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {currentTest.variants.length >= 2 && getWinner(currentTest.variants) && (
                      <div style={insightsStyle}>
                        <div style={insightsTitleStyle}>📈 Winning Patterns</div>
                        {analyzePatterns(currentTest.variants).length > 0 ? (
                          <div style={patternListStyle}>
                            {analyzePatterns(currentTest.variants).map((pattern, idx) => (
                              <div key={idx} style={patternItemStyle}>
                                <div style={patternBadgeStyle}>{pattern.pattern}</div>
                                <div style={patternReasonStyle}>{pattern.reason}</div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ fontSize: '14px', color: '#888' }}>
                            Not enough data yet to identify clear patterns.
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                <div style={testActionsStyle}>
                  {currentTest.status === 'active' && (
                    <button 
                      style={actionButtonStyle('complete')}
                      onClick={() => markAsComplete(currentTest.id)}
                    >
                      Mark as Complete
                    </button>
                  )}
                  <button 
                    style={actionButtonStyle('delete')}
                    onClick={() => deleteTest(currentTest.id)}
                  >
                    Delete Test
                  </button>
                </div>
              </>
            ) : (
              <div style={emptyStateStyle}>
                Select a test from the sidebar to view details
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Test Modal */}
      {showAddTest && (
        <div style={modalOverlayStyle} onClick={() => setShowAddTest(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalTitleStyle}>New Split Test</div>
            <form onSubmit={addTest}>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Video Name *</label>
                <input
                  type="text"
                  name="videoName"
                  required
                  placeholder="e.g., Q4 Product Launch"
                  style={inputStyle}
                />
              </div>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Video URL (optional)</label>
                <input
                  type="url"
                  name="videoUrl"
                  placeholder="https://youtube.com/watch?v=..."
                  style={inputStyle}
                />
              </div>
              <div style={formActionsStyle}>
                <button type="button" style={cancelButtonStyle} onClick={() => setShowAddTest(false)}>
                  Cancel
                </button>
                <button type="submit" style={submitButtonStyle}>
                  Create Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Variant Modal */}
      {showAddVariant && (
        <div style={modalOverlayStyle} onClick={() => setShowAddVariant(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalTitleStyle}>Add Title Variant</div>
            <form onSubmit={addVariant}>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Title *</label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="Enter the title variation"
                  style={inputStyle}
                />
              </div>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Impressions (optional)</label>
                <input
                  type="number"
                  name="impressions"
                  defaultValue={0}
                  style={inputStyle}
                />
              </div>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Clicks (optional)</label>
                <input
                  type="number"
                  name="clicks"
                  defaultValue={0}
                  style={inputStyle}
                />
              </div>
              <div style={formGroupStyle}>
                <label style={labelStyle}>Views (optional)</label>
                <input
                  type="number"
                  name="views"
                  defaultValue={0}
                  style={inputStyle}
                />
              </div>
              <div style={formActionsStyle}>
                <button type="button" style={cancelButtonStyle} onClick={() => setShowAddVariant(false)}>
                  Cancel
                </button>
                <button type="submit" style={submitButtonStyle}>
                  Add Variant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TitleSplitTestingTracker;
