import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const accent = '#eab308'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const quoteBox = {
  background: 'rgba(234,179,8,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
}

const tag = (color) => ({
  display: 'inline-block',
  background: `${color}18`,
  color,
  padding: '3px 10px',
  borderRadius: 99,
  fontSize: 12,
  fontWeight: 600,
  marginRight: 6,
  marginBottom: 4,
})

const CATEGORIES = [
  { id: 'all', label: 'All Archetypes', icon: '📁' },
  { id: 'contrast', label: 'Contrast & Split', icon: '⚡' },
  { id: 'face', label: 'Face-Driven', icon: '👤' },
  { id: 'minimal', label: 'Minimal & Clean', icon: '✨' },
  { id: 'scale', label: 'Scale & Numbers', icon: '📊' },
  { id: 'story', label: 'Story & Curiosity', icon: '🎬' },
  { id: 'versus', label: 'Versus & Competition', icon: '⚔️' },
]

const ARCHETYPES = [
  {
    name: 'The Before/After Split',
    category: 'contrast',
    difficulty: 'Easy',
    effectiveness: 'Very High',
    description: 'Thumbnail divided into two halves showing transformation. Creates instant visual proof of value.',
    whyItWorks: [
      'Creates an undeniable curiosity gap — viewer needs to see how the change happened',
      'Visual proof > verbal claims. Showing the result builds trust before the click',
      'Leverages the split-screen format viewers already understand from comparisons',
    ],
    expertSource: 'Paddy Galloway — Sahara Desert case study: split image (desert vs lush green) drove 12M views on a niche permaculture channel',
    elements: ['Before state (left)', 'After state (right)', 'Optional: arrow or divider'],
    titlePairing: 'Title explains HOW. Thumbnail shows WHAT. Example: Title = "How the UN is Holding Back the Sahara Desert" / Thumbnail = desert vs green split',
    bestFor: ['Tutorials', 'Transformations', 'Home improvement', 'Fitness', 'Tech upgrades'],
    colorTip: 'Use contrasting colors between halves — warm/cool, dark/bright. The difference IS the hook.',
    tags: ['Split Layout', 'Transformation', 'Visual Proof'],
  },
  {
    name: 'The Negative Space Dominator',
    category: 'minimal',
    difficulty: 'Easy',
    effectiveness: 'High',
    description: 'Single subject with massive empty space around it. Stands out by being quieter than everything else.',
    whyItWorks: [
      'In a feed full of cluttered thumbnails, empty space is the loudest thing on screen',
      'Forces the eye to the single subject — no competition for attention',
      'Communicates confidence and authority (you don\'t need tricks)',
    ],
    expertSource: 'vidIQ — "A single peanut with tons of white space outperforms cluttered thumbnails with multiple elements"',
    elements: ['Single subject (center or rule-of-thirds)', 'Vast negative space', 'Optional: 1-3 word text'],
    titlePairing: 'Title carries ALL the context. Thumbnail is purely visual intrigue. They must be complementary, never repetitive.',
    bestFor: ['Product reviews', 'Minimalist channels', 'Object-focused content', 'ASMR'],
    colorTip: 'Dark background (#1a1a1a) with a bright subject, or white background with a bold subject. The contrast between subject and space is everything.',
    tags: ['Minimalism', 'Negative Space', 'Feed Standout'],
  },
  {
    name: 'The Expressive Face Close-Up',
    category: 'face',
    difficulty: 'Medium',
    effectiveness: 'Very High (established creators)',
    description: 'Tight crop of face showing strong emotion. Eye contact with viewer. Minimal other elements.',
    whyItWorks: [
      'Humans are hardwired to process faces — it\'s the fastest visual recognition we have',
      'Emotion creates empathy and curiosity (WHY do they look shocked?)',
      'Eye contact creates a direct connection, like someone looking at you in a crowd',
    ],
    expertSource: 'Todd Sherman (YouTube Sr Director): "If viewers know and trust you, your face = instant click." MrBeast tested closed vs open mouth on 30 videos — closed mouth won 30/30 on watch time.',
    elements: ['Face (60%+ of frame)', 'Strong emotion', 'Eye contact with camera', 'Optional: 1-2 word reaction text'],
    titlePairing: 'Title provides the story/context. Face provides the emotional reaction to that story. Never repeat the emotion in words.',
    bestFor: ['Reaction content', 'Story channels', 'Vlogs', 'Commentary'],
    colorTip: 'Warm lighting on face, contrasting cool or dark background. Face should pop from the background.',
    tags: ['Face', 'Emotion', 'Trust Signal'],
    warning: 'Only works once you have recognition. New creators: your face doesn\'t help because nobody knows you yet. Focus on topic/value first.',
  },
  {
    name: 'The $1 vs $1,000,000 Progression',
    category: 'scale',
    difficulty: 'Medium',
    effectiveness: 'Very High',
    description: 'Three-step visual progression showing extreme range. Usually cheap → mid → expensive or small → medium → huge.',
    whyItWorks: [
      'The extreme gap creates immediate curiosity (what does a $1M version even look like?)',
      'Three elements follow the 3-element rule perfectly',
      'Progressive format is proven across ALL niches — it\'s a universal click trigger',
    ],
    expertSource: 'Colin & Samir — "3-step progression ($1 vs $100 vs $10,000)" listed as one of the winning formats across niches',
    elements: ['Low-end item (left)', 'Mid-range item (center)', 'High-end item (right)', 'Price labels on each'],
    titlePairing: 'Title names the exact scale. Thumbnail SHOWS the visual difference. Together they answer: "What does each level look like?"',
    bestFor: ['Product comparisons', 'Experience videos', 'Challenge content', 'Tech reviews'],
    colorTip: 'Use price tags with bold backgrounds (yellow box + black text). Each tier should visually escalate in quality/polish.',
    tags: ['Scale', 'Numbers', 'Progression'],
  },
  {
    name: 'The Versus Battle',
    category: 'versus',
    difficulty: 'Medium',
    effectiveness: 'Very High',
    description: 'Two subjects face-off with clear division. "VS" or lightning bolt between them. Creates competitive tension.',
    whyItWorks: [
      'Competition is a primal attention trigger — we NEED to know who wins',
      'Clear 2-element composition is easy to process at a glance',
      'Framing anything as "vs" adds excitement even if it\'s not literally a contest',
    ],
    expertSource: 'Paddy Galloway (Red Bull case study): "World\'s Fastest Camera Drone vs F1 Car" — not actually a race, but the "vs" format creates competitive tension. How you FRAME the idea matters more than literal accuracy.',
    elements: ['Subject A (left)', 'Subject B (right)', '"VS" text or lightning divider', 'Optional: contrasting colors per side'],
    titlePairing: 'Title names the matchup explicitly. Thumbnail shows the contestants. Together: "here are the fighters, click to see who wins."',
    bestFor: ['Product comparisons', 'Technology battles', 'Challenge videos', 'Sports/competition'],
    colorTip: 'Give each side its own color temperature. Blue vs red is classic. The divider should be the brightest element.',
    tags: ['Versus', 'Competition', 'Two Elements'],
  },
  {
    name: 'The Curiosity Object',
    category: 'story',
    difficulty: 'Hard',
    effectiveness: 'Very High',
    description: 'An unusual or impossible-looking object/scene that demands explanation. Often enhanced or exaggerated beyond reality.',
    whyItWorks: [
      'Creates an information gap that can ONLY be closed by clicking',
      'Visual impossibility triggers pattern interruption — the brain flags it as requiring attention',
      'Exaggeration is expected on YouTube — enhancing the truth is good packaging, not clickbait',
    ],
    expertSource: 'Paddy Galloway: "Simple + exaggerated = the winning formula. On the verge of believable/unbelievable." Example: World\'s most expensive saw with gold effects and shine — enhancing the truth, not lying.',
    elements: ['The curiosity object (center)', 'Exaggerated lighting/effects', 'Minimal text (let the image speak)'],
    titlePairing: 'Title provides just enough context to anchor the curiosity. Example: "96 Million Black Balls" (Veritasium) — title gives a number, thumbnail shows the mystery.',
    bestFor: ['Science/education', 'Mystery/investigation', 'Product showcases', 'Exploration'],
    colorTip: 'Dramatic lighting on the object — spotlight effect with dark surroundings. The object should glow or pop.',
    tags: ['Curiosity Gap', 'Exaggeration', 'Visual Mystery'],
  },
  {
    name: 'The Text-Heavy Statement',
    category: 'contrast',
    difficulty: 'Easy',
    effectiveness: 'High',
    description: 'Bold, large text dominates the thumbnail. 1-3 punchy words that create intrigue or shock. Often on a colored box.',
    whyItWorks: [
      'Text cuts through visual noise — it\'s processed differently than images',
      'A bold claim in 2 words can create more curiosity than a complex scene',
      'Works even without recognizable faces or complex photography',
    ],
    expertSource: 'vidIQ: Keep text to 1-6 words max (3-5 ideal). Black text on yellow box currently performing well. Sans-serif fonts (Roboto, Helvetica, Montserrat) for max readability.',
    elements: ['Large text (2-5 words)', 'High-contrast background or box', 'Optional: single supporting image element'],
    titlePairing: 'Title and thumbnail text must be DIFFERENT. Thumbnail text is the hook/tease. Title provides context. Example: Thumbnail = "SECRET GENIUS" / Title = "When the suspect is smarter than the detective"',
    bestFor: ['News/commentary', 'Listicles', 'Hot takes', 'Educational explainers'],
    colorTip: 'Black text on yellow box is the current meta. White text with black stroke works on ANY background. Never use decorative fonts.',
    tags: ['Text-Driven', 'Bold Claim', 'Sans-Serif'],
  },
  {
    name: 'The Exclusive Access',
    category: 'story',
    difficulty: 'Hard',
    effectiveness: 'Very High',
    description: 'Shows a place, person, or thing the viewer shouldn\'t normally see. "Behind the scenes" energy. Often darker, grittier.',
    whyItWorks: [
      'Exclusivity is a core psychological driver — we want what we can\'t normally have',
      'Creates FOMO: "I might never get another chance to see this"',
      'Implies insider knowledge and access, building creator authority',
    ],
    expertSource: 'Colin & Samir: "Exclusive access" (private tour, secret) listed as a winning format. Paddy Galloway: connect niche content to universally understood concepts for viral reach.',
    elements: ['The exclusive environment/subject', 'Subtle "you shouldn\'t be here" energy', 'Often: person pointing or gesturing at the subject'],
    titlePairing: 'Title uses words like "secret," "private," "never seen." Thumbnail SHOWS the exclusive thing without fully revealing it.',
    bestFor: ['Documentary', 'Travel', 'Industry insider', 'Celebrity/influencer'],
    colorTip: 'Slightly desaturated, moody lighting conveys authenticity. A single bright accent (light source, highlighted object) draws the eye.',
    tags: ['Exclusivity', 'FOMO', 'Behind the Scenes'],
  },
  {
    name: 'The Familiar + Unexpected',
    category: 'story',
    difficulty: 'Hard',
    effectiveness: 'Very High',
    description: 'Takes a format or subject viewers recognize and adds one unexpected twist. The twist is what drives the click.',
    whyItWorks: [
      'Familiarity = instant comprehension (no processing cost)',
      'Unexpectedness = pattern interruption (demands attention)',
      'The combination is more powerful than either alone',
    ],
    expertSource: 'Colin & Samir: Winning thumbnails feel "familiar + unexpected." Example: Space photography time-lapse is familiar. Dividing thumbnail into thirds (10 min / 1 hour / 24 hours) is unexpected.',
    elements: ['Familiar niche format as the base', 'One clear unexpected element', 'The twist should be the focal point'],
    titlePairing: 'Title can be straightforward — the thumbnail carries the unexpected element. Or title adds its own twist while thumbnail stays familiar.',
    bestFor: ['Any niche — this is a universal strategy', 'Especially effective in saturated niches'],
    colorTip: 'Use your niche\'s expected color palette but make the unexpected element a contrasting color. If all coding thumbnails are dark blue, make yours bright yellow.',
    tags: ['Pattern Break', 'Familiar Format', 'Twist'],
  },
  {
    name: 'The Branded Template',
    category: 'face',
    difficulty: 'Medium',
    effectiveness: 'High (long-term)',
    description: 'Consistent layout, font, and color scheme across all videos. Viewers recognize your thumbnails instantly in the feed.',
    whyItWorks: [
      'Repetition builds recognition — viewers start clicking based on brand trust alone',
      'Reduces decision fatigue: "I know this creator, I know what to expect"',
      'Creates a visual identity stronger than any logo',
    ],
    expertSource: 'vidIQ: "Brand through repetition of style, not through logos." Examples: Colin & Samir (yellow text box + guest), Corridor Crew (big yellow text at top), Dark Net Diaries (noir aesthetic).',
    elements: ['Consistent font across all thumbnails', 'Consistent color scheme', 'Consistent composition/layout', 'Optional: recognizable face (once established)'],
    titlePairing: 'Template handles the visual. Title can vary freely because the thumbnail format is already trusted. This frees your titles to be more creative.',
    bestFor: ['Podcasts', 'Interview channels', 'Educational series', 'Any channel with 50+ videos'],
    colorTip: 'Pick 2-3 brand colors and NEVER deviate. The constraint is the strength. Colin & Samir: yellow + white + dark. Corridor Crew: yellow + black.',
    tags: ['Branding', 'Consistency', 'Template'],
    warning: 'Don\'t confuse branded template with logos. NEVER put your channel logo in the thumbnail. Brand through style, not stamps.',
  },
  {
    name: 'The Superlative Showcase',
    category: 'scale',
    difficulty: 'Easy',
    effectiveness: 'High',
    description: 'Centers on a "biggest / fastest / most expensive / rarest" subject. The extreme nature of the subject IS the thumbnail.',
    whyItWorks: [
      'Superlatives are proven click triggers across every niche on YouTube',
      'They promise a unique, extreme experience the viewer can\'t get elsewhere',
      'Simple to execute: show the extreme thing, let its nature do the work',
    ],
    expertSource: 'Colin & Samir: "Superlatives (fastest, biggest, smallest, best, worst)" listed as a winning format across niches',
    elements: ['The extreme subject, shown at scale', 'Reference object for size comparison (optional)', 'Minimal text — the visual should convey the extreme'],
    titlePairing: 'Title names the superlative explicitly ("World\'s Biggest X"). Thumbnail proves it visually. Together they answer: "Is this real?"',
    bestFor: ['Challenge videos', 'Tech reviews', 'Travel', 'Food', 'Science'],
    colorTip: 'The subject itself should fill the frame. Bright, saturated colors on the subject, muted background. Scale contrast is more important than color contrast here.',
    tags: ['Superlative', 'Extreme', 'Scale'],
  },
  {
    name: 'The Niche-Contrast Rebel',
    category: 'contrast',
    difficulty: 'Medium',
    effectiveness: 'High',
    description: 'Deliberately goes against whatever every other thumbnail in your niche looks like. If they\'re dark, you\'re bright. If they\'re complex, you\'re simple.',
    whyItWorks: [
      'YouTube feeds cluster similar content together — visual contrast = automatic standout',
      'Signals something different, which triggers curiosity',
      'Low effort for high impact: just do the opposite',
    ],
    expertSource: 'vidIQ: "If all coding thumbnails are dark blue, a bright yellow thumbnail wins." But trends shift — what works now might saturate later. Adapt continuously.',
    elements: ['Identify your niche\'s dominant style', 'Do the opposite in color, complexity, or composition', 'Keep it intentional, not just random'],
    titlePairing: 'Title can be conventional — the thumbnail\'s visual rebellion does the attention work. Or double down: unconventional thumbnail + unconventional title angle.',
    bestFor: ['Saturated niches', 'Channels struggling to stand out', 'Established creators wanting a refresh'],
    colorTip: 'Audit your competitor thumbnails. What colors dominate? Use the complementary color. Dark feed → bright thumbnail. Colorful feed → black & white thumbnail.',
    tags: ['Contrast Strategy', 'Feed Standout', 'Niche Disruption'],
  },
]

