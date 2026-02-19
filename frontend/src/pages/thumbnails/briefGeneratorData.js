// Data constants and generation logic for BriefGenerator

export const STYLES = {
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

export const NICHES = [
  'Tech/AI', 'Finance/Investing', 'Gaming', 'Lifestyle/Vlog', 'Education',
  'Entertainment', 'Fitness/Health', 'Food/Cooking', 'Business', 'Science', 'Other'
]

export const EMOTION_OPTIONS = [
  { emoji: '😱', label: 'Shock/Surprise', color: '#ef4444' },
  { emoji: '🤩', label: 'Excitement', color: '#eab308' },
  { emoji: '😡', label: 'Anger/Outrage', color: '#dc2626' },
  { emoji: '🤔', label: 'Curiosity', color: '#3b82f6' },
  { emoji: '😂', label: 'Humor', color: '#22c55e' },
  { emoji: '😢', label: 'Empathy/Sadness', color: '#6366f1' },
  { emoji: '🤯', label: 'Mind-blown', color: '#f97316' },
  { emoji: '😏', label: 'Intrigue', color: '#a855f7' },
]

export const COLOR_COMBOS = [
  { name: 'Red + Yellow', colors: ['#ef4444', '#eab308'], vibe: 'Urgency, energy' },
  { name: 'Blue + White', colors: ['#3b82f6', '#ffffff'], vibe: 'Trust, clarity' },
  { name: 'Green + Black', colors: ['#22c55e', '#000000'], vibe: 'Money, power' },
  { name: 'Purple + Gold', colors: ['#a855f7', '#eab308'], vibe: 'Premium, luxury' },
  { name: 'Orange + Dark', colors: ['#f97316', '#1a1a1a'], vibe: 'Bold, attention' },
  { name: 'Red + Black', colors: ['#ef4444', '#000000'], vibe: 'Danger, drama' },
]

const suggestColors = (emotion) => {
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

export const generateBrief = (inputs) => {
  const { topic, hook, title, niche, emotion, hasface } = inputs

  const concepts = []

  if (hasface) {
    concepts.push({
      name: 'The Reaction Shot',
      description: `Close-up face expressing ${emotion?.label || 'shock'} with ${topic} visible in background or as overlay.`,
      elements: ['Face with clear emotion', `${topic} visual reference`, 'High contrast background'],
      textAdvice: 'Max 3 words if any text needed. Let the face tell the story.',
      source: 'Chucky Appleby: "The face is always the anchor element"',
    })
  }

  concepts.push({
    name: 'The Scale Shot',
    description: `Show ${topic} at an unexpected scale or in a surprising context. Use visual contrast to create a "wait, what?" moment.`,
    elements: ['Main subject at dramatic scale', 'Reference object for comparison', 'Clean background with negative space'],
    textAdvice: 'Zero text ideal. If needed, one number or word max.',
    source: 'Paddy Galloway: "The best thumbnails tell a story without any text"',
  })

  concepts.push({
    name: 'The Curiosity Gap',
    description: `Partially reveal ${topic} — show enough to intrigue but hide the payoff. Use blur, censoring, or strategic framing.`,
    elements: ['Partially hidden/blurred key element', 'Arrow or visual cue pointing to mystery', 'Bold single word or "?"'],
    textAdvice: 'One word that amplifies curiosity. "THIS?" or "WHY?" or "HOW?"',
    source: 'vidIQ: "If the thumbnail answers the question, there\'s no reason to click"',
  })

  concepts.push({
    name: 'The Split Contrast',
    description: `Before/after or versus composition. Show the tension in ${topic} through visual opposition.`,
    elements: ['Left vs right split', 'Color-coded sides (e.g., red vs green)', 'Clear subject on each side'],
    textAdvice: '"VS" or an arrow between sides. No other text.',
    source: 'Paddy Galloway: "Contrast is the most powerful visual tool — use it everywhere"',
  })

  concepts.push({
    name: 'The Minimalist',
    description: `Single powerful image related to ${topic} with tons of negative space. Stand out by being the calmest thing in the feed.`,
    elements: ['One subject, centered or rule-of-thirds', 'Solid or gradient background', 'Nothing else'],
    textAdvice: 'Absolutely no text. Let simplicity be the hook.',
    source: 'vidIQ: "A single peanut with white space outperforms cluttered thumbnails"',
  })

  return {
    topic,
    hook: hook || '(not specified)',
    title: title || '(not specified)',
    niche: niche || 'General',
    emotion: emotion || { emoji: '🤔', label: 'Curiosity' },
    concepts: concepts.slice(0, 5),
    colorSuggestions: suggestColors(emotion),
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
