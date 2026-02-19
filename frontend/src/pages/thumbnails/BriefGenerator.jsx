import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const STYLES = {
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
  },
  label: {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: '#B58AF6',
    marginBottom: 6,
    fontFamily: 'var(--font-primary)',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: 8,
    border: '1px solid var(--border-subtle)',
    background: 'var(--bg-card)',
    color: '#e0e0e0',
    fontSize: 14,
    fontFamily: 'var(--font-primary)',
    outline: 'none',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: 8,
    border: '1px solid var(--border-subtle)',
    background: 'var(--bg-card)',
    color: '#e0e0e0',
    fontSize: 14,
    fontFamily: 'var(--font-primary)',
    outline: 'none',
    resize: 'vertical',
    minHeight: 80,
    boxSizing: 'border-box',
  },
  button: {
    background: '#B58AF6',
    color: '#000',
    border: 'none',
    padding: '12px 28px',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    fontFamily: 'var(--font-primary)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: '#e0e0e0',
    margin: '0 0 12px 0',
    fontFamily: 'var(--font-primary)',
  },
  tag: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 600,
    marginRight: 6,
    marginBottom: 6,
  },
}

const NICHES = [
  'Tech/AI', 'Finance/Investing', 'Gaming', 'Lifestyle/Vlog', 'Education',
  'Entertainment', 'Fitness/Health', 'Food/Cooking', 'Business', 'Science', 'Other'
]

const EMOTION_OPTIONS = [
  { emoji: '😱', label: 'Shock/Surprise', color: '#ef4444' },
  { emoji: '🤩', label: 'Excitement', color: '#eab308' },
  { emoji: '😡', label: 'Anger/Outrage', color: '#dc2626' },
  { emoji: '🤔', label: 'Curiosity', color: '#3b82f6' },
  { emoji: '😂', label: 'Humor', color: '#22c55e' },
  { emoji: '😢', label: 'Empathy/Sadness', color: '#6366f1' },
  { emoji: '🤯', label: 'Mind-blown', color: '#f97316' },
  { emoji: '😏', label: 'Intrigue', color: '#a855f7' },
]

const COLOR_COMBOS = [
  { name: 'Red + Yellow', colors: ['#ef4444', '#eab308'], vibe: 'Urgency, energy' },
  { name: 'Blue + White', colors: ['#3b82f6', '#ffffff'], vibe: 'Trust, clarity' },
  { name: 'Green + Black', colors: ['#22c55e', '#000000'], vibe: 'Money, power' },
  { name: 'Purple + Gold', colors: ['#a855f7', '#eab308'], vibe: 'Premium, luxury' },
  { name: 'Orange + Dark', colors: ['#f97316', '#1a1a1a'], vibe: 'Bold, attention' },
  { name: 'Red + Black', colors: ['#ef4444', '#000000'], vibe: 'Danger, drama' },
]