const SwipeFile = () => {
  const [activeCategory, setActiveCategory] = useState('all')
  const [expandedCard, setExpandedCard] = useState(null)

  const filtered = activeCategory === 'all'
    ? ARCHETYPES
    : ARCHETYPES.filter(a => a.category === activeCategory)

  return (
    <div>
      <div style={card}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0' }}>
          📂 Thumbnail Swipe File
        </h2>
        <p style={{ color: '#8A8A96', fontSize: 14, margin: '0 0 16px 0' }}>
          12 proven thumbnail archetypes annotated with expert insights. Every pattern is grounded in real advice from
          MrBeast's team, Paddy Galloway, vidIQ, and YouTube's own growth team.
        </p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              style={{
                background: activeCategory === cat.id ? accent : '#26262C',
                color: activeCategory === cat.id ? '#000' : '#AAAAB4',
                border: 'none',
                padding: '7px 14px',
                borderRadius: 99,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.map((arch, i) => {
        const isExpanded = expandedCard === i
        return (
          <div key={arch.name} style={{ ...card, cursor: 'pointer', transition: 'border-color 150ms' }}
               onClick={() => setExpandedCard(isExpanded ? null : i)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 6px 0' }}>
                  {arch.name}
                </h3>
                <div style={{ marginBottom: 8 }}>
                  {arch.tags.map(t => <span key={t} style={tag(accent)}>{t}</span>)}
                </div>
                <p style={{ color: '#AAAAB4', fontSize: 14, margin: 0 }}>{arch.description}</p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 16 }}>
                <div style={{ fontSize: 12, color: '#8A8A96' }}>Difficulty</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: arch.difficulty === 'Easy' ? '#22c55e' : arch.difficulty === 'Medium' ? accent : '#ef4444' }}>
                  {arch.difficulty}
                </div>
                <div style={{ fontSize: 12, color: '#8A8A96', marginTop: 6 }}>Effectiveness</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: accent }}>{arch.effectiveness}</div>
              </div>
            </div>

            {isExpanded && (
              <div style={{ marginTop: 20, borderTop: '1px solid #2A2A30', paddingTop: 20 }}>
                <Section title="🧠 Why It Works">
                  <ul style={{ margin: 0, paddingLeft: 20, color: '#CACAD4' }}>
                    {arch.whyItWorks.map((w, j) => <li key={j} style={{ fontSize: 14, marginBottom: 6 }}>{w}</li>)}
                  </ul>
                </Section>

                <div style={quoteBox}>
                  <div style={{ fontSize: 11, color: accent, fontWeight: 600, marginBottom: 4 }}>EXPERT SOURCE</div>
                  {arch.expertSource}
                </div>

                <Section title="📐 Key Elements">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {arch.elements.map((el, j) => (
                      <span key={j} style={{ background: '#26262C', color: '#CACAD4', padding: '5px 12px', borderRadius: 4, fontSize: 13 }}>
                        {el}
                      </span>
                    ))}
                  </div>
                </Section>

                <Section title="🤝 Title + Thumbnail Pairing">
                  <p style={{ color: '#CACAD4', fontSize: 14, margin: 0 }}>{arch.titlePairing}</p>
                </Section>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Section title="🎯 Best For">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {arch.bestFor.map(b => <span key={b} style={tag('#22c55e')}>{b}</span>)}
                    </div>
                  </Section>
                  <Section title="🎨 Color Tip">
                    <p style={{ color: '#CACAD4', fontSize: 14, margin: 0 }}>{arch.colorTip}</p>
                  </Section>
                </div>

                {arch.warning && (
                  <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 4, padding: '12px 16px', marginTop: 12 }}>
                    <span style={{ color: '#ef4444', fontWeight: 600, fontSize: 13 }}>⚠️ Warning: </span>
                    <span style={{ color: '#CACAD4', fontSize: 13 }}>{arch.warning}</span>
                  </div>
                )}
              </div>
            )}

            <div style={{ textAlign: 'center', marginTop: 12, color: '#5A5A64', fontSize: 12 }}>
              {isExpanded ? '▲ Click to collapse' : '▼ Click to expand full breakdown'}
            </div>
          </div>
        )
      })}

      <div style={card}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0', margin: '0 0 12px 0' }}>
          💡 How to Use This Swipe File
        </h3>
        <ol style={{ margin: 0, paddingLeft: 20, color: '#AAAAB4', fontSize: 14 }}>
          <li style={{ marginBottom: 6 }}>Pick 2-3 archetypes that fit your niche and content style</li>
          <li style={{ marginBottom: 6 }}>Study the "Why It Works" — understand the psychology, don't just copy the format</li>
          <li style={{ marginBottom: 6 }}>Use the title pairing advice to make title + thumbnail complementary (never repetitive)</li>
          <li style={{ marginBottom: 6 }}>Apply the "Familiar + Unexpected" principle: use a known archetype but add YOUR unique twist</li>
          <li style={{ marginBottom: 6 }}>A/B test variations — run 3 thumbnails and let 50K+ impressions decide the winner</li>
        </ol>
        <div style={quoteBox}>
          "YouTube is not linear. Small improvements in packaging create massive differences in outcomes." — Paddy Galloway
        </div>
      </div>
    </div>
  )
}

const Section = ({ title, children }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 14, fontWeight: 600, color: '#EAEAF0', marginBottom: 8 }}>{title}</div>
    {children}

      <RelatedTools links={[
        { tab: 'niches', label: 'Niche Patterns', icon: '🎯', reason: 'See what works in your niche' },
        { tab: 'ideagen', label: 'Idea Generator', icon: '💡', reason: 'Generate concepts from these examples' },
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Turn inspiration into an actionable brief' },
      ]} />
  </div>
)

export default SwipeFile
