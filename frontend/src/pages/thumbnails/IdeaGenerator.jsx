import React, { useState } from 'react'
import RelatedTools from './RelatedTools'

const NICHES = [
  'Tech / AI', 'Finance / Investing', 'Business / Entrepreneurship',
  'Lifestyle / Vlog', 'Gaming', 'Education', 'Health / Fitness',
  'Food / Cooking', 'Travel', 'Entertainment', 'Science', 'Other'
]

const ARCHETYPES = [
  {
    name: 'Before/After Split',
    icon: '🔄',
    template: (topic) => `Split-screen showing the transformation. Left side: the "before" state of ${topic} (dull, broken, mundane). Right side: the dramatic "after" (vivid, impressive, aspirational). Use contrasting colors on each half.`,
    when: 'Transformations, tutorials, makeovers, progress videos',
    source: 'Paddy Galloway — proven across fitness, home improvement, business channels',
    tips: ['Make the contrast EXTREME — subtle differences don\'t read at thumbnail size', 'Use warm tones on the "after" side, cool/grey on "before"', 'Arrow or dividing line draws the eye across'],
  },
  {
    name: 'Expressive Face + Object',
    icon: '😱',
    template: (topic) => `Your face showing genuine shock/excitement/disbelief while holding or pointing at something related to ${topic}. The object should be the "proof" — the thing that makes it real. Face takes up 40% of the frame.`,
    when: 'Reactions, unboxings, reveals, surprising results',
    source: 'Chucky Appleby (MrBeast) — "Faces are the most powerful thumbnail element"',
    tips: ['Expression must be REAL — fake surprise is the #1 turn-off', 'Object should be clearly identifiable at small size', 'Eyes looking at the object guides viewer attention'],
  },
  {
    name: 'Curiosity Object',
    icon: '🔮',
    template: (topic) => `A single mysterious or unusual object center-frame against a clean background. The object represents ${topic} but in an unexpected way. Minimal text — let the image create the question.`,
    when: 'Explainers, mystery content, "what is this?" videos',
    source: 'vidIQ — "The thumbnail with the most negative space catches the eye in a cluttered feed"',
    tips: ['ONE object, lots of negative space', 'The object should raise a question by itself', 'Background color should contrast strongly with the object'],
  },
  {
    name: '$1 vs $1M Progression',
    icon: '📊',
    template: (topic) => `Show a clear progression from cheap/simple to expensive/complex related to ${topic}. 3 items in a row, escalating in quality. Use size difference to emphasize — the expensive one should be physically larger in frame.`,
    when: 'Comparison videos, tier lists, "which is best" content',
    source: 'Paddy Galloway — MrBeast\'s most reliable format',
    tips: ['3 items max — more creates clutter', 'Price tags or labels help at small size', 'Background gradient from dark to bright reinforces progression'],
  },
  {
    name: 'Versus Battle',
    icon: '⚔️',
    template: (topic) => `Two opposing elements from ${topic} facing each other with dramatic tension. Lightning, VS text, or a dividing line between them. Each side gets its own color palette. The viewer should immediately wonder "who wins?"`,
    when: 'Comparisons, debates, competitions, product showdowns',
    source: 'vidIQ + Paddy Galloway — taps into tribal psychology',
    tips: ['Complementary color split (red vs blue is classic)', 'Both sides should look equally powerful — lopsided = no curiosity', 'Slight angle/tilt adds energy'],
  },
  {
    name: 'Text-Heavy Statement',
    icon: '💬',
    template: (topic) => `Bold, provocative text statement about ${topic} on a dark background. 3-5 words MAX. The text IS the thumbnail — no face, minimal imagery. Use a contrasting accent color for one key word.`,
    when: 'Hot takes, news, opinion pieces, controversial topics',
    source: 'vidIQ — "3-5 words. Any more and it starts looking messy"',
    tips: ['One word in a different color creates hierarchy', 'ALL CAPS for impact', 'Test readability at mobile size — if you squint, too small'],
  },
  {
    name: 'Exclusive Access',
    icon: '🚪',
    template: (topic) => `Show yourself in a place or situation viewers can't normally access related to ${topic}. The setting IS the story — behind-the-scenes, restricted areas, with famous people. Candid angle, not posed.`,
    when: 'Behind-the-scenes, interviews, rare access, factory tours',
    source: 'Chucky Appleby — "Give them a window into a world they can\'t enter"',
    tips: ['Candid > posed — authenticity creates trust', 'Environmental detail shows it\'s real, not staged', 'Your expression should show genuine awe'],
  },
  {
    name: 'Familiar + Unexpected',
    icon: '🤯',
    template: (topic) => `Take something everyone recognizes and put it in an impossible or absurd context related to ${topic}. The juxtaposition should make someone do a double-take. "Wait, is that real?" is the goal.`,
    when: 'Creative concepts, experiments, "what if" videos, stunts',
    source: 'Paddy Galloway — "Pattern interrupt in the feed"',
    tips: ['The familiar element must be instantly recognizable', 'The unexpected twist should be visible in under 1 second', 'Photorealistic > obviously photoshopped'],
  },
  {
    name: 'Negative Space Hero',
    icon: '⬛',
    template: (topic) => `Minimal composition: one small subject related to ${topic} surrounded by vast empty space. Dark or single-color background. The emptiness makes the subject impossible to ignore in a busy feed.`,
    when: 'Standing out in cluttered feeds, premium/luxury feel, serious topics',
    source: 'vidIQ — "A single peanut with tons of white space outperforms cluttered thumbnails"',
    tips: ['Subject should be in the lower-right or center', 'Background doesn\'t have to be white — dark works too', 'This style ONLY works if competitors are all cluttered'],
  },
  {
    name: 'Proof/Results Screenshot',
    icon: '📈',
    template: (topic) => `A screenshot or display showing real results/data about ${topic} — analytics dashboards, bank accounts, metrics. Your face reacting to the numbers in the corner. Circle or arrow pointing to the key number.`,
    when: 'Results videos, income reports, case studies, tutorials with proof',
    source: 'Paddy Galloway — credibility through specificity',
    tips: ['Specific numbers > vague claims ("$47,382" not "lots of money")', 'Red circle/arrow is cliché but WORKS', 'Blur sensitive info — the partial reveal increases curiosity'],
  },
]

