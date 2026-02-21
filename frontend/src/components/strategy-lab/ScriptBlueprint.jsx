import React, { useState, useCallback } from 'react'

// ─── THE VERITASIUM FORMULA ──────────────────────────────────────────────────
// Reverse-engineered from 54 videos (Feb 2024 – Feb 2026)
// Top 15 avg: 16M+ views. 8-beat structure.

const BEATS = [
  {
    id: 1,
    name: 'The Cold Open',
    position: '0–3%',
    emoji: '🎣',
    color: '#ef4444',
    purpose: 'Create an immediate emotional reaction — curiosity, shock, or wonder.',
    formula: '[Specific Incident / Demonstration / Thought Experiment] → [Emotional Spike] → [Implicit Question]',
    sub_formulas: [
      {
        name: 'The Specific Incident',
        formula: '[Time] + [Place] + [Person] + [Dramatic Event]',
        avgViews: '12.5M',
        description: 'Drop the viewer into a real event with time, place, and stakes.',
        examples: [
          { quote: 'In 1929 in Chicago, people kept mysteriously dying inside their homes.', views: '31.7M' },
          { quote: 'One October evening in 2016, an Arkansas farmer was sitting in his pickup truck just outside his field. Seconds later, he was murdered.', views: '19M' },
          { quote: 'This is City Corp Center. In the summer of 1978, its structural engineer made a terrifying discovery.', views: '23.5M' },
        ],
      },
      {
        name: 'The Demonstration',
        formula: '[Physical Object] + [Astonishing Result] + [Promise of Explanation]',
        avgViews: '11.1M',
        description: 'Show something physical and astonishing, then promise the explanation.',
        examples: [
          { quote: 'This is a tiny piece of metal just 3mm across and here\'s what happens if you just keep zooming in', views: '24.6M' },
          { quote: 'This is a video about how Japanese swords are made — swords that are strong enough and sharp enough to slice a bullet in half', views: '20.8M' },
        ],
      },
      {
        name: 'The Thought Experiment',
        formula: '[Vivid Mental Scenario] + [Intuition Violation]',
        avgViews: '11.7M',
        description: 'Set up a vivid mental scenario that violates intuition.',
        examples: [
          { quote: 'You can never see anything enter a black hole. Imagine you trap your nemesis in a rocket ship and blast him off towards a black hole...', views: '32.4M' },
        ],
      },
    ],
    mistakes: [
      'Abstract conceptual openings ("Some things are not normal...") — consistently underperform',
      'Self-referential openings ("Am I retiring?") — low views',
      'Starting with the topic instead of the drama',
    ],
    pro_tip: 'The top 15 videos (16M+ avg) ALWAYS open with a specific incident or demonstration. Abstract openings cluster in the bottom 15 (5M avg).',
  },
  {
    id: 2,
    name: 'The Promise / Scope Expansion',
    position: '3–8%',
    emoji: '🔭',
    color: '#f97316',
    purpose: 'Show the viewer this isn\'t just an anecdote — it connects to something MASSIVE.',
    formula: '[Specific Hook] → [Stakes Escalation] → [Universal Connection]',
    sub_formulas: [
      {
        name: 'Stakes Escalation',
        formula: '[Single Incident] → [Millions Affected] / [Planet-Scale Impact]',
        description: 'From one person/event to massive scope. This is how you earn 30 minutes.',
        examples: [
          { quote: 'But in the process they accidentally created a seemingly magical substance. Soon it made its way into a huge range of products... and this one company\'s invention would go on to nearly destroy the entire planet.', views: '31.7M' },
          { quote: 'Over 200,000 people lived and worked in the surrounding area, and hurricane season was approaching.', views: '23.5M' },
        ],
      },
      {
        name: 'Access Tease',
        formula: '[Rare Access] + [Promise of Unseen Footage]',
        description: 'Signal exclusive or rare content the viewer can\'t get elsewhere.',
        examples: [
          { quote: 'The method of making the swords has remained virtually unchanged for centuries. The access we got for this video is incredible — we were able to film everything.', views: '20.8M' },
        ],
      },
    ],
    re_hook: {
      placement: 'END of beat — right before the foundation section',
      purpose: 'The promise IS the re-hook. Viewers who stayed past the cold open need a reason to commit to 20+ more minutes. The scope expansion gives them that reason.',
      examples: [
        '"...and this one company\'s invention would go on to nearly destroy the entire planet."',
        '"Over 200,000 people lived and worked in the surrounding area, and hurricane season was approaching."',
      ],
    },
    mistakes: [
      'Staying too narrow — if the scope doesn\'t expand, the viewer thinks "ok, interesting story" and leaves',
      'Expanding too fast — you need the specific first, THEN the universal',
    ],
    pro_tip: 'The promise often takes the form: [one person/company/event] → [millions of people / entire planet / all of physics]. Go from microscope to telescope.',
  },
  {
    id: 3,
    name: 'The Foundation',
    position: '8–25%',
    emoji: '🏗️',
    color: '#eab308',
    purpose: 'Give the viewer the knowledge framework to understand the story. NOT a lecture — woven into story.',
    formula: '[Physical Analogy / Demo] → [Progressive Complexity] → [Historical Origin] → [Concept Landed]',
    sub_formulas: [
      {
        name: 'Physical Analogy',
        formula: '[Abstract Concept] → "Imagine..." + [Concrete Physical Scenario]',
        description: 'Anchor abstract ideas in physical reality the viewer can picture.',
        examples: [
          { quote: 'Imagine you\'re floating in space. A flash of light goes off above your head...', views: '32.4M' },
        ],
      },
      {
        name: 'Historical Origin',
        formula: '[Year] + [Named Scientist] + [Specific Discovery Moment]',
        description: 'Ground the concept in a real person\'s real discovery moment.',
        examples: [
          { quote: 'The very first battery dates back to a curious incident in the 1780s when Italian scientist Luigi Galvani was dissecting a frog...', views: '11.6M' },
        ],
      },
      {
        name: 'Real Object Demo',
        formula: '[Physical Objects on Screen] + [Live Experiment] + [Surprising Result]',
        description: 'Show real objects demonstrating the concept — beats any animation.',
        examples: [
          { quote: 'I have zinc, magnesium, and iron here. I can take any of these metals, stick them into one side of a lemon...', views: '11.6M' },
        ],
      },
    ],
    mistakes: [
      'Lecturing for more than 30 seconds without an analogy or demo',
      'Assuming prior knowledge — start at 12-year-old level, build up',
      'Disconnecting the education from the story — every concept should serve the narrative',
    ],
    pro_tip: 'Critical rule from the data: No concept goes unexplained for more than 30 seconds. If it\'s complex, IMMEDIATELY follow with an analogy or physical demonstration.',
  },
  {
    id: 4,
    name: 'The Human Story',
    position: '25–55%',
    emoji: '👤',
    color: '#22c55e',
    purpose: 'The HEART of the video. Real people, real stakes, real drama. This is the longest beat (~30% of total script).',
    formula: '[Named Character + Age + Year + Place] → [Motivation / Obsession] → [Obstacle] → [What They Did Nobody Else Could]',
    sub_formulas: [
      {
        name: 'The Character Introduction',
        formula: '[Name] + [Age] + [Year] + [Place] + [Role] → [Unexpected Detail]',
        description: 'Every character gets a specific introduction. No anonymous scientists.',
        examples: [
          { quote: 'In 1972, a 32-year-old British chemist named Stanley Whittingham was studying how different materials store energy at Exxon\'s research lab in New Jersey. Yes, that Exxon.', views: '11.6M' },
          { quote: '19-year-old Subrahmanyan Chandrasekhar traveled by boat to England to study with Fowler and Arthur Eddington, one of the most revered scientists of the time.', views: '32.4M' },
        ],
      },
      {
        name: 'Multi-Character Relay',
        formula: '[Character A] → [Their Contribution] → [Baton Pass] → [Character B] → ...',
        description: 'Best videos have 3-5 characters across decades/centuries, each advancing the story.',
        examples: [
          { quote: 'Whittingham → Goodenough → Yoshino (batteries across 4 decades)', views: '11.6M' },
          { quote: 'Bachelier → Thorp → Black-Scholes → Simons (random walks to Wall Street)', views: '16.1M' },
        ],
      },
    ],
    re_hook: {
      placement: 'Between characters (at the "baton pass" moment)',
      purpose: 'When one character\'s arc resolves, viewers might feel satisfied. The transition to the next character with NEW stakes re-hooks them.',
      examples: [
        '"Whittingham\'s battery was just too dangerous, and then the oil crisis ended. But on the other side of the world, a 57-year-old physicist named John Goodenough had a different idea."',
        '"The discovery should have changed everything. Instead, it was buried for decades."',
      ],
    },
    stats: {
      label: 'Top vs Bottom performers',
      data: [
        { metric: 'Named characters per video', top: '3-5', bottom: '0-1 (anonymous)' },
        { metric: '"You" count per script', top: '~98', bottom: '~59' },
        { metric: 'Segment length', top: '30-45% of video', bottom: '15-20%' },
      ],
    },
    mistakes: [
      'Anonymous scientists — "researchers found that..." kills engagement',
      'Skipping the human element — this is the #1 difference between 16M and 5M view videos',
      'Single character only — multi-character relay creates a saga, not a story',
    ],
    pro_tip: 'Every top Veritasium video is secretly a biography or origin story. The science is the world; the humans are the characters navigating it.',
  },
  {
    id: 5,
    name: 'The Turning Point',
    position: '40–65%',
    emoji: '🌀',
    color: '#3b82f6',
    purpose: 'Re-engage the audience with a complication, failure, or reversal. Average turning point: 58% through.',
    formula: '"But..." / "However..." → [Discovery / Complication / Reversal / Escalation]',
    sub_formulas: [
      {
        name: 'Discovery',
        formula: '[Hidden Information Revealed] — most common type',
        description: 'Something that was hidden is now exposed.',
        examples: [
          { quote: 'Internal DuPont documents reveal they\'ve known about C8 toxicity since the 1960s', views: '31.7M' },
        ],
      },
      {
        name: 'Complication',
        formula: '[Progress Seemed Certain] + [New Obstacle Appears]',
        description: 'Just when things looked good, a new problem emerges.',
        examples: [
          { quote: 'Sherer proves spherical aberration is mathematically unfixable', views: '24.6M' },
        ],
      },
      {
        name: 'Reversal',
        formula: '[Success → Failure] or [Failure → Success]',
        description: 'What seemed like one thing turns out to be the opposite.',
        examples: [
          { quote: 'For all its promise, Whittingham\'s battery was just too dangerous, and then the oil crisis ended.', views: '11.6M' },
        ],
      },
      {
        name: 'Escalation',
        formula: '[Problem Is Worse Than Presented] — revealed to be much bigger',
        description: 'The problem is revealed to be far more serious.',
        examples: [
          { quote: 'Wind tunnel analysis shows problem worse than calculated — 60% not 40%', views: '23.5M' },
        ],
      },
    ],
    re_hook: {
      placement: 'START of this beat — the "But" transition itself',
      purpose: 'The word "but" is the most powerful re-hook in Veritasium\'s toolkit. Average 48 "but/however/yet" transitions per script.',
      examples: [
        '"But then something unexpected happened..."',
        '"However, what nobody knew at the time..."',
        '"Yet the real problem was far worse than anyone imagined."',
      ],
    },
    stats: {
      label: 'Turning point data',
      data: [
        { metric: 'Average position', top: '58%', bottom: 'Often missing or weak' },
        { metric: 'Turning points per video', top: '2-4', bottom: '0-1' },
        { metric: '"But/however/yet" per script', top: '48 avg', bottom: 'Fewer, gradual transitions' },
      ],
    },
    mistakes: [
      'No turning point at all — the story just continues linearly',
      'Turning point that doesn\'t raise stakes — it should make everything feel more urgent',
      'Placing it too late (past 70%) — by then you\'ve lost the viewers who needed re-engagement',
    ],
    pro_tip: 'Most videos have 2-4 turning points, not just one. The primary one hits at ~58%, but micro-reversals are scattered throughout. The word "but" is your most powerful scriptwriting tool.',
  },
  {
    id: 6,
    name: 'Expert Validation',
    position: '50–80% (scattered)',
    emoji: '🎓',
    color: '#8b5cf6',
    purpose: 'Credibility + production value + pacing change. This is the single biggest differentiator between top and bottom performers.',
    formula: '[Expert On Camera] + [Their Unique Insight] + [Physical Demo / Lab Access]',
    sub_formulas: [
      {
        name: 'Expert Interview',
        formula: '[Named Expert] + [Their Lab/Facility] + [Unique Demonstration]',
        description: 'Show a real expert in their environment explaining something only they can show.',
        examples: [
          { quote: 'We\'ve made a special cell. We made a transparent battery.', views: '11.6M' },
          { quote: 'What we call ignition happens inside the battery, not outside the battery.', views: '11.6M' },
        ],
      },
    ],
    stats: {
      label: 'The expert interview effect',
      data: [
        { metric: 'With expert interviews', top: '14.3M avg views', bottom: '' },
        { metric: 'Narration + demos only', top: '9.4M avg views', bottom: '' },
        { metric: 'Narration only', top: '9.4M avg views', bottom: '' },
      ],
    },
    re_hook: {
      placement: 'After the expert segment — re-entering the narrative',
      purpose: 'Expert segments are a pacing change. The re-hook brings viewers back into the story with energy.',
      examples: [
        '"And now back to [character]\'s design — a breakthrough with nowhere to go yet."',
      ],
    },
    mistakes: [
      'No experts at all — pre-mid-2025 Veritasium had zero, and views were lower',
      'Expert segment that\'s too long or too dry — keep it punchy, visually interesting',
      'Not showing their environment — talking head in a studio < scientist in their lab',
    ],
    pro_tip: 'Key evolution: Pre-mid-2025, zero expert interviews. Post-mid-2025, nearly every video includes them. This correlates with longer scripts (6,200+ words) and a shift toward documentary filmmaking. Videos WITH experts average 14.3M vs 9.4M without.',
  },
  {
    id: 7,
    name: 'Sponsor Integration',
    position: '40–45% or 65–75%',
    emoji: '💰',
    color: '#06b6d4',
    purpose: 'Maintain momentum while delivering the ad read. 72% use natural transitions.',
    formula: '[Thematic Connection to Video] → [Sponsor Value Prop] → [Re-engagement Hook]',
    sub_formulas: [
      {
        name: 'Natural Transition',
        formula: '[Video Topic] → [Related Sponsor Angle] — 72% of videos',
        description: 'The sponsor topic relates thematically to the video content.',
        examples: [],
      },
      {
        name: 'Story Parallel',
        formula: '[Sponsor Framed Through Same Narrative Lens] — 24% of videos',
        description: 'The sponsor is framed through the same narrative framework as the video.',
        examples: [],
      },
    ],
    re_hook: {
      placement: 'Immediately AFTER the sponsor read',
      purpose: 'This is the most critical re-hook in the entire video. Viewers zone out during ads. You MUST re-hook them.',
      examples: [
        '"And now back to [character]\'s design — a breakthrough with nowhere to go yet."',
        '"So where were we? Right — the moment everything almost fell apart."',
      ],
    },
    mistakes: [
      'Jarring transition into the ad — breaks immersion',
      'No re-hook after the ad — viewers leave during the sponsor and never come back',
      'Placing the sponsor at a random point instead of a natural story break',
    ],
    pro_tip: 'Placement is everything: either at a natural story break (between character arcs) or right after a turning point (when tension needs a brief release before escalating). Always re-enter with energy.',
  },
  {
    id: 8,
    name: 'The Close — Philosophical Zoom-Out',
    position: '92–100%',
    emoji: '🌌',
    color: '#a855f7',
    purpose: 'Leave the viewer thinking. Never just summarize.',
    formula: '[Story Resolution] → [Philosophical Implication] → [Changes How You See the World]',
    sub_formulas: [
      {
        name: 'Philosophical Zoom-Out',
        formula: '[Specific Story] → [Universal Truth About Humanity/Nature]',
        avgViews: '11.6M (54% of videos)',
        description: 'The dominant close type. Zoom from the specific to the cosmic.',
        examples: [
          { quote: 'The lithium ion battery changed the world. But the future of energy storage won\'t be about just conquering one element. It\'ll be about mastering many.', views: '11.6M' },
          { quote: 'So according to our current best understanding, white holes, wormholes, and parallel universes don\'t exist. But we also used to think that black holes didn\'t exist. So maybe we\'ll be surprised again.', views: '32.4M' },
        ],
      },
      {
        name: 'Open Question',
        formula: '[Unanswered Mystery Left Hanging]',
        avgViews: '12.1M (15% of videos)',
        description: 'End with a question nobody can answer yet.',
        examples: [
          { quote: 'We have one universe, right? Good. Why can\'t we have two?', views: '32.4M' },
        ],
      },
      {
        name: 'Circular Callback',
        formula: '[Return to Opening Image/Concept] + [New Understanding]',
        avgViews: '13.2M (4% of videos — rare but highest-performing)',
        description: 'Return to the opening image or concept, but now the viewer understands it differently.',
        examples: [],
      },
    ],
    mistakes: [
      'Just summarizing — "so in this video we learned..." kills the emotional landing',
      'Ending abruptly without the philosophical weight',
      'Generic CTA instead of a thought-provoking close',
    ],
    pro_tip: 'Circular callback is the rarest close type (4%) but the HIGHEST performing (13.2M avg). If you can return to the opening image with new understanding, do it.',
  },
]

