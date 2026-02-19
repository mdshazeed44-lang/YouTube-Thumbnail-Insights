import React, { useState, useEffect } from 'react'
import RelatedTools from './RelatedTools'
import { useIsMobile } from './useMediaQuery'

const STORAGE_KEY = 'thumbnail-checklist-state'
const WORKFLOW_KEY = 'thumbnail-workflow-state'

/* ─── Expert-Grounded Checklist Sections ─── */
const sections = [
  {
    title: '👁️ The Glance Test',
    source: 'Paddy Galloway',
    items: [
      { id: 'g1', text: 'Can you understand the thumbnail in under 1 second?', tip: 'Flash it on screen for a split second. If you can\'t process it instantly, it\'s too cluttered.' },
      { id: 'g2', text: 'Are there 3 or fewer visual elements?', tip: 'Text, faces, objects each count as 1. More than 3 = cognitive overload = scroll past.' },
      { id: 'g3', text: 'Is there enough negative space?', tip: 'Busy thumbnails blend together. The one with most negative space catches the eye in a cluttered feed.' },
    ],
  },
  {
    title: '📱 Mobile & Size Test',
    source: 'MrBeast/Chucky, vidIQ',
    items: [
      { id: 'm1', text: 'Have you previewed it at actual YouTube thumbnail size?', tip: '"When you design in Photoshop, it\'s the whole screen. But on YouTube, it\'s much smaller." — Chucky' },
      { id: 'm2', text: 'Is all text readable on a phone screen?', tip: '70% of YouTube is watched on mobile. What looks great on your 27" monitor might be unreadable on a phone.' },
      { id: 'm3', text: 'Do bold, simple shapes dominate over intricate details?', tip: 'Remove details that won\'t be visible at thumbnail size. Simplicity matters even more on mobile.' },
    ],
  },
  {
    title: '🎯 The 3 C\'s',
    source: 'vidIQ 2025 Masterclass',
    items: [
      { id: 'c1', text: 'Does it CATCH the eye in a feed?', tip: 'High contrast, bold colors, or unexpected imagery that breaks the pattern of surrounding thumbnails.' },
      { id: 'c2', text: 'Does it CONVEY the video topic instantly?', tip: 'A stranger should understand what the video is about without reading the title.' },
      { id: 'c3', text: 'Does it CREATE curiosity to click?', tip: 'There should be a question or gap that can only be answered by watching the video.' },
    ],
  },
  {
    title: '🤝 Title + Thumbnail Synergy',
    source: 'MrBeast/Chucky, Paddy Galloway',
    items: [
      { id: 's1', text: 'Does the thumbnail COMPLEMENT (not repeat) the title?', tip: 'Title + thumbnail = complementary packaging. Together they should tell a fuller story than either alone.' },
      { id: 's2', text: 'Does the thumbnail match the first 30 seconds?', tip: '"Make your viewer feel like they made the right decision. Don\'t make them feel like an idiot." — Chucky' },
      { id: 's3', text: 'Would this interest someone who knows nothing about your niche?', tip: 'CCN Fit: Does it appeal to Core fans, Casual viewers, AND New audience? — Paddy Galloway' },
    ],
  },
  {
    title: '🚫 Red Flag Check',
    source: 'Multiple experts',
    items: [
      { id: 'r1', text: 'No logo taking up valuable space?', tip: 'Nobody cares about your logo except you. Use consistent style instead of literal logos. — vidIQ' },
      { id: 'r2', text: 'Text is under 6 words? (3-5 ideal)', tip: 'If reading your thumbnail takes 10 seconds, viewers are gone. Milliseconds is all you get.' },
      { id: 'r3', text: 'Not overselling or misleading?', tip: 'Trust is one of the 3 Pillars of Interest. Misleading thumbnails destroy long-term channel growth. — Chucky' },
      { id: 'r4', text: 'Would YOU click this if you didn\'t make it?', tip: 'Be honest. Remove creator bias. Show it to someone outside your niche.' },
    ],
  },
]

const allItems = sections.flatMap(s => s.items)

/* ─── MrBeast's Workflow Steps ─── */
const workflowSteps = [
  { id: 'w1', label: 'Ideation', desc: '50+ thumbnail concepts brainstormed during video planning', icon: '💡' },
  { id: 'w2', label: 'Concept Art', desc: 'Illustrator sketches to visualize the best ideas', icon: '✏️' },
  { id: 'w3', label: 'Rough Mockups', desc: 'Photoshop with rough assets to test viability', icon: '🖼️' },
  { id: 'w4', label: 'Team Review', desc: 'Get feedback — kill ideas that don\'t survive scrutiny', icon: '👥' },
  { id: 'w5', label: 'Custom Shoot', desc: '"We don\'t go to Google for images. We shoot our own source." — Chucky', icon: '📸' },
  { id: 'w6', label: 'Final Polish', desc: 'Multiple variations created from the best concept', icon: '✨' },
  { id: 'w7', label: 'A/B Test', desc: 'Run 3 thumbnails through YouTube\'s test feature', icon: '🧪' },
  { id: 'w8', label: 'Monitor & Swap', desc: 'Watch time > CTR. Swap to winner based on retention, not just clicks.', icon: '📊' },
]