const generateBrief = (inputs) => {
  const { topic, hook, title, niche, emotion, hasface } = inputs

  const concepts = []

  // Concept 1: Face + Emotion focus
  if (hasface) {
    concepts.push({
      name: 'The Reaction Shot',
      description: `Close-up face expressing ${emotion?.label || 'shock'} with ${topic} visible in background or as overlay.`,
      elements: ['Face with clear emotion', `${topic} visual reference`, 'High contrast background'],
      textAdvice: 'Max 3 words if any text needed. Let the face tell the story.',
      source: 'Chucky Appleby: "The face is always the anchor element"',
    })
  }

  // Concept 2: Object/Scale focus
  concepts.push({
    name: 'The Scale Shot',
    description: `Show ${topic} at an unexpected scale or in a surprising context. Use visual contrast to create a "wait, what?" moment.`,
    elements: ['Main subject at dramatic scale', 'Reference object for comparison', 'Clean background with negative space'],
    textAdvice: 'Zero text ideal. If needed, one number or word max.',
    source: 'Paddy Galloway: "The best thumbnails tell a story without any text"',
  })

  // Concept 3: Curiosity gap
  concepts.push({
    name: 'The Curiosity Gap',
    description: `Partially reveal ${topic} — show enough to intrigue but hide the payoff. Use blur, censoring, or strategic framing.`,
    elements: ['Partially hidden/blurred key element', 'Arrow or visual cue pointing to mystery', 'Bold single word or "?"'],
    textAdvice: 'One word that amplifies curiosity. "THIS?" or "WHY?" or "HOW?"',
    source: 'vidIQ: "If the thumbnail answers the question, there\'s no reason to click"',
  })

  // Concept 4: Contrast/comparison
  concepts.push({
    name: 'The Split Contrast',
    description: `Before/after or versus composition. Show the tension in ${topic} through visual opposition.`,
    elements: ['Left vs right split', 'Color-coded sides (e.g., red vs green)', 'Clear subject on each side'],
    textAdvice: '"VS" or an arrow between sides. No other text.',
    source: 'Paddy Galloway: "Contrast is the most powerful visual tool — use it everywhere"',
  })

  // Concept 5: Minimal/clean
  concepts.push({
    name: 'The Minimalist',
    description: `Single powerful image related to ${topic} with tons of negative space. Stand out by being the calmest thing in the feed.`,
    elements: ['One subject, centered or rule-of-thirds', 'Solid or gradient background', 'Nothing else'],
    textAdvice: 'Absolutely no text. Let simplicity be the hook.',
    source: 'vidIQ: "A single peanut with white space outperforms cluttered thumbnails"',
  })

  // Build the brief
  return {
    topic,
    hook: hook || '(not specified)',
    title: title || '(not specified)',
    niche: niche || 'General',
    emotion: emotion || { emoji: '🤔', label: 'Curiosity' },
    concepts: concepts.slice(0, 5),
    colorSuggestions: suggestColors(emotion, niche),
    checklist: [
      'Does each concept have ≤3 elements?',
      'Would this pass the glance test at mobile size (160×90px)?',
      'Does it complement the title (not duplicate it)?',
      'Is the emotion clear within 0.5 seconds?',
      'Does it have CCN fit? (Core fans + Casual viewers + New audience)',
      'Would you click this over competitors in the same feed?',
    ],
  }
}

const suggestColors = (emotion, niche) => {
  if (!emotion) return COLOR_COMBOS.slice(0, 3)
  const map = {
    'Shock/Surprise': [0, 5],
    'Excitement': [0, 3],
    'Anger/Outrage': [5, 0],
    'Curiosity': [1, 3],
    'Humor': [0, 4],
    'Empathy/Sadness': [1, 3],
    'Mind-blown': [4, 3],
    'Intrigue': [3, 2],
  }
  const indices = map[emotion.label] || [0, 1]
  return indices.map(i => COLOR_COMBOS[i])
}

