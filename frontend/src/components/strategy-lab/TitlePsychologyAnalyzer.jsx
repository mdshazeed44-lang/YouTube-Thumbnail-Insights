import React, { useState } from 'react';

export default function TitlePsychologyAnalyzer() {
  const [title, setTitle] = useState('');
  const [analysis, setAnalysis] = useState(null);

  // Psychological triggers database (from PowerWordsLibrary)
  const triggers = {
    curiosity: ['secret', 'hidden', 'never', 'nobody', 'why', 'how', 'what', 'truth', 'revealed', 'exposed', 'mystery'],
    urgency: ['now', 'today', 'stop', 'before', 'urgent', 'immediately', 'must', 'critical', 'warning', 'deadline'],
    authority: ['proven', 'expert', 'study', 'research', 'science', 'data', 'tested', 'verified', 'official'],
    fear: ['danger', 'risk', 'warning', 'mistake', 'avoid', 'wrong', 'fail', 'crisis', 'threat', 'losing'],
    hope: ['success', 'transform', 'achieve', 'master', 'unlock', 'breakthrough', 'win', 'best', 'ultimate'],
    specificity: /\d+|exact|specific|precise|step-by-step|blueprint/i,
    controversy: ['shocking', 'controversial', 'banned', 'censored', 'exposed', 'scandal', 'truth', 'lies'],
    personal: ['you', 'your', 'yourself', 'my', 'i', 'we', 'me']
  };

  // Title formulas patterns
  const formulaPatterns = [
    { name: 'Stop Doing X', regex: /stop\s+(doing|using|making|saying)/i, multiplier: 120.8 },
    { name: 'X Ways/Habits/Things', regex: /\d+\s+(ways|habits|things|tips|tricks|secrets)/i, multiplier: 8.2 },
    { name: 'I Tried/Tested', regex: /(i|we)\s+(tried|tested|spent|built)/i, multiplier: 6.5 },
    { name: 'Why X Always/Never', regex: /why\s+.+\s+(always|never)/i, multiplier: 7.1 },
    { name: 'What Nobody Tells You', regex: /what\s+(nobody|no\s+one|they)\s+(tells?|says?|wants?)/i, multiplier: 9.3 },
    { name: 'The Truth About', regex: /the\s+truth\s+about/i, multiplier: 5.8 },
    { name: 'Before/After', regex: /before\s+(you|it|they)|after\s+\d+/i, multiplier: 6.2 }
  ];

  // Hook patterns
  const hookPatterns = [
    { name: 'Question Hook', regex: /^(what|why|how|when|where|who|which|is|are|do|does|can|will)/i },
    { name: 'Parenthetical Aside', regex: /\(.*?\)/ },
    { name: 'Number/Stats', regex: /\d+%|\$\d+|\d+x|\d+\+/ },
    { name: 'You/Your Direct Address', regex: /\byou\b|\byour\b/i },
    { name: 'Contrarian/Negative', regex: /\b(stop|don't|never|no|avoid|mistake|wrong|fail|bad)\b/i }
  ];

  const analyzeTitle = () => {
    if (!title.trim()) return;

    const lowerTitle = title.toLowerCase();
    const results = {
      triggers: [],
      formulas: [],
      hooks: [],
      length: title.length,
      wordCount: title.split(/\s+/).length,
      strengths: [],
      weaknesses: [],
      overallScore: 0
    };

    // Detect psychological triggers
    Object.entries(triggers).forEach(([category, patterns]) => {
      if (category === 'specificity') {
        if (patterns.test(title)) {
          results.triggers.push({ category: 'Specificity', impact: 'high' });
        }
      } else {
        const matches = patterns.filter(word => lowerTitle.includes(word));
        if (matches.length > 0) {
          results.triggers.push({
            category: category.charAt(0).toUpperCase() + category.slice(1),
            words: matches,
            impact: matches.length >= 2 ? 'high' : 'medium'
          });
        }
      }
    });

    // Detect formulas
    formulaPatterns.forEach(formula => {
      if (formula.regex.test(title)) {
        results.formulas.push({
          name: formula.name,
          multiplier: formula.multiplier
        });
      }
    });

    // Detect hook patterns
    hookPatterns.forEach(hook => {
      if (hook.regex.test(title)) {
        results.hooks.push(hook.name);
      }
    });

    // Analyze strengths and weaknesses
    if (results.length >= 50 && results.length <= 70) {
      results.strengths.push('Optimal length (50-70 chars)');
    } else if (results.length < 50) {
      results.weaknesses.push('Too short — add specificity or context');
    } else {
      results.weaknesses.push('Too long — trim to 50-70 chars for mobile');
    }

    if (results.triggers.length >= 3) {
      results.strengths.push('Strong psychological trigger density');
    } else if (results.triggers.length === 0) {
      results.weaknesses.push('No psychological triggers detected — add curiosity/urgency/authority words');
    }

    if (results.formulas.length > 0) {
      results.strengths.push(`Uses proven formula: ${results.formulas[0].name}`);
    } else {
      results.weaknesses.push('No proven formula detected — consider restructuring');
    }

    if (results.hooks.length >= 2) {
      results.strengths.push('Multiple hook patterns layered');
    } else if (results.hooks.length === 0) {
      results.weaknesses.push('No recognizable hook pattern — add question/stats/parenthetical');
    }

    // Check for specificity
    if (/\d+/.test(title)) {
      results.strengths.push('Contains numbers (adds credibility + specificity)');
    } else {
      results.weaknesses.push('No numbers — consider adding stats/timeframe/quantity');
    }

    // Calculate overall score (0-10)
    let score = 5; // baseline
    score += results.triggers.length * 0.5;
    score += results.formulas.length * 1.5;
    score += results.hooks.length * 0.4;
    if (results.length >= 50 && results.length <= 70) score += 1;
    if (/\d+/.test(title)) score += 0.5;
    
    results.overallScore = Math.min(10, Math.max(1, score)).toFixed(1);

    setAnalysis(results);
  };

  const getScoreColor = (score) => {
    if (score >= 7.5) return '#4CAF50';
    if (score >= 5.5) return '#FF9800';
    return '#F44336';
  };

  const getTriggerColor = (impact) => {
    return impact === 'high' ? '#F44336' : '#FF9800';
  };

  return (
    <div style={{
      backgroundColor: '#1B1B1F',
      borderRadius: '2px',
      padding: '32px',
      marginBottom: '24px'
    }}>
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{
          fontSize: '24px',
          fontWeight: 600,
          marginBottom: '8px',
          background: 'linear-gradient(135deg, #B58AF6 0%, #8B5CF6 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          🧠 Title Psychology Analyzer
        </h3>
        <p style={{ color: '#999', fontSize: '14px' }}>
          Paste any title to see what psychological triggers, formulas, and patterns it uses
        </p>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && analyzeTitle()}
          placeholder="Enter a YouTube title to analyze..."
          style={{
            width: '100%',
            padding: '14px 16px',
            backgroundColor: '#141416',
            border: '1px solid #2A2A2E',
            borderRadius: '2px',
            color: '#E0E0E0',
            fontSize: '15px',
            marginBottom: '12px',
            outline: 'none'
          }}
        />
        <button
          onClick={analyzeTitle}
          disabled={!title.trim()}
          style={{
            padding: '12px 24px',
            backgroundColor: title.trim() ? '#B58AF6' : '#444',
            color: title.trim() ? '#FFF' : '#999',
            border: 'none',
            borderRadius: '2px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: title.trim() ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s'
          }}
        >
          Analyze
        </button>
      </div>

      {analysis && (
        <div>
          {/* Overall Score */}
          <div style={{
            backgroundColor: '#141416',
            padding: '20px',
            borderRadius: '2px',
            marginBottom: '20px',
            borderLeft: `4px solid ${getScoreColor(analysis.overallScore)}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '13px', color: '#999', marginBottom: '4px' }}>
                  Psychology Score
                </div>
                <div style={{
                  fontSize: '36px',
                  fontWeight: 700,
                  color: getScoreColor(analysis.overallScore)
                }}>
                  {analysis.overallScore}/10
                </div>
              </div>
              <div style={{ textAlign: 'right', color: '#999', fontSize: '13px' }}>
                <div>{analysis.length} chars</div>
                <div>{analysis.wordCount} words</div>
              </div>
            </div>
          </div>

          {/* Psychological Triggers */}
          {analysis.triggers.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: '#E0E0E0' }}>
                🎯 Psychological Triggers ({analysis.triggers.length})
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {analysis.triggers.map((trigger, idx) => (
                  <div key={idx} style={{
                    padding: '8px 12px',
                    backgroundColor: '#141416',
                    border: `1px solid ${getTriggerColor(trigger.impact)}`,
                    borderRadius: '2px',
                    fontSize: '13px'
                  }}>
                    <div style={{ color: getTriggerColor(trigger.impact), fontWeight: 600, marginBottom: '2px' }}>
                      {trigger.category}
                    </div>
                    {trigger.words && (
                      <div style={{ color: '#999', fontSize: '12px' }}>
                        {trigger.words.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Formulas */}
          {analysis.formulas.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: '#E0E0E0' }}>
                📐 Title Formula
              </h4>
              {analysis.formulas.map((formula, idx) => (
                <div key={idx} style={{
                  padding: '12px 16px',
                  backgroundColor: '#141416',
                  borderLeft: '3px solid #4CAF50',
                  borderRadius: '2px',
                  marginBottom: '8px'
                }}>
                  <div style={{ color: '#E0E0E0', fontWeight: 600, marginBottom: '4px' }}>
                    {formula.name}
                  </div>
                  <div style={{ color: '#4CAF50', fontSize: '13px' }}>
                    {formula.multiplier}× average performance
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Hook Patterns */}
          {analysis.hooks.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: '#E0E0E0' }}>
                🪝 Hook Patterns
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {analysis.hooks.map((hook, idx) => (
                  <div key={idx} style={{
                    padding: '6px 12px',
                    backgroundColor: '#141416',
                    border: '1px solid #B58AF6',
                    borderRadius: '2px',
                    color: '#B58AF6',
                    fontSize: '13px'
                  }}>
                    {hook}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strengths */}
          {analysis.strengths.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: '#4CAF50' }}>
                ✅ Strengths
              </h4>
              <ul style={{ margin: 0, paddingLeft: '20px', color: '#E0E0E0' }}>
                {analysis.strengths.map((strength, idx) => (
                  <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{strength}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Weaknesses */}
          {analysis.weaknesses.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: '#FF9800' }}>
                ⚠️ Improvement Opportunities
              </h4>
              <ul style={{ margin: 0, paddingLeft: '20px', color: '#E0E0E0' }}>
                {analysis.weaknesses.map((weakness, idx) => (
                  <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{weakness}</li>
                ))}
              </ul>
            </div>
          )}

          <div style={{
            padding: '12px 16px',
            backgroundColor: '#141416',
            borderRadius: '2px',
            borderLeft: '3px solid #B58AF6',
            fontSize: '13px',
            color: '#999'
          }}>
            💡 <strong style={{ color: '#E0E0E0' }}>Pro Tip:</strong> Layer 2-3 different trigger categories + a proven formula for maximum impact
          </div>
        </div>
      )}
    </div>
  );
}
