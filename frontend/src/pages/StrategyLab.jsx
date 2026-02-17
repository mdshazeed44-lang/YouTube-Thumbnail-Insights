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
          More Strategies Coming Soon
        </h3>
        <p style={{ fontSize: 13, color: '#AAAAAA' }}>
          Thumbnail Psychology Guide • CTR Optimization Checklist • The Title Flip Framework • Retention Benchmarks
        </p>
      </div>
    </div>
  )
}

export default StrategyLab