const PACKAGING_ANGLES = [
  { label: 'Shock / Surprise', emoji: '😱', desc: 'Lead with the most surprising element' },
  { label: 'Aspiration', emoji: '✨', desc: 'Show the dream outcome' },
  { label: 'Fear / Warning', emoji: '⚠️', desc: 'Show what could go wrong' },
  { label: 'Curiosity Gap', emoji: '❓', desc: 'Show just enough to create a question' },
  { label: 'Social Proof', emoji: '👥', desc: 'Show that others are already doing it' },
  { label: 'Contrast / Comparison', emoji: '⚖️', desc: 'Show two extremes side by side' },
]

const cardStyle = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 12,
  padding: 24,
  marginBottom: 16,
}

const IdeaGenerator = () => {
  const [topic, setTopic] = useState('')
  const [niche, setNiche] = useState('')
  const [generated, setGenerated] = useState(false)
  const [selectedArchetype, setSelectedArchetype] = useState(null)
  const [selectedAngle, setSelectedAngle] = useState(null)

  const handleGenerate = () => {
    if (!topic.trim()) return
    setGenerated(true)
    setSelectedArchetype(null)
    setSelectedAngle(null)
  }

  const handleReset = () => {
    setTopic('')
    setNiche('')
    setGenerated(false)
    setSelectedArchetype(null)
    setSelectedAngle(null)
  }

  return (
    <div>
      {/* Input Section */}
      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700 }}>
          💡 Thumbnail Idea Generator
        </h3>
        <p style={{ color: '#888', fontSize: 14, margin: '0 0 20px' }}>
          Input your video topic and get thumbnail concepts grounded in expert frameworks from Paddy Galloway, Chucky Appleby (MrBeast), and vidIQ.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Enter your video topic or hook..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            style={{
              flex: 1,
              minWidth: 280,
              padding: '12px 16px',
              background: '#1B1B1F',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              color: '#fff',
              fontSize: 15,
              fontFamily: 'var(--font-primary)',
              outline: 'none',
            }}
          />
          <select
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            style={{
              padding: '12px 16px',
              background: '#1B1B1F',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              color: niche ? '#fff' : '#666',
              fontSize: 14,
              fontFamily: 'var(--font-primary)',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="">Select niche (optional)</option>
            {NICHES.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleGenerate}
            disabled={!topic.trim()}
            style={{
              padding: '10px 24px',
              background: topic.trim() ? '#B58AF6' : '#333',
              color: topic.trim() ? '#000' : '#666',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 700,
              cursor: topic.trim() ? 'pointer' : 'not-allowed',
              fontFamily: 'var(--font-primary)',
            }}
          >
            Generate Concepts
          </button>
          {generated && (
            <button
              onClick={handleReset}
              style={{
                padding: '10px 24px',
                background: 'transparent',
                color: '#888',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'var(--font-primary)',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {generated && (
        <>
          {/* Packaging Angle Selector */}
          <div style={cardStyle}>
            <h4 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>
              🎭 Choose a Packaging Angle
            </h4>
            <p style={{ color: '#777', fontSize: 13, margin: '0 0 14px' }}>
              How do you want viewers to FEEL? This shapes which archetype works best.
              <span style={{ color: '#666', fontStyle: 'italic' }}> — Paddy Galloway: "The packaging is the product"</span>
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PACKAGING_ANGLES.map(angle => (
                <button
                  key={angle.label}
                  onClick={() => setSelectedAngle(selectedAngle === angle.label ? null : angle.label)}
                  style={{
                    padding: '8px 16px',
                    background: selectedAngle === angle.label ? '#B58AF620' : '#1B1B1F',
                    border: `1px solid ${selectedAngle === angle.label ? '#B58AF6' : 'var(--border-subtle)'}`,
                    borderRadius: 8,
                    color: selectedAngle === angle.label ? '#B58AF6' : '#aaa',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-primary)',
                    transition: 'all 150ms ease',
                  }}
                >
                  {angle.emoji} {angle.label}
                </button>
              ))}
            </div>
          </div>

          {/* Archetype Concepts */}
          <div style={{ marginBottom: 12 }}>
            <h4 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>
              🖼️ Thumbnail Concepts for: <span style={{ color: '#B58AF6' }}>"{topic}"</span>
            </h4>
            <p style={{ color: '#666', fontSize: 13, margin: 0 }}>
              Click a concept to expand the full brief. Each is based on a proven archetype.
            </p>
          </div>

          {ARCHETYPES.map((arch, i) => {
            const isOpen = selectedArchetype === i
            return (
              <div
                key={arch.name}
                onClick={() => setSelectedArchetype(isOpen ? null : i)}
                style={{
                  ...cardStyle,
                  cursor: 'pointer',
                  borderColor: isOpen ? '#B58AF6' : 'var(--border-subtle)',
                  transition: 'border-color 150ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: 18, marginRight: 8 }}>{arch.icon}</span>
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{arch.name}</span>
                    <span style={{ color: '#666', fontSize: 13, marginLeft: 12 }}>{arch.when.split(',')[0]}</span>
                  </div>
                  <span style={{ color: '#666', fontSize: 18, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms ease' }}>▾</span>
                </div>

                {isOpen && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                    {/* Concept Brief */}
                    <div style={{ background: '#1B1B1F', borderRadius: 8, padding: 16, marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#B58AF6', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                        Concept Brief
                      </div>
                      <p style={{ color: '#ccc', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                        {arch.template(topic)}
                      </p>
                    </div>

                    {/* Best For */}
                    <div style={{ marginBottom: 12 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#888' }}>BEST FOR: </span>
                      <span style={{ fontSize: 13, color: '#aaa' }}>{arch.when}</span>
                    </div>

                    {/* Tips */}
                    <div style={{ marginBottom: 12 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#888' }}>EXPERT TIPS:</span>
                      {arch.tips.map((tip, j) => (
                        <div key={j} style={{ fontSize: 13, color: '#aaa', marginTop: 4, paddingLeft: 12 }}>
                          • {tip}
                        </div>
                      ))}
                    </div>

                    {/* Source */}
                    <div style={{ fontSize: 12, color: '#555', fontStyle: 'italic' }}>
                      📖 {arch.source}
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {/* Expert Reminder */}
          <div style={{ ...cardStyle, background: '#B58AF610', borderColor: '#B58AF640' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>
              🧪 Before You Design — The Glance Test
            </h4>
            <p style={{ color: '#999', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
              "Put your thumbnail on a Google Slide. Blank slide before, blank slide after. Flash onto it for a split second. Can you process what's on screen instantly? If not, it's too cluttered."
              <span style={{ color: '#666', fontStyle: 'italic' }}> — Paddy Galloway</span>
            </p>
          </div>
        </>
      )}
      <RelatedTools links={[
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Turn your idea into a full thumbnail brief' },
        { tab: 'swipefile', label: 'Swipe File', icon: '📂', reason: 'See great thumbnail examples for inspiration' },
        { tab: 'niches', label: 'Niche Patterns', icon: '🎯', reason: 'What works specifically in your niche' },
        { tab: 'synergy', label: 'Title + Thumbnail', icon: '🤝', reason: 'Make your title and thumbnail work together' },
      ]} />
    </div>
  )
}

export default IdeaGenerator
