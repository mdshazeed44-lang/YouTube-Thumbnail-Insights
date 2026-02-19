import React, { useState, useCallback } from 'react'
import RelatedTools from './RelatedTools'
import Tooltip, { HelpBanner } from './Tooltip'
import { useIsMobile } from './useMediaQuery'

const CRITERIA = [
  {
    id: 'catch',
    category: '3 C\'s Framework',
    label: 'Catch the Eye',
    question: 'Does your thumbnail stand out in a feed of competing videos?',
    tips: [
      'Use contrasting colors that pop against YouTube\'s white/dark backgrounds',
      'Leverage negative space — busy thumbnails blend together (vidIQ)',
      'Bold, simple shapes win over intricate details at small sizes (Chucky Appleby)',
    ],
    source: 'vidIQ 2025 Masterclass',
    weight: 1.2,
    tooltip: { text: 'Viewers scroll past 20+ thumbnails per minute. Your thumbnail competes with every other video on screen — not just in your niche, but everything YouTube shows. Bright contrasting colors, bold shapes, and negative space are your weapons.', source: 'vidIQ 2025 Masterclass' },
  },
  {
    id: 'convey',
    category: '3 C\'s Framework',
    label: 'Convey the Idea',
    question: 'Can a viewer understand what this video is about in under 1 second?',
    tips: [
      'The thumbnail should communicate the concept without needing the title',
      'Use visual metaphors — show the outcome or transformation',
      'If someone can\'t describe your thumbnail from memory, it\'s not clear enough',
    ],
    source: 'vidIQ 2025 Masterclass',
    weight: 1.2,
    tooltip: { text: 'The "1-second rule": if someone can\'t describe your thumbnail from memory after a 1-second flash, it\'s not conveying the idea. The thumbnail should work WITHOUT the title — title adds context, thumbnail communicates the concept visually.', source: 'vidIQ / Paddy Galloway' },
  },
  {
    id: 'curiosity',
    category: '3 C\'s Framework',
    label: 'Create Curiosity',
    question: 'Does the thumbnail make the viewer NEED to click to resolve a question?',
    tips: [
      'Show an unexpected scenario — "Why is that happening?"',
      'Create information gaps the viewer must click to close',
      'Pair with title to build curiosity — thumbnail shows, title tells (Paddy Galloway)',
    ],
    source: 'vidIQ 2025 Masterclass',
    weight: 1.2,
    tooltip: { text: 'Curiosity is the #1 click driver. Create an "information gap" — the viewer sees something unexplained and MUST click to resolve it. Paddy Galloway: "Thumbnail shows the situation, title explains why it matters." Together they build irresistible curiosity.', source: 'vidIQ / Paddy Galloway' },
  },
  {
    id: 'elements',
    category: 'Visual Clarity',
    label: '3-Element Rule',
    question: 'Does your thumbnail have 3 or fewer focal points?',
    tips: [
      'Elements include: text, faces, objects, graphics, focused backgrounds',
      'More than 3 things = cognitive overload = scroll past (Paddy Galloway)',
      'Multiple items grouped together can count as ONE element if they form a single focus',
    ],
    source: 'Paddy Galloway',
    weight: 1.0,
    tooltip: { text: 'Paddy Galloway\'s rule: maximum 3 focal elements. A face, an object, and text = 3. Multiple small items grouped together count as ONE element if they form a single visual unit. More than 3 = cognitive overload = viewers scroll past.', source: 'Paddy Galloway' },
  },
  {
    id: 'glance',
    category: 'Visual Clarity',
    label: 'Glance Test',
    question: 'Can you process the entire thumbnail in a split-second glance?',
    tips: [
      'Flash the thumbnail for 0.5 seconds — could you describe it from memory?',
      'If not, it\'s too cluttered. Remove elements until it passes (Paddy Galloway)',
      'Design for mobile first — that\'s where most viewers see it',
    ],
    source: 'Paddy Galloway',
    weight: 1.0,
    tooltip: { text: 'MrBeast\'s team tests by flashing thumbnails for half a second. If you can\'t describe it from memory, it fails. Design for the smallest screen first — phone thumbnails are roughly the size of a postage stamp. That\'s where most of your audience sees it.', source: 'Paddy Galloway / MrBeast' },
  },
  {
    id: 'contrast',
    category: 'Visual Clarity',
    label: 'Color Contrast',
    question: 'Do your colors create strong contrast and visual hierarchy?',
    tips: [
      'Complementary colors (opposite on wheel) create strongest contrast',
      'Avoid dominant red if your niche is saturated with red thumbnails',
      'Check how it looks in both light and dark YouTube themes',
    ],
    source: 'vidIQ / Paddy Galloway',
    weight: 0.8,
    tooltip: { text: 'Complementary colors (opposite on the color wheel) create maximum visual tension. But also consider your niche — if every tech thumbnail is blue+red, going yellow+black makes you the pattern interrupt. Check both YouTube light AND dark themes.', source: 'vidIQ / Paddy Galloway' },
  },
  {
    id: 'face',
    category: 'Psychology',
    label: 'Face & Emotion',
    question: 'If using a face, is the expression genuine and emotionally compelling?',
    tips: [
      'Real emotions outperform exaggerated "YouTube face" — audiences are smarter now (Chucky Appleby)',
      'Direct eye contact creates connection and triggers pattern recognition',
      'The emotion should match the video\'s actual content and tone',
    ],
    source: 'Chucky Appleby / MrBeast',
    weight: 0.8,
    tooltip: { text: 'Chucky Appleby (MrBeast\'s designer): "Audiences are getting smarter — exaggerated \'YouTube face\' is losing effectiveness." Real, genuine emotion outperforms fake shock. Direct eye contact triggers an evolutionary pattern-recognition response — humans are wired to look at faces looking at them.', source: 'Chucky Appleby' },
  },
  {
    id: 'text',
    category: 'Text Strategy',
    label: 'Text Usage',
    question: 'Is text minimal (0-4 words), large, and readable at mobile size?',
    tips: [
      'Best thumbnails use 0-3 words. If you need more, your image isn\'t doing enough',
      'Text should ADD information the image can\'t convey alone',
      'Never duplicate the title in the thumbnail — that wastes real estate (All sources)',
    ],
    source: 'All experts',
    weight: 0.8,
    tooltip: { text: 'Every expert agrees: 0-3 words maximum. Text should add information the image CANNOT convey alone — a number, a name, a punchline. Never repeat the title. If you need a sentence on your thumbnail, your image isn\'t telling the story. Sans-serif, high contrast, large enough to read on mobile.', source: 'All experts' },
  },
  {
    id: 'promise',
    category: 'Trust',
    label: 'Promise Delivery',
    question: 'Does the first 30 seconds of your video deliver on what this thumbnail promises?',
    tips: [
      '"Make your viewer feel like they made the right decision" — Chucky/Paddy',
      'Viewers hover and see autoplay — deliver immediately',
      'Misleading thumbnails destroy long-term channel trust and hurt retention',
    ],
    source: 'Chucky Appleby / Paddy Galloway',
    weight: 1.0,
    tooltip: { text: 'Todd Sherman (YouTube): viewers who hover see the first few seconds via autoplay preview. If those seconds don\'t match the thumbnail\'s promise, they leave. Misleading thumbnails tank retention AND erode algorithmic trust. Short-term clicks, long-term damage.', source: 'Todd Sherman / Chucky Appleby' },
  },
  {
    id: 'differentiation',
    category: 'Feed Strategy',
    label: 'Feed Differentiation',
    question: 'Does this thumbnail look different from what competitors are posting?',
    tips: [
      'Search your topic on YouTube — if your thumbnail blends in, it fails',
      'Deliberately choose the opposite color palette of your niche (Paddy Galloway)',
      'The goal is pattern interrupt — break the visual monotony of the feed',
    ],
    source: 'Paddy Galloway',
    weight: 0.8,
    tooltip: { text: 'Paddy Galloway: "Search your topic on YouTube. If your thumbnail blends in with the results, it fails." The goal is pattern interrupt — deliberately break the visual monotony. If your niche is all dark and dramatic, go bright and minimal. Be the one that looks "wrong" in the feed.', source: 'Paddy Galloway' },
  },
]

