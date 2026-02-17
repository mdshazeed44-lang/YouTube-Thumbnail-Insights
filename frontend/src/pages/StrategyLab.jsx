import React, { useState } from 'react'

const HOOK_PATTERNS = [
  // FOMO & Curiosity
  { id: 1, pattern: 'Have You Heard About..?', views: '16M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '👂', example: 'Have you heard about the new AI that writes entire scripts?', whenToUse: 'Trending topics, new discoveries, viral moments' },
  { id: 2, pattern: 'They Don\'t Want You to Know...', views: '21M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤫', example: 'They don\'t want you to know this simple editing trick...', whenToUse: 'Insider secrets, contrarian advice, exclusive knowledge' },
  { id: 3, pattern: 'You\'ve Never Seen...', views: '4M+', category: 'FOMO & Curiosity', color: '#f472b6', icon: '👀', example: 'You\'ve never seen a thumbnail designed like this before...', whenToUse: 'Unique content, first-time reveals, novel approaches' },
  { id: 4, pattern: 'Did You Know That..?', views: '31M', category: 'FOMO & Curiosity', color: '#f472b6', icon: '🤔', example: 'Did you know that your first 3 seconds determine everything?', whenToUse: 'Surprising facts, counter-intuitive insights, educational content' },
  
  // Personal Journey
  { id: 5, pattern: 'I Never Do THIS...', views: '33M', category: 'Personal Journey', color: '#3ea6ff', icon: '🚫', example: 'I never start a video without doing this one thing...', whenToUse: 'Personal rules, unconventional methods, contrarian practices' },
  { id: 6, pattern: 'I Was Today Years Old...', views: '6.6M', category: 'Personal Journey', color: '#3ea6ff', icon: '💡', example: 'I was today years old when I learned this title hack...', whenToUse: 'Recent discoveries, aha moments, humble learning' },
  { id: 7, pattern: 'I Asked Google...', views: '478K', category: 'Personal Journey', color: '#3ea6ff', icon: '🔍', example: 'I asked Google how to fix my CTR and this appeared...', whenToUse: 'Research journeys, problem-solving, relatable searches' },
  { id: 8, pattern: 'I\'m Trying This So You Don\'t Have To...', views: '6.9M', category: 'Personal Journey', color: '#3ea6ff', icon: '🧪', example: 'I\'m trying every thumbnail tool so you don\'t have to...', whenToUse: 'Product reviews, testing content, sacrifice for audience' },
  
  // Value Delivery
  { id: 9, pattern: 'Three Things I Do Before...', views: '8.8M', category: 'Value Delivery', color: '#10B981', icon: '✅', example: 'Three things I do before publishing any video...', whenToUse: 'Checklists, routines, proven processes' },
  { id: 10, pattern: 'Try This to [Goal]...', views: '8M', category: 'Value Delivery', color: '#10B981', icon: '⚡', example: 'Try this to double your CTR in 48 hours...', whenToUse: 'Quick wins, actionable tactics, immediate results' },
  { id: 11, pattern: 'How to Create...', views: '1.3M+', category: 'Value Delivery', color: '#10B981', icon: '🛠️', example: 'How to create thumbnails that actually get clicks...', whenToUse: 'Tutorials, skill-building, step-by-step guides' },
  { id: 12, pattern: 'How to Have the Best...', views: '620K+', category: 'Value Delivery', color: '#10B981', icon: '🏆', example: 'How to have the best hook in your entire niche...', whenToUse: 'Optimization, competitive edge, aspirational content' },
  
  // Authority & Recommendations
  { id: 13, pattern: 'This Is the Best Product...', views: '3.4M', category: 'Authority', color: '#f59e0b', icon: '⭐', example: 'This is the best title analyzer I\'ve ever used...', whenToUse: 'Reviews, endorsements, top recommendations' },
  { id: 14, pattern: 'Questions I Get Asked a Lot...', views: '8.8M', category: 'Authority', color: '#f59e0b', icon: '❓', example: 'Questions I get asked a lot about YouTube growth...', whenToUse: 'FAQ content, expert positioning, audience engagement' },
  { id: 15, pattern: 'A Simple Hack to...', views: 'Varies', category: 'Authority', color: '#f59e0b', icon: '🔧', example: 'A simple hack to find viral title patterns fast...', whenToUse: 'Shortcuts, clever solutions, life hacks' },
  
  // Comparison & Lists
  { id: 16, pattern: 'X vs. Y...', views: '28M', category: 'Comparison', color: '#a78bfa', icon: '⚔️', example: 'Curiosity titles vs. SEO titles: which wins?', whenToUse: 'Product comparisons, strategy debates, versus content' },
  { id: 17, pattern: 'The Top 3 [Items]...', views: 'Varies', category: 'Comparison', color: '#a78bfa', icon: '📊', example: 'The top 3 title mistakes killing your views...', whenToUse: 'Listicles, rankings, curated selections' },
  { id: 18, pattern: 'How to Become a...', views: '22M', category: 'Comparison', color: '#a78bfa', icon: '🎯', example: 'How to become a YouTube strategist in 90 days...', whenToUse: 'Transformation content, skill development, identity shift' }
]

const THUMBNAIL_PSYCHOLOGY = {
  colors: [
    { 
      name: 'Red & Orange', 
      hex: ['#FF0000', '#FF6B00'], 
      psychology: 'Urgency, excitement, attention-grabbing', 
      whenToUse: 'Action content, challenges, high-energy videos',
      example: 'MrBeast uses red/orange for high-stakes challenges',
      effectiveness: '95%'
    },
    { 
      name: 'Yellow & Gold', 
      hex: ['#FFD700', '#FFC107'], 
      psychology: 'Optimism, curiosity, value', 
      whenToUse: 'Educational content, tutorials, "golden" insights',
      example: 'vidIQ uses yellow for educational thumbnails',
      effectiveness: '88%'
    },
    { 
      name: 'Blue & Cyan', 
      hex: ['#00A8FF', '#00E5FF'], 
      psychology: 'Trust, professionalism, calm', 
      whenToUse: 'Tech reviews, analysis, professional content',
      example: 'Linus Tech Tips blue branding',
      effectiveness: '82%'
    },
    { 
      name: 'Purple & Magenta', 
      hex: ['#B58AF6', '#FF00FF'], 
      psychology: 'Mystery, creativity, premium', 
      whenToUse: 'Creative content, storytelling, premium offerings',
      example: 'Film Booth purple for cinematic content',
      effectiveness: '79%'
    },
    { 
      name: 'Green & Lime', 
      hex: ['#00FF00', '#10B981'], 
      psychology: 'Growth, success, money', 
      whenToUse: 'Finance, success stories, growth content',
      example: 'Finance creators use green for money topics',
      effectiveness: '85%'
    }
  ],
  faces: [
    {
      emotion: 'Surprise/Shock',
      description: 'Wide eyes, open mouth, raised eyebrows',
      retention: '70-90%',
      icon: '😲',
      whenToUse: 'Reveals, unexpected results, shocking discoveries',
      warning: 'Must match actual content - fake emotions damage trust',
      example: 'Paddy Galloway data: highest retention trigger'
    },
    {
      emotion: 'Excitement',
      description: 'Bright smile, energetic pose, animated expression',
      retention: '65-80%',
      icon: '🤩',
      whenToUse: 'Success stories, wins, positive transformations',
      warning: 'Ensure energy matches video tone',
      example: 'Tech unboxing, achievement reveals'
    },
    {
      emotion: 'Curiosity',
      description: 'Questioning look, raised eyebrow, thoughtful gaze',
      retention: '60-75%',
      icon: '🤔',
      whenToUse: 'Mystery content, problem-solving, investigations',
      warning: 'Works best with complementary title curiosity gap',
      example: 'Documentary-style content, analysis videos'
    },
    {
      emotion: 'Determination',
      description: 'Focused eyes, strong jawline, confident pose',
      retention: '55-70%',
      icon: '😤',
      whenToUse: 'Challenges, grit content, motivational videos',
      warning: 'Can appear intimidating - balance with approachable elements',
      example: 'Fitness challenges, business journeys'
    }
  ],
  composition: [
    {
      rule: 'Rule of Thirds',
      description: 'Place focal point at intersection of imaginary grid lines',
      impact: 'Creates visual balance and draws eye naturally',
      icon: '📐',
      example: 'Face positioned 1/3 from left, text in opposite third',
      difficulty: 'Easy'
    },
    {
      rule: 'Single Focal Point',
      description: 'One dominant element that captures attention first',
      impact: 'Prevents overwhelming viewer - clarity wins clicks',
      icon: '🎯',
      example: 'Large face OR large text OR large object - not all three',
      difficulty: 'Medium'
    },
    {
      rule: 'High Contrast',
      description: 'Dark background + light text (or vice versa)',
      impact: 'Ensures readability on mobile (50%+ of traffic)',
      icon: '⚫⚪',
      example: 'Black background with white/yellow text, or white bg with black text',
      difficulty: 'Easy'
    },
    {
      rule: 'Text: 3-7 Words Max',
      description: 'Large, bold font - readable on phone screens',
      impact: 'Mobile users can read instantly, adds context beyond title',
      icon: '📝',
      example: '"INSANE RESULT" or "This Changed Everything"',
      difficulty: 'Easy'
    },
    {
      rule: 'Brand Consistency',
      description: 'Recurring color schemes, text placement, logo position',
      impact: 'Viewers recognize your content at a glance in feeds',
      icon: '🎨',
      example: 'Film Booth yellow/black, vidIQ bold colors, consistent style',
      difficulty: 'Hard'
    }
  ]
}

const TITLE_FORMULAS = [
  {
    id: 1,
    formula: 'Stop Doing This',
    psychology: 'Creates cognitive dissonance - challenges viewer\'s beliefs',
    example: 'Stop Doing 100 Pushups a Day. I\'m Begging You!',
    views: '5.1M',
    channel: 'ATHLEAN-X',
    color: '#f87171',
    icon: '🛑',
    howToUse: 'Identify common practices in your niche that are wrong/suboptimal',
    whenItWorks: 'Best for educational content, debunking myths, contrarian viewpoints'
  },
  {
    id: 2,
    formula: 'X Habits to [Desired Outcome]',
    psychology: 'Promises specific, actionable solutions',
    example: '4 One-Minute Habits That Save Me 20+ Hours a Week',
    views: '800K',
    channel: 'Various',
    color: '#10B981',
    icon: '✅',
    howToUse: 'Combine small effort (one-minute) with big payoff (20+ hours)',
    whenItWorks: 'Productivity, self-improvement, life hacks'
  },
  {
    id: 3,
    formula: 'This Will Change Your Life Forever',
    psychology: 'Hope + transformation promise',
    example: 'This Plugin Will Change the Way You Mix Forever',
    views: '40% CTR increase',
    channel: 'Jake Thomas test',
    color: '#a78bfa',
    icon: '⚡',
    howToUse: 'Reserve for genuinely transformative content - must deliver on promise',
    whenItWorks: 'Product reviews, breakthrough discoveries, life-changing tools'
  },
  {
    id: 4,
    formula: 'Things You Should Never Do...',
    psychology: 'Fear + curiosity + controversy',
    example: '20 Halloween Candies You Should Never Eat',
    views: '400K+',
    channel: 'Various',
    color: '#f59e0b',
    icon: '⚠️',
    howToUse: 'Creates debate - engages both believers and skeptics in comments',
    whenItWorks: 'Health, safety, consumer warnings, listicles'
  },
  {
    id: 5,
    formula: 'I Tried...and This Happened...',
    psychology: 'Experiment/shortcut to learning',
    example: 'I Tried YouTube Automation For 150 Days (Channel Exploded)',
    views: '200K+',
    channel: 'Various',
    color: '#3ea6ff',
    icon: '🧪',
    howToUse: 'Document your experiment/journey so viewer learns without doing the work',
    whenItWorks: 'Challenges, experiments, case studies, result reveals'
  },
  {
    id: 6,
    formula: 'How to [Task] in [Timeframe]',
    psychology: 'Specific goal + time constraint',
    example: 'Become a Better Reader in 8 Minutes',
    views: '1M+',
    channel: 'Elizabeth Filips',
    color: '#22d3ee',
    icon: '⏱️',
    howToUse: 'Works for both Browse AND Search traffic - dual-purpose formula',
    whenItWorks: 'Tutorials, quick wins, skill-building, evergreen content'
  },
  {
    id: 7,
    formula: 'What No One Tells You About...',
    psychology: 'Exclusivity + FOMO + secrets',
    example: 'The Best Relationship Advice No One Ever Told You',
    views: '200K in 4 days',
    channel: 'Various',
    color: '#f472b6',
    icon: '🤫',
    howToUse: 'Reveal insider knowledge, hidden truths, or overlooked wisdom',
    whenItWorks: 'Advice, insider tips, contrarian views, expert knowledge'
  }
]

const ColorPaletteCard = ({ colorInfo }) => {
  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 8,
      padding: 16,
      transition: 'all 0.2s ease',
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = colorInfo.hex[0]
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Color swatches */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {colorInfo.hex.map(hex => (
          <div
            key={hex}
            style={{
              width: 50,
              height: 50,
              background: hex,
              borderRadius: 6,
              border: '2px solid #303030',
            }}
          />
        ))}
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          fontSize: 24,
          fontWeight: 700,
          color: colorInfo.hex[0],
        }}>
          {colorInfo.effectiveness}
        </div>
      </div>

      {/* Title */}
      <h4 style={{
        fontSize: 14,
        fontWeight: 700,
        color: '#ffffff',
        marginBottom: 6,
      }}>
        {colorInfo.name}
      </h4>

      {/* Psychology */}
      <div style={{
        fontSize: 12,
        color: '#AAAAAA',
        marginBottom: 10,
        lineHeight: 1.4,
      }}>
        {colorInfo.psychology}
      </div>

      {/* When to use */}
      <div style={{
        background: '#121212',
        border: `1px solid ${colorInfo.hex[0]}33`,
        borderRadius: 6,
        padding: 8,
        marginBottom: 8,
      }}>
        <div style={{ fontSize: 11, color: colorInfo.hex[0], fontWeight: 700, marginBottom: 4 }}>
          Best For:
        </div>
        <div style={{ fontSize: 12, color: '#ffffff' }}>
          {colorInfo.whenToUse}
        </div>
      </div>

      {/* Example */}
      <div style={{ fontSize: 11, color: '#888' }}>
        Example: {colorInfo.example}
      </div>
    </div>
  )
}

