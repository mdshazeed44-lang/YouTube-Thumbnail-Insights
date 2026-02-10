import React, { useState, useEffect } from 'react'

const MyChannel = () => {
  const [tests, setTests] = useState([])
  const [filteredTests, setFilteredTests] = useState([])
  const [activeFilter, setActiveFilter] = useState('all')
  const [showNewTestForm, setShowNewTestForm] = useState(false)
  const [formulaPerformance, setFormulaPerformance] = useState([])
  const [expandedTest, setExpandedTest] = useState(null)
  const [loading, setLoading] = useState(true)

  // New test form state
  const [newTest, setNewTest] = useState({
    video_url: '',
    video_title: '',
    niche: '',
    notes: '',
    variants: [{ variant_label: 'A', title_text: '', formula_tag: '', file: null }]
  })

  useEffect(() => {
    fetchTests()
    fetchFormulaPerformance()
  }, [])

  useEffect(() => {
    filterTests()
  }, [tests, activeFilter])

  const fetchTests = async () => {
    try {
      const res = await fetch('/api/my-channel/tests')
      const data = await res.json()
      setTests(data)
    } catch (error) {
      console.error('Error fetching tests:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchFormulaPerformance = async () => {
    try {
      const res = await fetch('/api/my-channel/formula-performance')
      const data = await res.json()
      setFormulaPerformance(data)
    } catch (error) {
      console.error('Error fetching formula performance:', error)
    }
  }

  const filterTests = () => {
    if (activeFilter === 'all') {
      setFilteredTests(tests)
    } else {
      setFilteredTests(tests.filter(t => t.status === activeFilter))
    }
  }

  const handleCreateTest = async () => {
    try {
      const res = await fetch('/api/my-channel/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTest)
      })
      
      const createdTest = await res.json()

      // Upload screenshots for variants that have files
      for (let i = 0; i < newTest.variants.length; i++) {
        const variant = newTest.variants[i]
        if (variant.file) {
          const formData = new FormData()
          formData.append('file', variant.file)
          formData.append('variant_id', createdTest.variants[i].id)
          formData.append('screenshot_type', 'thumbnail')

          await fetch(`/api/my-channel/tests/${createdTest.id}/screenshots`, {
            method: 'POST',
            body: formData
          })
        }
      }

      setShowNewTestForm(false)
      resetForm()
      fetchTests()
    } catch (error) {
      console.error('Error creating test:', error)
      alert('Failed to create test')
    }
  }

  const resetForm = () => {
    setNewTest({
      video_url: '',
      video_title: '',
      niche: '',
      notes: '',
      variants: [{ variant_label: 'A', title_text: '', formula_tag: '', file: null }]
    })
  }

  const addVariant = () => {
    const labels = ['A', 'B', 'C', 'D', 'E']
    const nextLabel = labels[newTest.variants.length]
    if (nextLabel) {
      setNewTest({
        ...newTest,
        variants: [...newTest.variants, { variant_label: nextLabel, title_text: '', formula_tag: '', file: null }]
      })
    }
  }

  const updateVariant = (index, field, value) => {
    const updated = [...newTest.variants]
    updated[index][field] = value
    setNewTest({ ...newTest, variants: updated })
  }

  const updateTestStatus = async (testId, status) => {
    try {
      await fetch(`/api/my-channel/tests/${testId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      fetchTests()
      fetchFormulaPerformance()
    } catch (error) {
      console.error('Error updating test:', error)
    }
  }

  const updateVariantMetrics = async (testId, variantId, metrics) => {
    try {
      await fetch(`/api/my-channel/tests/${testId}/variants/${variantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metrics)
      })
      fetchTests()
    } catch (error) {
      console.error('Error updating variant:', error)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      active: { emoji: '🟢', color: '#10b981', text: 'Active' },
      completed: { emoji: '✅', color: '#8b5cf6', text: 'Completed' },
      abandoned: { emoji: '⚫', color: '#6b7280', text: 'Abandoned' }
    }
    const badge = badges[status] || badges.active
    
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 12px',
        borderRadius: '12px',
        background: `${badge.color}20`,
        color: badge.color,
        fontSize: '13px',
        fontWeight: 600
      }}>
        {badge.emoji} {badge.text}
      </span>
    )
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    })
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '48px', color: '#9ca3af' }}>Loading...</div>
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ 
          fontSize: 32, 
          fontWeight: 700, 
          color: '#fff', 
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          📺 My Channel Tests
        </h1>
        <p style={{ color: '#9ca3af', fontSize: 15 }}>
          Track your title & thumbnail A/B tests, measure performance, and learn what works
        </p>
      </div>

      {/* Filter Tabs & New Test Button */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 24 
      }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { key: 'all', label: 'All Tests' },
            { key: 'active', label: 'Active' },
            { key: 'completed', label: 'Completed' }
          ].map(filter => (
            <button
              key={filter.key}
              onClick={() => setActiveFilter(filter.key)}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: 'none',
                background: activeFilter === filter.key ? '#a855f7' : '#1a1a2e',
                color: activeFilter === filter.key ? '#fff' : '#9ca3af',
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowNewTestForm(!showNewTestForm)}
          style={{
            padding: '10px 20px',
            borderRadius: 8,
            border: 'none',
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            color: '#fff',
            fontWeight: 600,
            fontSize: 15,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          {showNewTestForm ? '✕ Cancel' : '+ New Test'}
        </button>
      </div>

      {/* New Test Form */}
      {showNewTestForm && (
        <div style={{
          background: '#1a1a2e',
          borderRadius: 12,
          padding: 24,
          marginBottom: 24,
          border: '1px solid #2a2a3e'
        }}>
          <h3 style={{ color: '#fff', marginBottom: 20, fontSize: 18, fontWeight: 600 }}>
            Create New Test
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <input
              type="text"
              placeholder="Video URL (optional)"
              value={newTest.video_url}
              onChange={(e) => setNewTest({ ...newTest, video_url: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 8,
                border: '1px solid #2a2a3e',
                background: '#0a0a12',
                color: '#fff',
                fontSize: 14
              }}
            />

            <input
              type="text"
              placeholder="Video Title"
              value={newTest.video_title}
              onChange={(e) => setNewTest({ ...newTest, video_title: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 8,
                border: '1px solid #2a2a3e',
                background: '#0a0a12',
                color: '#fff',
                fontSize: 14
              }}
            />

            <input
              type="text"
              placeholder="Niche"
              value={newTest.niche}
              onChange={(e) => setNewTest({ ...newTest, niche: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 8,
                border: '1px solid #2a2a3e',
                background: '#0a0a12',
                color: '#fff',
                fontSize: 14
              }}
            />

            {/* Variants */}
            <div style={{ marginTop: 12 }}>
              <h4 style={{ color: '#fff', marginBottom: 12, fontSize: 15, fontWeight: 600 }}>
                Variants
              </h4>

              {newTest.variants.map((variant, idx) => (
                <div key={idx} style={{
                  background: '#0a0a12',
                  padding: 16,
                  borderRadius: 8,
                  marginBottom: 12,
                  border: '1px solid #2a2a3e'
                }}>
                  <div style={{ 
                    color: '#a855f7', 
                    fontWeight: 600, 
                    marginBottom: 8,
                    fontSize: 14 
                  }}>
                    Variant {variant.variant_label}
                  </div>

                  <input
                    type="text"
                    placeholder="Title text"
                    value={variant.title_text}
                    onChange={(e) => updateVariant(idx, 'title_text', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: 6,
                      border: '1px solid #2a2a3e',
                      background: '#1a1a2e',
                      color: '#fff',
                      fontSize: 14,
                      marginBottom: 8
                    }}
                  />

                  <input
                    type="text"
                    placeholder="Formula tag (e.g., number-list, how-to)"
                    value={variant.formula_tag}
                    onChange={(e) => updateVariant(idx, 'formula_tag', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: 6,
                      border: '1px solid #2a2a3e',
                      background: '#1a1a2e',
                      color: '#fff',
                      fontSize: 14,
                      marginBottom: 8
                    }}
                  />

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => updateVariant(idx, 'file', e.target.files[0])}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: 6,
                      border: '1px solid #2a2a3e',
                      background: '#1a1a2e',
                      color: '#9ca3af',
                      fontSize: 14
                    }}
                  />
                </div>
              ))}

              {newTest.variants.length < 5 && (
                <button
                  onClick={addVariant}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: '1px dashed #2a2a3e',
                    background: 'transparent',
                    color: '#9ca3af',
                    fontSize: 14,
                    cursor: 'pointer'
                  }}
                >
                  + Add Variant
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button
                onClick={handleCreateTest}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#a855f7',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Create Test
              </button>
              <button
                onClick={() => setShowNewTestForm(false)}
                style={{
                  padding: '12px 24px',
                  borderRadius: 8,
                  border: '1px solid #2a2a3e',
                  background: 'transparent',
                  color: '#9ca3af',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Test Timeline */}
      <div style={{ marginBottom: 32 }}>
        {filteredTests.length === 0 ? (
          <div style={{
            background: '#1a1a2e',
            borderRadius: 12,
            padding: 48,
            textAlign: 'center',
            border: '1px solid #2a2a3e'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🎬</div>
            <h3 style={{ color: '#fff', marginBottom: 8, fontSize: 18 }}>No tests yet</h3>
            <p style={{ color: '#9ca3af', fontSize: 14 }}>
              Create your first A/B test to start tracking performance
            </p>
          </div>
        ) : (
          filteredTests.map(test => (
            <TestCard
              key={test.id}
              test={test}
              expanded={expandedTest === test.id}
              onToggle={() => setExpandedTest(expandedTest === test.id ? null : test.id)}
              onUpdateStatus={updateTestStatus}
              onUpdateVariant={updateVariantMetrics}
              getStatusBadge={getStatusBadge}
              formatDate={formatDate}
            />
          ))
        )}
      </div>

      {/* Formula Performance */}
      {formulaPerformance.length > 0 && (
        <div style={{
          background: '#1a1a2e',
          borderRadius: 12,
          padding: 24,
          border: '1px solid #2a2a3e'
        }}>
          <h3 style={{ color: '#fff', marginBottom: 16, fontSize: 18, fontWeight: 600 }}>
            📊 Formula Performance
          </h3>

          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #2a2a3e' }}>
                <th style={{ padding: '12px', textAlign: 'left', color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
                  Formula
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
                  Tests
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
                  Wins
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
                  Win Rate
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
                  Avg CTR
                </th>
              </tr>
            </thead>
            <tbody>
              {formulaPerformance.map((formula, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #2a2a3e' }}>
                  <td style={{ padding: '12px', color: '#fff', fontSize: 14 }}>
                    {formula.formula_tag}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 14 }}>
                    {formula.test_count}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#9ca3af', fontSize: 14 }}>
                    {formula.win_count}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', fontSize: 14 }}>
                    <span style={{
                      color: formula.win_rate >= 50 ? '#10b981' : '#9ca3af',
                      fontWeight: 600
                    }}>
                      {formula.win_rate}%
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#a855f7', fontSize: 14, fontWeight: 600 }}>
                    {formula.avg_ctr}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Test Card Component (separate for cleaner code)
const TestCard = ({ test, expanded, onToggle, onUpdateStatus, onUpdateVariant, getStatusBadge, formatDate }) => {
  const [editingVariant, setEditingVariant] = useState(null)
  const [metrics, setMetrics] = useState({})

  const handleUpdateMetrics = async (variantId) => {
    await onUpdateVariant(test.id, variantId, metrics[variantId])
    setEditingVariant(null)
  }

  const setMetric = (variantId, field, value) => {
    setMetrics({
      ...metrics,
      [variantId]: {
        ...metrics[variantId],
        [field]: value
      }
    })
  }

  return (
    <div style={{
      background: '#1a1a2e',
      borderRadius: 12,
      padding: 20,
      marginBottom: 16,
      border: '1px solid #2a2a3e',
      boxShadow: test.status === 'active' ? '0 0 20px rgba(168, 85, 247, 0.1)' : 'none',
      opacity: test.status === 'abandoned' ? 0.6 : 1
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ color: '#9ca3af', fontSize: 13, fontWeight: 600 }}>
              Test #{test.id}
            </span>
            {getStatusBadge(test.status)}
            <span style={{ color: '#6b7280', fontSize: 13 }}>
              {formatDate(test.created_at)}
            </span>
          </div>
          
          <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
            {test.video_title || 'Untitled Test'}
          </h3>
          
          {test.niche && (
            <span style={{ color: '#a855f7', fontSize: 13 }}>
              {test.niche}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {test.status === 'active' && (
            <>
              <button
                onClick={() => onUpdateStatus(test.id, 'completed')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#10b981',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Complete
              </button>
              <button
                onClick={() => onUpdateStatus(test.id, 'abandoned')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid #2a2a3e',
                  background: 'transparent',
                  color: '#6b7280',
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                Abandon
              </button>
            </>
          )}
          <button
            onClick={onToggle}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              border: '1px solid #2a2a3e',
              background: 'transparent',
              color: '#9ca3af',
              fontSize: 13,
              cursor: 'pointer'
            }}
          >
            {expanded ? '▼ Collapse' : '▶ Details'}
          </button>
        </div>
      </div>

      {/* Variants Preview (always visible) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        {test.variants.map(variant => (
          <div key={variant.id} style={{
            background: '#0a0a12',
            padding: 12,
            borderRadius: 8,
            border: variant.is_winner ? '2px solid #10b981' : '1px solid #2a2a3e'
          }}>
            <div style={{ 
              color: '#a855f7', 
              fontWeight: 600, 
              fontSize: 13,
              marginBottom: 4,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>Variant {variant.variant_label}</span>
              {variant.is_winner && <span>🏆</span>}
            </div>
            <div style={{ color: '#fff', fontSize: 13, marginBottom: 8 }}>
              {variant.title_text}
            </div>
            {variant.ctr && (
              <div style={{ color: '#10b981', fontSize: 12, fontWeight: 600 }}>
                CTR: {variant.ctr}%
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #2a2a3e' }}>
          {test.variants.map(variant => (
            <div key={variant.id} style={{
              background: '#0a0a12',
              padding: 16,
              borderRadius: 8,
              marginBottom: 12,
              border: variant.is_winner ? '2px solid #10b981' : '1px solid #2a2a3e'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: '#a855f7', fontSize: 15, fontWeight: 600, marginBottom: 8 }}>
                    Variant {variant.variant_label} {variant.is_winner && '🏆 Winner'}
                  </h4>
                  
                  <p style={{ color: '#fff', marginBottom: 8, fontSize: 14 }}>
                    {variant.title_text}
                  </p>

                  {variant.formula_tag && (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 8px',
                      borderRadius: 4,
                      background: '#a855f720',
                      color: '#a855f7',
                      fontSize: 12,
                      marginBottom: 12
                    }}>
                      {variant.formula_tag}
                    </span>
                  )}

                  {editingVariant === variant.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                      <input
                        type="number"
                        placeholder="Impressions"
                        onChange={(e) => setMetric(variant.id, 'impressions', parseInt(e.target.value))}
                        style={{
                          padding: '8px',
                          borderRadius: 6,
                          border: '1px solid #2a2a3e',
                          background: '#1a1a2e',
                          color: '#fff',
                          fontSize: 13
                        }}
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="CTR %"
                        onChange={(e) => setMetric(variant.id, 'ctr', parseFloat(e.target.value))}
                        style={{
                          padding: '8px',
                          borderRadius: 6,
                          border: '1px solid #2a2a3e',
                          background: '#1a1a2e',
                          color: '#fff',
                          fontSize: 13
                        }}
                      />
                      <input
                        type="number"
                        placeholder="Views"
                        onChange={(e) => setMetric(variant.id, 'views', parseInt(e.target.value))}
                        style={{
                          padding: '8px',
                          borderRadius: 6,
                          border: '1px solid #2a2a3e',
                          background: '#1a1a2e',
                          color: '#fff',
                          fontSize: 13
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Avg View Duration (e.g., 5:32)"
                        onChange={(e) => setMetric(variant.id, 'avg_view_duration', e.target.value)}
                        style={{
                          padding: '8px',
                          borderRadius: 6,
                          border: '1px solid #2a2a3e',
                          background: '#1a1a2e',
                          color: '#fff',
                          fontSize: 13
                        }}
                      />
                      
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => handleUpdateMetrics(variant.id)}
                          style={{
                            flex: 1,
                            padding: '8px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#a855f7',
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setMetric(variant.id, 'is_winner', true)
                            handleUpdateMetrics(variant.id)
                          }}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#10b981',
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          🏆 Winner
                        </button>
                        <button
                          onClick={() => setEditingVariant(null)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 6,
                            border: '1px solid #2a2a3e',
                            background: 'transparent',
                            color: '#6b7280',
                            fontSize: 13,
                            cursor: 'pointer'
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {variant.impressions && (
                        <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                          <div>
                            <div style={{ color: '#6b7280', fontSize: 12 }}>Impressions</div>
                            <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
                              {variant.impressions.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#6b7280', fontSize: 12 }}>CTR</div>
                            <div style={{ color: '#10b981', fontSize: 14, fontWeight: 600 }}>
                              {variant.ctr}%
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#6b7280', fontSize: 12 }}>Views</div>
                            <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
                              {variant.views?.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#6b7280', fontSize: 12 }}>Avg Duration</div>
                            <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
                              {variant.avg_view_duration || 'N/A'}
                            </div>
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => setEditingVariant(variant.id)}
                        style={{
                          marginTop: 12,
                          padding: '8px 16px',
                          borderRadius: 6,
                          border: '1px solid #2a2a3e',
                          background: 'transparent',
                          color: '#9ca3af',
                          fontSize: 13,
                          cursor: 'pointer'
                        }}
                      >
                        Log Results
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MyChannel
