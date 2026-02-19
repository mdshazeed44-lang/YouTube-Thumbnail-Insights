import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const accent = '#B58AF6'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const sectionTitle = {
  fontSize: 20,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const quoteBox = {
  background: 'rgba(181,138,246,0.06)',
  borderLeft: `3px solid ${accent}`,
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.6,
  fontStyle: 'italic',
}

const sourceTag = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
}

const tabRow = {
  display: 'flex',
  gap: 0,
  marginBottom: 24,
  borderBottom: '1px solid #2A2A30',
}

const tabStyle = (active) => ({
  padding: '10px 20px',
  cursor: 'pointer',
  color: active ? accent : '#8A8A94',
  borderBottom: active ? `2px solid ${accent}` : '2px solid transparent',
  fontWeight: active ? 700 : 500,
  fontSize: 14,
  background: 'none',
  border: 'none',
  borderBottomWidth: 2,
  borderBottomStyle: 'solid',
  borderBottomColor: active ? accent : 'transparent',
  transition: 'all 0.2s',
})

const statBox = {
  background: 'rgba(181,138,246,0.08)',
  borderRadius: 2,
  padding: '16px',
  textAlign: 'center',
  flex: 1,
  minWidth: 140,
}

const statNum = {
  fontSize: 28,
  fontWeight: 700,
  color: accent,
  margin: 0,
}

const statLabel = {
  fontSize: 12,
  color: '#8A8A94',
  margin: '4px 0 0 0',
}

const tipCard = (color = accent) => ({
  background: '#141416',
  border: `1px solid ${color}33`,
  borderRadius: 2,
  padding: '16px',
  marginBottom: 12,
})

const tipTitle = {
  fontSize: 15,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 8px 0',
}

const tipText = {
  fontSize: 13,
  color: '#B0B0BA',
  margin: 0,
  lineHeight: 1.6,
}

const checkItem = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 8,
  marginBottom: 8,
  fontSize: 13,
  color: '#B0B0BA',
  lineHeight: 1.5,
}

const sizeDemo = (w, h) => ({
  width: w,
  height: h,
  background: '#2A2A30',
  borderRadius: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#5A5A64',
  fontSize: 10,
  flexShrink: 0,
})

const TABS = ['📱 Mobile', '🖥️ Desktop', '📺 TV', '🎬 Shorts', '🌙 Dark Mode', '🔍 Surfaces']

function MobileTab() {
  return (
    <>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <div style={statBox}><p style={statNum}>70%</p><p style={statLabel}>Views from mobile</p></div>
        <div style={statBox}><p style={statNum}>120px</p><p style={statLabel}>Thumbnail width in feed</p></div>
        <div style={statBox}><p style={statNum}>≤3</p><p style={statLabel}>Words max readable</p></div>
      </div>

      <div style={quoteBox}>
        "What looks great on your 27" monitor might be unreadable on a phone."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📐 Size Reality Check</h3>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 16 }}>
        Your thumbnail displays at roughly 120-160px wide on mobile feeds. Here's what that looks like:
      </p>
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(160, 90)}>160×90</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Mobile feed</span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(246, 138)}>246×138</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Mobile suggested</span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(360, 202)}>360×202</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Desktop feed</span>
        </div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>✅ Mobile Design Rules</h3>
      {[
        'Text must be readable at 120px width — if you squint, it fails',
        'Maximum 3 words of text — every extra word reduces readability exponentially',
        'Remove any detail that becomes invisible at small size',
        'High contrast is non-negotiable — subtle gradients disappear',
        'Test EVERY thumbnail on your phone before publishing',
        'Faces should take up at least 40% of the frame to read expressions',
        'Simple backgrounds only — complex scenes become noise at mobile size',
      ].map((t, i) => (
        <div key={i} style={checkItem}>
          <span style={{ color: '#22c55e' }}>✓</span>
          <span>{t}</span>
        </div>
      ))}

      <div style={{ ...tipCard(), marginTop: 20 }}>
        <p style={tipTitle}>🧪 The Phone Test</p>
        <p style={tipText}>
          Before publishing, send the thumbnail to your phone and view it in your camera roll at normal size. 
          If you can't instantly identify the subject, emotion, and text — simplify. This single test prevents 
          most thumbnail failures.
        </p>
        <div style={sourceTag}>— MrBeast/Chucky Appleby process</div>
      </div>
    </>
  )
}

