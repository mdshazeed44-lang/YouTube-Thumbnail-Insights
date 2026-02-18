import React, { useState } from 'react'

const ACCENT = '#eab308'
const ACCENT_BG = 'rgba(234,179,8,0.12)'
const CARD_BG = '#1B1B1F'
const INNER_BG = '#141416'
const BORDER = '#2A2A30'
const TEXT_PRIMARY = '#EAEAF0'
const TEXT_SECONDARY = '#5A5A64'
const FONT = 'Roboto, sans-serif'

const triggers = {
  curiosity: ['secret', 'hidden', 'never', 'nobody', 'why', 'how', 'what', 'truth', 'revealed', 'exposed', 'mystery'],
  urgency: ['now', 'today', 'stop', 'before', 'urgent', 'immediately', 'must', 'critical', 'warning', 'deadline'],
  authority: ['proven', 'expert', 'study', 'research', 'science', 'data', 'tested', 'verified', 'official'],
  fear: ['danger', 'risk', 'warning', 'mistake', 'avoid', 'wrong', 'fail', 'crisis', 'threat', 'losing'],
  hope: ['success', 'transform', 'achieve', 'master', 'unlock', 'breakthrough', 'win', 'best', 'ultimate'],
  specificity: /\d+|exact|specific|precise|step-by-step|blueprint/i,
  controversy: ['shocking', 'controversial', 'banned', 'censored', 'exposed', 'scandal', 'truth', 'lies'],
  personal: ['you', 'your', 'yourself', 'my', 'i', 'we', 'me'],
}

const formulaPatterns = [
  { name: 'Stop Doing X', regex: /stop\s+(doing|using|making|saying)/i, multiplier: 120.8 },
  { name: 'X Ways/Habits/Things', regex: /\d+\s+(ways|habits|things|tips|tricks|secrets)/i, multiplier: 8.2 },
  { name: 'I Tried/Tested', regex: /(i|we)\s+(tried|tested|spent|built)/i, multiplier: 6.5 },
  { name: 'Why X Always/Never', regex: /why\s+.+\s+(always|never)/i, multiplier: 7.1 },
  { name: 'What Nobody Tells You', regex: /what\s+(nobody|no\s+one|they)\s+(tells?|says?|wants?)/i, multiplier: 9.3 },
  { name: 'The Truth About', regex: /the\s+truth\s+about/i, multiplier: 5.8 },
  { name: 'Before/After', regex: /before\s+(you|it|they)|after\s+\d+/i, multiplier: 6.2 },
]