const FaceEmotionCard = ({ face }) => {
  const [expanded, setExpanded] = useState(false)
  
  return (
    <div
      onClick={() => setExpanded(!expanded)}
      style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 8,
        padding: 16,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = '#B58AF6'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
        <span style={{ fontSize: 32, lineHeight: 1 }}>{face.icon}</span>
        <div style={{ flex: 1 }}>
          <h4 style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 4,
          }}>
            {face.emotion}
          </h4>
          <div style={{
            fontSize: 12,
            color: '#B58AF6',
            fontWeight: 700,
          }}>
            {face.retention} retention
          </div>
        </div>
        <span style={{
          fontSize: 12,
          color: '#888',
          transition: 'transform 0.2s ease',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          ▼
        </span>
      </div>

      {/* Description */}
      <div style={{
        fontSize: 12,
        color: '#AAAAAA',
        marginBottom: 10,
        lineHeight: 1.4,
      }}>
        {face.description}
      </div>

      {/* When to use */}
      <div style={{
        background: '#121212',
        border: '1px solid #B58AF633',
        borderRadius: 6,
        padding: 8,
        fontSize: 12,
        color: '#ffffff',
      }}>
        <strong>Use for:</strong> {face.whenToUse}
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: '1px solid #303030',
        }}>
          <div style={{
            background: '#FF000022',
            border: '1px solid #FF0000',
            borderRadius: 6,
            padding: 8,
            marginBottom: 8,
          }}>
            <div style={{ fontSize: 11, color: '#FF0000', fontWeight: 700, marginBottom: 4 }}>
              ⚠️ Warning:
            </div>
            <div style={{ fontSize: 12, color: '#FFAAAA' }}>
              {face.warning}
            </div>
          </div>
          <div style={{ fontSize: 11, color: '#888' }}>
            <strong>Example:</strong> {face.example}
          </div>
        </div>
      )}
    </div>
  )
}

