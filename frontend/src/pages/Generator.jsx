import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApi } from '../hooks/useApi'

const Generator = () => {
  const navigate = useNavigate()
  const location = useLocation()
  
  // Channel connection state
  const [channelInfo, setChannelInfo] = useState(null)
  const [channelHandle, setChannelHandle] = useState('')
  const [connectingChannel, setConnectingChannel] = useState(false)
  const [analyzingStyle, setAnalyzingStyle] = useState(false)
  
  // Generator state
  const [topic, setTopic] = useState('')
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [generatedTitles, setGeneratedTitles] = useState(null)
  const [generating, setGenerating] = useState(false)
  
  // Saved titles state
  const [savedTitles, setSavedTitles] = useState([])
  const [savedExpanded, setSavedExpanded] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState({})
  const [saveFeedback, setSaveFeedback] = useState({})
  
  const { request, loading, error } = useApi()

  // Load channel info and saved titles on mount
  useEffect(() => {
    loadChannelInfo()
    loadSavedTitles()
  }, [])

  // Pre-fill from navigation state (when "Adapt" is clicked)
  useEffect(() => {
    if (location.state?.title) {
      setTopic(location.state.title)
      if (location.state.formula) {
        setSelectedFormula(location.state.formula)
      }
      // Clear the state to avoid re-triggering
      navigate(location.pathname, { replace: true })
    }
  }, [location.state])

  const loadChannelInfo = async () => {
    try {
      const data = await request('/api/my-channel/info')
      setChannelInfo(data)
    } catch (err) {
      console.error('Failed to load channel info:', err)
    }
  }

  const loadSavedTitles = async () => {
    try {
      const data = await request('/api/saved-titles')
      setSavedTitles(data || [])
    } catch (err) {
      console.error('Failed to load saved titles:', err)
    }
  }

  const handleConnectChannel = async (e) => {
    e.preventDefault()
    if (!channelHandle.trim()) return

    setConnectingChannel(true)
    try {
      const result = await request('/api/my-channel/connect', {
        method: 'POST',
        body: JSON.stringify({ handle: channelHandle.trim() })
      })
      
      setAnalyzingStyle(true)
      const styleAnalysis = await request('/api/my-channel/analyze-style', {
        method: 'POST',
      })
      
      await loadChannelInfo()
      setChannelHandle('')
      setAnalyzingStyle(false)
      setConnectingChannel(false)
    } catch (err) {
      console.error('Failed to connect channel:', err)
      setConnectingChannel(false)
      setAnalyzingStyle(false)
    }
  }

  const handleDisconnect = async () => {
    if (!confirm('Disconnect your channel? You can always reconnect later.')) return
    
    try {
      await request('/api/my-channel/disconnect', { method: 'DELETE' })
      setChannelInfo(null)
    } catch (err) {
      console.error('Failed to disconnect:', err)
    }
  }

  const handleRefreshStyle = async () => {
    setAnalyzingStyle(true)
    try {
      await request('/api/my-channel/analyze-style', { method: 'POST' })
      await loadChannelInfo()
    } catch (err) {
      console.error('Failed to refresh style:', err)
    } finally {
      setAnalyzingStyle(false)
    }
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!topic.trim()) return

    setGenerating(true)
    setGeneratedTitles(null)
    
    try {
      const result = await request('/api/my-channel/generate-titles-smart', {
        method: 'POST',
        body: JSON.stringify({
          topic: topic.trim(),
          formula: selectedFormula?.formula_template,
        })
      })
      
      setGeneratedTitles(result)
    } catch (err) {
      console.error('Failed to generate titles:', err)
    } finally {
      setGenerating(false)
    }
  }

  const handleCopy = (title) => {
    navigator.clipboard.writeText(title)
    setCopyFeedback({ [title]: true })
    setTimeout(() => setCopyFeedback({}), 2000)
  }

  const handleScore = (title) => {
    navigate('/scorer', { state: { title } })
  }

  const handleSave = async (title, source, formula) => {
    try {
      await request('/api/saved-titles', {
        method: 'POST',
        body: JSON.stringify({
          title_text: title,
          source,
          formula_used: formula || null,
          topic: topic.trim(),
        })
      })
      
      setSaveFeedback({ [title]: true })
      setTimeout(() => setSaveFeedback({}), 2000)
      loadSavedTitles()
    } catch (err) {
      console.error('Failed to save title:', err)
    }
  }

  const handleClearSaved = async () => {
    if (!confirm('Clear all saved titles?')) return
    
    try {
      await request('/api/saved-titles', { method: 'DELETE' })
      setSavedTitles([])
    } catch (err) {
      console.error('Failed to clear saved titles:', err)
    }
  }

  const TitleCard = ({ title, reasoning, formula, source, badge }) => (
    <div style={{
      padding: 16,
      background: 'var(--bg-card)',
      border: '1px solid #2d2d3f',
      borderRadius: 'var(--radius-card)',
      marginBottom: 12,
    }}>
      {badge && (
        <div style={{
          display: 'inline-block',
          padding: '4px 8px',
          background: badge.color,
          color: badge.textColor || 'var(--text-primary)',
          borderRadius: 'var(--radius-badge)',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          marginBottom: 8,
        }}>
          {badge.text}
        </div>
      )}
      
      <div style={{
        fontSize: '1.1rem',
        fontWeight: '500',
        marginBottom: 8,
        lineHeight: 1.4,
      }}>
        {title}
      </div>

      {reasoning && (
        <div style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          marginBottom: 12,
          fontStyle: 'italic',
        }}>
          {reasoning}
        </div>
      )}

      {formula && (
        <div style={{
          fontSize: '0.8rem',
          color: 'var(--accent)',
          marginBottom: 12,
          fontWeight: 'bold',
        }}>
          📋 Formula: {formula}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          onClick={() => handleCopy(title)}
          style={{
            padding: '6px 12px',
            background: copyFeedback[title] ? 'var(--success)' : 'var(--border-default)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-badge)',
            cursor: 'pointer',
            fontSize: '0.85rem',
          }}
        >
          {copyFeedback[title] ? '✓ Copied!' : '📋 Copy'}
        </button>
        
        <button
          onClick={() => handleScore(title)}
          style={{
            padding: '6px 12px',
            background: 'var(--accent)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-badge)',
            cursor: 'pointer',
            fontSize: '0.85rem',
          }}
        >
          📊 Score
        </button>
        
        <button
          onClick={() => handleSave(title, source, formula)}
          style={{
            padding: '6px 12px',
            background: saveFeedback[title] ? 'var(--success)' : 'var(--border-default)',
            color: 'var(--text-primary)',
            border: 'none',
            borderRadius: 'var(--radius-badge)',
            cursor: 'pointer',
            fontSize: '0.85rem',
          }}
        >
          {saveFeedback[title] ? '✓ Saved!' : '💾 Save'}
        </button>
      </div>
    </div>
  )

  return (
    <div>
      <header style={{ marginBottom: 16, textAlign: 'center' }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: 8,
        }}>
          🎬 Smart Title Generator
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
          Generate titles matching your style + proven viral formulas
        </p>
      </header>

      {/* Channel Connection Section */}
      {!channelInfo ? (
        <div className="card" style={{ marginBottom: 16, textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>
            🎨 Connect Your Channel (Optional)
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
            Get personalized titles that match your unique voice and style
          </p>
          
          <form onSubmit={handleConnectChannel} style={{ maxWidth: 500, margin: '0 auto' }}>
            <input
              type="text"
              value={channelHandle}
              onChange={(e) => setChannelHandle(e.target.value)}
              placeholder="Enter your channel handle (@username) or URL"
              disabled={connectingChannel || analyzingStyle}
              style={{
                width: '100%',
                padding: 16,
                fontSize: '1rem',
                background: 'var(--bg-card)',
                border: '1px solid #2d2d3f',
                borderRadius: 'var(--radius-card)',
                color: 'var(--text-primary)',
                marginBottom: 16,
              }}
            />
            <button
              type="submit"
              disabled={connectingChannel || analyzingStyle || !channelHandle.trim()}
              style={{
                width: '100%',
                padding: 16,
                background: connectingChannel || analyzingStyle || !channelHandle.trim()
                  ? 'var(--border-default)'
                  : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                color: 'var(--text-primary)',
                border: 'none',
                borderRadius: 'var(--radius-card)',
                cursor: connectingChannel || analyzingStyle || !channelHandle.trim() ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                fontWeight: 'bold',
              }}
            >
              {connectingChannel ? '🔍 Finding channel...' : analyzingStyle ? '🧠 Analyzing style...' : '✨ Connect & Analyze'}
            </button>
          </form>
          
          <p style={{ marginTop: 16, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Skip this step to generate titles using proven formulas only
          </p>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            {channelInfo.avatar_url && (
              <img
                src={channelInfo.avatar_url}
                alt={channelInfo.channel_name}
                style={{ width: 48, height: 48, borderRadius: '50%' }}
              />
            )}
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 4 }}>
                {channelInfo.channel_name}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {channelInfo.subscriber_count?.toLocaleString()} subscribers
                {channelInfo.style_summary && ' • Style analyzed ✅'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleRefreshStyle}
                disabled={analyzingStyle}
                style={{
                  padding: '8px 16px',
                  background: 'var(--border-default)',
                  color: 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 'var(--radius-badge)',
                  cursor: analyzingStyle ? 'not-allowed' : 'pointer',
                  fontSize: '0.9rem',
                }}
              >
                {analyzingStyle ? '⏳' : '🔄'} Refresh
              </button>
              <button
                onClick={handleDisconnect}
                style={{
                  padding: '8px 16px',
                  background: 'var(--border-default)',
                  color: 'var(--danger)',
                  border: 'none',
                  borderRadius: 'var(--radius-badge)',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                }}
              >
                Disconnect
              </button>
            </div>
          </div>

          {channelInfo.style_summary && (
            <div style={{
              padding: 16,
              background: '#7c3aed20',
              border: '1px solid #7c3aed',
              borderRadius: 'var(--radius-card)',
            }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                Your Style Profile:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <strong>Tone:</strong> {channelInfo.style_summary.tone}
                </div>
                <div>
                  <strong>Avg Length:</strong> {channelInfo.style_summary.avg_title_length} chars
                </div>
              </div>
              <p style={{ marginTop: 12, fontSize: '0.9rem', fontStyle: 'italic' }}>
                {channelInfo.style_summary.style_notes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Topic Input */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>
          Enter Your Topic
        </h2>
        <form onSubmit={handleGenerate}>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., intermittent fasting, React hooks, Bitcoin ETF..."
            style={{
              width: '100%',
              padding: 16,
              fontSize: '1.1rem',
              background: 'var(--bg-card)',
              border: '1px solid #2d2d3f',
              borderRadius: 'var(--radius-card)',
              color: 'var(--text-primary)',
              marginBottom: 16,
            }}
          />
          <button
            type="submit"
            disabled={generating || !topic.trim()}
            style={{
              width: '100%',
              padding: 16,
              background: generating || !topic.trim()
                ? 'var(--border-default)'
                : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
              color: 'var(--text-primary)',
              border: 'none',
              borderRadius: 'var(--radius-card)',
              cursor: generating || !topic.trim() ? 'not-allowed' : 'pointer',
              fontSize: '1.1rem',
              fontWeight: 'bold',
            }}
          >
            {generating ? '✨ Generating...' : '✨ Generate Titles'}
          </button>
        </form>
      </div>

      {error && (
        <div className="card" style={{
          background: '#ef444420',
          border: '1px solid #ef4444',
          color: 'var(--danger)',
          marginBottom: 16,
        }}>
          {error}
        </div>
      )}

      {/* Two-Column Results */}
      {generatedTitles && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: channelInfo && generatedTitles.channel_style ? '1fr 1fr' : '1fr',
          gap: 24,
          marginBottom: 16,
        }}>
          {/* Left Column: Channel Style */}
          {channelInfo && generatedTitles.channel_style && (
            <div>
              <div style={{
                padding: 16,
                background: '#3b82f620',
                border: '1px solid #3b82f6',
                borderRadius: 'var(--radius-card)',
                marginBottom: 16,
              }}>
                <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>
                  🎨 Inspired By Your Channel
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  These match your existing voice and style
                </p>
              </div>

              {generatedTitles.channel_style.map((item, idx) => (
                <TitleCard
                  key={idx}
                  title={item.title}
                  reasoning={item.reasoning}
                  source="channel_style"
                  badge={{ text: 'Your Style', color: '#3b82f620', textColor: 'var(--info)' }}
                />
              ))}
            </div>
          )}

          {/* Right Column: Outlier Formulas */}
          <div>
            <div style={{
              padding: 16,
              background: '#fb923c20',
              border: '1px solid #fb923c',
              borderRadius: 'var(--radius-card)',
              marginBottom: 16,
            }}>
              <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>
                🔥 Inspired By Top Outliers
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Proven viral formulas from multiple channels
              </p>
            </div>

            {generatedTitles.outlier_inspired.map((item, idx) => (
              <TitleCard
                key={idx}
                title={item.title}
                reasoning={item.reasoning}
                formula={item.formula}
                source="outlier_formula"
                badge={{ text: 'Proven Formula', color: '#fb923c20', textColor: '#fb923c' }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Saved Titles Section */}
      {savedTitles.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            cursor: 'pointer',
          }}
          onClick={() => setSavedExpanded(!savedExpanded)}
          >
            <h3 style={{ fontSize: '1.3rem' }}>
              💾 Saved Titles ({savedTitles.length})
            </h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {savedExpanded && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleClearSaved()
                  }}
                  style={{
                    padding: '6px 12px',
                    background: '#ef444420',
                    color: 'var(--danger)',
                    border: 'none',
                    borderRadius: 'var(--radius-badge)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Clear All
                </button>
              )}
              <span style={{ fontSize: '1.5rem' }}>
                {savedExpanded ? '▼' : '▶'}
              </span>
            </div>
          </div>

          {savedExpanded && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {savedTitles.map((saved) => (
                <div
                  key={saved.id}
                  style={{
                    padding: 16,
                    background: 'var(--bg-card)',
                    border: '1px solid #2d2d3f',
                    borderRadius: 'var(--radius-card)',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start',
                    marginBottom: 8,
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '1rem', marginBottom: 4 }}>
                        {saved.title_text}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 6px',
                          background: saved.source === 'channel_style' ? '#3b82f620' : '#fb923c20',
                          color: saved.source === 'channel_style' ? 'var(--info)' : '#fb923c',
                          borderRadius: 'var(--radius-badge)',
                          marginRight: 8,
                        }}>
                          {saved.source === 'channel_style' ? '🎨 Your Style' : '🔥 Formula'}
                        </span>
                        {saved.topic && `Topic: ${saved.topic}`}
                        {saved.formula_used && ` • ${saved.formula_used}`}
                      </div>
                    </div>
                    <button
                      onClick={() => handleCopy(saved.title_text)}
                      style={{
                        padding: '4px 8px',
                        background: 'var(--border-default)',
                        color: 'var(--text-secondary)',
                        border: 'none',
                        borderRadius: 'var(--radius-badge)',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                      }}
                    >
                      📋
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Generator