const BriefGenerator = () => {
  const [topic, setTopic] = useState('')
  const [hook, setHook] = useState('')
  const [title, setTitle] = useState('')
  const [niche, setNiche] = useState('')
  const [emotion, setEmotion] = useState(null)
  const [hasFace, setHasFace] = useState(true)
  const [brief, setBrief] = useState(null)

  const handleGenerate = () => {
    if (!topic.trim()) return
    const result = generateBrief({
      topic: topic.trim(),
      hook: hook.trim(),
      title: title.trim(),
      niche,
      emotion,
      hasface: hasFace,
    })
    setBrief(result)
  }

  return (
    <div>
      <div style={{ ...STYLES.card, borderLeft: '3px solid #B58AF6' }}>
        <p style={{ fontSize: 14, color: '#8a8a96', margin: 0, lineHeight: 1.6 }}>
          <strong style={{ color: '#B58AF6' }}>📋 Thumbnail Brief Generator</strong> — Input your video topic
          and hook, get 5 expert-grounded thumbnail concepts with specific element layouts, text advice, color
          suggestions, and a validation checklist. Based on frameworks from Paddy Galloway, Chucky Appleby (MrBeast),
          and vidIQ.
        </p>
      </div>

      {/* Input Form */}
      <div style={STYLES.card}>
        <h3 style={STYLES.sectionTitle}>📝 Video Details</h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={STYLES.label}>Video Topic *</label>
            <input
              style={STYLES.input}
              placeholder="e.g., Tesla's new $25K car"
              value={topic}
              onChange={e => setTopic(e.target.value)}
            />
          </div>
          <div>
            <label style={STYLES.label}>Title (if decided)</label>
            <input
              style={STYLES.input}
              placeholder="e.g., This Changes Everything for Tesla"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={STYLES.label}>Main Hook / Angle</label>
          <textarea
            style={STYLES.textarea}
            placeholder="What's the most interesting/surprising thing about this video? e.g., 'Tesla quietly released specs that beat every competitor by 2x'"
            value={hook}
            onChange={e => setHook(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={STYLES.label}>Niche</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {NICHES.map(n => (
                <button
                  key={n}
                  onClick={() => setNiche(n)}
                  style={{
                    ...STYLES.tag,
                    background: niche === n ? '#B58AF6' : 'rgba(181,138,246,0.1)',
                    color: niche === n ? '#000' : '#B58AF6',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label style={STYLES.label}>Will there be a face?</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              {[true, false].map(v => (
                <button
                  key={String(v)}
                  onClick={() => setHasFace(v)}
                  style={{
                    ...STYLES.tag,
                    background: hasFace === v ? '#B58AF6' : 'rgba(181,138,246,0.1)',
                    color: hasFace === v ? '#000' : '#B58AF6',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '6px 16px',
                    fontSize: 13,
                  }}
                >
                  {v ? '👤 Yes' : '🚫 No face'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={STYLES.label}>Target Emotion</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {EMOTION_OPTIONS.map(e => (
              <button
                key={e.label}
                onClick={() => setEmotion(e)}
                style={{
                  background: emotion?.label === e.label ? e.color + '33' : 'rgba(255,255,255,0.04)',
                  border: emotion?.label === e.label ? `2px solid ${e.color}` : '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: '8px 14px',
                  cursor: 'pointer',
                  color: '#e0e0e0',
                  fontSize: 13,
                  fontFamily: 'var(--font-primary)',
                }}
              >
                <span style={{ marginRight: 4 }}>{e.emoji}</span>
                {e.label}
              </button>
            ))}
          </div>
        </div>

        <button
          style={{ ...STYLES.button, opacity: topic.trim() ? 1 : 0.4 }}
          onClick={handleGenerate}
          disabled={!topic.trim()}
        >
          📋 Generate Thumbnail Brief
        </button>
      </div>

      {/* Generated Brief */}
      {brief && (
        <div>
          {/* Summary header */}
          <div style={{ ...STYLES.card, borderLeft: '3px solid #22c55e' }}>
            <h3 style={{ ...STYLES.sectionTitle, marginBottom: 8 }}>📋 Thumbnail Brief</h3>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#8a8a96' }}>
              <span><strong>Topic:</strong> {brief.topic}</span>
              <span><strong>Niche:</strong> {brief.niche}</span>
              <span><strong>Emotion:</strong> {brief.emotion.emoji} {brief.emotion.label}</span>
            </div>
            {brief.hook !== '(not specified)' && (
              <p style={{ fontSize: 13, color: '#8a8a96', margin: '8px 0 0' }}>
                <strong>Hook:</strong> {brief.hook}
              </p>
            )}
            {brief.title !== '(not specified)' && (
              <p style={{ fontSize: 13, color: '#8a8a96', margin: '4px 0 0' }}>
                <strong>Title:</strong> {brief.title}
              </p>
            )}
          </div>

          {/* Concepts */}
          <h3 style={{ ...STYLES.sectionTitle, marginBottom: 16 }}>
            🎨 5 Thumbnail Concepts
          </h3>
          <p style={{ fontSize: 13, color: '#5A5A64', margin: '-8px 0 16px' }}>
            Based on Paddy Galloway's brief format: "10 one-page idea briefs — thumbnail sketch + title + why it works"
          </p>

          {brief.concepts.map((concept, i) => (
            <div key={i} style={{ ...STYLES.card, borderLeft: `3px solid ${EMOTION_OPTIONS[i % EMOTION_OPTIONS.length].color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <span style={{
                    ...STYLES.tag,
                    background: 'rgba(181,138,246,0.15)',
                    color: '#B58AF6',
                  }}>
                    Concept {i + 1}
                  </span>
                  <h4 style={{ fontSize: 16, fontWeight: 700, color: '#e0e0e0', margin: '8px 0 4px', fontFamily: 'var(--font-primary)' }}>
                    {concept.name}
                  </h4>
                </div>
              </div>

              <p style={{ fontSize: 14, color: '#c0c0c8', lineHeight: 1.6, margin: '0 0 14px' }}>
                {concept.description}
              </p>

              <div style={{ marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#B58AF6' }}>3 ELEMENTS:</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {concept.elements.map((el, j) => (
                    <span key={j} style={{
                      ...STYLES.tag,
                      background: 'rgba(255,255,255,0.06)',
                      color: '#c0c0c8',
                      border: '1px solid var(--border-subtle)',
                    }}>
                      {j + 1}. {el}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#eab308' }}>💬 TEXT ADVICE:</span>
                <p style={{ fontSize: 13, color: '#8a8a96', margin: '4px 0 0' }}>{concept.textAdvice}</p>
              </div>

              <div style={{
                fontSize: 12,
                color: '#5A5A64',
                fontStyle: 'italic',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 8,
              }}>
                📚 {concept.source}
              </div>
            </div>
          ))}

          {/* Color Suggestions */}
          <div style={STYLES.card}>
            <h3 style={STYLES.sectionTitle}>🎨 Suggested Color Palettes</h3>
            <p style={{ fontSize: 13, color: '#5A5A64', margin: '-4px 0 12px' }}>
              Based on target emotion: {brief.emotion.emoji} {brief.emotion.label}
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {brief.colorSuggestions.map((combo, i) => (
                <div key={i} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 16,
                  flex: '1 1 200px',
                }}>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    {combo.colors.map((c, j) => (
                      <div key={j} style={{
                        width: 36, height: 36, borderRadius: 8,
                        background: c, border: '1px solid rgba(255,255,255,0.1)',
                      }} />
                    ))}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#e0e0e0' }}>{combo.name}</div>
                  <div style={{ fontSize: 12, color: '#5A5A64' }}>{combo.vibe}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Validation Checklist */}
          <div style={STYLES.card}>
            <h3 style={STYLES.sectionTitle}>✅ Validation Checklist</h3>
            <p style={{ fontSize: 13, color: '#5A5A64', margin: '-4px 0 12px' }}>
              Run each concept through this before executing — from MrBeast's team and Paddy Galloway's process
            </p>
            {brief.checklist.map((item, i) => (
              <label key={i} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
                borderBottom: i < brief.checklist.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                cursor: 'pointer',
              }}>
                <input type="checkbox" style={{ accentColor: '#B58AF6', width: 16, height: 16 }} />
                <span style={{ fontSize: 14, color: '#c0c0c8' }}>{item}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <RelatedTools links={[
        { tab: 'synergy', label: 'Title+Thumbnail Synergy', icon: '🔗', reason: 'Ensure brief aligns with your title' },
        { tab: 'frameworks', label: 'Expert Frameworks', icon: '📐', reason: 'Ground your brief in proven systems' },
        { tab: 'colorcombos', label: 'Color Combos Guide', icon: '🎨', reason: 'Pick colors for your brief' },
      ]} />
    </div>
  )
}

export default BriefGenerator
