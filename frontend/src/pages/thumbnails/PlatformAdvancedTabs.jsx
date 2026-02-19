import React from 'react'
import RelatedTools from './RelatedTools'
import { sectionTitle, quoteBox, sourceTag, statBox, statNum, statLabel, tipCard, tipTitle, tipText, checkItem, sizeDemo } from './platformGuideStyles'

const accent = '#B58AF6'

export function ShortsTab() {
  return (
    <>
      <div style={quoteBox}>
        "99.9% of Shorts views come from the feed, not thumbnails."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🤔 Do Shorts Thumbnails Matter?</h3>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div style={{ ...statBox, borderLeft: '3px solid #ef4444' }}>
          <p style={{ ...statNum, fontSize: 20 }}>99.9%</p>
          <p style={statLabel}>Views from feed (no thumbnail)</p>
        </div>
        <div style={{ ...statBox, borderLeft: '3px solid #eab308' }}>
          <p style={{ ...statNum, fontSize: 20 }}>0.1%</p>
          <p style={statLabel}>Views from thumbnail</p>
        </div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📍 Where Shorts Thumbnails Appear</h3>
      {[
        'Homepage — only if the Short gets massive views',
        'Channel page Shorts shelf',
        'Search results (occasionally)',
      ].map((t, i) => (
        <div key={i} style={checkItem}>
          <span style={{ color: accent }}>•</span>
          <span>{t}</span>
        </div>
      ))}

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🎯 Priority Assessment</h3>
      <div style={tipCard()}>
        <p style={tipTitle}>Low priority for most creators</p>
        <p style={tipText}>
          Unless your Shorts consistently hit millions of views, investing time in Shorts thumbnails 
          has minimal ROI. Your time is better spent on long-form thumbnails where CTR actually drives 
          discovery.
        </p>
      </div>

      <div style={tipCard('#22c55e')}>
        <p style={tipTitle}>When to care about Shorts thumbnails</p>
        <p style={tipText}>
          If you're getting 1M+ views on Shorts regularly, a good thumbnail helps with channel page 
          aesthetics and the occasional homepage placement. Pick the most visually striking frame — 
          clear face, peak emotion, or the "wow" moment of the Short.
        </p>
        <div style={sourceTag}>— vidIQ</div>
      </div>
    </>
  )
}

export function DarkModeTab() {
  return (
    <>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        The majority of YouTube users browse in dark mode. Your thumbnail needs to pop against 
        dark backgrounds — not blend into them.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🎨 Dark Mode Design Rules</h3>
      {[
        { title: 'Avoid dark edges', desc: 'Thumbnails with dark borders or edges merge into the dark background and lose their frame. Add a subtle bright border or ensure the thumbnail edges have contrast.' },
        { title: 'Bright subjects, dark backgrounds work', desc: 'A well-lit subject on a dark background pops in dark mode. The contrast draws the eye naturally.' },
        { title: 'Pure black is invisible', desc: 'If your thumbnail uses #000000 black, it will literally disappear into the dark mode background. Use dark grays (#1a1a1a+) or add visual elements at the edges.' },
        { title: 'White text over dark = maximum readability', desc: 'White or bright text on a dark overlay is the safest choice for dark mode viewers. Yellow and green also pop well.' },
        { title: 'Test in both modes', desc: 'Always preview your thumbnail on a dark background AND a white background. Great thumbnails work in both.' },
      ].map((t, i) => (
        <div key={i} style={tipCard()}>
          <p style={tipTitle}>{t.title}</p>
          <p style={tipText}>{t.desc}</p>
        </div>
      ))}

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🔬 Quick Dark Mode Test</h3>
      <div style={{ background: '#0f0f0f', padding: 24, borderRadius: 2, marginBottom: 16 }}>
        <p style={{ fontSize: 13, color: '#8A8A94', margin: '0 0 12px 0' }}>
          YouTube dark mode background (#0f0f0f)
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ ...sizeDemo(160, 90), background: '#1a1a2e', color: '#fff', fontSize: 11 }}>Dark ✗</div>
          <div style={{ ...sizeDemo(160, 90), background: '#2563eb', color: '#fff', fontSize: 11 }}>Bright ✓</div>
          <div style={{ ...sizeDemo(160, 90), background: '#000', color: '#333', fontSize: 11 }}>Invisible ✗</div>
        </div>
        <p style={{ fontSize: 11, color: '#5A5A64', marginTop: 8 }}>
          See how dark thumbnails merge into the background? Bright colors pop.
        </p>
      </div>
    </>
  )
}

export function SurfacesTab() {
  return (
    <>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        Your thumbnail appears in multiple places across YouTube, each with different sizes and contexts. 
        A great thumbnail works in all of them.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📍 Where Your Thumbnail Appears</h3>
      {[
        { surface: 'Home feed', size: '360×202 (desktop) / 160×90 (mobile)', priority: 'Critical', note: 'Primary discovery surface. Must win the "glance test" here.' },
        { surface: 'Suggested sidebar', size: '168×94', priority: 'Critical', note: 'Appears next to the video being watched. Competes for attention with current content.' },
        { surface: 'Search results', size: '360×202 (desktop) / 160×90 (mobile)', priority: 'High', note: 'Viewers have intent — thumbnail must match what they searched for.' },
        { surface: 'Channel page', size: 'Various', priority: 'Medium', note: 'Brand consistency matters here. Viewers are evaluating your whole library.' },
        { surface: 'Notifications', size: '~80×45', priority: 'Low', note: 'Tiny. Only recognizable if extremely simple. Subscribers already opted in.' },
        { surface: 'End screens', size: '~120×68', priority: 'Medium', note: 'Viewers are deciding whether to keep watching. Thumbnail is a promise of more value.' },
        { surface: 'Embeds (social/web)', size: 'Varies widely', priority: 'Medium', note: 'Appears on Twitter, Reddit, blogs. No YouTube UI context — must stand alone.' },
      ].map((s, i) => (
        <div key={i} style={{ ...tipCard(), display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 80 }}>
            <p style={{ ...tipTitle, fontSize: 14 }}>{s.surface}</p>
            <span style={{ fontSize: 11, color: '#5A5A64' }}>{s.size}</span>
          </div>
          <div style={{ flex: 1 }}>
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              color: s.priority === 'Critical' ? '#ef4444' : s.priority === 'High' ? '#eab308' : '#22c55e',
              textTransform: 'uppercase',
            }}>{s.priority}</span>
            <p style={{ ...tipText, marginTop: 4 }}>{s.note}</p>
          </div>
        </div>
      ))}

      <div style={{ ...quoteBox, marginTop: 16 }}>
        "Open YouTube homepage and note the FIRST thumbnail you see. What makes it grab you? 
        That's your competition."
        <div style={sourceTag}>— Paddy Galloway (Feed Test)</div>
      </div>

      <RelatedTools links={[
        { tab: 'feedtest', label: 'Feed Test Simulator', icon: '📱', reason: 'Test your thumbnail at real sizes' },
        { tab: 'textguide', label: 'Text Guide', icon: '✏️', reason: 'Readability across platforms' },
        { tab: 'elements', label: '3-Element Checker', icon: '🔢', reason: 'Verify clarity at mobile size' },
      ]} />
    </>
  )
}