const SCORE_LABELS = [
  { min: 0, max: 3, label: 'Needs Major Work', color: '#ef4444', emoji: '🔴' },
  { min: 3, max: 5, label: 'Below Average', color: '#f97316', emoji: '🟠' },
  { min: 5, max: 7, label: 'Decent — Room to Improve', color: '#eab308', emoji: '🟡' },
  { min: 7, max: 8.5, label: 'Strong Thumbnail', color: '#22c55e', emoji: '🟢' },
  { min: 8.5, max: 10, label: 'Expert Level', color: '#B58AF6', emoji: '🟣' },
]

const getScoreInfo = (score) => SCORE_LABELS.find(s => score >= s.min && score < s.max) || SCORE_LABELS[4]

const cardStyle = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 12,
  padding: 24,
  marginBottom: 16,
}

const AuditTool = () => {
  const isMobile = useIsMobile()
  const [ratings, setRatings] = useState({})
  const [expandedTip, setExpandedTip] = useState(null)
  const [showResults, setShowResults] = useState(false)

  const handleRate = useCallback((id, value) => {
    setRatings(prev => ({ ...prev, [id]: value }))
  }, [])

  const allRated = Object.keys(ratings).length === CRITERIA.length
  const totalWeight = CRITERIA.reduce((sum, c) => sum + c.weight, 0)
  const weightedScore = allRated
    ? CRITERIA.reduce((sum, c) => sum + (ratings[c.id] * c.weight), 0) / totalWeight
    : 0
  const scoreInfo = getScoreInfo(weightedScore)

  const weakest = allRated
    ? [...CRITERIA].sort((a, b) => ratings[a.id] - ratings[b.id]).slice(0, 3)
    : []

  const reset = () => {
    setRatings({})
    setShowResults(false)
    setExpandedTip(null)
  }

  const categories = [...new Set(CRITERIA.map(c => c.category))]

  return (
    <div>
      <div style={{ ...cardStyle, background: 'linear-gradient(135deg, rgba(181,138,246,0.08), rgba(234,179,8,0.05))', borderColor: 'rgba(181,138,246,0.2)' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700 }}>🔍 Thumbnail Audit Tool</h2>
        <p style={{ margin: 0, color: '#888', fontSize: 14, lineHeight: 1.6 }}>
          Rate your thumbnail against 10 expert criteria from vidIQ, Paddy Galloway, Chucky Appleby (MrBeast), and Todd Sherman (YouTube).
          Be honest — this tool works best when you're critical.
        </p>
      </div>

      <HelpBanner
        storageKey="audit-intro"
        text="Rate each criterion honestly from 1-5. Focus on how your thumbnail looks at mobile size — that's where 70%+ of viewers see it. Scores below 3 need attention."
        icon="🎯"
      />

      {categories.map(cat => (
        <div key={cat} style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: '#B58AF6', textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 12px' }}>
            {cat}
          </h3>
          {CRITERIA.filter(c => c.category === cat).map(criterion => (
            <div key={criterion.id} style={{ ...cardStyle, marginBottom: 12 }}>
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'flex-start', gap: isMobile ? 12 : 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: isMobile ? 'auto' : 200 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4, display: 'flex', alignItems: 'center' }}>
                    {criterion.label}
                    {criterion.tooltip && <Tooltip text={criterion.tooltip.text} source={criterion.tooltip.source} inline />}
                  </div>
                  <div style={{ color: '#888', fontSize: 13, lineHeight: 1.5 }}>{criterion.question}</div>
                  <button
                    onClick={() => setExpandedTip(expandedTip === criterion.id ? null : criterion.id)}
                    style={{
                      background: 'none', border: 'none', color: '#B58AF6', fontSize: 12,
                      cursor: 'pointer', padding: '4px 0', fontFamily: 'var(--font-primary)',
                    }}
                  >
                    {expandedTip === criterion.id ? '▾ Hide tips' : '▸ Show tips'}
                  </button>
                  {expandedTip === criterion.id && (
                    <div style={{ marginTop: 8, padding: '12px 16px', background: 'rgba(181,138,246,0.06)', borderRadius: 8, borderLeft: '3px solid #B58AF6' }}>
                      {criterion.tips.map((tip, i) => (
                        <div key={i} style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6, marginBottom: i < criterion.tips.length - 1 ? 6 : 0 }}>
                          • {tip}
                        </div>
                      ))}
                      <div style={{ fontSize: 11, color: '#666', marginTop: 8, fontStyle: 'italic' }}>
                        Source: {criterion.source}
                      </div>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: isMobile ? 6 : 4, flexShrink: 0, alignItems: 'center', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                  {[1,2,3,4,5,6,7,8,9,10].map(n => {
                    const isSelected = ratings[criterion.id] === n
                    const isLow = n <= 3
                    const isMid = n >= 4 && n <= 6
                    const selectedBg = isLow ? '#ef4444' : isMid ? '#eab308' : '#22c55e'
                    return (
                      <button
                        key={n}
                        onClick={() => handleRate(criterion.id, n)}
                        style={{
                          width: isMobile ? 28 : 32, height: isMobile ? 36 : 32, borderRadius: 6,
                          border: isSelected ? 'none' : '1px solid var(--border-subtle)',
                          background: isSelected ? selectedBg : 'transparent',
                          color: isSelected ? (isMid ? '#000' : '#fff') : '#666',
                          fontSize: isMobile ? 13 : 12, fontWeight: isSelected ? 700 : 400,
                          cursor: 'pointer', transition: 'all 100ms ease',
                          fontFamily: 'var(--font-primary)',
                        }}
                      >
                        {n}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <button
          onClick={() => setShowResults(true)}
          disabled={!allRated}
          style={{
            background: allRated ? '#B58AF6' : '#333',
            color: allRated ? '#000' : '#666',
            border: 'none', padding: '12px 32px', borderRadius: 8,
            fontSize: 15, fontWeight: 700, cursor: allRated ? 'pointer' : 'not-allowed',
            fontFamily: 'var(--font-primary)', transition: 'all 150ms ease',
          }}
        >
          {allRated ? 'Get Audit Results' : `Rate all ${CRITERIA.length} criteria (${Object.keys(ratings).length}/${CRITERIA.length})`}
        </button>
        {Object.keys(ratings).length > 0 && (
          <button
            onClick={reset}
            style={{
              background: 'transparent', color: '#888', border: '1px solid var(--border-subtle)',
              padding: '12px 24px', borderRadius: 8, fontSize: 14, cursor: 'pointer',
              fontFamily: 'var(--font-primary)',
            }}
          >
            Reset
          </button>
        )}
      </div>

      {showResults && allRated && (
        <div style={{ marginTop: 32 }}>
          <div style={{
            ...cardStyle,
            textAlign: 'center',
            padding: 32,
            background: `linear-gradient(135deg, ${scoreInfo.color}11, transparent)`,
            borderColor: `${scoreInfo.color}44`,
          }}>
            <div style={{ fontSize: 48, fontWeight: 800, color: scoreInfo.color, fontFamily: 'var(--font-primary)' }}>
              {weightedScore.toFixed(1)}/10
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, marginTop: 4 }}>
              {scoreInfo.emoji} {scoreInfo.label}
            </div>
          </div>

          {weakest.length > 0 && (
            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700 }}>🎯 Priority Improvements</h3>
              <p style={{ color: '#888', fontSize: 13, margin: '0 0 16px' }}>
                Focus here first — these are your weakest areas:
              </p>
              {weakest.map((c, i) => (
                <div key={c.id} style={{
                  padding: '12px 16px', borderRadius: 8, marginBottom: 8,
                  background: i === 0 ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.03)',
                  border: i === 0 ? '1px solid rgba(239,68,68,0.2)' : '1px solid var(--border-subtle)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>
                      {i === 0 ? '🔴' : '🟡'} {c.label}
                    </span>
                    <span style={{ fontSize: 13, color: '#888' }}>
                      Scored {ratings[c.id]}/10
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#999', marginTop: 6 }}>
                    {c.tips[0]}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700 }}>📊 All Scores</h3>
            {CRITERIA.map(c => {
              const val = ratings[c.id]
              const pct = (val / 10) * 100
              const barColor = val <= 3 ? '#ef4444' : val <= 6 ? '#eab308' : '#22c55e'
              return (
                <div key={c.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: '#ccc' }}>{c.label}</span>
                    <span style={{ color: barColor, fontWeight: 600 }}>{val}/10</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.06)' }}>
                    <div style={{ height: '100%', borderRadius: 3, width: `${pct}%`, background: barColor, transition: 'width 300ms ease' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <RelatedTools links={[
        { tab: 'checklist', label: 'Checklist', icon: '✅', reason: 'Step-by-step thumbnail creation checklist' },
        { tab: 'beforeafter', label: 'Before/After', icon: '🔄', reason: 'Compare your iterations side by side' },
        { tab: 'colorcombos', label: 'Color Guide', icon: '🎨', reason: 'Proven color combinations from top creators' },
        { tab: 'mistakes', label: 'Common Mistakes', icon: '❌', reason: 'Avoid the pitfalls experts warn about' },
      ]} />
    </div>
  )
}

export default AuditTool