const SIGNATURE_MOVES = [
  { name: 'The "You" Bridge', stat: '78 uses of "you" per script avg (top performers: 98)', desc: 'Constantly pull the viewer INTO the story. "So if you yourself go, you will fall right across the Event Horizon."' },
  { name: 'The Honest Admission', stat: 'Used in top performers', desc: 'Admitting you were wrong or didn\'t understand. "As a 42-year-old who spent most of my life studying physics, I must admit that I had a big misconception." (17.3M)' },
  { name: 'The Progressive Reveal', stat: 'Multi-layer answer structure', desc: 'Never give the answer immediately. Question → partial answer → "but that raises another question" → deeper answer → "but wait" → full picture.' },
  { name: 'The Specific Number', stat: 'Dense precise numbers throughout', desc: 'Not "a long time ago" but "in 1926, Ralph Fowler..." Not "really hot" but "at roughly 130°C."' },
  { name: 'The Cross-Domain Connection', stat: 'Highest viral potential', desc: 'Connect two seemingly unrelated domains: Random walks + stock market (16.1M). Farming + murder + cancer (19M). Refrigerators + ozone + cancer (31.7M).' },
]

const TOP_VS_BOTTOM = [
  { metric: 'Acts per video', top: '7.9 (tighter)', bottom: '10.8 (more diffuse)' },
  { metric: 'Hook type', top: 'Story/demo dominant', bottom: 'Abstract/conceptual' },
  { metric: 'Expert interviews', top: 'Present in most', bottom: 'Often absent' },
  { metric: 'Emotional arc', top: 'Multi-phase (shock→understanding→awe)', bottom: 'Simple (curiosity→understanding)' },
  { metric: 'Named characters', top: 'Named, aged, placed', bottom: 'Anonymous or absent' },
  { metric: '"You" count', top: '~98 per script', bottom: '~59 per script' },
  { metric: 'Script length', top: '6,075 words', bottom: '4,474 words' },
]