const CompositionRuleCard = ({ rule }) => {
  const difficultyColors = {
    Easy: '#10B981',
    Medium: '#f59e0b',
    Hard: '#f87171'
  }
  
  return (
    <div style={{
      background: '#181818',
      border: '1px solid #303030',
      borderRadius: 8,
      padding: 16,
      transition: 'all 0.2s ease',
    }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = '#B58AF6'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 24, lineHeight: 1 }}>{rule.icon}</span>
        <div style={{ flex: 1 }}>
          <h4 style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 4,
          }}>
            {rule.rule}
          </h4>
          <span style={{
            fontSize: 11,
            color: difficultyColors[rule.difficulty],
            fontWeight: 700,
          }}>
            {rule.difficulty}
          </span>
        </div>
      </div>

      {/* Description */}
      <div style={{
        fontSize: 12,
        color: '#AAAAAA',
        marginBottom: 10,
        lineHeight: 1.4,
      }}>
        {rule.description}
      </div>

      {/* Impact */}
      <div style={{
        background: '#121212',
        border: '1px solid #B58AF633',
        borderRadius: 6,
        padding: 8,
        marginBottom: 8,
      }}>
        <div style={{ fontSize: 11, color: '#B58AF6', fontWeight: 700, marginBottom: 4 }}>
          Impact:
        </div>
        <div style={{ fontSize: 12, color: '#ffffff' }}>
          {rule.impact}
        </div>
      </div>

      {/* Example */}
      <div style={{ fontSize: 11, color: '#888', fontStyle: 'italic' }}>
        {rule.example}
      </div>
    </div>
  )
}

