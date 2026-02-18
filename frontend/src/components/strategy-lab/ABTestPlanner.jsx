import React, { useState, useEffect } from 'react';

const ABTestPlanner = () => {
  const [tests, setTests] = useState([]);
  const [showNewTest, setShowNewTest] = useState(false);
  
  // New test form state
  const [formData, setFormData] = useState({
    videoTopic: '',
    variantA: '',
    variantB: '',
    testType: 'title', // title, thumbnail, both
    expectedCTR: 8, // baseline CTR %
    minimumDetectableDiff: 20, // % improvement to detect
    confidenceLevel: 95 // 90, 95, or 99%
  });

  // Load tests from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('ab_tests');
    if (saved) {
      setTests(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage whenever tests change
  useEffect(() => {
    if (tests.length > 0) {
      localStorage.setItem('ab_tests', JSON.stringify(tests));
    }
  }, [tests]);

  // Calculate required sample size using power analysis
  const calculateSampleSize = (baselineCTR, minDiff, confidence) => {
    const p1 = baselineCTR / 100;
    const p2 = p1 * (1 + minDiff / 100);
    
    // Z-scores for common confidence levels
    const zScores = {
      90: 1.645,
      95: 1.96,
      99: 2.576
    };
    
    const z = zScores[confidence];
    const power = 0.8; // 80% power (industry standard)
    const zPower = 0.84; // z-score for 80% power
    
    const pooledP = (p1 + p2) / 2;
    const numerator = Math.pow(z * Math.sqrt(2 * pooledP * (1 - pooledP)) + 
                               zPower * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2);
    const denominator = Math.pow(p2 - p1, 2);
    
    const sampleSize = Math.ceil(numerator / denominator);
    
    // Add 10% buffer for edge cases
    return Math.ceil(sampleSize * 1.1);
  };

  // Calculate statistical significance for test results
  const calculateSignificance = (test) => {
    if (!test.results) return null;

    const { impressionsA, clicksA, impressionsB, clicksB } = test.results;
    
    if (!impressionsA || !impressionsB) return null;

    const ctrA = (clicksA / impressionsA) * 100;
    const ctrB = (clicksB / impressionsB) * 100;
    const improvement = ((ctrB - ctrA) / ctrA) * 100;

    // Calculate z-score for two-proportion test
    const p1 = clicksA / impressionsA;
    const p2 = clicksB / impressionsB;
    const pooledP = (clicksA + clicksB) / (impressionsA + impressionsB);
    
    const se = Math.sqrt(pooledP * (1 - pooledP) * (1/impressionsA + 1/impressionsB));
    const zScore = (p2 - p1) / se;
    
    // Determine significance at different levels
    let significant = false;
    let confidenceLevel = 0;
    
    if (Math.abs(zScore) >= 2.576) {
      significant = true;
      confidenceLevel = 99;
    } else if (Math.abs(zScore) >= 1.96) {
      significant = true;
      confidenceLevel = 95;
    } else if (Math.abs(zScore) >= 1.645) {
      significant = true;
      confidenceLevel = 90;
    }

    const winner = ctrB > ctrA ? 'B' : (ctrA > ctrB ? 'A' : 'tie');

    return {
      ctrA: ctrA.toFixed(2),
      ctrB: ctrB.toFixed(2),
      improvement: improvement.toFixed(1),
      significant,
      confidenceLevel,
      winner,
      zScore: zScore.toFixed(3),
      sampleSize: impressionsA + impressionsB
    };
  };

  const handleCreateTest = () => {
    const sampleSize = calculateSampleSize(
      formData.expectedCTR,
      formData.minimumDetectableDiff,
      formData.confidenceLevel
    );

    const newTest = {
      id: Date.now(),
      ...formData,
      sampleSize,
      createdAt: Date.now(),
      status: 'planning', // planning, running, completed
      results: null
    };

    setTests([newTest, ...tests]);
    setFormData({
      videoTopic: '',
      variantA: '',
      variantB: '',
      testType: 'title',
      expectedCTR: 8,
      minimumDetectableDiff: 20,
      confidenceLevel: 95
    });
    setShowNewTest(false);
  };

  const startTest = (id) => {
    setTests(tests.map(t => 
      t.id === id ? { ...t, status: 'running', startedAt: Date.now() } : t
    ));
  };

  const addResults = (id, impressionsA, clicksA, impressionsB, clicksB) => {
    setTests(tests.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status: 'completed',
          completedAt: Date.now(),
          results: { impressionsA, clicksA, impressionsB, clicksB }
        };
      }
      return t;
    }));
  };

  const deleteTest = (id) => {
    if (confirm('Delete this test? This cannot be undone.')) {
      const updated = tests.filter(t => t.id !== id);
      setTests(updated);
      localStorage.setItem('ab_tests', JSON.stringify(updated));
    }
  };

  // Styles
  const containerStyle = {
    padding: '32px',
    backgroundColor: '#141416',
    minHeight: '100vh'
  };

  const headerStyle = {
    marginBottom: '24px'
  };

  const titleStyle = {
    fontSize: '32px',
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: '8px',
    fontFamily: '"Bebas Neue", sans-serif',
    letterSpacing: '0.5px'
  };

  const descStyle = {
    fontSize: '15px',
    color: '#9ca3af',
    lineHeight: '1.6'
  };

  const newButtonStyle = {
    padding: '12px 24px',
    backgroundColor: '#B58AF6',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    marginBottom: '24px',
    transition: 'all 0.2s'
  };

  const formContainerStyle = {
    backgroundColor: '#1B1B1F',
    padding: '24px',
    borderRadius: '8px',
    marginBottom: '24px',
    border: '1px solid #2a2a2e'
  };

  const formTitleStyle = {
    fontSize: '18px',
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: '20px'
  };

  const inputGroupStyle = {
    marginBottom: '16px'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    color: '#d1d5db',
    marginBottom: '6px',
    fontWeight: '500'
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: '#141416',
    border: '1px solid #2a2a2e',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '14px',
    boxSizing: 'border-box'
  };

  const selectStyle = {
    ...inputStyle,
    cursor: 'pointer'
  };

  const buttonGroupStyle = {
    display: 'flex',
    gap: '12px',
    marginTop: '20px'
  };

  const primaryButtonStyle = {
    padding: '10px 20px',
    backgroundColor: '#B58AF6',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  const secondaryButtonStyle = {
    ...primaryButtonStyle,
    backgroundColor: '#2a2a2e',
    color: '#d1d5db'
  };

  const testCardStyle = {
    backgroundColor: '#1B1B1F',
    padding: '24px',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #2a2a2e'
  };

  const testHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px'
  };

  const testTopicStyle = {
    fontSize: '18px',
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: '4px'
  };

  const statusBadgeStyle = (status) => ({
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600',
    backgroundColor: status === 'completed' ? '#10b981' : 
                     status === 'running' ? '#3b82f6' : '#6b7280',
    color: '#ffffff'
  });

  const variantStyle = {
    marginBottom: '12px'
  };

  const variantLabelStyle = {
    fontSize: '12px',
    color: '#9ca3af',
    marginBottom: '4px',
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: '0.5px'
  };

  const variantTextStyle = {
    fontSize: '15px',
    color: '#ffffff',
    lineHeight: '1.5'
  };

  const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '12px',
    marginTop: '16px',
    padding: '16px',
    backgroundColor: '#141416',
    borderRadius: '6px'
  };

  const statStyle = {
    textAlign: 'center'
  };

  const statLabelStyle = {
    fontSize: '12px',
    color: '#9ca3af',
    marginBottom: '4px'
  };

  const statValueStyle = {
    fontSize: '18px',
    fontWeight: '700',
    color: '#ffffff'
  };

  const actionButtonStyle = {
    padding: '8px 16px',
    backgroundColor: '#2a2a2e',
    color: '#d1d5db',
    border: 'none',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    marginRight: '8px',
    marginTop: '12px'
  };

  const deleteButtonStyle = {
    ...actionButtonStyle,
    backgroundColor: '#991b1b',
    color: '#ffffff'
  };

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#9ca3af'
  };

  const emptyIconStyle = {
    fontSize: '48px',
    marginBottom: '16px'
  };

  const emptyTitleStyle = {
    fontSize: '18px',
    fontWeight: '600',
    color: '#d1d5db',
    marginBottom: '8px'
  };

  const emptyDescStyle = {
    fontSize: '14px',
    lineHeight: '1.6',
    maxWidth: '400px',
    margin: '0 auto'
  };

  const resultsFormStyle = {
    backgroundColor: '#141416',
    padding: '16px',
    borderRadius: '6px',
    marginTop: '12px'
  };

  const resultsGridStyle = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '12px'
  };

  const smallInputStyle = {
    ...inputStyle,
    padding: '8px 10px',
    fontSize: '13px'
  };

  const TestResultsForm = ({ test, onSubmit }) => {
    const [formState, setFormState] = useState({
      impressionsA: '',
      clicksA: '',
      impressionsB: '',
      clicksB: ''
    });

    const handleSubmit = () => {
      onSubmit(
        test.id,
        parseInt(formState.impressionsA),
        parseInt(formState.clicksA),
        parseInt(formState.impressionsB),
        parseInt(formState.clicksB)
      );
    };

    return (
      <div style={resultsFormStyle}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#ffffff', marginBottom: '12px' }}>
          Enter Test Results
        </div>
        <div style={resultsGridStyle}>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>Variant A Impressions</label>
            <input
              type="number"
              style={smallInputStyle}
              value={formState.impressionsA}
              onChange={e => setFormState({...formState, impressionsA: e.target.value})}
              placeholder="1000"
            />
          </div>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>Variant A Clicks</label>
            <input
              type="number"
              style={smallInputStyle}
              value={formState.clicksA}
              onChange={e => setFormState({...formState, clicksA: e.target.value})}
              placeholder="80"
            />
          </div>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>Variant B Impressions</label>
            <input
              type="number"
              style={smallInputStyle}
              value={formState.impressionsB}
              onChange={e => setFormState({...formState, impressionsB: e.target.value})}
              placeholder="1000"
            />
          </div>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>Variant B Clicks</label>
            <input
              type="number"
              style={smallInputStyle}
              value={formState.clicksB}
              onChange={e => setFormState({...formState, clicksB: e.target.value})}
              placeholder="96"
            />
          </div>
        </div>
        <button style={primaryButtonStyle} onClick={handleSubmit}>
          Calculate Results
        </button>
      </div>
    );
  };

  const ResultsDisplay = ({ results }) => {
    const improvementColor = results.improvement > 0 ? '#10b981' : '#ef4444';
    const significantColor = results.significant ? '#10b981' : '#f59e0b';

    return (
      <div style={{ marginTop: '16px' }}>
        <div style={{
          padding: '16px',
          backgroundColor: '#141416',
          borderRadius: '6px',
          border: `2px solid ${results.significant ? '#10b981' : '#f59e0b'}`
        }}>
          <div style={{
            fontSize: '16px',
            fontWeight: '700',
            color: '#ffffff',
            marginBottom: '12px',
            textAlign: 'center'
          }}>
            {results.significant ? 
              `✓ Winner: Variant ${results.winner.toUpperCase()} (${results.confidenceLevel}% confidence)` :
              '⚠️ No Statistically Significant Winner'
            }
          </div>
          
          <div style={statsGridStyle}>
            <div style={statStyle}>
              <div style={statLabelStyle}>Variant A CTR</div>
              <div style={statValueStyle}>{results.ctrA}%</div>
            </div>
            <div style={statStyle}>
              <div style={statLabelStyle}>Variant B CTR</div>
              <div style={statValueStyle}>{results.ctrB}%</div>
            </div>
            <div style={statStyle}>
              <div style={statLabelStyle}>Improvement</div>
              <div style={{ ...statValueStyle, color: improvementColor }}>
                {results.improvement > 0 ? '+' : ''}{results.improvement}%
              </div>
            </div>
            <div style={statStyle}>
              <div style={statLabelStyle}>Sample Size</div>
              <div style={statValueStyle}>{results.sampleSize.toLocaleString()}</div>
            </div>
          </div>

          <div style={{
            marginTop: '12px',
            padding: '12px',
            backgroundColor: '#1B1B1F',
            borderRadius: '4px',
            fontSize: '13px',
            color: '#d1d5db',
            lineHeight: '1.6'
          }}>
            <strong style={{ color: significantColor }}>Statistical Analysis:</strong><br />
            {results.significant ? (
              <>
                The difference is statistically significant at the <strong>{results.confidenceLevel}%</strong> confidence level 
                (z-score: {results.zScore}). You can confidently roll out Variant {results.winner.toUpperCase()} to 100% of traffic.
              </>
            ) : (
              <>
                The difference is NOT statistically significant (z-score: {results.zScore}). 
                This could be random noise. Consider: (1) running the test longer to collect more data, 
                (2) testing a more dramatic variant, or (3) keeping your current version.
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div style={titleStyle}>A/B Test Planner</div>
        <div style={descStyle}>
          Plan statistically valid A/B tests, calculate required sample sizes, and determine winners with confidence.
        </div>
      </div>

      <button
        style={newButtonStyle}
        onClick={() => setShowNewTest(!showNewTest)}
        onMouseEnter={e => e.target.style.backgroundColor = '#9f6ee0'}
        onMouseLeave={e => e.target.style.backgroundColor = '#B58AF6'}
      >
        {showNewTest ? '− Cancel' : '+ New A/B Test'}
      </button>

      {showNewTest && (
        <div style={formContainerStyle}>
          <div style={formTitleStyle}>Plan New Test</div>
          
          <div style={inputGroupStyle}>
            <label style={labelStyle}>Video Topic / Test Name</label>
            <input
              type="text"
              style={inputStyle}
              value={formData.videoTopic}
              onChange={e => setFormData({...formData, videoTopic: e.target.value})}
              placeholder="e.g., iPhone 17 Review, Morning Routine Tips"
            />
          </div>

          <div style={inputGroupStyle}>
            <label style={labelStyle}>Test Type</label>
            <select
              style={selectStyle}
              value={formData.testType}
              onChange={e => setFormData({...formData, testType: e.target.value})}
            >
              <option value="title">Title Only</option>
              <option value="thumbnail">Thumbnail Only</option>
              <option value="both">Title + Thumbnail</option>
            </select>
          </div>

          <div style={inputGroupStyle}>
            <label style={labelStyle}>
              Variant A ({formData.testType === 'title' ? 'Title' : formData.testType === 'thumbnail' ? 'Description' : 'Title + Thumbnail'})
            </label>
            <input
              type="text"
              style={inputStyle}
              value={formData.variantA}
              onChange={e => setFormData({...formData, variantA: e.target.value})}
              placeholder={formData.testType === 'title' ? 'Current title' : 'Brief thumbnail description'}
            />
          </div>

          <div style={inputGroupStyle}>
            <label style={labelStyle}>
              Variant B ({formData.testType === 'title' ? 'Title' : formData.testType === 'thumbnail' ? 'Description' : 'Title + Thumbnail'})
            </label>
            <input
              type="text"
              style={inputStyle}
              value={formData.variantB}
              onChange={e => setFormData({...formData, variantB: e.target.value})}
              placeholder={formData.testType === 'title' ? 'Test title' : 'Brief thumbnail description'}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Expected Baseline CTR (%)</label>
              <input
                type="number"
                style={inputStyle}
                value={formData.expectedCTR}
                onChange={e => setFormData({...formData, expectedCTR: parseFloat(e.target.value)})}
                min="1"
                max="20"
                step="0.5"
              />
            </div>

            <div style={inputGroupStyle}>
              <label style={labelStyle}>Min Detectable Diff (%)</label>
              <input
                type="number"
                style={inputStyle}
                value={formData.minimumDetectableDiff}
                onChange={e => setFormData({...formData, minimumDetectableDiff: parseFloat(e.target.value)})}
                min="5"
                max="100"
                step="5"
              />
            </div>

            <div style={inputGroupStyle}>
              <label style={labelStyle}>Confidence Level</label>
              <select
                style={selectStyle}
                value={formData.confidenceLevel}
                onChange={e => setFormData({...formData, confidenceLevel: parseInt(e.target.value)})}
              >
                <option value="90">90%</option>
                <option value="95">95% (recommended)</option>
                <option value="99">99%</option>
              </select>
            </div>
          </div>

          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#141416',
            borderRadius: '6px',
            fontSize: '13px',
            color: '#d1d5db'
          }}>
            <strong style={{ color: '#B58AF6' }}>Sample Size Required:</strong>{' '}
            {calculateSampleSize(formData.expectedCTR, formData.minimumDetectableDiff, formData.confidenceLevel).toLocaleString()} impressions per variant
            <br />
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>
              (This is the minimum traffic needed to detect a {formData.minimumDetectableDiff}% improvement with {formData.confidenceLevel}% confidence)
            </span>
          </div>

          <div style={buttonGroupStyle}>
            <button
              style={primaryButtonStyle}
              onClick={handleCreateTest}
              disabled={!formData.videoTopic || !formData.variantA || !formData.variantB}
            >
              Create Test Plan
            </button>
            <button style={secondaryButtonStyle} onClick={() => setShowNewTest(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {tests.length === 0 && !showNewTest ? (
        <div style={emptyStateStyle}>
          <div style={emptyIconStyle}>📊</div>
          <div style={emptyTitleStyle}>No A/B Tests Yet</div>
          <div style={emptyDescStyle}>
            Create your first test plan to calculate required sample sizes and track results with statistical significance.
          </div>
        </div>
      ) : (
        <div>
          {tests.map(test => {
            const results = test.results ? calculateSignificance(test) : null;
            
            return (
              <div key={test.id} style={testCardStyle}>
                <div style={testHeaderStyle}>
                  <div>
                    <div style={testTopicStyle}>{test.videoTopic}</div>
                    <div style={{ fontSize: '13px', color: '#9ca3af' }}>
                      {test.testType === 'title' ? 'Title Test' : 
                       test.testType === 'thumbnail' ? 'Thumbnail Test' : 'Title + Thumbnail Test'}
                    </div>
                  </div>
                  <span style={statusBadgeStyle(test.status)}>
                    {test.status === 'planning' ? 'PLANNING' : 
                     test.status === 'running' ? 'RUNNING' : 'COMPLETED'}
                  </span>
                </div>

                <div style={variantStyle}>
                  <div style={variantLabelStyle}>Variant A</div>
                  <div style={variantTextStyle}>{test.variantA}</div>
                </div>

                <div style={variantStyle}>
                  <div style={variantLabelStyle}>Variant B</div>
                  <div style={variantTextStyle}>{test.variantB}</div>
                </div>

                <div style={statsGridStyle}>
                  <div style={statStyle}>
                    <div style={statLabelStyle}>Sample Size Needed</div>
                    <div style={statValueStyle}>{test.sampleSize.toLocaleString()}</div>
                  </div>
                  <div style={statStyle}>
                    <div style={statLabelStyle}>Min Detectable Diff</div>
                    <div style={statValueStyle}>{test.minimumDetectableDiff}%</div>
                  </div>
                  <div style={statStyle}>
                    <div style={statLabelStyle}>Confidence Level</div>
                    <div style={statValueStyle}>{test.confidenceLevel}%</div>
                  </div>
                  <div style={statStyle}>
                    <div style={statLabelStyle}>Expected CTR</div>
                    <div style={statValueStyle}>{test.expectedCTR}%</div>
                  </div>
                </div>

                {test.status === 'planning' && (
                  <button style={actionButtonStyle} onClick={() => startTest(test.id)}>
                    Mark as Running
                  </button>
                )}

                {test.status === 'running' && !test.results && (
                  <TestResultsForm test={test} onSubmit={addResults} />
                )}

                {results && <ResultsDisplay results={results} />}

                <button style={deleteButtonStyle} onClick={() => deleteTest(test.id)}>
                  Delete Test
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ABTestPlanner;