function DesktopTab() {
  return (
    <>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        Desktop only accounts for ~30% of views, but it's where most creators design and preview their 
        thumbnails — creating a dangerous bias toward complex designs that look great at full size but 
        fail on mobile.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>⚠️ The Desktop Trap</h3>
      <div style={quoteBox}>
        "Designing for desktop instead of mobile is one of the most common thumbnail mistakes. 
        70% of YouTube is watched on mobile."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <div style={{ ...tipCard('#ef4444') }}>
        <p style={tipTitle}>❌ What Goes Wrong</p>
        <p style={tipText}>
          Creators design on a 1920×1080 canvas and think their thumbnail looks perfect. Small text, 
          subtle details, thin borders, gradient overlays — all gorgeous at full res. Then it shrinks 
          to 160px wide in the mobile feed and becomes an unreadable blob.
        </p>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>✅ Desktop-Specific Advantages</h3>
      {[
        { title: 'Hover preview', desc: 'On desktop, hovering triggers a video preview. Your first 5-6 seconds should visually match the thumbnail to convert undecided viewers.' },
        { title: 'Larger display', desc: 'Thumbnails render at 360×202px in the feed — twice the mobile size. Details are more visible, but don\'t rely on them.' },
        { title: 'Sidebar suggested', desc: 'Suggested videos sidebar shows thumbnails at ~168×94px — almost mobile-sized. Don\'t assume desktop = big thumbnails everywhere.' },
      ].map((t, i) => (
        <div key={i} style={tipCard()}>
          <p style={tipTitle}>{t.title}</p>
          <p style={tipText}>{t.desc}</p>
        </div>
      ))}

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🎯 Autoplay Optimization</h3>
      <div style={quoteBox}>
        "YouTube now autoplays videos when you hover. First 5-6 seconds should visually match 
        the thumbnail. No audio needed — most people don't enable sound."
        <div style={sourceTag}>— MrBeast/Chucky Appleby</div>
      </div>
      <p style={{ fontSize: 13, color: '#B0B0BA', lineHeight: 1.6 }}>
        This is a desktop-only feature that can convert undecided viewers. Make sure your opening shot 
        confirms the promise of the thumbnail visually. Think of it as a "thumbnail in motion."
      </p>
    </>
  )
}

function TVTab() {
  return (
    <>
      <div style={quoteBox}>
        "Don't optimize FOR TV, but don't make thumbnails that look bad on TV either."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        YouTube on smart TVs and streaming devices is the fastest-growing surface. Thumbnails display 
        much larger here — but the viewing distance is greater, which roughly balances out.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📺 TV Considerations</h3>
      {[
        { title: 'Larger display, farther distance', desc: 'Thumbnails are big on TV but viewed from 6-10 feet away. The net readability is similar to desktop. Design for mobile and you\'re fine.' },
        { title: 'Longer content performs better', desc: 'TV viewers tend to watch longer videos. If your content targets TV viewers, lean into that with your packaging.' },
        { title: 'Navigation is slow', desc: 'TV remotes make browsing harder. Your thumbnail needs to win on first impression — viewers won\'t scroll back.' },
        { title: 'Color accuracy varies', desc: 'TV color profiles differ widely. Stick to high-contrast, saturated colors that survive calibration differences.' },
      ].map((t, i) => (
        <div key={i} style={tipCard()}>
          <p style={tipTitle}>{t.title}</p>
          <p style={tipText}>{t.desc}</p>
        </div>
      ))}

      <div style={{ ...tipCard('#22c55e'), marginTop: 8 }}>
        <p style={tipTitle}>💡 The TV Rule</p>
        <p style={tipText}>
          If your thumbnail works at mobile size, it works everywhere — including TV. The complexity 
          sweet spot that reads on a phone will also read from across a living room. Mobile-first 
          design is universal design.
        </p>
      </div>
    </>
  )
}

function ShortsTab() {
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

function DarkModeTab() {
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

function SurfacesTab() {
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

      <RelatedTools links={[
        { tab: 'feedtest', label: 'Feed Test Simulator', icon: '📱', reason: 'Test your thumbnail at real sizes' },
        { tab: 'textguide', label: 'Text Guide', icon: '✏️', reason: 'Readability across platforms' },
        { tab: 'elements', label: '3-Element Checker', icon: '🔢', reason: 'Verify clarity at mobile size' },
      ]} />
      </div>
    </>
  )
}

export default function PlatformGuide() {
  const [tab, setTab] = useState(0)

  const content = [MobileTab, DesktopTab, TVTab, ShortsTab, DarkModeTab, SurfacesTab]
  const Tab = content[tab]

  return (
    <div>
      <div style={card}>
        <h2 style={sectionTitle}>
          📱 Platform-Specific Thumbnail Guide
        </h2>
        <p style={{ fontSize: 14, color: '#8A8A94', margin: '0 0 20px 0', lineHeight: 1.5 }}>
          Your thumbnail appears across mobile, desktop, TV, and multiple YouTube surfaces — each with 
          different sizes, contexts, and viewer behaviors. Design for all of them.
        </p>

        <div style={tabRow}>
          {TABS.map((t, i) => (
            <button key={i} style={tabStyle(tab === i)} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>

        <Tab />
      </div>
    </div>
  )
}