const HookPatternCard = ({ hook }) => {
  return (
    <div
      style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 8,
        padding: 16,
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = hook.color
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: hook.color,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 24, lineHeight: 1 }}>{hook.icon}</span>
        <div style={{ flex: 1 }}>
          <h4 style={{
            fontSize: 14,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 4,
            fontFamily: "'Roboto', sans-serif",
          }}>
            {hook.pattern}
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
            <span style={{ color: hook.color, fontWeight: 700 }}>
              {hook.views} views
            </span>
            <span style={{ color: '#666' }}>•</span>
            <span style={{ color: '#888' }}>{hook.category}</span>
          </div>
        </div>
      </div>

      {/* Example */}
      <div style={{
        background: '#121212',
        border: `1px solid ${hook.color}33`,
        borderRadius: 6,
        padding: 10,
        marginBottom: 8,
      }}>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>Example:</div>
        <div style={{
          fontSize: 12,
          color: '#ffffff',
          lineHeight: 1.4,
          fontStyle: 'italic',
        }}>
          "{hook.example}"
        </div>
      </div>

      {/* When to use */}
      <div>
        <div style={{ fontSize: 11, color: hook.color, fontWeight: 700, marginBottom: 4 }}>
          When to Use:
        </div>
        <div style={{ fontSize: 12, color: '#AAAAAA', lineHeight: 1.4 }}>
          {hook.whenToUse}
        </div>
      </div>
    </div>
  )
}

