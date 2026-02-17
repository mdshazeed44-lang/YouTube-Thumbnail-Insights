import React, { useState } from 'react'

const BENScoreCalculator = () => {
  const [title, setTitle] = useState('')
  const [scores, setScores] = useState(null)

  const analyzeTitle = () => {
    if (!title.trim()) {
      setScores(null)
      return
    }

    // BIG: striking, exciting, important
    let bigScore = 5.0
    const bigWords = ['stop', 'never', 'always', 'insane', 'shocking', 'exposed', 'secret', 'hidden', 'revealed', 'warning', 'urgent', 'breaking', 'finally', 'explosive', 'revolutionary', 'game-changer']
    const hasBigWord = bigWords.some(word => title.toLowerCase().includes(word))
    if (hasBigWord) bigScore += 2.0
    
    const hasNumbers = /\d/.test(title)
    if (hasNumbers) bigScore += 1.0
    
    const hasExclamation = title.includes('!')
    if (hasExclamation) bigScore += 0.5
    
    const hasCaps = /[A-Z]{2,}/.test(title) && title !== title.toUpperCase()
    if (hasCaps) bigScore += 0.5
    
    if (title.length > 80) bigScore -= 1.0 // Too long loses impact
    
    bigScore = Math.min(10.0, Math.max(1.0, bigScore))

    // EASY: 12-year-old can understand
    let easyScore = 7.0
    const complexWords = ['algorithm', 'optimization', 'infrastructure', 'methodology', 'paradigm', 'synergy', 'leverage', 'comprehensive', 'demonstrate', 'fundamental']
    const hasComplexWord = complexWords.some(word => title.toLowerCase().includes(word))
    if (hasComplexWord) easyScore -= 2.0
    
    const wordCount = title.split(/\s+/).length
    if (wordCount > 15) easyScore -= 1.5 // Too wordy
    if (wordCount < 4) easyScore -= 1.0 // Too vague
    
    const avgWordLength = title.replace(/[^a-zA-Z\s]/g, '').split(/\s+/).reduce((sum, word) => sum + word.length, 0) / wordCount
    if (avgWordLength > 7) easyScore -= 1.0 // Long words harder to parse
    
    const hasJargon = /API|SEO|CTR|CPC|ROI|KPI/.test(title)
    if (hasJargon) easyScore -= 1.5
    
    easyScore = Math.min(10.0, Math.max(1.0, easyScore))

    // NEW: fresh info or fresh take
    let newScore = 5.0
    const newWords = ['new', '2026', '2027', 'latest', 'just', 'now', 'today', 'this week', 'breaking', 'update', 'changed', 'discovered']
    const hasNewWord = newWords.some(word => title.toLowerCase().includes(word))
    if (hasNewWord) newScore += 2.0
    
    const contrarian = ['stop', 'never', 'wrong', 'lie', 'myth', 'truth', 'reality']
    const hasContrarianWord = contrarian.some(word => title.toLowerCase().includes(word))
    if (hasContrarianWord) newScore += 1.5
    
    const hasQuestion = title.includes('?')
    if (hasQuestion) newScore += 1.0
    
    const boring = ['how to', 'guide to', 'tips for', 'ways to']
    const hasBoringPhrase = boring.some(phrase => title.toLowerCase().includes(phrase))
    if (hasBoringPhrase) newScore -= 1.5
    
    newScore = Math.min(10.0, Math.max(1.0, newScore))

    // Generate suggestions
    const suggestions = []
    if (bigScore < 7.0) {
      suggestions.push('🎯 Make it BIGGER: Add power words (Stop, Never, Exposed), numbers, or urgency')
    }
    if (easyScore < 7.0) {
      suggestions.push('💡 Simplify: Replace jargon with plain language. Would a 12-year-old get it?')
    }
    if (newScore < 7.0) {
      suggestions.push('✨ Add freshness: Include "2026", "new", "just discovered" OR take a contrarian angle')
    }
    if (title.length > 80) {
      suggestions.push('✂️ Shorten it: YouTube truncates long titles on mobile')
    }
    if (wordCount > 12) {
      suggestions.push('🔪 Cut words: Every word should earn its place')
    }
    if (!hasNumbers && bigScore < 8) {
      suggestions.push('🔢 Add specificity: Numbers make titles more credible and clickable')
    }

    setScores({
      big: parseFloat(bigScore.toFixed(1)),
      easy: parseFloat(easyScore.toFixed(1)),
      new: parseFloat(newScore.toFixed(1)),
      overall: parseFloat(((bigScore + easyScore + newScore) / 3).toFixed(1)),
      suggestions: suggestions.length > 0 ? suggestions : ['🎉 Solid title! Test it with real traffic.']
    })
  }

  const getScoreColor = (score) => {
    if (score >= 8.0) return '#10B981'
    if (score >= 6.5) return '#f59e0b'
    return '#ef4444'
  }

  const getScoreLabel = (score) => {
    if (score >= 8.5) return 'Excellent'
    if (score >= 7.0) return 'Good'
    if (score >= 5.5) return 'Fair'
    return 'Needs Work'
  }

  return (
    <div style={{
      marginTop: 32,
      padding: 24,
      background: '#1B1B1F',
      borderRadius: 12,
      border: '1px solid #303030'
    }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{
          fontSize: 24,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <span>📊</span>
          BEN Score Calculator
        </h2>
        <p style={{ fontSize: 13, color: '#AAAAAA', margin: 0 }}>
          Score your title on Big, Easy, New — the 3 pillars of clickable packaging
        </p>
      </div>

      {/* Input */}
      <div style={{ marginBottom: 20 }}>
        <label style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 600,
          color: '#CCCCCC',
          marginBottom: 8,
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          Enter Your Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && analyzeTitle()}
          placeholder="e.g. Stop Doing This Before Publishing Your Next Video"
          style={{
            width: '100%',
            padding: '12px 16px',
            fontSize: 14,
            background: '#141416',
            border: '1px solid #303030',
            borderRadius: 8,
            color: '#ffffff',
            fontFamily: 'inherit',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
          onFocus={(e) => e.target.style.borderColor = '#B58AF6'}
          onBlur={(e) => e.target.style.borderColor = '#303030'}
        />
      </div>

      {/* Analyze Button */}
      <button
        onClick={analyzeTitle}
        disabled={!title.trim()}
        style={{
          padding: '12px 24px',
          fontSize: 14,
          fontWeight: 600,
          color: '#ffffff',
          background: title.trim() ? 'linear-gradient(135deg, #B58AF6 0%, #9370DB 100%)' : '#303030',
          border: 'none',
          borderRadius: 8,
          cursor: title.trim() ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s',
          marginBottom: 24
        }}
        onMouseEnter={(e) => {
          if (title.trim()) e.target.style.transform = 'translateY(-2px)'
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)'
        }}
      >
        Analyze Title
      </button>

      {/* Scores */}
      {scores && (
        <>
          {/* Score Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 16,
            marginBottom: 24
          }}>
            {/* Big Score */}
            <div style={{
              padding: 16,
              background: '#141416',
              borderRadius: 8,
              border: '1px solid #303030'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#888888',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 8
              }}>
                Big
              </div>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: getScoreColor(scores.big),
                marginBottom: 4
              }}>
                {scores.big}
              </div>
              <div style={{
                fontSize: 11,
                color: '#AAAAAA'
              }}>
                {getScoreLabel(scores.big)}
              </div>
            </div>

            {/* Easy Score */}
            <div style={{
              padding: 16,
              background: '#141416',
              borderRadius: 8,
              border: '1px solid #303030'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#888888',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 8
              }}>
                Easy
              </div>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: getScoreColor(scores.easy),
                marginBottom: 4
              }}>
                {scores.easy}
              </div>
              <div style={{
                fontSize: 11,
                color: '#AAAAAA'
              }}>
                {getScoreLabel(scores.easy)}
              </div>
            </div>

            {/* New Score */}
            <div style={{
              padding: 16,
              background: '#141416',
              borderRadius: 8,
              border: '1px solid #303030'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#888888',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 8
              }}>
                New
              </div>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: getScoreColor(scores.new),
                marginBottom: 4
              }}>
                {scores.new}
              </div>
              <div style={{
                fontSize: 11,
                color: '#AAAAAA'
              }}>
                {getScoreLabel(scores.new)}
              </div>
            </div>

            {/* Overall Score */}
            <div style={{
              padding: 16,
              background: 'linear-gradient(135deg, #B58AF6 0%, #9370DB 100%)',
              borderRadius: 8,
              border: 'none'
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'rgba(255,255,255,0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 8
              }}>
                Overall
              </div>
              <div style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#ffffff',
                marginBottom: 4
              }}>
                {scores.overall}
              </div>
              <div style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.8)'
              }}>
                {getScoreLabel(scores.overall)}
              </div>
            </div>
          </div>

          {/* Suggestions */}
          <div style={{
            padding: 16,
            background: '#141416',
            borderRadius: 8,
            border: '1px solid #303030'
          }}>
            <div style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#CCCCCC',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: 12
            }}>
              {scores.suggestions.length === 1 && scores.suggestions[0].startsWith('🎉') ? 'Analysis' : 'How to Improve'}
            </div>
            <ul style={{
              margin: 0,
              padding: 0,
              listStyle: 'none'
            }}>
              {scores.suggestions.map((suggestion, idx) => (
                <li key={idx} style={{
                  fontSize: 13,
                  color: '#CCCCCC',
                  marginBottom: idx < scores.suggestions.length - 1 ? 10 : 0,
                  lineHeight: 1.6
                }}>
                  {suggestion}
                </li>
              ))}
            </ul>
          </div>

          {/* BEN Framework Reminder */}
          <div style={{
            marginTop: 16,
            padding: 12,
            background: 'rgba(181, 138, 246, 0.1)',
            border: '1px solid rgba(181, 138, 246, 0.3)',
            borderRadius: 8
          }}>
            <div style={{ fontSize: 12, color: '#B58AF6', lineHeight: 1.6 }}>
              <strong>BEN Framework:</strong> Every great title scores high on all three —
              <strong> Big</strong> (striking/exciting/important),
              <strong> Easy</strong> (12-year-old can understand),
              <strong> New</strong> (fresh info or fresh take)
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default BENScoreCalculator
