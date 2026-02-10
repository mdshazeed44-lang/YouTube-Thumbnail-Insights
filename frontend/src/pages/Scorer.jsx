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
  const [formulaMatch, setFormulaMatch] = useState(null)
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
    setFormulaMatch(null)
    try {
      const scoreData = await request('/api/score', {
        method: 'POST',
        body: JSON.stringify({ title }),
      })
      setResult(scoreData)
      
      // Check formula match
      try {
        const matchData = await request(`/api/match-formula?title=${encodeURIComponent(title)}`)
        setFormulaMatch(matchData)
      } catch (err) {
        console.warn('Formula match endpoint not available:', err)
      }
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
      <header style={{ marginBottom: 16, textAlign: 'center' }}>
        <h1 style={{
          marginBottom: 8,
          color: 'var(--accent)',
        }}>Score Your Title</h1>
        <p style={{ fontSize: 16, color: 'var(--text-secondary)' }}>
          Get detailed insights and optimization suggestions
        </p>
      </header>
      <TitleInput title={title} setTitle={setTitle} onSubmit={handleScore} loading={loading} />

      {error && (
        <div style={{ 
          padding: 16, 
          background: '#ef444420', 
          border: '1px solid #ef4444',
          borderRadius: 'var(--radius-card)',
          color: 'var(--danger)',
          marginBottom: 16 
        }}>
          Error: {error}
        </div>
      )}

      {result && (
        <>
          {/* Formula Match Section */}
          {formulaMatch && (
            <div className="card" style={{ 
              marginBottom: 16,
              background: formulaMatch.matched ? '#22c55e20' : '#ef444420',
              border: formulaMatch.matched ? '2px solid #22c55e' : '2px solid #eab308',
            }}>
              {formulaMatch.matched ? (
                <>
                  <div style={{ 
                    fontSize: '1.3rem',
                    fontWeight: 'bold',
                    marginBottom: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}>
                    <span style={{ fontSize: '2rem' }}>✅</span>
                    <span>Formula Match Found!</span>
                  </div>
                  <div style={{ fontSize: '1.1rem', marginBottom: 8 }}>
                    Matches <strong style={{ color: 'var(--success)' }}>
                      "{formulaMatch.formula.formula_template}"
                    </strong> formula
                  </div>
                  <div style={{ 
                    fontSize: '1rem',
                    color: 'var(--text-secondary)',
                    marginBottom: 16,
                  }}>
                    <strong style={{ color: 'var(--success)' }}>
                      {formulaMatch.formula.avg_multiplier}×
                    </strong> average multiplier 
                    across <strong>{formulaMatch.formula.channel_count}</strong> channels
                    {formulaMatch.formula.niches && formulaMatch.formula.niches.length > 0 && (
                      <span> in {formulaMatch.formula.niches.slice(0, 3).join(', ')}
                        {formulaMatch.formula.niches.length > 3 && ` +${formulaMatch.formula.niches.length - 3} more`}
                      </span>
                    )}
                  </div>
                  
                  {formulaMatch.formula.example_titles && formulaMatch.formula.example_titles.length > 0 && (
                    <details style={{ marginTop: 12 }}>
                      <summary style={{ 
                        cursor: 'pointer',
                        color: 'var(--text-secondary)',
                        fontSize: '0.95rem',
                        marginBottom: 8,
                      }}>
                        💡 See examples of this formula in action
                      </summary>
                      <div style={{ 
                        marginTop: 12,
                        padding: 12,
                        background: '#16213e',
                        borderRadius: 'var(--radius-badge)',
                      }}>
                        {formulaMatch.formula.example_titles.slice(0, 3).map((ex, i) => (
                          <div 
                            key={i}
                            style={{ 
                              marginBottom: 8,
                              paddingBottom: 8,
                              borderBottom: i < 2 ? '1px solid #2d2d3f' : 'none',
                            }}
                          >
                            <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                              "{ex.title}"
                            </div>
                            <div style={{ 
                              fontSize: '0.8rem',
                              color: 'var(--text-secondary)',
                              display: 'flex',
                              gap: 12,
                            }}>
                              <span>{ex.channel_name}</span>
                              <span style={{ color: 'var(--success)' }}>
                                {ex.multiplier}× multiplier
                              </span>
                              <span>{Math.round(ex.views / 1000)}K views</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </>
              ) : (
                <>
                  <div style={{ 
                    fontSize: '1.3rem',
                    fontWeight: 'bold',
                    marginBottom: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}>
                    <span style={{ fontSize: '2rem' }}>⚠️</span>
                    <span>No Proven Formula Match</span>
                  </div>
                  <p style={{ fontSize: '1rem', marginBottom: 16, color: 'var(--text-secondary)' }}>
                    Your title doesn't match any proven viral formulas. 
                    Consider trying one of these high-performing patterns:
                  </p>
                  
                  {formulaMatch.suggestions && formulaMatch.suggestions.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {formulaMatch.suggestions.map((suggestion, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: 12,
                            background: '#16213e',
                            border: '1px solid #2d2d3f',
                            borderRadius: 'var(--radius-badge)',
                          }}
                        >
                          <div style={{ 
                            fontSize: '1.05rem',
                            fontWeight: 'bold',
                            marginBottom: 6,
                          }}>
                            {suggestion.formula_template}
                          </div>
                          <div style={{ 
                            fontSize: '0.9rem',
                            color: 'var(--text-secondary)',
                            display: 'flex',
                            gap: 12,
                          }}>
                            <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>
                              {suggestion.avg_multiplier}× avg
                            </span>
                            <span>·</span>
                            <span>{suggestion.channel_count} channels</span>
                            {suggestion.niches && suggestion.niches.length > 0 && (
                              <>
                                <span>·</span>
                                <span>{suggestion.niches.length} niches</span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Score Result */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 32, 
              flexWrap: 'wrap',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <ScoreRing score={result.score} grade={result.grade} size={200} />
              <div style={{ flex: 1, minWidth: 250 }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: 12 }}>
                  "{result.title || title}"
                </h2>
                {result.feedback && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                    {result.feedback}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Score Breakdown */}
          {result.scores && (
            <div className="card" style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>Score Breakdown</h2>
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
            <div className="card" style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>Detailed Analysis</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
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
            <div className="card" style={{ marginBottom: 16 }}>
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
                    marginLeft: 12, fontSize: '1rem', padding: '4px 12px', borderRadius: 'var(--radius-card)',
                    background: scorecard.overallScore >= 80 ? '#22c55e20' : scorecard.overallScore >= 70 ? '#eab30820' : '#ef444420',
                    color: scorecard.overallScore >= 80 ? 'var(--success)' : scorecard.overallScore >= 70 ? 'var(--warning)' : 'var(--danger)',
                  }}>
                    {scorecard.overallGrade} ({Math.round(scorecard.overallScore)}/100)
                  </span>
                )}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
                {Object.entries(scorecard.breakdown).map(([key, item]) => {
                  const score = item.score || 0
                  const color = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--danger)'
                  return (
                    <div key={key} style={{ 
                      background: '#16213e', borderRadius: 'var(--radius-card)', padding: 16,
                      borderLeft: `3px solid ${color}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <span style={{ color, fontWeight: 700 }}>{item.grade} · {(Math.round(score * 10) / 10).toFixed(1)}/100</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                        <div style={{ height: '100%', width: `${Math.round(score * 10) / 10}%`, background: color, transition: 'width 0.5s ease' }} />
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>{item.notes}</p>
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