export default function ScriptBlueprint() {
  const [expandedId, setExpandedId] = useState(null)
  const [showMoves, setShowMoves] = useState(false)
  const [showComparison, setShowComparison] = useState(false)
  const [exportStatus, setExportStatus] = useState('idle') // 'idle' | 'copied'

  const toggle = (id) => setExpandedId(prev => prev === id ? null : id)

  const generateMarkdownExport = useCallback(() => {
    let md = '# The Veritasium Formula\n\n'
    md += 'Reverse-engineered from 54 videos (Feb 2024 – Feb 2026)\n'
    md += 'Top 15 avg: 16M+ views. 8-beat structure.\n\n'
    md += '---\n\n'

    // All 8 beats
    BEATS.forEach(beat => {
      md += `## Beat ${beat.id}/8: ${beat.emoji} ${beat.name}\n\n`
      md += `**Position:** ${beat.position}\n\n`
      md += `**Purpose:** ${beat.purpose}\n\n`
      md += `### Master Formula\n\n`
      md += `\`${beat.formula}\`\n\n`

      // Sub-formulas
      if (beat.sub_formulas && beat.sub_formulas.length > 0) {
        md += `### Sub-Formulas\n\n`
        beat.sub_formulas.forEach(sf => {
          md += `#### ${sf.name}\n\n`
          if (sf.avgViews) {
            md += `**Avg Views:** ${sf.avgViews}\n\n`
          }
          md += `**Formula:** \`${sf.formula}\`\n\n`
          md += `${sf.description}\n\n`
          
          if (sf.examples && sf.examples.length > 0) {
            md += `**Examples:**\n\n`
            sf.examples.forEach(ex => {
              md += `> "${ex.quote}"`
              if (ex.views) {
                md += ` — **${ex.views}**`
              }
              md += '\n\n'
            })
          }
        })
      }

      // Re-hook
      if (beat.re_hook) {
        md += `### 🔄 Re-Hook\n\n`
        md += `**Placement:** ${beat.re_hook.placement}\n\n`
        md += `**Purpose:** ${beat.re_hook.purpose}\n\n`
        if (beat.re_hook.examples && beat.re_hook.examples.length > 0) {
          md += `**Examples:**\n\n`
          beat.re_hook.examples.forEach(ex => {
            md += `- ${ex}\n`
          })
          md += '\n'
        }
      }

      // Stats
      if (beat.stats) {
        md += `### 📊 ${beat.stats.label}\n\n`
        md += '| Metric | Top | Bottom |\n'
        md += '|--------|-----|--------|\n'
        beat.stats.data.forEach(row => {
          md += `| ${row.metric} | ${row.top} | ${row.bottom || ''} |\n`
        })
        md += '\n'
      }

      // Mistakes
      if (beat.mistakes && beat.mistakes.length > 0) {
        md += `### ❌ What NOT to Do\n\n`
        beat.mistakes.forEach(m => {
          md += `- ${m}\n`
        })
        md += '\n'
      }

      // Pro tip
      if (beat.pro_tip) {
        md += `### 💡 Key Insight\n\n`
        md += `${beat.pro_tip}\n\n`
      }

      md += '---\n\n'
    })

    // Signature Moves
    md += '## ✨ Signature Moves\n\n'
    md += 'Techniques woven throughout all videos:\n\n'
    SIGNATURE_MOVES.forEach(move => {
      md += `### ${move.name}\n\n`
      md += `**Stat:** ${move.stat}\n\n`
      md += `${move.desc}\n\n`
    })
    md += '---\n\n'

    // Top vs Bottom
    md += '## 📊 Top 15 (16M+ avg) vs Bottom 15 (5M avg)\n\n'
    md += '| Metric | Top | Bottom |\n'
    md += '|--------|-----|--------|\n'
    TOP_VS_BOTTOM.forEach(row => {
      md += `| ${row.metric} | ${row.top} | ${row.bottom} |\n`
    })
    md += '\n**Key insight:** Top performers have FEWER acts but each is denser and more emotionally charged.\n\n'
    md += '---\n\n'

    // One-sentence formula
    md += '## The One-Sentence Formula\n\n'
    md += 'Find a specific, dramatic human incident → reveal it connects to a massive hidden system → explain the science through story and analogy → introduce real characters who struggled against it → hit a "but then" reversal → validate with experts and demos → close with the philosophical implication that changes how you see the world.\n\n'
    md += '**That\'s 30 minutes. That\'s 10-20 million views. That\'s the formula.**\n'

    return md
  }, [])

  const handleExport = useCallback(async () => {
    const markdown = generateMarkdownExport()
    
    try {
      await navigator.clipboard.writeText(markdown)
      setExportStatus('copied')
      setTimeout(() => setExportStatus('idle'), 2000)
    } catch (err) {
      console.error('Failed to copy to clipboard:', err)
      // Fallback: create a temporary textarea
      const textarea = document.createElement('textarea')
      textarea.value = markdown
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setExportStatus('copied')
      setTimeout(() => setExportStatus('idle'), 2000)
    }
  }, [generateMarkdownExport])

  return (
    <div style={{ marginTop: 32, background: '#141416', borderRadius: 8, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', background: '#1B1B1F', borderBottom: '2px solid #B58AF6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 28 }}>📜</div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', margin: 0, fontFamily: 'Bebas Neue, sans-serif', letterSpacing: 1 }}>
              Script Blueprint
            </h2>
            <p style={{ fontSize: 13, color: '#AAAAAA', margin: '4px 0 0 0' }}>
              Reverse-engineered from 54 Veritasium videos (Feb 2024 – Feb 2026). Top 15 avg: 16M+ views.
            </p>
          </div>
        </div>
        {/* Quick toggle buttons */}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button
            onClick={() => { setShowMoves(!showMoves); setShowComparison(false) }}
            style={{
              padding: '6px 14px', fontSize: 12, fontWeight: 600, borderRadius: 4, cursor: 'pointer',
              background: showMoves ? '#B58AF622' : 'transparent',
              border: `1px solid ${showMoves ? '#B58AF6' : '#444'}`,
              color: showMoves ? '#B58AF6' : '#888',
            }}
          >
            ✨ Signature Moves
          </button>
          <button
            onClick={() => { setShowComparison(!showComparison); setShowMoves(false) }}
            style={{
              padding: '6px 14px', fontSize: 12, fontWeight: 600, borderRadius: 4, cursor: 'pointer',
              background: showComparison ? '#B58AF622' : 'transparent',
              border: `1px solid ${showComparison ? '#B58AF6' : '#444'}`,
              color: showComparison ? '#B58AF6' : '#888',
            }}
          >
            📊 Top vs Bottom
          </button>
          <button
            onClick={handleExport}
            style={{
              padding: '6px 14px', fontSize: 12, fontWeight: 600, borderRadius: 4, cursor: 'pointer',
              background: exportStatus === 'copied' ? '#22c55e22' : 'transparent',
              border: `1px solid ${exportStatus === 'copied' ? '#22c55e' : '#444'}`,
              color: exportStatus === 'copied' ? '#22c55e' : '#888',
              transition: 'all 0.2s ease',
            }}
          >
            {exportStatus === 'copied' ? '✅ Copied!' : '📋 Export All'}
          </button>
        </div>
      </div>

      {/* Signature Moves panel */}
      {showMoves && (
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #2A2A2E' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            Signature Moves — Techniques woven throughout
          </div>
          {SIGNATURE_MOVES.map((m, i) => (
            <div key={i} style={{
              padding: 12, marginBottom: 8, background: '#1B1B1F',
              borderRadius: 6, border: '1px solid #2A2A2E',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{m.name}</span>
                <span style={{ fontSize: 11, color: '#B58AF6' }}>{m.stat}</span>
              </div>
              <div style={{ fontSize: 12, color: '#999', lineHeight: 1.5 }}>{m.desc}</div>
            </div>
          ))}
        </div>
      )}

      {/* Top vs Bottom comparison */}
      {showComparison && (
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #2A2A2E' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            Top 15 (16M+ avg) vs Bottom 15 (5M avg)
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {TOP_VS_BOTTOM.map((row, i) => (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '140px 1fr 1fr', gap: 8,
                padding: '8px 12px', background: i % 2 === 0 ? '#1B1B1F' : 'transparent',
                borderRadius: 4, fontSize: 12,
              }}>
                <span style={{ color: '#888', fontWeight: 600 }}>{row.metric}</span>
                <span style={{ color: '#22c55e' }}>{row.top}</span>
                <span style={{ color: '#ef4444' }}>{row.bottom}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 8, fontStyle: 'italic' }}>
            Key insight: Top performers have FEWER acts but each is denser and more emotionally charged.
          </div>
        </div>
      )}

      {/* Timeline bar */}
      <div style={{ display: 'flex', height: 6 }}>
        {BEATS.map(beat => (
          <div
            key={beat.id}
            style={{
              flex: 1, background: beat.color,
              opacity: expandedId === beat.id ? 1 : 0.35,
              transition: 'opacity 0.2s ease', cursor: 'pointer',
            }}
            onClick={() => toggle(beat.id)}
          />
        ))}
      </div>

      {/* Beats */}
      <div style={{ padding: '16px 24px 24px' }}>
        {BEATS.map(beat => {
          const isExpanded = expandedId === beat.id
          return (
            <div key={beat.id} style={{
              marginBottom: 8, borderRadius: 6,
              border: `1px solid ${isExpanded ? beat.color + '66' : '#2A2A2E'}`,
              background: isExpanded ? '#1B1B1F' : 'transparent',
              transition: 'all 0.2s ease', overflow: 'hidden',
            }}>
              {/* Beat header */}
              <div onClick={() => toggle(beat.id)} style={{
                padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12,
                cursor: 'pointer', userSelect: 'none',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 4,
                  background: beat.color + '22',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, flexShrink: 0,
                }}>
                  {beat.emoji}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, color: beat.color, fontWeight: 700, fontFamily: 'Bebas Neue, sans-serif', letterSpacing: 1 }}>
                      Beat {beat.id}/8
                    </span>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>
                      {beat.name}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
                    {beat.position} · {beat.purpose}
                  </div>
                </div>
                <div style={{
                  fontSize: 14, color: '#666',
                  transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}>▼</div>
              </div>

              {/* Expanded content */}
              {isExpanded && (
                <div style={{ padding: '0 16px 20px' }}>

                  {/* Master formula */}
                  <div style={{
                    marginBottom: 16, padding: 16,
                    background: beat.color + '0D', border: `1px solid ${beat.color}33`, borderRadius: 6,
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: beat.color, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                      Beat Formula
                    </div>
                    <div style={{
                      fontSize: 16, fontWeight: 700, color: '#fff',
                      fontFamily: 'Bebas Neue, sans-serif', letterSpacing: 1.5, lineHeight: 1.6,
                    }}>
                      {beat.formula}
                    </div>
                  </div>

                  {/* Sub-formulas with examples */}
                  {beat.sub_formulas.map((sf, i) => (
                    <div key={i} style={{
                      marginBottom: 12, padding: 14,
                      background: '#141416', borderRadius: 6,
                      borderLeft: `3px solid ${beat.color}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{sf.name}</span>
                        {sf.avgViews && (
                          <span style={{ fontSize: 11, color: beat.color, fontWeight: 600 }}>
                            Avg: {sf.avgViews}
                          </span>
                        )}
                      </div>
                      <div style={{
                        fontSize: 13, color: '#B58AF6', fontWeight: 600, marginBottom: 6,
                        fontFamily: 'monospace',
                      }}>
                        {sf.formula}
                      </div>
                      <div style={{ fontSize: 12, color: '#999', marginBottom: sf.examples.length > 0 ? 8 : 0, lineHeight: 1.5 }}>
                        {sf.description}
                      </div>
                      {sf.examples.map((ex, j) => (
                        <div key={j} style={{
                          padding: '8px 12px', marginTop: 6,
                          background: '#1B1B1F', borderRadius: 4,
                          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12,
                        }}>
                          <div style={{ fontSize: 13, color: '#ddd', fontStyle: 'italic', lineHeight: 1.5, flex: 1 }}>
                            "{ex.quote}"
                          </div>
                          {ex.views && (
                            <span style={{
                              fontSize: 11, color: '#22c55e', fontWeight: 700,
                              whiteSpace: 'nowrap', flexShrink: 0,
                            }}>
                              {ex.views}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}

                  {/* Re-hook */}
                  {beat.re_hook && (
                    <div style={{
                      marginBottom: 16, padding: 14,
                      background: '#B58AF611', border: '1px solid #B58AF633', borderRadius: 6,
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#B58AF6', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                        🔄 Re-Hook — {beat.re_hook.placement}
                      </div>
                      <div style={{ fontSize: 13, color: '#bbb', marginBottom: 10, lineHeight: 1.5 }}>
                        {beat.re_hook.purpose}
                      </div>
                      {beat.re_hook.examples.map((ex, i) => (
                        <div key={i} style={{
                          fontSize: 13, color: '#ddd', fontStyle: 'italic',
                          padding: '6px 12px', marginBottom: 4,
                          background: '#1B1B1F', borderRadius: 4,
                        }}>
                          {ex}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Stats comparison */}
                  {beat.stats && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: beat.color, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                        📊 {beat.stats.label}
                      </div>
                      <div style={{ display: 'grid', gap: 4 }}>
                        {beat.stats.data.map((row, i) => (
                          <div key={i} style={{
                            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8,
                            padding: '6px 12px', background: i % 2 === 0 ? '#141416' : 'transparent',
                            borderRadius: 4, fontSize: 12,
                          }}>
                            <span style={{ color: '#888' }}>{row.metric}</span>
                            <span style={{ color: '#22c55e', fontWeight: 600 }}>{row.top}</span>
                            <span style={{ color: row.bottom ? '#ef4444' : 'transparent' }}>{row.bottom}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mistakes */}
                  {beat.mistakes && (
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                        ❌ What NOT to Do
                      </div>
                      {beat.mistakes.map((m, i) => (
                        <div key={i} style={{ fontSize: 13, color: '#999', display: 'flex', gap: 8, marginBottom: 4, lineHeight: 1.5 }}>
                          <span style={{ color: '#ef4444' }}>•</span>
                          <span>{m}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pro tip */}
                  {beat.pro_tip && (
                    <div style={{
                      padding: 12,
                      background: beat.color + '11', border: `1px solid ${beat.color}33`, borderRadius: 6,
                    }}>
                      <div style={{ fontSize: 13, color: '#ddd', lineHeight: 1.6 }}>
                        <strong style={{ color: beat.color }}>Key Insight:</strong> {beat.pro_tip}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {/* One-sentence formula */}
        <div style={{
          marginTop: 16, padding: 16,
          background: '#B58AF611', border: '1px solid #B58AF633', borderRadius: 6,
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#B58AF6', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
            The One-Sentence Formula
          </div>
          <div style={{ fontSize: 14, color: '#ddd', lineHeight: 1.7, fontStyle: 'italic' }}>
            Find a specific, dramatic human incident → reveal it connects to a massive hidden system → explain the science through story and analogy → introduce real characters who struggled against it → hit a "but then" reversal → validate with experts and demos → close with the philosophical implication that changes how you see the world.
          </div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 8 }}>
            That's 30 minutes. That's 10-20 million views. That's the formula.
          </div>
        </div>
      </div>
    </div>
  )
}
