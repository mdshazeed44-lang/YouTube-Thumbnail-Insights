import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const severityColors = {
  critical: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', text: '#ef4444', label: 'CRITICAL' },
  major: { bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.25)', text: '#fb923c', label: 'MAJOR' },
  moderate: { bg: 'rgba(234,179,8,0.08)', border: 'rgba(234,179,8,0.25)', text: '#eab308', label: 'MODERATE' },
}

const mistakes = [
  {
    icon: '🏷️',
    name: 'The Logo Mistake',
    severity: 'major',
    source: 'vidIQ',
    bad: 'Putting your logo in the thumbnail. It takes up valuable space, nobody cares about your logo except you, and new viewers don\'t recognize it anyway.',
    fix: 'Use consistent visual branding instead — same font, same colors, same composition across videos. That\'s recognizable without wasting space on a logo.',
    quote: null,
    deeper: 'Think about channels you recognize instantly: Colin & Samir (yellow text box), Corridor Crew (big yellow text at top). You know them by style, not by logo.',
  },
  {
    icon: '🪞',
    name: 'The Branding Trap',
    severity: 'major',
    source: 'vidIQ / Paddy Galloway',
    bad: '"Lindsay\'s Travel Channel" logo plastered prominently over a Bali background. Attention is too fleeting to waste on self-promotion.',
    fix: 'Show the value, not the brand. Let consistent fonts, colors, and composition be your identity. Your face becomes your logo once established.',
    quote: null,
    deeper: 'Good branding = consistent font + color scheme + composition. Podcast channels: right third = guest, left third = quote. That IS branding — without a logo.',
  },
  {
    icon: '📝',
    name: 'Too Much Text',
    severity: 'critical',
    source: 'vidIQ',
    bad: 'Paragraph-length text on thumbnails. If reading your thumbnail takes 10 seconds, viewers are already gone. They scroll in milliseconds.',
    fix: 'Keep text to 1–6 words maximum (3–5 ideal). The title handles context. The thumbnail handles emotion and curiosity.',
    quote: null,
    deeper: 'Text on thumbnails should pass the "squint test" — if you can\'t read it with squinted eyes at arm\'s length, it won\'t work at thumbnail size on mobile.',
  },
  {
    icon: '🔁',
    name: 'Repeating the Title',
    severity: 'major',
    source: 'vidIQ / Paddy Galloway',
    bad: 'Thumbnail text that copies the title word-for-word. You\'re wasting your most valuable real estate by saying the same thing twice.',
    fix: 'Title + thumbnail should work as complementary packaging. Each adds information the other doesn\'t.',
    quote: null,
    deeper: 'Example: Title = "When the suspect is smarter than the detective." Thumbnail = arrow pointing to suspect + text "SECRET GENIUS." Together they create a fuller picture.',
  },
  {
    icon: '📱',
    name: 'Designing for Desktop',
    severity: 'critical',
    source: 'vidIQ / All Sources',
    bad: '70% of YouTube is watched on mobile. What looks great on your 27" monitor is unreadable on a phone at 120–160px wide.',
    fix: 'Always preview at mobile size first. Design for the smallest screen, then verify on larger ones. Bold, simple shapes win over intricate details.',
    quote: null,
    deeper: 'Test: shrink your thumbnail to the size of a postage stamp. If you can\'t tell what it\'s about, it\'s too complex. Text must be readable at 120–160px width.',
  },
  {
    icon: '🤥',
    name: 'Breaking the Promise',
    severity: 'critical',
    source: 'Chucky Appleby / Paddy Galloway',
    bad: 'Thumbnail promises something the video doesn\'t deliver. Viewers hover and see autoplay — if the first 30 seconds don\'t match the thumbnail, they feel tricked.',
    fix: 'The thumbnail is a promise. The intro is the payoff. Deliver on it immediately.',
    quote: '"Make your viewer feel like they made the right decision. Don\'t make them feel like an idiot." — Chucky/Paddy',
    deeper: 'Trust = Previous video quality × Consistency. One misleading thumbnail doesn\'t just lose that click — it damages trust for every future thumbnail.',
  },
  {
    icon: '🌀',
    name: 'Too Many Elements',
    severity: 'major',
    source: 'vidIQ / Chucky Appleby',
    bad: 'More than 3 things competing for attention. Cognitive overload = scroll past. The eye has nowhere to land.',
    fix: 'Maximum 3 elements in any thumbnail: typically a face, text, and one contextual object. If you cover one element and the thumbnail still makes sense, remove it.',
    quote: null,
    deeper: 'The "3-Element Rule" (Chucky/MrBeast): Face + Text + Context Object. That\'s it. Negative space (empty space) actually catches the eye in a cluttered feed.',
  },
  {
    icon: '⏱️',
    name: 'The Overthinking Paralysis',
    severity: 'moderate',
    source: 'Paddy Galloway',
    bad: 'Spending 6 hours perfecting a thumbnail, agonizing over every pixel. Perfection paralysis kills output.',
    fix: 'Set a 1–2 hour time limit. After that, commit and ship. You\'ll never get 100% of possible views — aim for 80–90%.',
    quote: null,
    deeper: 'The best approach: create 50+ thumbnail concepts quickly (MrBeast\'s process), narrow to the top 3–5, then refine those. Speed on concepts, precision on finalists.',
  },
  {
    icon: '🎯',
    name: 'Ignoring the Feed Context',
    severity: 'moderate',
    source: 'vidIQ',
    bad: 'Designing thumbnails in isolation without considering what they\'ll sit next to in the feed. A great thumbnail can be invisible if it blends with neighbors.',
    fix: 'The thumbnail with the most negative space catches the eye in a cluttered feed. Check what\'s currently trending in your niche and design to contrast it.',
    quote: null,
    deeper: 'A single peanut with tons of white space outperforms cluttered thumbnails with multiple elements — because it\'s different from everything around it.',
  },
  {
    icon: '📋',
    name: 'Copying What\'s Trending',
    severity: 'moderate',
    source: 'Todd Sherman (YouTube Sr Director)',
    bad: 'Blindly copying MrBeast\'s style or whatever format is trending. YouTube is too big for one formula — 10% of trending is "MrBeast-ified," 90% is not.',
    fix: 'Find what works for YOUR niche and YOUR audience. Study principles (contrast, clarity, curiosity), not specific styles.',
    quote: null,
    deeper: 'The 80% Rule (Paddy): 4 out of 5 videos = broad appeal to whole audience. 1 out of 5 = experiment. Prevents staleness while maintaining core viewership.',
  },
  {
    icon: '🚫',
    name: 'Never A/B Testing',
    severity: 'major',
    source: 'vidIQ / Paddy Galloway',
    bad: 'Publishing once and never looking back. You\'re leaving clicks on the table by never testing alternatives.',
    fix: 'A/B test thumbnails on important videos. Update underperforming ones. Consider that audience composition changes over a video\'s lifetime — week 1 audience ≠ month 1 audience.',
    quote: null,
    deeper: 'Key insight: watch time matters more than CTR. A high-CTR thumbnail that attracts the wrong audience will tank your video. Test for retention, not just clicks.',
  },
  {
    icon: '↘️',
    name: 'Bottom-Right Text Placement',
    severity: 'moderate',
    source: 'vidIQ',
    bad: 'Placing important text in the bottom-right corner where YouTube\'s video duration badge covers it.',
    fix: 'Keep critical elements away from the bottom-right. Top-left and center are safest for text.',
    quote: null,
    deeper: 'Also consider: YouTube now shows thumbnails on TV screens (30% of watch time). Don\'t optimize for TV, but don\'t make thumbnails that look bad on it either.',
  },
]