/* ─── Component ─── */
const ChecklistTab = () => {
  const isMobile = useIsMobile()
  const [checked, setChecked] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {} } catch { return {} }
  })
  const [workflowDone, setWorkflowDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(WORKFLOW_KEY)) || {} } catch { return {} }
  })
  const [expandedSections, setExpandedSections] = useState({})
  const [showTip, setShowTip] = useState(null)

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(checked)) }, [checked])
  useEffect(() => { localStorage.setItem(WORKFLOW_KEY, JSON.stringify(workflowDone)) }, [workflowDone])

  const toggle = (id) => setChecked(p => ({ ...p, [id]: !p[id] }))
  const toggleWorkflow = (id) => setWorkflowDone(p => ({ ...p, [id]: !p[id] }))
  const toggleSection = (title) => setExpandedSections(p => ({ ...p, [title]: !p[title] }))
  const resetAll = () => { setChecked({}); setWorkflowDone({}); setShowTip(null) }

  const completed = allItems.filter(i => checked[i.id]).length
  const total = allItems.length
  const pct = Math.round((completed / total) * 100)
  const scoreColor = pct === 100 ? '#22c55e' : pct >= 70 ? '#eab308' : '#ef4444'

  const box = {
    background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2, padding: 24, marginBottom: 16,
  }

  return (
    <div>
      {/* Score Header */}
      <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 16 : 0 }}>
        <div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#EAEAF0', margin: '0 0 6px 0' }}>
            Pre-Publish Thumbnail Checklist
          </h3>
          <p style={{ color: '#5A5A64', fontSize: 13, margin: 0 }}>
            Expert-grounded checks from MrBeast's team, Paddy Galloway & vidIQ. Saves automatically.
          </p>
        </div>
        <div style={{ textAlign: 'center', flexShrink: 0 }}>
          <div style={{
            width: 68, height: 68, borderRadius: '50%', border: `3px solid ${scoreColor}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, fontWeight: 700, color: scoreColor,
          }}>
            {pct}%
          </div>
          <p style={{ color: '#5A5A64', fontSize: 11, margin: '6px 0 0 0' }}>{completed}/{total} checks</p>
        </div>
      </div>

      {/* Checklist Sections */}
      {sections.map(section => {
        const sectionDone = section.items.filter(i => checked[i.id]).length
        const isOpen = expandedSections[section.title] !== false // default open
        return (
          <div key={section.title} style={{ ...box, padding: 0, marginBottom: 12 }}>
            <div
              onClick={() => toggleSection(section.title)}
              style={{
                padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', userSelect: 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0' }}>{section.title}</span>
                <span style={{ fontSize: 11, color: '#5A5A64', fontStyle: 'italic' }}>— {section.source}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  fontSize: 12, fontWeight: 600,
                  color: sectionDone === section.items.length ? '#22c55e' : '#5A5A64',
                }}>
                  {sectionDone}/{section.items.length}
                </span>
                <span style={{ color: '#5A5A64', fontSize: 12 }}>{isOpen ? '▾' : '▸'}</span>
              </div>
            </div>
            {isOpen && (
              <div style={{ padding: '0 20px 16px 20px' }}>
                {section.items.map(item => (
                  <div key={item.id} style={{ marginBottom: 6 }}>
                    <div
                      onClick={() => toggle(item.id)}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer',
                        padding: '10px 12px', borderRadius: 2, transition: 'background 150ms',
                        background: checked[item.id] ? 'rgba(34,197,94,0.06)' : 'transparent',
                      }}
                    >
                      <div style={{
                        width: 20, height: 20, borderRadius: 2, flexShrink: 0, marginTop: 1,
                        border: checked[item.id] ? '2px solid #22c55e' : '2px solid #3A3A40',
                        background: checked[item.id] ? '#22c55e' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#000', fontSize: 12, fontWeight: 700,
                      }}>
                        {checked[item.id] && '✓'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{
                          color: '#EAEAF0', fontSize: 14, margin: 0, fontWeight: 500,
                          textDecoration: checked[item.id] ? 'line-through' : 'none',
                          opacity: checked[item.id] ? 0.6 : 1,
                        }}>
                          {item.text}
                        </p>
                      </div>
                      <span
                        onClick={(e) => { e.stopPropagation(); setShowTip(showTip === item.id ? null : item.id) }}
                        style={{ color: '#5A5A64', fontSize: 14, cursor: 'pointer', flexShrink: 0, padding: '0 4px' }}
                        title="Why this matters"
                      >
                        ℹ️
                      </span>
                    </div>
                    {showTip === item.id && (
                      <div style={{
                        margin: '4px 0 8px 44px', padding: '10px 14px',
                        background: 'rgba(181,138,246,0.08)', border: '1px solid rgba(181,138,246,0.2)',
                        borderRadius: 2, fontSize: 12, color: '#A0A0B0', lineHeight: 1.6,
                      }}>
                        {item.tip}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {/* MrBeast's Workflow */}
      <div style={{ ...box, marginTop: 28, padding: 0 }}>
        <div style={{ padding: '20px 20px 8px 20px' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0', margin: '0 0 4px 0' }}>
            🎬 MrBeast's Thumbnail Workflow
          </h3>
          <p style={{ color: '#5A5A64', fontSize: 12, margin: '0 0 4px 0', fontStyle: 'italic' }}>
            Source: Chucky Appleby (MrBeast's thumbnail designer)
          </p>
          <p style={{ color: '#A0A0B0', fontSize: 13, margin: '0 0 12px 0' }}>
            Track your progress through the professional thumbnail creation process.
            Top creators spend 20-30% of their time on packaging (title + thumbnail) — not 5%.
          </p>
        </div>
        <div style={{ padding: '0 20px 20px 20px' }}>
          {workflowSteps.map((step, i) => {
            const done = workflowDone[step.id]
            return (
              <div
                key={step.id}
                onClick={() => toggleWorkflow(step.id)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0',
                  borderBottom: i < workflowSteps.length - 1 ? '1px solid #2A2A30' : 'none',
                  cursor: 'pointer', opacity: done ? 0.5 : 1, transition: 'opacity 150ms',
                }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: done ? '#22c55e' : '#2A2A30',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, color: done ? '#000' : '#EAEAF0',
                  fontWeight: 700, transition: 'background 150ms',
                }}>
                  {done ? '✓' : step.icon}
                </div>
                <div>
                  <p style={{
                    color: '#EAEAF0', fontSize: 14, fontWeight: 600, margin: '0 0 2px 0',
                    textDecoration: done ? 'line-through' : 'none',
                  }}>
                    {i + 1}. {step.label}
                  </p>
                  <p style={{ color: '#5A5A64', fontSize: 12, margin: 0 }}>{step.desc}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* A/B Testing Insight */}
      <div style={{
        ...box, marginTop: 16,
        background: 'rgba(181,138,246,0.06)', borderColor: 'rgba(181,138,246,0.2)',
      }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: '#B58AF6', margin: '0 0 8px 0' }}>
          🧪 A/B Testing: Watch Time {'>'} CTR
        </h4>
        <p style={{ color: '#A0A0B0', fontSize: 13, margin: '0 0 8px 0', lineHeight: 1.6 }}>
          YouTube's A/B test shows <strong style={{ color: '#EAEAF0' }}>watch time results, not just CTR</strong> — because
          a thumbnail that gets clicks but loses viewers isn't successful. A thumbnail with fewer clicks but longer retention = better.
        </p>
        <ul style={{ color: '#A0A0B0', fontSize: 12, margin: '0', padding: '0 0 0 16px', lineHeight: 1.8 }}>
          <li>Test 3 variations simultaneously</li>
          <li>Let tests run on 50,000+ impressions minimum</li>
          <li>Changing thumbnails doesn't trigger an algorithm boost — all lift comes from audience reaction</li>
        </ul>
        <p style={{ color: '#5A5A64', fontSize: 11, margin: '8px 0 0 0', fontStyle: 'italic' }}>
          — MrBeast/Chucky & Todd Sherman (YouTube Sr Director of Growth)
        </p>
      </div>

      {/* Time Investment Quote */}
      <div style={{
        ...box, marginTop: 12, textAlign: 'center',
        background: 'rgba(234,179,8,0.06)', borderColor: 'rgba(234,179,8,0.2)',
      }}>
        <p style={{ color: '#eab308', fontSize: 14, fontWeight: 600, margin: '0 0 6px 0', fontStyle: 'italic' }}>
          "YouTube is not linear. Small improvements in packaging create massive differences in outcomes."
        </p>
        <p style={{ color: '#5A5A64', fontSize: 11, margin: 0 }}>
          — Paddy Galloway (10B+ views/year for clients including MrBeast & Red Bull)
        </p>
      </div>

      {/* Reset */}
      <div style={{ marginTop: 20, textAlign: 'right' }}>
        <button
          onClick={resetAll}
          style={{
            background: 'transparent', border: '1px solid #2A2A30', borderRadius: 2,
            color: '#5A5A64', fontSize: 12, padding: '8px 16px', cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
          }}
        >
          Reset Everything
        </button>
      </div>
      <RelatedTools links={[
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Score your thumbnail against expert criteria' },
        { tab: 'process', label: 'Process Guide', icon: '🏭', reason: 'MrBeast\'s 50-concept funnel in detail' },
        { tab: 'elements', label: '3-Element Checker', icon: '🎯', reason: 'Verify your 3 elements are clear at mobile size' },
        { tab: 'feedtest', label: 'Feed Test', icon: '📺', reason: 'See your thumbnail at actual YouTube feed size' },
      ]} />
    </div>
  )
}

export default ChecklistTab
