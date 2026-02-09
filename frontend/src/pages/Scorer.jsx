import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import ScoreRing from '../components/ScoreRing'
import BreakdownBar from '../components/BreakdownBar'
import FactorCard from '../components/FactorCard'
import TitleInput from '../components/TitleInput'

const Scorer = () => {
  const location = useLocation()
  const [title, setTitle] = useState(location.state?.title || '')
  const [result, setResult] = useState(null)
  const [story, setStory] = useState(null)
  const [scorecard, setScorecard] = useState(null)
  const { request, loading, error } = useApi()

  useEffect(() => {
    if (location.state?.title) {
      handleScore()
    }
  }, [])

  const handleScore = async (e) => {
    if (e) e.preventDefault()
    if (!title.trim()) return
    setResult(null)
    setStory(null)
    setScorecard(null)
    try {
      const scoreData = await request('/api/score', {
        method: 'POST',
        body: JSON.stringify({ title }),
      })
      setResult(scoreData)
      try {
        const storyData = await request('/api/score-story', {
          method: 'POST',
          body: JSON.stringify({
            title, score: scoreData.score, grade: scoreData.grade,
            scores: scoreData.scores, breakdown: scoreData.breakdown || []
          }),
        })
        if (storyData?.story) setStory(storyData.story)
      } catch (err) {
        console.warn('Score story endpoint not available:', err)
      }
      try {
        const scorecardData = await request('/api/scorecard', {
          method: 'POST',
          body: JSON.stringify({ title }),
        })
        setScorecard(scorecardData)
      } catch (err) {
        console.warn('Scorecard endpoint not available:', err)
      }
    } catch (err) {
      console.error('Failed to score title:', err)
    }
  }

  return (
    <div>
      <header style={{ marginBottom: 32, textAlign: 'center' }}>
        <h1 style={{
          fontSize: '2.5rem', fontWeight: 'bold',
          background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 8,
        }}>Score Your Title</h1>
        <p style={{ fontSize: '1.1rem', color: '#9ca3af' }}>
          Get detailed insights and optimization suggestions
        </p>
      </header>
      <TitleInput title={title} setTitle={setTitle} onSubmit={handleScore} loading={loading} />

      {error && (
        <div style={{ 
          padding: 16, 
          background: '#ef444420', 
          border: '1px solid #ef4444',
          borderRadius: 8,
          color: '#ef4444',
          marginBottom: 32 
        }}>
          Error: {error}
        </div>
      )}

      {result && (
        <>
          {/* Score Result */}
          <div className="card" style={{ marginBottom: 32 }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 32, 
              flexWrap: 'wrap',
              justifyContent: 'center',
              marginBottom: 24
            }}>
              <ScoreRing score={result.score} grade={result.grade} size={200} />
              <div style={{ flex: 1, minWidth: 250 }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: 12 }}>
                  "{result.title || title}"
                </h2>
                {result.feedback && (
                  <p style={{ color: '#9ca3af', fontSize: '1.1rem' }}>
                    {result.feedback}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Score Breakdown */}
          {result.scores && (
            <div className="card" style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 24 }}>Score Breakdown</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <BreakdownBar label="Length" value={result.scores.length || 0} />
                <BreakdownBar label="Clarity" value={result.scores.clarity || 0} />
                <BreakdownBar label="Emotion" value={result.scores.emotion || 0} />
                <BreakdownBar label="Curiosity" value={result.scores.curiosity || 0} />
                <BreakdownBar label="Specificity" value={result.scores.specificity || 0} />
              </div>
            </div>
          )}

          {/* Detailed Factors */}
          {result.breakdown && result.breakdown.length > 0 && (
            <div className="card" style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 24 }}>Detailed Analysis</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                {result.breakdown.map((item, idx) => (
                  <FactorCard 
                    key={idx}
                    factor={item.factor}
                    score={item.score}
                    note={item.note}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Score Story */}
          {story && (
            <div className="card" style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>What This Score Means</h2>
              <p style={{ color: '#d1d5db', fontSize: '1.05rem', lineHeight: 1.7 }}>
                {story}
              </p>
            </div>
          )}

          {/* Scorecard */}
          {scorecard?.breakdown && (
            <div className="card">
              <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>
                Deep Scorecard
                {scorecard.overallGrade && (
                  <span style={{ 
                    marginLeft: 12, fontSize: '1rem', padding: '4px 12px', borderRadius: 12,
                    background: scorecard.overallScore >= 80 ? '#22c55e20' : scorecard.overallScore >= 70 ? '#eab30820' : '#ef444420',
                    color: scorecard.overallScore >= 80 ? '#22c55e' : scorecard.overallScore >= 70 ? '#eab308' : '#ef4444',
                  }}>
                    {scorecard.overallGrade} ({scorecard.overallScore}/100)
                  </span>
                )}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}>
                {Object.entries(scorecard.breakdown).map(([key, item]) => {
                  const score = item.score || 0
                  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'
                  return (
                    <div key={key} style={{ 
                      background: '#16213e', borderRadius: 8, padding: 16,
                      borderLeft: `3px solid ${color}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <span style={{ color, fontWeight: 700 }}>{item.grade} · {score}/100</span>
                      </div>
                      <div style={{ height: 6, background: '#2a2a3e', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                        <div style={{ height: '100%', width: `${score}%`, background: color, transition: 'width 0.5s ease' }} />
                      </div>
                      <p style={{ color: '#9ca3af', fontSize: '0.9rem', margin: 0 }}>{item.notes}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Scorer