const MistakesTab = () => {
  const [expanded, setExpanded] = useState({})
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')

  const toggle = (i) => setExpanded(prev => ({ ...prev, [i]: !prev[i] }))

  const filtered = mistakes.filter(m => {
    if (severityFilter !== 'all' && m.severity !== severityFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return [m.name, m.bad, m.fix, m.deeper, m.source, m.quote || ''].some(s => s.toLowerCase().includes(q))
  })

  const grouped = {
    critical: filtered.filter(m => m.severity === 'critical'),
    major: filtered.filter(m => m.severity === 'major'),
    moderate: filtered.filter(m => m.severity === 'moderate'),
  }

  return (
    <div>
      {/* Intro */}
      <div style={{
        background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
        borderRadius: 2, padding: 20, marginBottom: 24,
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0', fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)' }}>
          ⚠️ THUMBNAIL MISTAKES THAT KILL YOUR CTR
        </h2>
        <p style={{ color: '#A0A0B0', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          Every mistake below is documented by experts who've generated billions of views.
          Sorted by severity — fix the critical ones first.
        </p>
      </div>

      {/* Search & Filter */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search mistakes... (e.g. logo, text, mobile, branding)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            flex: 1, minWidth: 200, background: 'var(--bg-card, #1B1B1F)',
            border: '1px solid var(--border-subtle, #2A2A30)', borderRadius: 2,
            padding: '10px 14px', color: '#EAEAF0', fontSize: 13,
            outline: 'none',
          }}
        />
        <div style={{ display: 'flex', gap: 6 }}>
          {['all', 'critical', 'major', 'moderate'].map(s => (
            <button
              key={s}
              onClick={() => setSeverityFilter(s)}
              style={{
                background: severityFilter === s
                  ? (s === 'all' ? 'rgba(181,138,246,0.15)' : severityColors[s]?.bg || 'transparent')
                  : 'transparent',
                border: `1px solid ${severityFilter === s
                  ? (s === 'all' ? 'rgba(181,138,246,0.4)' : severityColors[s]?.border || '#2A2A30')
                  : '#2A2A30'}`,
                color: severityFilter === s
                  ? (s === 'all' ? '#B58AF6' : severityColors[s]?.text || '#A0A0B0')
                  : '#707080',
                borderRadius: 2, padding: '8px 14px', fontSize: 12, fontWeight: 600,
                cursor: 'pointer', textTransform: 'uppercase', letterSpacing: 0.5,
              }}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && (
        <div style={{
          background: 'var(--bg-card, #1B1B1F)', border: '1px solid var(--border-subtle, #2A2A30)',
          borderRadius: 2, padding: 40, textAlign: 'center',
        }}>
          <div style={{ fontSize: 28, marginBottom: 10 }}>🔍</div>
          <p style={{ color: '#707080', fontSize: 13, margin: 0 }}>
            No mistakes match "{search}"{severityFilter !== 'all' ? ` in ${severityFilter}` : ''}. Try a different search or filter.
          </p>
        </div>
      )}

      {Object.entries(grouped).map(([severity, items]) => {
        const s = severityColors[severity]
        return (
          <div key={severity} style={{ marginBottom: 28 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
            }}>
              <span style={{
                background: s.bg, color: s.text, border: `1px solid ${s.border}`,
                fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
                letterSpacing: 1, textTransform: 'uppercase',
              }}>
                {s.label}
              </span>
              <span style={{ color: '#707080', fontSize: 12 }}>
                {items.length} mistake{items.length !== 1 ? 's' : ''}
              </span>
            </div>

            {items.map((m) => {
              const globalIdx = mistakes.indexOf(m)
              const isOpen = expanded[globalIdx]
              return (
                <div key={globalIdx} style={{
                  background: 'var(--bg-card, #1B1B1F)', border: '1px solid var(--border-subtle, #2A2A30)',
                  borderRadius: 2, padding: 20, marginBottom: 10,
                }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <span style={{ fontSize: 22 }}>{m.icon}</span>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: '#EAEAF0', margin: 0 }}>
                        {m.name}
                      </h3>
                      <span style={{
                        fontSize: 11, color: '#B58AF6', fontWeight: 600, marginTop: 2, display: 'inline-block',
                      }}>
                        {m.source}
                      </span>
                    </div>
                  </div>

                  {/* Bad / Fix columns */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: m.quote || isOpen ? 12 : 0 }}>
                    <div style={{
                      background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)',
                      borderRadius: 2, padding: 12,
                    }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#ef4444', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 1 }}>
                        ❌ The Mistake
                      </div>
                      <p style={{ color: '#C8C8D0', fontSize: 13, lineHeight: 1.55, margin: 0 }}>{m.bad}</p>
                    </div>
                    <div style={{
                      background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)',
                      borderRadius: 2, padding: 12,
                    }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#22c55e', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 1 }}>
                        ✅ The Fix
                      </div>
                      <p style={{ color: '#C8C8D0', fontSize: 13, lineHeight: 1.55, margin: 0 }}>{m.fix}</p>
                    </div>
                  </div>

                  {/* Quote if present */}
                  {m.quote && (
                    <div style={{
                      borderLeft: '3px solid #B58AF6', paddingLeft: 14, marginBottom: isOpen ? 12 : 0,
                    }}>
                      <p style={{ color: '#A0A0B0', fontSize: 12, fontStyle: 'italic', lineHeight: 1.5, margin: 0 }}>
                        {m.quote}
                      </p>
                    </div>
                  )}

                  {/* Expand toggle */}
                  <button
                    onClick={() => toggle(globalIdx)}
                    style={{
                      background: 'none', border: 'none', color: '#B58AF6', fontSize: 12,
                      cursor: 'pointer', padding: '4px 0', fontWeight: 600,
                    }}
                  >
                    {isOpen ? '▾ Less' : '▸ Go deeper'}
                  </button>

                  {isOpen && (
                    <div style={{
                      background: 'rgba(181,138,246,0.04)', border: '1px solid rgba(181,138,246,0.12)',
                      borderRadius: 2, padding: 12, marginTop: 8,
                    }}>
                      <p style={{ color: '#B0B0C0', fontSize: 12.5, lineHeight: 1.6, margin: 0 }}>
                        {m.deeper}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}

      <RelatedTools links={[
        { tab: 'checklist', label: 'Pre-Publish Checklist', icon: '✅', reason: 'Avoid mistakes before uploading' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Score your thumbnail against expert criteria' },
        { tab: 'psychology', label: 'Psychology Deep Dive', icon: '🧠', reason: 'Understand why these mistakes hurt CTR' },
      ]} />
    </div>
  )
}

export default MistakesTab
