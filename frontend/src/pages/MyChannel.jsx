import React, { useState, useEffect } from 'react'

const MyChannel = () => {
  const [tests, setTests] = useState([])
  const [filteredTests, setFilteredTests] = useState([])
  const [activeFilter, setActiveFilter] = useState('all')
  const [showNewTestForm, setShowNewTestForm] = useState(false)
  const [formulaPerformance, setFormulaPerformance] = useState([])
  const [expandedTest, setExpandedTest] = useState(null)
  const [loading, setLoading] = useState(true)

  // Channel management state
  const [trackedChannels, setTrackedChannels] = useState([])
  const [channelSearchQuery, setChannelSearchQuery] = useState('')
  const [channelSearchResults, setChannelSearchResults] = useState([])
  const [channelSearchLoading, setChannelSearchLoading] = useState(false)
  const [showChannelSection, setShowChannelSection] = useState(false)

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
    fetchTrackedChannels()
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

  const fetchTrackedChannels = async () => {
    try {
      const res = await fetch('/api/channels/tracked')
      const data = await res.json()
      setTrackedChannels(data.channels || [])
    } catch (error) {
      console.error('Error fetching tracked channels:', error)
    }
  }

  const handleChannelSearch = async () => {
    if (!channelSearchQuery.trim()) return
    setChannelSearchLoading(true)
    try {
      const response = await fetch(`/api/channels/search?q=${encodeURIComponent(channelSearchQuery)}`)
      const data = await response.json()
      setChannelSearchResults(data.channels || [])
    } catch (error) {
      console.error('Channel search failed:', error)
      setChannelSearchResults([])
    } finally {
      setChannelSearchLoading(false)
    }
  }

  const handleAddChannel = async (channel) => {
    try {
      const res = await fetch('/api/channels/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: channel.id })
      })
      
      if (res.ok) {
        await fetchTrackedChannels()
        setChannelSearchResults([])
        setChannelSearchQuery('')
      } else {
        const error = await res.json()
        alert(error.error || 'Failed to add channel')
      }
    } catch (error) {
      console.error('Error adding channel:', error)
      alert('Failed to add channel')
    }
  }

  const handleRemoveChannel = async (channelId) => {
    if (!confirm('Remove this channel from tracking?')) return
    
    try {
      const res = await fetch(`/api/channels/track/${channelId}`, {
        method: 'DELETE'
      })
      
      if (res.ok) {
        await fetchTrackedChannels()
      }
    } catch (error) {
      console.error('Error removing channel:', error)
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
      active: { emoji: '🟢', color: 'var(--success)', text: 'Active' },
      completed: { emoji: '✅', color: 'var(--accent)', text: 'Completed' },
      abandoned: { emoji: '⚫', color: 'var(--text-muted)', text: 'Abandoned' }
    }
    const badge = badges[status] || badges.active
    
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 12px',
        borderRadius: 'var(--radius-pill)',
        background: badge.color === 'var(--success)' ? 'rgba(34, 197, 94, 0.12)' : 
                    badge.color === 'var(--accent)' ? 'var(--accent-subtle)' : 
                    'rgba(255, 255, 255, 0.06)',
        color: badge.color,
        fontSize: '13px',
        fontWeight: 600,
        fontFamily: 'var(--font-primary)',
        transition: 'all 0.15s ease'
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
    return <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)', fontFamily: 'var(--font-primary)' }}>Loading...</div>
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', fontFamily: 'var(--font-primary)' }}>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ 
          fontSize: 32, 
          fontWeight: 700, 
          color: 'var(--text-primary)', 
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontFamily: 'var(--font-primary)'
        }}>
          📺 My Channel Tests
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15, fontFamily: 'var(--font-primary)' }}>
          Track your title & thumbnail A/B tests, measure performance, and learn what works
        </p>
      </div>

      {/* Manage Tracked Channels Section */}
      <div style={{
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-card)',
        padding: 20,
        marginBottom: 24,
        border: '1px solid var(--border-default)',
        transition: 'all 0.15s ease'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: showChannelSection ? 16 : 0 
        }}>
          <h3 style={{ 
            color: 'var(--text-primary)', 
            fontSize: 18, 
            fontWeight: 600, 
            fontFamily: 'var(--font-primary)',
            margin: 0 
          }}>
            📺 Manage Tracked Channels
          </h3>
          <button
            onClick={() => setShowChannelSection(!showChannelSection)}
            style={{
              padding: '8px 16px',
              borderRadius: 'var(--radius-badge)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'var(--font-primary)',
              transition: 'all 0.15s ease'
            }}
          >
            {showChannelSection ? '▼ Hide' : '▶ Show'}
          </button>
        </div>

        {showChannelSection && (
          <>
            {/* Add Channel Input */}
            <div style={{ marginTop: 16, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <input
                  type="text"
                  value={channelSearchQuery}
                  onChange={(e) => setChannelSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleChannelSearch()}
                  placeholder="Enter channel name, @handle, or URL..."
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: 'var(--radius-card)',
                    border: '1px solid var(--border-default)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: 14,
                    fontFamily: 'var(--font-primary)',
                    transition: 'all 0.15s ease'
                  }}
                />
                <button
                  onClick={handleChannelSearch}
                  disabled={channelSearchLoading || !channelSearchQuery.trim()}
                  style={{
                    padding: '12px 24px',
                    borderRadius: 'var(--radius-card)',
                    border: 'none',
                    background: channelSearchLoading || !channelSearchQuery.trim()
                      ? 'var(--bg-elevated)'
                      : 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                    color: channelSearchLoading || !channelSearchQuery.trim()
                      ? 'var(--text-muted)'
                      : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: channelSearchLoading || !channelSearchQuery.trim() ? 'not-allowed' : 'pointer',
                    fontFamily: 'var(--font-primary)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {channelSearchLoading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {/* Search Results */}
            {channelSearchResults.length > 0 && (
              <div style={{ 
                marginBottom: 16,
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius-card)',
                border: '1px solid var(--border-default)',
                padding: 12
              }}>
                {channelSearchResults.map(channel => (
                  <div
                    key={channel.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 10,
                      borderRadius: 'var(--radius-badge)',
                      background: 'var(--bg-elevated)',
                      marginBottom: 8,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onClick={() => handleAddChannel(channel)}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  >
                    {channel.thumbnail && (
                      <img 
                        src={channel.thumbnail} 
                        alt="" 
                        style={{ 
                          width: 40, 
                          height: 40, 
                          borderRadius: '50%',
                          objectFit: 'cover' 
                        }} 
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ 
                        color: 'var(--text-primary)', 
                        fontSize: 14, 
                        fontWeight: 600,
                        fontFamily: 'var(--font-primary)' 
                      }}>
                        {channel.title}
                      </div>
                      {channel.subscriberCount && (
                        <div style={{ 
                          color: 'var(--text-muted)', 
                          fontSize: 12,
                          fontFamily: 'var(--font-primary)' 
                        }}>
                          {channel.subscriberCount.toLocaleString()} subscribers
                        </div>
                      )}
                    </div>
                    <button
                      style={{
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-badge)',
                        border: 'none',
                        background: 'var(--accent)',
                        color: 'var(--text-primary)',
                        fontSize: 13,
                        fontWeight: 600,
                        fontFamily: 'var(--font-primary)'
                      }}
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Tracked Channels List */}
            <div>
              <h4 style={{ 
                color: 'var(--text-secondary)', 
                fontSize: 14, 
                fontWeight: 600, 
                marginBottom: 12,
                fontFamily: 'var(--font-primary)' 
              }}>
                Currently Tracking ({trackedChannels.length})
              </h4>
              
              {trackedChannels.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: 32,
                  color: 'var(--text-muted)',
                  fontSize: 14,
                  fontFamily: 'var(--font-primary)'
                }}>
                  No channels tracked yet. Search and add channels above.
                </div>
              ) : (
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', 
                  gap: 12 
                }}>
                  {trackedChannels.map(channel => (
                    <div
                      key={channel.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: 12,
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-card)',
                        border: '1px solid var(--border-default)',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {channel.thumbnail && (
                        <img 
                          src={channel.thumbnail} 
                          alt="" 
                          style={{ 
                            width: 48, 
                            height: 48, 
                            borderRadius: '50%',
                            objectFit: 'cover' 
                          }} 
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ 
                          color: 'var(--text-primary)', 
                          fontSize: 14, 
                          fontWeight: 600,
                          fontFamily: 'var(--font-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {channel.title}
                        </div>
                        <div style={{ 
                          color: 'var(--text-muted)', 
                          fontSize: 12,
                          fontFamily: 'var(--font-primary)' 
                        }}>
                          {channel.subscriberCount?.toLocaleString() || 'N/A'} subs
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveChannel(channel.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: 18,
                          cursor: 'pointer',
                          padding: 4,
                          transition: 'color 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.target.style.color = '#f87171'}
                        onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Filter Tabs & New Test Button */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 16 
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
                borderRadius: 'var(--radius-card)',
                border: 'none',
                background: activeFilter === filter.key ? 'var(--accent)' : 'var(--bg-elevated)',
                color: activeFilter === filter.key ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                fontFamily: 'var(--font-primary)'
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
            borderRadius: 'var(--radius-card)',
            border: 'none',
            background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
            color: 'var(--text-primary)',
            fontWeight: 600,
            fontSize: 15,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transition: 'all 0.15s ease',
            fontFamily: 'var(--font-primary)'
          }}
        >
          {showNewTestForm ? '✕ Cancel' : '+ New Test'}
        </button>
      </div>

      {/* New Test Form */}
      {showNewTestForm && (
        <div style={{
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-card)',
          padding: 24,
          marginBottom: 16,
          border: '1px solid var(--border-default)',
          transition: 'all 0.15s ease'
        }}>
          <h3 style={{ color: 'var(--text-primary)', marginBottom: 20, fontSize: 18, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
            Create New Test
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="text"
              placeholder="Video URL (optional)"
              value={newTest.video_url}
              onChange={(e) => setNewTest({ ...newTest, video_url: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-card)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontFamily: 'var(--font-primary)',
                transition: 'all 0.15s ease'
              }}
            />

            <input
              type="text"
              placeholder="Video Title"
              value={newTest.video_title}
              onChange={(e) => setNewTest({ ...newTest, video_title: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-card)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontFamily: 'var(--font-primary)',
                transition: 'all 0.15s ease'
              }}
            />

            <input
              type="text"
              placeholder="Niche"
              value={newTest.niche}
              onChange={(e) => setNewTest({ ...newTest, niche: e.target.value })}
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-card)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontSize: 14,
                fontFamily: 'var(--font-primary)',
                transition: 'all 0.15s ease'
              }}
            />

            {/* Variants */}
            <div style={{ marginTop: 12 }}>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: 12, fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                Variants
              </h4>

              {newTest.variants.map((variant, idx) => (
                <div key={idx} style={{
                  background: 'var(--bg-primary)',
                  padding: 16,
                  borderRadius: 'var(--radius-card)',
                  marginBottom: 12,
                  border: '1px solid var(--border-default)',
                  transition: 'all 0.15s ease'
                }}>
                  <div style={{ 
                    color: 'var(--accent)', 
                    fontWeight: 600, 
                    marginBottom: 8,
                    fontSize: 14,
                    fontFamily: 'var(--font-primary)'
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
                      borderRadius: 'var(--radius-badge)',
                      border: '1px solid var(--border-default)',
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      fontSize: 14,
                      marginBottom: 8,
                      fontFamily: 'var(--font-primary)',
                      transition: 'all 0.15s ease'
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
                      borderRadius: 'var(--radius-badge)',
                      border: '1px solid var(--border-default)',
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      fontSize: 14,
                      marginBottom: 8,
                      fontFamily: 'var(--font-primary)',
                      transition: 'all 0.15s ease'
                    }}
                  />

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => updateVariant(idx, 'file', e.target.files[0])}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: 'var(--radius-badge)',
                      border: '1px solid var(--border-default)',
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                      fontSize: 14,
                      fontFamily: 'var(--font-primary)',
                      transition: 'all 0.15s ease'
                    }}
                  />
                </div>
              ))}

              {newTest.variants.length < 5 && (
                <button
                  onClick={addVariant}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-badge)',
                    border: '1px dashed var(--border-default)',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    fontSize: 14,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-primary)',
                    transition: 'all 0.15s ease'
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
                  borderRadius: 'var(--radius-card)',
                  border: 'none',
                  background: 'var(--accent)',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-primary)',
                  transition: 'all 0.15s ease'
                }}
              >
                Create Test
              </button>
              <button
                onClick={() => setShowNewTestForm(false)}
                style={{
                  padding: '12px 24px',
                  borderRadius: 'var(--radius-card)',
                  border: '1px solid var(--border-default)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-primary)',
                  transition: 'all 0.15s ease'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Test Timeline */}
      <div style={{ marginBottom: 16 }}>
        {filteredTests.length === 0 ? (
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-card)',
            padding: 48,
            textAlign: 'center',
            border: '1px solid var(--border-default)'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🎬</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 8, fontSize: 18, fontFamily: 'var(--font-primary)' }}>No tests yet</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, fontFamily: 'var(--font-primary)' }}>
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
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-card)',
          padding: 24,
          border: '1px solid var(--border-default)'
        }}>
          <h3 style={{ color: 'var(--text-primary)', marginBottom: 16, fontSize: 18, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
            📊 Formula Performance
          </h3>

          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                  Formula
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                  Tests
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                  Wins
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                  Win Rate
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
                  Avg CTR
                </th>
              </tr>
            </thead>
            <tbody>
              {formulaPerformance.map((formula, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-default)', transition: 'all 0.15s ease' }}>
                  <td style={{ padding: '12px', color: 'var(--text-primary)', fontSize: 14, fontFamily: 'var(--font-primary)' }}>
                    {formula.formula_tag}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14, fontFamily: 'var(--font-mono)' }}>
                    {formula.test_count}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14, fontFamily: 'var(--font-mono)' }}>
                    {formula.win_count}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', fontSize: 14, fontFamily: 'var(--font-mono)' }}>
                    <span style={{
                      color: formula.win_rate >= 50 ? 'var(--success)' : 'var(--text-secondary)',
                      fontWeight: 600
                    }}>
                      {formula.win_rate}%
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center', color: 'var(--accent)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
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
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-card)',
      padding: 16,
      marginBottom: 16,
      border: '1px solid var(--border-default)',
      boxShadow: test.status === 'active' ? '0 0 20px var(--accent-subtle)' : 'none',
      opacity: test.status === 'abandoned' ? 0.6 : 1,
      transition: 'all 0.15s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-primary)' }}>
              Test #{test.id}
            </span>
            {getStatusBadge(test.status)}
            <span style={{ color: 'var(--text-muted)', fontSize: 13, fontFamily: 'var(--font-mono)' }}>
              {formatDate(test.created_at)}
            </span>
          </div>
          
          <h3 style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 4, fontFamily: 'var(--font-primary)' }}>
            {test.video_title || 'Untitled Test'}
          </h3>
          
          {test.niche && (
            <span style={{ color: 'var(--accent)', fontSize: 13, fontFamily: 'var(--font-primary)' }}>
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
                  borderRadius: 'var(--radius-badge)',
                  border: 'none',
                  background: 'var(--success)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-primary)',
                  transition: 'all 0.15s ease'
                }}
              >
                Complete
              </button>
              <button
                onClick={() => onUpdateStatus(test.id, 'abandoned')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-badge)',
                  border: '1px solid var(--border-default)',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-primary)',
                  transition: 'all 0.15s ease'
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
              borderRadius: 'var(--radius-badge)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              fontSize: 13,
              cursor: 'pointer',
              fontFamily: 'var(--font-primary)',
              transition: 'all 0.15s ease'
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
            background: 'var(--bg-primary)',
            padding: 12,
            borderRadius: 'var(--radius-card)',
            border: variant.is_winner ? '2px solid var(--success)' : '1px solid var(--border-default)',
            transition: 'all 0.15s ease'
          }}>
            <div style={{ 
              color: 'var(--accent)', 
              fontWeight: 600, 
              fontSize: 13,
              marginBottom: 4,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontFamily: 'var(--font-primary)'
            }}>
              <span>Variant {variant.variant_label}</span>
              {variant.is_winner && <span>🏆</span>}
            </div>
            <div style={{ color: 'var(--text-primary)', fontSize: 13, marginBottom: 8, fontFamily: 'var(--font-primary)' }}>
              {variant.title_text}
            </div>
            {variant.ctr && (
              <div style={{ color: 'var(--success)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                CTR: {variant.ctr}%
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
          {test.variants.map(variant => (
            <div key={variant.id} style={{
              background: 'var(--bg-primary)',
              padding: 16,
              borderRadius: 'var(--radius-card)',
              marginBottom: 12,
              border: variant.is_winner ? '2px solid var(--success)' : '1px solid var(--border-default)',
              transition: 'all 0.15s ease'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: 'var(--accent)', fontSize: 15, fontWeight: 600, marginBottom: 8, fontFamily: 'var(--font-primary)' }}>
                    Variant {variant.variant_label} {variant.is_winner && '🏆 Winner'}
                  </h4>
                  
                  <p style={{ color: 'var(--text-primary)', marginBottom: 8, fontSize: 14, fontFamily: 'var(--font-primary)' }}>
                    {variant.title_text}
                  </p>

                  {variant.formula_tag && (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-badge)',
                      background: 'var(--accent-subtle)',
                      color: 'var(--accent)',
                      fontSize: 12,
                      marginBottom: 12,
                      fontFamily: 'var(--font-primary)'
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
                          borderRadius: 'var(--radius-badge)',
                          border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                          fontFamily: 'var(--font-mono)',
                          transition: 'all 0.15s ease'
                        }}
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="CTR %"
                        onChange={(e) => setMetric(variant.id, 'ctr', parseFloat(e.target.value))}
                        style={{
                          padding: '8px',
                          borderRadius: 'var(--radius-badge)',
                          border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                          fontFamily: 'var(--font-mono)',
                          transition: 'all 0.15s ease'
                        }}
                      />
                      <input
                        type="number"
                        placeholder="Views"
                        onChange={(e) => setMetric(variant.id, 'views', parseInt(e.target.value))}
                        style={{
                          padding: '8px',
                          borderRadius: 'var(--radius-badge)',
                          border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                          fontFamily: 'var(--font-mono)',
                          transition: 'all 0.15s ease'
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Avg View Duration (e.g., 5:32)"
                        onChange={(e) => setMetric(variant.id, 'avg_view_duration', e.target.value)}
                        style={{
                          padding: '8px',
                          borderRadius: 'var(--radius-badge)',
                          border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                          fontSize: 13,
                          fontFamily: 'var(--font-mono)',
                          transition: 'all 0.15s ease'
                        }}
                      />
                      
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => handleUpdateMetrics(variant.id)}
                          style={{
                            flex: 1,
                            padding: '8px',
                            borderRadius: 'var(--radius-badge)',
                            border: 'none',
                            background: 'var(--accent)',
                            color: 'var(--text-primary)',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: 'var(--font-primary)',
                            transition: 'all 0.15s ease'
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
                            borderRadius: 'var(--radius-badge)',
                            border: 'none',
                            background: 'var(--success)',
                            color: 'var(--text-primary)',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: 'var(--font-primary)',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          🏆 Winner
                        </button>
                        <button
                          onClick={() => setEditingVariant(null)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 'var(--radius-badge)',
                            border: '1px solid var(--border-default)',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            fontSize: 13,
                            cursor: 'pointer',
                            fontFamily: 'var(--font-primary)',
                            transition: 'all 0.15s ease'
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
                            <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-primary)' }}>Impressions</div>
                            <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                              {variant.impressions.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-primary)' }}>CTR</div>
                            <div style={{ color: 'var(--success)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                              {variant.ctr}%
                            </div>
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-primary)' }}>Views</div>
                            <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                              {variant.views?.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-primary)' }}>Avg Duration</div>
                            <div style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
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
                          borderRadius: 'var(--radius-badge)',
                          border: '1px solid var(--border-default)',
                          background: 'transparent',
                          color: 'var(--text-secondary)',
                          fontSize: 13,
                          cursor: 'pointer',
                          fontFamily: 'var(--font-primary)',
                          transition: 'all 0.15s ease'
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
