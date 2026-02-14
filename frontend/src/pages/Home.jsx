import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import ScoreRing from '../components/ScoreRing'
import BreakdownBar from '../components/BreakdownBar'
import AlertsPanel from '../components/AlertsPanel'

const StatCard = ({ title, description, buttonText, onClick, disabled, borderColor }) => (
  <div className="card" style={{ textAlign: 'center' }}>
    <h3 style={{ marginBottom: 12, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
    <p style={{ color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.6 }}>{description}</p>
    <button className="btn" onClick={onClick} disabled={disabled} style={{ width: '100%' }}>
      {buttonText}
    </button>
  </div>
)

const Home = () => {
  const [title, setTitle] = useState('')
  const [result, setResult] = useState(null)
  const [trendingCount, setTrendingCount] = useState(0)
  const { request, loading, error } = useApi()
  const navigate = useNavigate()

  useEffect(() => {
    request('/api/trending')
      .then(data => setTrendingCount(data.videos?.length || 0))
      .catch(err => console.error('Failed to fetch trending:', err))
  }, [])

  const handleScore = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    try {
      const data = await request('/api/score', {
        method: 'POST',
        body: JSON.stringify({ title }),
      })
      setResult(data)
    } catch (err) {
      console.error('Failed to score title:', err)
    }
  }

  return (
    <div>
      {/* Header */}
      <header style={{ marginBottom: 48, textAlign: 'center' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: '2.5rem',
          color: 'var(--text-primary)',
          marginBottom: 12,
          letterSpacing: '-0.02em',
        }}>
          YouTube Title Analyzer
        </h1>
        <p style={{ fontSize: 17, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Optimize your video titles for maximum engagement
        </p>
      </header>

      {/* Stat Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 20,
        marginBottom: 48,
      }}>
        <StatCard
          title="Score a Title"
          description="Get instant feedback on your YouTube titles"
          buttonText="Start Scoring"
          onClick={() => navigate('/scorer')}
          borderColor="var(--accent)"
        />
        <StatCard
          title="Trending Now"
          description={trendingCount > 0 ? `${trendingCount} trending videos analyzed` : 'Loading...'}
          buttonText="View Trending"
          onClick={() => navigate('/trending')}
          borderColor="var(--success)"
        />
        <StatCard
          title="Your Stats"
          description="Track your title performance over time"
          buttonText="Coming Soon"
          onClick={() => {}}
          disabled
          borderColor="var(--secondary)"
        />
      </div>

      {/* Alerts Panel */}
      <div style={{ marginBottom: 32 }}>
        <AlertsPanel />
      </div>

      {/* Quick Score */}
      <div className="card" style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: 24, color: 'var(--text-primary)' }}>Quick Score</h2>
        <form onSubmit={handleScore} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Enter a YouTube title to score..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ flex: 1, minWidth: 250 }}
            />
            <button type="submit" className="btn" disabled={loading || !title.trim()}>
              {loading ? <span className="loading" /> : 'Score'}
            </button>
          </div>
        </form>

        {error && (
          <div style={{ 
            padding: 16, 
            background: 'rgba(220, 38, 38, 0.08)', 
            border: '1px solid #ef4444',
            borderRadius: 'var(--radius-card)',
            color: 'var(--danger)',
            marginBottom: 24 
          }}>
            Error: {error}
          </div>
        )}

        {result && (
          <div>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 32, 
              marginBottom: 32,
              flexWrap: 'wrap',
              justifyContent: 'center'
            }}>
              <ScoreRing score={result.score} grade={result.grade} size={180} />
              <div style={{ flex: 1, minWidth: 250 }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: 8 }}>
                  "{result.title || title}"
                </h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {result.feedback || 'Score calculated successfully'}
                </p>
              </div>
            </div>

            {result.scores && (
              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Breakdown</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {Object.entries(result.scores).map(([key, value]) => (
                    <BreakdownBar key={key} label={key} value={value} />
                  ))}
                </div>
                <button 
                  className="btn"
                  onClick={() => navigate('/scorer', { state: { title: result.title || title } })}
                  style={{ 
                    marginTop: 24, 
                    width: '100%'
                  }}
                >
                  View Full Analysis →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>Recent Activity</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '32px 0' }}>
          Score some titles to see your history here
        </p>
      </div>
    </div>
  )
}

export default Home
