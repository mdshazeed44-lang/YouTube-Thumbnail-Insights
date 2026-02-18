import React, { useState } from 'react'
import { TITLE_FORMULAS } from './shared/constants'

const FormulaWorksheet = () => {
  const [selectedFormula, setSelectedFormula] = useState(null)
  const [inputs, setInputs] = useState({})
  const [variations, setVariations] = useState([])

  // Define templates with slots for each formula
  const formulaTemplates = {
    1: { // Stop Doing This
      template: 'Stop [DOING] [THING]. [EMOTION]!',
      slots: [
        { key: 'DOING', label: 'Action verb', placeholder: 'Doing, Making, Trying' },
        { key: 'THING', label: 'What they should stop', placeholder: 'the same mistake' },
        { key: 'EMOTION', label: 'Emotional punch', placeholder: 'I\'m Begging You' }
      ]
    },
    2: { // X Habits
      template: '[NUMBER] [EFFORT] Habits to [OUTCOME]',
      slots: [
        { key: 'NUMBER', label: 'Count', placeholder: '4, 7, 10' },
        { key: 'EFFORT', label: 'Effort level', placeholder: 'One-Minute, Simple, Daily' },
        { key: 'OUTCOME', label: 'Desired result', placeholder: 'Save 20+ Hours a Week' }
      ]
    },
    3: { // This Will Change Your Life
      template: 'This [THING] Will Change [WHAT] Forever',
      slots: [
        { key: 'THING', label: 'The tool/method', placeholder: 'Plugin, Hack, Strategy' },
        { key: 'WHAT', label: 'What changes', placeholder: 'Your Life, How You Work' }
      ]
    },
    4: { // Things You Should Never Do
      template: '[NUMBER] [CATEGORY] You Should Never [ACTION]',
      slots: [
        { key: 'NUMBER', label: 'Count', placeholder: '5, 10, 20' },
        { key: 'CATEGORY', label: 'Category/items', placeholder: 'Mistakes, Foods, Tools' },
        { key: 'ACTION', label: 'What to avoid', placeholder: 'Ignore, Eat, Use' }
      ]
    },
    5: { // I Tried
      template: 'I Tried [THING] for [TIME] ([RESULT])',
      slots: [
        { key: 'THING', label: 'What you tried', placeholder: 'YouTube Automation' },
        { key: 'TIME', label: 'Duration', placeholder: '150 Days, 6 Months' },
        { key: 'RESULT', label: 'Outcome', placeholder: 'Channel Exploded' }
      ]
    },
    6: { // How to in Timeframe
      template: 'How to [TASK] in [TIME]',
      slots: [
        { key: 'TASK', label: 'Goal/skill', placeholder: 'Become a Better Reader' },
        { key: 'TIME', label: 'Timeframe', placeholder: '8 Minutes, 30 Days' }
      ]
    },
    7: { // What No One Tells You
      template: 'What No One Tells You About [TOPIC]',
      slots: [
        { key: 'TOPIC', label: 'Subject area', placeholder: 'YouTube Growth, Investing' }
      ]
    }
  }

  const handleFormulaSelect = (formulaId) => {
    setSelectedFormula(formulaId)
    setInputs({})
    setVariations([])
  }

  const handleInputChange = (key, value) => {
    setInputs(prev => ({ ...prev, [key]: value }))
  }

  const generateVariations = () => {
    if (!selectedFormula || !formulaTemplates[selectedFormula]) return

    const template = formulaTemplates[selectedFormula]
    const baseTitle = template.template.replace(/\[(\w+)\]/g, (match, key) => {
      return inputs[key] || `[${key}]`
    })

    // Generate 5 variations with different packaging techniques
    const variations = [
      { 
        title: baseTitle,
        technique: 'Base Formula',
        score: scoreTitle(baseTitle)
      },
      {
        title: addEmphasis(baseTitle),
        technique: 'Added Emphasis',
        score: scoreTitle(addEmphasis(baseTitle))
      },
      {
        title: addSpecificity(baseTitle, inputs),
        technique: 'More Specific',
        score: scoreTitle(addSpecificity(baseTitle, inputs))
      },
      {
        title: addIntensity(baseTitle),
        technique: 'Intensity Boost',
        score: scoreTitle(addIntensity(baseTitle))
      },
      {
        title: addCuriosity(baseTitle),
        technique: 'Curiosity Layer',
        score: scoreTitle(addCuriosity(baseTitle))
      }
    ].sort((a, b) => b.score - a.score)

    setVariations(variations)
  }

  // Packaging techniques
  const addEmphasis = (title) => {
    const exclamations = ['(You Need This)', '(Don\'t Miss This)', '(Must Watch)']
    return `${title} ${exclamations[Math.floor(Math.random() * exclamations.length)]}`
  }

  const addSpecificity = (title, inputs) => {
    if (inputs.NUMBER && !title.includes(inputs.NUMBER)) {
      return title.replace(/\d+/, inputs.NUMBER)
    }
    return title.replace('This', 'This One Simple').replace('You', 'You (Yes, You)')
  }

  const addIntensity = (title) => {
    return title
      .replace('Stop', 'STOP')
      .replace('Never', 'NEVER')
      .replace('This Will', 'This WILL')
      .replace('!', '!!!')
  }

  const addCuriosity = (title) => {
    const prefixes = ['Wait...', 'Seriously,', 'Real Talk:']
    return `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${title}`
  }

  // Simple scoring based on BENS framework
  const scoreTitle = (title) => {
    let score = 5.0

    // Big: power words, numbers, emphasis
    if (/stop|never|best|worst|insane|secret|hidden/i.test(title)) score += 1.5
    if (/\d+/.test(title)) score += 0.8
    if (/!!!|STOP|NEVER/.test(title)) score += 0.5

    // Easy: short, simple words
    const wordCount = title.split(' ').length
    if (wordCount >= 6 && wordCount <= 12) score += 1.0
    if (wordCount > 15) score -= 0.5

    // New: freshness signals
    if (/(new|today|2026|recently|just|now)/i.test(title)) score += 0.7

    // Penalties
    if (title.includes('[') || title.includes(']')) score -= 2.0 // incomplete
    if (title.length > 100) score -= 1.0

    return Math.max(1.0, Math.min(10.0, score))
  }

  const allSlotsFilled = () => {
    if (!selectedFormula || !formulaTemplates[selectedFormula]) return false
    const slots = formulaTemplates[selectedFormula].slots
    return slots.every(slot => inputs[slot.key]?.trim())
  }

  const selectedFormulaData = selectedFormula 
    ? TITLE_FORMULAS.find(f => f.id === selectedFormula)
    : null

  return (
    <div style={{
      marginTop: 32,
      background: 'linear-gradient(135deg, #1B1B1F 0%, #141416 100%)',
      border: '1px solid #252525',
      borderRadius: 12,
      padding: 32,
      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    }}>
      {/* Header */}
      <div style={{ marginBottom: 24, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📝</div>
        <h2 style={{ 
          fontSize: 28, 
          fontWeight: 700, 
          color: '#ffffff',
          marginBottom: 8,
          fontFamily: "'Bebas Neue', sans-serif",
          letterSpacing: '0.5px'
        }}>
          Formula Worksheet
        </h2>
        <p style={{ fontSize: 14, color: '#AAAAAA', maxWidth: 700, margin: '0 auto' }}>
          Pick a proven formula, fill in the blanks, and generate variations. Each formula has been tested on millions of views.
        </p>
      </div>

      {/* Formula Selector */}
      <div style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: '#ffffff', marginBottom: 16 }}>
          1. Choose Your Formula
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          {TITLE_FORMULAS.map(formula => (
            <button
              key={formula.id}
              onClick={() => handleFormulaSelect(formula.id)}
              style={{
                padding: 16,
                background: selectedFormula === formula.id 
                  ? 'linear-gradient(135deg, #B58AF6 0%, #8B5CF6 100%)'
                  : '#1F1F23',
                border: selectedFormula === formula.id ? '2px solid #B58AF6' : '1px solid #303030',
                borderRadius: 8,
                color: '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (selectedFormula !== formula.id) {
                  e.currentTarget.style.background = '#252529'
                  e.currentTarget.style.borderColor = '#404040'
                }
              }}
              onMouseLeave={(e) => {
                if (selectedFormula !== formula.id) {
                  e.currentTarget.style.background = '#1F1F23'
                  e.currentTarget.style.borderColor = '#303030'
                }
              }}
            >
              <div style={{ fontSize: 20, marginBottom: 6 }}>{formula.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{formula.formula}</div>
              <div style={{ fontSize: 11, color: '#AAAAAA' }}>{formula.example}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      {selectedFormula && formulaTemplates[selectedFormula] && (
        <div style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: '#ffffff', marginBottom: 16 }}>
            2. Fill in the Blanks
          </h3>
          <div style={{ 
            background: '#12121288',
            border: '1px solid #303030',
            borderRadius: 8,
            padding: 24,
          }}>
            {/* Formula Preview */}
            <div style={{ marginBottom: 20, padding: 16, background: '#1F1F23', borderRadius: 6, borderLeft: '3px solid #B58AF6' }}>
              <div style={{ fontSize: 12, color: '#AAAAAA', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Formula Template
              </div>
              <div style={{ fontSize: 15, color: '#ffffff', fontFamily: 'monospace' }}>
                {formulaTemplates[selectedFormula].template}
              </div>
            </div>

            {/* Input Fields */}
            <div style={{ display: 'grid', gap: 16 }}>
              {formulaTemplates[selectedFormula].slots.map(slot => (
                <div key={slot.key}>
                  <label style={{ display: 'block', fontSize: 13, color: '#CCCCCC', marginBottom: 6, fontWeight: 500 }}>
                    {slot.label}
                  </label>
                  <input
                    type="text"
                    value={inputs[slot.key] || ''}
                    onChange={(e) => handleInputChange(slot.key, e.target.value)}
                    placeholder={slot.placeholder}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: '#1F1F23',
                      border: '1px solid #404040',
                      borderRadius: 6,
                      color: '#ffffff',
                      fontSize: 14,
                      outline: 'none',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#B58AF6'}
                    onBlur={(e) => e.target.style.borderColor = '#404040'}
                  />
                </div>
              ))}
            </div>

            {/* Generate Button */}
            <button
              onClick={generateVariations}
              disabled={!allSlotsFilled()}
              style={{
                marginTop: 20,
                width: '100%',
                padding: '14px 24px',
                background: allSlotsFilled() 
                  ? 'linear-gradient(135deg, #B58AF6 0%, #8B5CF6 100%)'
                  : '#303030',
                border: 'none',
                borderRadius: 8,
                color: allSlotsFilled() ? '#ffffff' : '#666666',
                fontSize: 15,
                fontWeight: 600,
                cursor: allSlotsFilled() ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                opacity: allSlotsFilled() ? 1 : 0.5,
              }}
              onMouseEnter={(e) => {
                if (allSlotsFilled()) e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => {
                if (allSlotsFilled()) e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              🎯 Generate Variations
            </button>
          </div>
        </div>
      )}

      {/* Variations Output */}
      {variations.length > 0 && (
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: '#ffffff', marginBottom: 16 }}>
            3. Your Titles (Best First)
          </h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {variations.map((variation, index) => (
              <div
                key={index}
                style={{
                  padding: 16,
                  background: index === 0 
                    ? 'linear-gradient(135deg, rgba(181, 138, 246, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)'
                    : '#1F1F23',
                  border: index === 0 ? '2px solid #B58AF6' : '1px solid #303030',
                  borderRadius: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, color: '#ffffff', fontWeight: 500, marginBottom: 4 }}>
                      {variation.title}
                    </div>
                    <div style={{ fontSize: 11, color: '#AAAAAA' }}>
                      {variation.technique}
                    </div>
                  </div>
                  <div style={{
                    padding: '4px 10px',
                    background: variation.score >= 7.5 
                      ? '#10B981' 
                      : variation.score >= 6.0 
                        ? '#f59e0b' 
                        : '#f87171',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#ffffff',
                    marginLeft: 12,
                  }}>
                    {variation.score.toFixed(1)}
                  </div>
                </div>
                {index === 0 && (
                  <div style={{ 
                    marginTop: 8, 
                    padding: 8, 
                    background: '#12121288', 
                    borderRadius: 4,
                    fontSize: 11,
                    color: '#B58AF6'
                  }}>
                    🏆 Top pick — highest score
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Tips */}
          <div style={{ 
            marginTop: 20, 
            padding: 16, 
            background: '#12121288', 
            border: '1px dashed #404040',
            borderRadius: 8 
          }}>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.6 }}>
              💡 <strong style={{ color: '#ffffff' }}>Next Steps:</strong> Copy your favorite, test it against your content. Remember: formulas are starting points — adapt them to fit your voice and video content. The title must match what's in the video.
            </div>
          </div>
        </div>
      )}

      {/* Formula Context (when selected) */}
      {selectedFormulaData && !variations.length && (
        <div style={{
          marginTop: 20,
          padding: 20,
          background: '#12121288',
          border: '1px solid #303030',
          borderRadius: 8,
        }}>
          <div style={{ fontSize: 13, color: '#CCCCCC', lineHeight: 1.6 }}>
            <div style={{ marginBottom: 12 }}>
              <strong style={{ color: '#B58AF6' }}>Psychology:</strong> {selectedFormulaData.psychology}
            </div>
            <div style={{ marginBottom: 12 }}>
              <strong style={{ color: '#B58AF6' }}>How to Use:</strong> {selectedFormulaData.howToUse}
            </div>
            <div>
              <strong style={{ color: '#B58AF6' }}>When It Works:</strong> {selectedFormulaData.whenItWorks}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FormulaWorksheet
