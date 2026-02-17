import React, { useState } from 'react'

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
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Proven Formulas</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#FF0000' }}>7 Battle-Tested</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Combined Views</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#3ea6ff' }}>8M+ Analyzed</div>
        </div>
        <div style={{ width: 1, background: '#303030' }} />
        <div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Avg CTR Increase</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#10B981' }}>+40%</div>
        </div>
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
          More Tools Coming Soon
        </h3>
        <p style={{ fontSize: 13, color: '#AAAAAA' }}>
          Hook Pattern Library • Thumbnail Psychology Guide • CTR Optimization Checklist
        </p>
      </div>
    </div>
  )
}

export default StrategyLab