const hookPatterns = [
  { name: 'Question Hook', regex: /^(what|why|how|when|where|who|which|is|are|do|does|can|will)/i },
  { name: 'Parenthetical Aside', regex: /\(.*?\)/ },
  { name: 'Number/Stats', regex: /\d+%|\$\d+|\d+x|\d+\+/ },
  { name: 'You/Your Direct Address', regex: /\byou\b|\byour\b/i },
  { name: 'Contrarian/Negative', regex: /\b(stop|don't|never|no|avoid|mistake|wrong|fail|bad)\b/i },
]

const TitleAnalyzerTab = () => {
  const [title, setTitle] = useState('')
  const [analysis, setAnalysis] = useState(null)

  const analyzeTitle = () => {
    if (!title.trim()) return
    const lower = title.toLowerCase()
    const results = { triggers: [], formulas: [], hooks: [], length: title.length, wordCount: title.split(/\s+/).length, strengths: [], weaknesses: [], overallScore: 0 }

    Object.entries(triggers).forEach(([cat, patterns]) => {
      if (cat === 'specificity') {
        if (patterns.test(title)) results.triggers.push({ category: 'Specificity', impact: 'high' })
      } else {
        const matches = patterns.filter(w => lower.includes(w))
        if (matches.length > 0) results.triggers.push({ category: cat.charAt(0).toUpperCase() + cat.slice(1), words: matches, impact: matches.length >= 2 ? 'high' : 'medium' })
      }
    })

    formulaPatterns.forEach(f => { if (f.regex.test(title)) results.formulas.push({ name: f.name, multiplier: f.multiplier }) })
    hookPatterns.forEach(h => { if (h.regex.test(title)) results.hooks.push(h.name) })

    if (results.length >= 50 && results.length <= 70) results.strengths.push('Optimal length (50-70 chars)')
    else if (results.length < 50) results.weaknesses.push('Too short — add specificity or context')
    else results.weaknesses.push('Too long — trim to 50-70 chars for mobile')

    if (results.triggers.length >= 3) results.strengths.push('Strong psychological trigger density')
    else if (results.triggers.length === 0) results.weaknesses.push('No psychological triggers detected')

    if (results.formulas.length > 0) results.strengths.push(`Uses proven formula: ${results.formulas[0].name}`)
    else results.weaknesses.push('No proven formula detected — consider restructuring')

    if (results.hooks.length >= 2) results.strengths.push('Multiple hook patterns layered')
    else if (results.hooks.length === 0) results.weaknesses.push('No recognizable hook pattern')

    if (/\d+/.test(title)) results.strengths.push('Contains numbers (adds credibility)')
    else results.weaknesses.push('No numbers — consider adding stats/timeframe')

    let score = 5 + results.triggers.length * 0.5 + results.formulas.length * 1.5 + results.hooks.length * 0.4
    if (results.length >= 50 && results.length <= 70) score += 1
    if (/\d+/.test(title)) score += 0.5
    results.overallScore = Math.min(10, Math.max(1, score)).toFixed(1)

    setAnalysis(results)
  }

  const scoreColor = (s) => s >= 7.5 ? '#4CAF50' : s >= 5.5 ? ACCENT : '#ef4444'
  const triggerColor = (i) => i === 'high' ? '#ef4444' : ACCENT

  return (
    <div>
      <p style={{ color: TEXT_SECONDARY, fontSize: 14, marginBottom: 24, fontFamily: FONT }}>
        Paste any title to see what psychological triggers, formulas, and patterns it uses
      </p>

      <div style={{ marginBottom: 24 }}>
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && analyzeTitle()}
          placeholder="Enter a YouTube title to analyze..."
          style={{ width: '100%', padding: '14px 16px', background: INNER_BG, border: `1px solid ${BORDER}`, borderRadius: 2, color: TEXT_PRIMARY, fontSize: 15, marginBottom: 12, outline: 'none', fontFamily: FONT, boxSizing: 'border-box' }} />
        <button onClick={analyzeTitle} disabled={!title.trim()}
          style={{ padding: '12px 24px', background: title.trim() ? ACCENT : '#444', color: title.trim() ? '#000' : '#999', border: 'none', borderRadius: 2, fontSize: 14, fontWeight: 600, cursor: title.trim() ? 'pointer' : 'not-allowed', fontFamily: FONT }}>
          Analyze
        </button>
      </div>

      {analysis && (
        <div>
          {/* Score */}
          <div style={{ background: INNER_BG, padding: 20, borderRadius: 2, marginBottom: 20, borderLeft: `4px solid ${scoreColor(analysis.overallScore)}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, color: TEXT_SECONDARY, marginBottom: 4, fontFamily: FONT }}>Psychology Score</div>
                <div style={{ fontSize: 36, fontWeight: 700, color: scoreColor(analysis.overallScore), fontFamily: FONT }}>{analysis.overallScore}/10</div>
              </div>
              <div style={{ textAlign: 'right', color: TEXT_SECONDARY, fontSize: 13, fontFamily: FONT }}>
                <div>{analysis.length} chars</div>
                <div>{analysis.wordCount} words</div>
              </div>
            </div>
          </div>

          {/* Triggers */}
          {analysis.triggers.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: TEXT_PRIMARY, fontFamily: FONT }}>🎯 Psychological Triggers ({analysis.triggers.length})</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {analysis.triggers.map((t, i) => (
                  <div key={i} style={{ padding: '8px 12px', background: INNER_BG, border: `1px solid ${triggerColor(t.impact)}`, borderRadius: 2, fontSize: 13 }}>
                    <div style={{ color: triggerColor(t.impact), fontWeight: 600, marginBottom: 2, fontFamily: FONT }}>{t.category}</div>
                    {t.words && <div style={{ color: TEXT_SECONDARY, fontSize: 12, fontFamily: FONT }}>{t.words.join(', ')}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Formulas */}
          {analysis.formulas.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: TEXT_PRIMARY, fontFamily: FONT }}>📐 Title Formula</h4>
              {analysis.formulas.map((f, i) => (
                <div key={i} style={{ padding: '12px 16px', background: INNER_BG, borderLeft: `3px solid ${ACCENT}`, borderRadius: 2, marginBottom: 8 }}>
                  <div style={{ color: TEXT_PRIMARY, fontWeight: 600, marginBottom: 4, fontFamily: FONT }}>{f.name}</div>
                  <div style={{ color: ACCENT, fontSize: 13, fontFamily: FONT }}>{f.multiplier}× average performance</div>
                </div>
              ))}
            </div>
          )}

          {/* Hooks */}
          {analysis.hooks.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: TEXT_PRIMARY, fontFamily: FONT }}>🪝 Hook Patterns</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {analysis.hooks.map((h, i) => (
                  <div key={i} style={{ padding: '6px 12px', background: ACCENT_BG, border: `1px solid ${ACCENT}`, borderRadius: 2, color: ACCENT, fontSize: 13, fontFamily: FONT }}>{h}</div>
                ))}
              </div>
            </div>
          )}

          {/* Strengths */}
          {analysis.strengths.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: '#4CAF50', fontFamily: FONT }}>✅ Strengths</h4>
              <ul style={{ margin: 0, paddingLeft: 20, color: TEXT_PRIMARY }}>
                {analysis.strengths.map((s, i) => <li key={i} style={{ marginBottom: 6, fontSize: 14, fontFamily: FONT }}>{s}</li>)}
              </ul>
            </div>
          )}

          {/* Weaknesses */}
          {analysis.weaknesses.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: ACCENT, fontFamily: FONT }}>⚠️ Improvement Opportunities</h4>
              <ul style={{ margin: 0, paddingLeft: 20, color: TEXT_PRIMARY }}>
                {analysis.weaknesses.map((w, i) => <li key={i} style={{ marginBottom: 6, fontSize: 14, fontFamily: FONT }}>{w}</li>)}
              </ul>
            </div>
          )}

          <div style={{ padding: '12px 16px', background: INNER_BG, borderRadius: 2, borderLeft: `3px solid ${ACCENT}`, fontSize: 13, color: TEXT_SECONDARY, fontFamily: FONT }}>
            💡 <strong style={{ color: TEXT_PRIMARY }}>Pro Tip:</strong> Layer 2-3 different trigger categories + a proven formula for maximum impact
          </div>
        </div>
      )}
    </div>
  )
}

export default TitleAnalyzerTab