const FormulaCard = ({ formula }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 12,
        padding: 20,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = '#212121'
        e.currentTarget.style.borderColor = formula.color
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = '#181818'
        e.currentTarget.style.borderColor = '#303030'
      }}
    >
      {/* Accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: formula.color,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <span style={{ fontSize: 32, lineHeight: 1 }}>{formula.icon}</span>
        <div style={{ flex: 1 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 6,
            fontFamily: "'Roboto', sans-serif",
          }}>
            {formula.formula}
          </h3>
          <p style={{
            fontSize: 13,
            color: '#AAAAAA',
            lineHeight: 1.5,
            marginBottom: 8,
          }}>
            {formula.psychology}
          </p>
        </div>
        <span style={{
          fontSize: 12,
          color: '#888',
          transition: 'transform 0.2s ease',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
        }}>
          ▼
        </span>
      </div>

      {/* Example */}
      <div style={{
        background: '#121212',
        border: `1px solid ${formula.color}33`,
        borderRadius: 8,
        padding: 12,
        marginBottom: expanded ? 12 : 0,
      }}>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Example:</div>
        <div style={{
          fontSize: 14,
          fontWeight: 600,
          color: '#ffffff',
          marginBottom: 8,
          lineHeight: 1.4,
        }}>
          "{formula.example}"
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
          <span style={{ color: formula.color, fontWeight: 700 }}>
            {formula.views} views
          </span>
          <span style={{ color: '#666' }}>•</span>
          <span style={{ color: '#888' }}>{formula.channel}</span>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{
          paddingTop: 12,
          borderTop: '1px solid #303030',
          animation: 'fadeIn 0.2s ease',
        }}>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: formula.color, fontWeight: 700, marginBottom: 4 }}>
              How to Use:
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              {formula.howToUse}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: formula.color, fontWeight: 700, marginBottom: 4 }}>
              When It Works Best:
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              {formula.whenItWorks}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const StrategyLab = () => {
  return (
    <div style={{
      maxWidth: 1400,
      margin: '0 auto',
      fontFamily: "'Roboto', sans-serif",
    }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <h1 style={{
            fontFamily: "'Roboto', sans-serif",
            fontSize: 32,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            🧠 Strategy Lab
          </h1>
          <span style={{
            background: '#FF000022',
            color: '#FF0000',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 700,
          }}>
            BETA
          </span>
        </div>
        <p style={{
          fontSize: 14,
          color: '#AAAAAA',
          lineHeight: 1.6,
          maxWidth: 800,
        }}>
          Proven title formulas, psychological triggers, and strategic frameworks from the world's 
          top YouTube creators. Click any formula to see how to apply it.
        </p>
      </div>

      {/* Stats banner */}
      <div style={{
        background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
        border: '1px solid #303030',
        borderRadius: 12,
        padding: 20,
        marginBottom: 32,
        display: 'flex',
        gap: 32,
        flexWrap: 'wrap',
      }}>
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Knowledge Base</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#ffffff' }}>15 Expert Sources</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Hook Patterns</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#f472b6' }}>18 Viral Openers</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Title Formulas</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#FF0000' }}>7 Battle-Tested</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Combined Views</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#3ea6ff' }}>200M+ Analyzed</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Avg CTR Increase</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#10B981' }}>+40%</div>
        </div>
      </div>

      {/* Hook Pattern Library */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <h2 style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            🎣 Viral Hook Pattern Library
          </h2>
          <span style={{
            fontSize: 12,
            color: '#888',
            fontWeight: 500,
          }}>
            From vidIQ research - 18 proven opening lines
          </span>
        </div>
        <p style={{
          fontSize: 13,
          color: '#AAAAAA',
          marginBottom: 20,
          lineHeight: 1.6,
        }}>
          The first 3-8 seconds of your video determine retention. These 18 hook patterns have generated 
          over 200M views combined. Use them to grab attention instantly.
        </p>

        {/* Category filters */}
        <div style={{ marginBottom: 20 }}>
          {['All', 'FOMO & Curiosity', 'Personal Journey', 'Value Delivery', 'Authority', 'Comparison'].map(cat => (
            <button
              key={cat}
              onClick={() => {
                const section = document.getElementById(`hooks-${cat.toLowerCase().replace(/\s+/g, '-')}`)
                if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              style={{
                background: '#181818',
                border: '1px solid #303030',
                borderRadius: 6,
                padding: '8px 14px',
                marginRight: 8,
                marginBottom: 8,
                fontSize: 12,
                color: '#AAAAAA',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#212121'
                e.currentTarget.style.borderColor = '#B58AF6'
                e.currentTarget.style.color = '#ffffff'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#181818'
                e.currentTarget.style.borderColor = '#303030'
                e.currentTarget.style.color = '#AAAAAA'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Hook patterns by category */}
        {['FOMO & Curiosity', 'Personal Journey', 'Value Delivery', 'Authority', 'Comparison'].map(category => {
          const categoryHooks = HOOK_PATTERNS.filter(h => h.category === category)
          const categoryColor = categoryHooks[0]?.color || '#B58AF6'
          
          return (
            <div 
              key={category} 
              id={`hooks-${category.toLowerCase().replace(/\s+/g, '-')}`}
              style={{ marginBottom: 24 }}
            >
              <h3 style={{
                fontSize: 16,
                fontWeight: 700,
                color: categoryColor,
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}>
                {category}
                <span style={{ fontSize: 11, color: '#888', fontWeight: 500 }}>
                  ({categoryHooks.length} patterns)
                </span>
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 12,
              }}>
                {categoryHooks.map(hook => (
                  <HookPatternCard key={hook.id} hook={hook} />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Title Formula Reference */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <h2 style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            📝 Title Formula Reference
          </h2>
          <span style={{
            fontSize: 12,
            color: '#888',
            fontWeight: 500,
          }}>
            From Jake Thomas & vidIQ research
          </span>
        </div>
        <p style={{
          fontSize: 13,
          color: '#AAAAAA',
          marginBottom: 20,
          lineHeight: 1.6,
        }}>
          These 7 formulas are proven to increase CTR across millions of views. Click each card to see 
          usage tips, psychology notes, and when to apply them.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
          gap: 16,
        }}>
          {TITLE_FORMULAS.map(formula => (
            <FormulaCard key={formula.id} formula={formula} />
          ))}
        </div>
      </div>

      {/* Quick Reference Guide */}
      <div style={{
        background: '#181818',
        border: '1px solid #303030',
        borderRadius: 12,
        padding: 24,
      }}>
        <h3 style={{
          fontSize: 18,
          fontWeight: 700,
          color: '#ffffff',
          marginBottom: 16,
        }}>
          💡 Quick Tips
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 16,
        }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#FF0000', marginBottom: 6 }}>
              Numbers Beat Vague Claims
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              "4 habits" beats "some habits" • "20+ hours" beats "lots of time" • +36% higher CTR
            </div>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#3ea6ff', marginBottom: 6 }}>
              Problem-First, Solution-Second
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              "Why your videos get no views" beats "YouTube algorithm explained" - people search for pain
            </div>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#10B981', marginBottom: 6 }}>
              The Title Flip Strategy
            </div>
            <div style={{ fontSize: 13, color: '#AAAAAA', lineHeight: 1.5 }}>
              Launch with curiosity → flip to SEO after 48-72 hours → captures both Browse and Search traffic
            </div>
          </div>
        </div>
      </div>

      {/* Thumbnail Psychology Guide */}
      <div style={{ marginTop: 40, marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <h2 style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            🎨 Thumbnail Psychology Guide
          </h2>
          <span style={{
            fontSize: 12,
            color: '#888',
            fontWeight: 500,
          }}>
            From ThumbnailTest, Derral Eves, vidIQ research
          </span>
        </div>
        <p style={{
          fontSize: 13,
          color: '#AAAAAA',
          marginBottom: 24,
          lineHeight: 1.6,
        }}>
          Viewers decide whether to watch within <strong style={{ color: '#FF0000' }}>3 seconds</strong>. 
          Your thumbnail must grab attention, raise curiosity, and communicate clearly. Here's the science.
        </p>

        {/* Color Theory Section */}
        <div style={{ marginBottom: 32 }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>🌈</span> Color Theory That Converts
            <span style={{
              fontSize: 11,
              color: '#888',
              fontWeight: 500,
              marginLeft: 4,
            }}>
              Attention-grabbing palettes
            </span>
          </h3>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 16,
          }}>
            {THUMBNAIL_PSYCHOLOGY.colors.map((color, idx) => (
              <div
                key={idx}
                style={{
                  background: '#181818',
                  border: '1px solid #303030',
                  borderRadius: 10,
                  padding: 16,
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#212121'
                  e.currentTarget.style.borderColor = color.hex[0]
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#181818'
                  e.currentTarget.style.borderColor = '#303030'
                }}
              >
                {/* Color swatches */}
                <div style={{ 
                  display: 'flex', 
                  gap: 8, 
                  marginBottom: 12,
                }}>
                  {color.hex.map((hexCode, i) => (
                    <div key={i} style={{ flex: 1 }}>
                      <div
                        style={{
                          background: hexCode,
                          height: 48,
                          borderRadius: 6,
                          border: '2px solid #303030',
                          boxShadow: `0 0 20px ${hexCode}44`,
                        }}
                      />
                      <div style={{
                        fontSize: 10,
                        color: '#888',
                        marginTop: 4,
                        textAlign: 'center',
                        fontFamily: 'monospace',
                      }}>
                        {hexCode}
                      </div>
                    </div>
                  ))}
                </div>

                <h4 style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#ffffff',
                  marginBottom: 8,
                }}>
                  {color.name}
                </h4>

                <div style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  marginBottom: 10,
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: color.hex[0] }}>Psychology:</strong> {color.psychology}
                </div>

                <div style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  marginBottom: 10,
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: '#ffffff' }}>When to Use:</strong> {color.whenToUse}
                </div>

                <div style={{
                  background: '#12121266',
                  borderRadius: 6,
                  padding: 8,
                  fontSize: 11,
                  color: '#888',
                  marginBottom: 10,
                  fontStyle: 'italic',
                }}>
                  💡 {color.example}
                </div>

                {/* Effectiveness bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 11, color: '#888' }}>Effectiveness:</div>
                  <div style={{
                    flex: 1,
                    height: 6,
                    background: '#303030',
                    borderRadius: 3,
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: color.effectiveness,
                      height: '100%',
                      background: `linear-gradient(90deg, ${color.hex[0]}, ${color.hex[1]})`,
                    }} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: color.hex[0] }}>
                    {color.effectiveness}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Face Psychology Section */}
        <div style={{ marginBottom: 32 }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>😲</span> The Power of Human Faces
            <span style={{
              fontSize: 11,
              color: '#888',
              fontWeight: 500,
              marginLeft: 4,
            }}>
              Emotions that trigger clicks
            </span>
          </h3>
          
          <div style={{
            background: '#FF000011',
            border: '1px solid #FF000033',
            borderRadius: 8,
            padding: 12,
            marginBottom: 16,
            fontSize: 13,
            color: '#AAAAAA',
            lineHeight: 1.5,
          }}>
            <strong style={{ color: '#FF0000' }}>⚠️ Critical Warning:</strong> Misleading viewers with fake emotions 
            damages trust and long-term CTR. The emotion must match your video content.
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}>
            {THUMBNAIL_PSYCHOLOGY.faces.map((face, idx) => (
              <div
                key={idx}
                style={{
                  background: '#181818',
                  border: '1px solid #303030',
                  borderRadius: 10,
                  padding: 16,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#212121'
                  e.currentTarget.style.borderColor = '#B58AF6'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#181818'
                  e.currentTarget.style.borderColor = '#303030'
                }}
              >
                <div style={{
                  fontSize: 48,
                  textAlign: 'center',
                  marginBottom: 12,
                }}>
                  {face.icon}
                </div>

                <h4 style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#ffffff',
                  marginBottom: 8,
                  textAlign: 'center',
                }}>
                  {face.emotion}
                </h4>

                <div style={{
                  fontSize: 12,
                  color: '#888',
                  marginBottom: 12,
                  textAlign: 'center',
                  fontStyle: 'italic',
                }}>
                  {face.description}
                </div>

                {/* Retention meter */}
                <div style={{
                  background: '#10B98122',
                  border: '1px solid #10B98144',
                  borderRadius: 6,
                  padding: 10,
                  marginBottom: 10,
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>
                    Retention Rate
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#10B981' }}>
                    {face.retention}
                  </div>
                </div>

                <div style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  marginBottom: 8,
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: '#B58AF6' }}>When to Use:</strong><br />
                  {face.whenToUse}
                </div>

                <div style={{
                  fontSize: 11,
                  color: '#888',
                  lineHeight: 1.4,
                  borderTop: '1px solid #303030',
                  paddingTop: 8,
                }}>
                  💡 {face.example}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Composition Rules Section */}
        <div style={{ marginBottom: 32 }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>📐</span> Composition Rules
            <span style={{
              fontSize: 11,
              color: '#888',
              fontWeight: 500,
              marginLeft: 4,
            }}>
              Design principles for maximum impact
            </span>
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 16,
          }}>
            {THUMBNAIL_PSYCHOLOGY.composition.map((rule, idx) => {
              const difficultyColors = {
                'Easy': '#10B981',
                'Medium': '#f59e0b',
                'Hard': '#f87171'
              }
              
              return (
                <div
                  key={idx}
                  style={{
                    background: '#181818',
                    border: '1px solid #303030',
                    borderRadius: 10,
                    padding: 18,
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#212121'
                    e.currentTarget.style.borderColor = difficultyColors[rule.difficulty]
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#181818'
                    e.currentTarget.style.borderColor = '#303030'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                    <span style={{ fontSize: 28, lineHeight: 1 }}>{rule.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <h4 style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: '#ffffff',
                          margin: 0,
                        }}>
                          {rule.rule}
                        </h4>
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: difficultyColors[rule.difficulty],
                          background: `${difficultyColors[rule.difficulty]}22`,
                          padding: '2px 6px',
                          borderRadius: 4,
                        }}>
                          {rule.difficulty}
                        </span>
                      </div>
                      <p style={{
                        fontSize: 12,
                        color: '#AAAAAA',
                        lineHeight: 1.5,
                        marginBottom: 10,
                      }}>
                        {rule.description}
                      </p>
                    </div>
                  </div>

                  <div style={{
                    background: '#3ea6ff11',
                    border: '1px solid #3ea6ff33',
                    borderRadius: 6,
                    padding: 10,
                    marginBottom: 10,
                  }}>
                    <div style={{ fontSize: 11, color: '#3ea6ff', fontWeight: 700, marginBottom: 4 }}>
                      Impact:
                    </div>
                    <div style={{ fontSize: 12, color: '#AAAAAA', lineHeight: 1.4 }}>
                      {rule.impact}
                    </div>
                  </div>

                  <div style={{
                    fontSize: 11,
                    color: '#888',
                    lineHeight: 1.4,
                    fontStyle: 'italic',
                  }}>
                    💡 Example: {rule.example}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* The 3-Second Test */}
        <div style={{
          background: 'linear-gradient(135deg, #FF0000 0%, #FF006644 100%)',
          border: '1px solid #FF0000',
          borderRadius: 12,
          padding: 24,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>⏱️</div>
          <h3 style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 12,
          }}>
            The 3-Second Test
          </h3>
          <p style={{
            fontSize: 14,
            color: '#ffffff',
            lineHeight: 1.6,
            maxWidth: 600,
            margin: '0 auto 16px',
          }}>
            Show your thumbnail to a stranger for 3 seconds. Can they tell you what the video is about?
          </p>
          <div style={{
            fontSize: 13,
            color: '#ffffff',
            fontWeight: 600,
          }}>
            If not → redesign. This is the universal test from Derral Eves, Paddy Galloway, and Colin & Samir.
          </div>
        </div>
      </div>

      {/* Packaging Strategy Workflow */}
      <div style={{ marginTop: 40, marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <h2 style={{
            fontSize: 20,
            fontWeight: 700,
            color: '#ffffff',
            margin: 0,
          }}>
            🎬 Packaging Strategy Workflow
          </h2>
          <span style={{
            background: '#10B98122',
            color: '#10B981',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 700,
          }}>
            NEW
          </span>
          <span style={{
            fontSize: 12,
            color: '#888',
            fontWeight: 500,
          }}>
            From vidIQ, Paddy Galloway, Derral Eves research
          </span>
        </div>
        <p style={{
          fontSize: 13,
          color: '#AAAAAA',
          marginBottom: 24,
          lineHeight: 1.6,
        }}>
          The complete workflow from pre-production to optimization. Use these frameworks to maximize CTR, 
          diagnose problems, and know exactly when to make changes.
        </p>

        {/* Title Flip Framework */}
        <div style={{
          background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
          border: '1px solid #3ea6ff',
          borderRadius: 12,
          padding: 24,
          marginBottom: 24,
        }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>🔄</span> The Title Flip Framework
            <span style={{
              fontSize: 11,
              background: '#3ea6ff22',
              color: '#3ea6ff',
              padding: '2px 8px',
              borderRadius: 4,
              fontWeight: 600,
            }}>
              vidIQ Breakthrough Strategy
            </span>
          </h3>
          <p style={{
            fontSize: 13,
            color: '#AAAAAA',
            marginBottom: 20,
            lineHeight: 1.6,
          }}>
            <strong style={{ color: '#3ea6ff' }}>Why it works:</strong> 70% of YouTube views come from Browse/Suggested 
            feeds. Launch with curiosity to capture that early traffic, then flip to SEO for long-term search discoverability.
          </p>

          {/* Timeline visualization */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            gap: 16,
            alignItems: 'center',
            marginBottom: 20,
          }}>
            {/* Phase 1 */}
            <div style={{
              background: '#f472b622',
              border: '2px solid #f472b6',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                fontSize: 11,
                color: '#f472b6',
                fontWeight: 700,
                marginBottom: 8,
              }}>
                PHASE 1: Launch (0-72 hours)
              </div>
              <div style={{
                fontSize: 14,
                fontWeight: 700,
                color: '#ffffff',
                marginBottom: 8,
              }}>
                Curiosity-Driven Title
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                Goal: Maximize clicks from Browse/Suggested
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 8,
                fontSize: 12,
                color: '#ffffff',
                fontStyle: 'italic',
              }}>
                "Is This The World's Fastest Sourdough Recipe?"
              </div>
            </div>

            {/* Arrow */}
            <div style={{
              fontSize: 24,
              color: '#3ea6ff',
              fontWeight: 700,
            }}>
              →
            </div>

            {/* Phase 2 */}
            <div style={{
              background: '#10B98122',
              border: '2px solid #10B981',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                fontSize: 11,
                color: '#10B981',
                fontWeight: 700,
                marginBottom: 8,
              }}>
                PHASE 2: Flip (After 48-72 hours)
              </div>
              <div style={{
                fontSize: 14,
                fontWeight: 700,
                color: '#ffffff',
                marginBottom: 8,
              }}>
                SEO-Optimized Title
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                Goal: Capture Search traffic long-term
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 8,
                fontSize: 12,
                color: '#ffffff',
                fontStyle: 'italic',
              }}>
                "15 Minute Sourdough Recipe (Easy & Fast)"
              </div>
            </div>
          </div>

          {/* Key stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
          }}>
            <div style={{
              background: '#12121288',
              border: '1px solid #303030',
              borderRadius: 8,
              padding: 12,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#f472b6', marginBottom: 4 }}>
                70%
              </div>
              <div style={{ fontSize: 11, color: '#888' }}>
                Views from Browse/Suggested
              </div>
            </div>
            <div style={{
              background: '#12121288',
              border: '1px solid #303030',
              borderRadius: 8,
              padding: 12,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#3ea6ff', marginBottom: 4 }}>
                48-72h
              </div>
              <div style={{ fontSize: 11, color: '#888' }}>
                Optimal flip timing
              </div>
            </div>
            <div style={{
              background: '#12121288',
              border: '1px solid #303030',
              borderRadius: 8,
              padding: 12,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#10B981', marginBottom: 4 }}>
                2x
              </div>
              <div style={{ fontSize: 11, color: '#888' }}>
                Traffic sources captured
              </div>
            </div>
          </div>
        </div>

        {/* CTR Decision Matrix */}
        <div style={{
          background: '#181818',
          border: '1px solid #303030',
          borderRadius: 12,
          padding: 24,
          marginBottom: 24,
        }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>🎯</span> CTR Decision Matrix
            <span style={{
              fontSize: 11,
              background: '#f59e0b22',
              color: '#f59e0b',
              padding: '2px 8px',
              borderRadius: 4,
              fontWeight: 600,
            }}>
              Diagnostic Tool
            </span>
          </h3>
          <p style={{
            fontSize: 13,
            color: '#AAAAAA',
            marginBottom: 20,
            lineHeight: 1.6,
          }}>
            Not sure what's wrong? Use this matrix to diagnose the problem and know exactly what to fix.
          </p>

          {/* Decision grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
          }}>
            {/* Scenario 1 */}
            <div style={{
              background: '#FF000011',
              border: '2px solid #FF0000',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
              }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#FF0000',
                }} />
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#ffffff',
                }}>
                  High Impressions + Low CTR
                </div>
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                <strong style={{ color: '#FF0000' }}>Problem:</strong> People see your video but don't click
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 10,
              }}>
                <div style={{ fontSize: 11, color: '#FF0000', fontWeight: 700, marginBottom: 6 }}>
                  FIX: Packaging (Title + Thumbnail)
                </div>
                <ul style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  margin: 0,
                  paddingLeft: 16,
                  lineHeight: 1.6,
                }}>
                  <li>Test new thumbnail with emotional face</li>
                  <li>Try curiosity-driven title formula</li>
                  <li>Add specific numbers to title</li>
                  <li>Ensure mobile readability</li>
                </ul>
              </div>
            </div>

            {/* Scenario 2 */}
            <div style={{
              background: '#f59e0b11',
              border: '2px solid #f59e0b',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
              }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#f59e0b',
                }} />
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#ffffff',
                }}>
                  Low Impressions + High CTR
                </div>
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                <strong style={{ color: '#f59e0b' }}>Problem:</strong> Great packaging, but YouTube isn't showing it
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 10,
              }}>
                <div style={{ fontSize: 11, color: '#f59e0b', fontWeight: 700, marginBottom: 6 }}>
                  FIX: SEO (Keywords + Description)
                </div>
                <ul style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  margin: 0,
                  paddingLeft: 16,
                  lineHeight: 1.6,
                }}>
                  <li>Add search keywords to title</li>
                  <li>Optimize description with keywords</li>
                  <li>Use relevant tags</li>
                  <li>Consider title flip strategy</li>
                </ul>
              </div>
            </div>

            {/* Scenario 3 */}
            <div style={{
              background: '#a78bfa11',
              border: '2px solid #a78bfa',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
              }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#a78bfa',
                }} />
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#ffffff',
                }}>
                  High CTR + Low AVD
                </div>
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                <strong style={{ color: '#a78bfa' }}>Problem:</strong> Misleading packaging - people click but bounce
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 10,
              }}>
                <div style={{ fontSize: 11, color: '#a78bfa', fontWeight: 700, marginBottom: 6 }}>
                  FIX: Accuracy (Match Promise)
                </div>
                <ul style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  margin: 0,
                  paddingLeft: 16,
                  lineHeight: 1.6,
                }}>
                  <li>Ensure title matches content</li>
                  <li>Deliver on thumbnail promise</li>
                  <li>Improve hook (first 30 seconds)</li>
                  <li>Don't over-promise</li>
                </ul>
              </div>
            </div>

            {/* Scenario 4 */}
            <div style={{
              background: '#10B98111',
              border: '2px solid #10B981',
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12,
              }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#10B981',
                }} />
                <div style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#ffffff',
                }}>
                  Good CTR + Good AVD
                </div>
              </div>
              <div style={{
                fontSize: 12,
                color: '#AAAAAA',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                <strong style={{ color: '#10B981' }}>Status:</strong> Video is performing well
              </div>
              <div style={{
                background: '#12121288',
                borderRadius: 6,
                padding: 10,
              }}>
                <div style={{ fontSize: 11, color: '#10B981', fontWeight: 700, marginBottom: 6 }}>
                  STRATEGY: Document & Replicate
                </div>
                <ul style={{
                  fontSize: 12,
                  color: '#AAAAAA',
                  margin: 0,
                  paddingLeft: 16,
                  lineHeight: 1.6,
                }}>
                  <li>Save title/thumbnail formula</li>
                  <li>Note what worked (pattern library)</li>
                  <li>Replicate framework in future videos</li>
                  <li>Test minor variations</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Benchmark reference */}
          <div style={{
            marginTop: 16,
            background: '#12121288',
            border: '1px solid #303030',
            borderRadius: 8,
            padding: 12,
          }}>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
              <strong>CTR Benchmarks:</strong>
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 12,
              fontSize: 12,
            }}>
              <div>
                <span style={{ color: '#FF0000', fontWeight: 700 }}>Below 5%:</span>{' '}
                <span style={{ color: '#AAAAAA' }}>Weak packaging</span>
              </div>
              <div>
                <span style={{ color: '#f59e0b', fontWeight: 700 }}>5-8%:</span>{' '}
                <span style={{ color: '#AAAAAA' }}>Average</span>
              </div>
              <div>
                <span style={{ color: '#3ea6ff', fontWeight: 700 }}>8-12%:</span>{' '}
                <span style={{ color: '#AAAAAA' }}>Good</span>
              </div>
              <div>
                <span style={{ color: '#10B981', fontWeight: 700 }}>Above 12%:</span>{' '}
                <span style={{ color: '#AAAAAA' }}>Excellent</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pre-Production Checklist (Big Idea Filter) */}
        <div style={{
          background: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
          border: '1px solid #B58AF6',
          borderRadius: 12,
          padding: 24,
        }}>
          <h3 style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#ffffff',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>✅</span> Pre-Production Checklist: The Big Idea Filter
            <span style={{
              fontSize: 11,
              background: '#B58AF622',
              color: '#B58AF6',
              padding: '2px 8px',
              borderRadius: 4,
              fontWeight: 600,
            }}>
              Paddy Galloway Framework
            </span>
          </h3>
          <p style={{
            fontSize: 13,
            color: '#AAAAAA',
            marginBottom: 20,
            lineHeight: 1.6,
          }}>
            <strong style={{ color: '#B58AF6' }}>Before you film:</strong> Run your idea through this filter. 
            If any answer is "no," rethink the concept or packaging.
          </p>

          {/* Checklist items */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
          }}>
            {[
              {
                question: 'Can you explain it in one sentence?',
                why: 'If you can\'t, viewers won\'t understand from title/thumbnail',
                icon: '💬',
                color: '#f472b6'
              },
              {
                question: 'Would a stranger care about it?',
                why: 'Your core audience will watch anything - new viewers need compelling hooks',
                icon: '👥',
                color: '#3ea6ff'
              },
              {
                question: 'Does it create curiosity or solve a painful problem?',
                why: 'Neutral topics don\'t drive clicks - need emotional pull',
                icon: '🎯',
                color: '#10B981'
              },
              {
                question: 'Is the packaging clear and compelling?',
                why: 'Great content with weak packaging = no views',
                icon: '🎨',
                color: '#f59e0b'
              },
              {
                question: 'Can you deliver on the promise?',
                why: 'Misleading packaging damages trust and long-term performance',
                icon: '⚖️',
                color: '#a78bfa'
              },
              {
                question: 'Does it fit Browse, Casual, AND New viewers?',
                why: 'Core fans are 20% of your potential - don\'t leave 80% on the table',
                icon: '🎪',
                color: '#FF0000'
              }
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: '#181818',
                  border: `1px solid ${item.color}33`,
                  borderRadius: 10,
                  padding: 16,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#212121'
                  e.currentTarget.style.borderColor = item.color
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#181818'
                  e.currentTarget.style.borderColor = `${item.color}33`
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  marginBottom: 10,
                }}>
                  <span style={{ fontSize: 24, lineHeight: 1 }}>{item.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: item.color,
                      marginBottom: 6,
                      lineHeight: 1.4,
                    }}>
                      {item.question}
                    </div>
                    <div style={{
                      fontSize: 12,
                      color: '#AAAAAA',
                      lineHeight: 1.5,
                    }}>
                      <strong>Why:</strong> {item.why}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div style={{
            marginTop: 20,
            background: '#B58AF611',
            border: '1px solid #B58AF633',
            borderRadius: 8,
            padding: 16,
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: 14,
              fontWeight: 700,
              color: '#B58AF6',
              marginBottom: 6,
            }}>
              Pass all 6? You're ready to film.
            </div>
            <div style={{ fontSize: 12, color: '#AAAAAA' }}>
              Fail any? Rework the idea or adjust packaging before investing production time.
            </div>
          </div>
        </div>
      </div>

      {/* Coming Soon */}
      <div style={{
        marginTop: 32,
        padding: 24,
        background: '#12121288',
        border: '1px dashed #303030',
        borderRadius: 12,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>🚀</div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', marginBottom: 8 }}>
          More Tools Coming Soon
        </h3>
        <p style={{ fontSize: 13, color: '#AAAAAA' }}>
          Retention Benchmarks • Advanced A/B Testing Guide • Cross-Niche Pattern Analyzer • BEN Score Calculator
        </p>
      </div>
    </div>
  )
}

export default StrategyLab
