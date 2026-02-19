import RelatedTools from './RelatedTools'
import React, { useState, useRef } from 'react'
import Tooltip, { HelpBanner } from './Tooltip'
import { useIsMobile } from './useMediaQuery'

const FEED_LAYOUTS = [
  { id: 'home', label: 'Home Feed', cols: 4, thumbW: 336, thumbH: 189, tip: 'Desktop home feed shows 4 thumbnails per row. Your thumbnail competes with 3 others at ~336px wide. This is where contrast and color pop matter most. — vidIQ 2025' },
  { id: 'mobile', label: 'Mobile', cols: 1, thumbW: 360, thumbH: 202, tip: '70% of views come from mobile. Full-width display but smaller text. If you can\'t read your thumbnail text on mobile, remove it. — Paddy Galloway' },
  { id: 'sidebar', label: 'Sidebar', cols: 1, thumbW: 168, thumbH: 94, tip: 'Sidebar suggested videos render at just 168px wide — half the size of home feed. Only the simplest thumbnails survive here. The 3-element rule is critical. — Chucky Appleby' },
]

const PLACEHOLDER_TITLES = [
  'I Tried the World\'s Most Dangerous Sport',
  'This Changes Everything About AI in 2026',
  'Why Nobody Talks About This Anymore',
  'I Spent 100 Days Building Something Insane',
  'The Truth About Making Money Online',
  'We Need to Talk About What Just Happened',
  'I Found a Secret That YouTubers Hide',
  'This $10 Tool Beat a $1000 One',
  'Why I Quit My Job (the real reason)',
  'Scientists Just Made an Impossible Discovery',
  'I Tested Every Viral Product So You Don\'t Have To',
  'The Biggest Mistake Beginners Always Make',
]

const PLACEHOLDER_CHANNELS = [
  'TechWiz', 'Sarah Creates', 'MindBlown', 'Daily Dose', 'The Explorer',
  'React World', 'SimpleFinance', 'Code Master', 'Health Hub', 'GameOn',
  'SciShow', 'Build It Better',
]

const PLACEHOLDER_COLORS = [
  '#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#d35400',
  '#16a085', '#2c3e50', '#f39c12', '#1abc9c', '#e74c3c',
  '#3498db', '#9b59b6',
]

const styles = {
  container: { padding: '24px', maxWidth: 1000 },
  title: {
    fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 8,
    fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)', letterSpacing: '0.5px',
  },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5, marginBottom: 24 },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
    borderRadius: 8, padding: 20, marginBottom: 20,
  },
  sectionTitle: { fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 12 },
  uploadArea: {
    border: '2px dashed rgba(181,138,246,0.3)', borderRadius: 8, padding: 40,
    textAlign: 'center', cursor: 'pointer', transition: 'border-color 150ms',
    background: 'rgba(181,138,246,0.05)',
  },
  uploadText: { fontSize: 14, color: 'rgba(255,255,255,0.5)', marginTop: 8 },
  layoutPills: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  pill: (active) => ({
    padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600,
    border: 'none', cursor: 'pointer', fontFamily: 'var(--font-primary)',
    background: active ? '#B58AF6' : 'rgba(255,255,255,0.06)',
    color: active ? '#000' : '#999', transition: 'all 150ms',
  }),
  feedGrid: (cols, isMob) => ({
    display: 'grid', gridTemplateColumns: `repeat(${isMob && cols > 2 ? 2 : cols}, 1fr)`,
    gap: cols === 1 ? 16 : 12,
    maxWidth: cols === 1 ? 380 : '100%',
  }),
  videoCard: { cursor: 'default' },
  thumb: (w, h, isUser) => ({
    width: '100%', aspectRatio: `${w}/${h}`, borderRadius: 8,
    objectFit: 'cover', display: 'block',
    border: isUser ? '2px solid #B58AF6' : 'none',
    boxShadow: isUser ? '0 0 12px rgba(181,138,246,0.3)' : 'none',
  }),
  placeholderThumb: (color) => ({
    width: '100%', aspectRatio: '16/9', borderRadius: 8,
    background: `linear-gradient(135deg, ${color}, ${color}dd)`,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 28, color: 'rgba(255,255,255,0.15)', fontWeight: 700,
  }),
  videoTitle: {
    fontSize: 13, fontWeight: 600, color: '#fff', marginTop: 8,
    lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical', overflow: 'hidden',
  },
  channelRow: {
    fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 4,
    display: 'flex', alignItems: 'center', gap: 6,
  },
  channelDot: (color) => ({
    width: 24, height: 24, borderRadius: '50%', background: color,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 10, color: '#fff', fontWeight: 700, flexShrink: 0,
  }),
  tip: {
    background: 'rgba(181,138,246,0.08)', border: '1px solid rgba(181,138,246,0.2)',
    borderRadius: 8, padding: 16, marginTop: 20,
  },
  tipTitle: { fontSize: 13, fontWeight: 600, color: '#B58AF6', marginBottom: 6 },
  tipText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 },
  positionLabel: {
    fontSize: 11, color: '#B58AF6', fontWeight: 600, marginTop: 4,
    display: 'inline-block',
  },
  clearBtn: {
    background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)',
    color: '#999', padding: '6px 14px', borderRadius: 6, fontSize: 12,
    cursor: 'pointer', fontFamily: 'var(--font-primary)',
  },
}

const FeedTestSimulator = () => {
  const isMobile = useIsMobile()
  const [userThumb, setUserThumb] = useState(null)
  const [layout, setLayout] = useState(isMobile ? 'mobile' : 'home')
  const [userPosition, setUserPosition] = useState(null)
  const fileRef = useRef(null)

  const currentLayout = FEED_LAYOUTS.find(l => l.id === layout)
  const totalSlots = layout === 'home' ? 12 : layout === 'mobile' ? 6 : 8

  // Randomize position on upload
  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setUserThumb(ev.target.result)
      setUserPosition(Math.floor(Math.random() * totalSlots))
    }
    reader.readAsDataURL(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setUserThumb(ev.target.result)
      setUserPosition(Math.floor(Math.random() * totalSlots))
    }
    reader.readAsDataURL(file)
  }

  const shufflePosition = () => {
    setUserPosition(Math.floor(Math.random() * totalSlots))
  }

  const renderSlot = (index) => {
    const isUser = userThumb && index === userPosition
    const placeholderIdx = index > (userPosition ?? -1) ? index - 1 : index

    if (isUser) {
      return (
        <div key={index} style={styles.videoCard}>
          <img src={userThumb} style={styles.thumb(currentLayout.thumbW, currentLayout.thumbH, true)} alt="Your thumbnail" />
          <div style={styles.videoTitle}>Your Thumbnail</div>
          <div style={styles.positionLabel}>⬆ Your thumbnail</div>
        </div>
      )
    }

    const pi = placeholderIdx % PLACEHOLDER_TITLES.length
    const color = PLACEHOLDER_COLORS[pi % PLACEHOLDER_COLORS.length]
    const views = `${Math.floor(Math.random() * 900 + 100)}K views`

    return (
      <div key={index} style={styles.videoCard}>
        <div style={styles.placeholderThumb(color)}>▶</div>
        <div style={styles.videoTitle}>{PLACEHOLDER_TITLES[pi]}</div>
        <div style={styles.channelRow}>
          <span style={styles.channelDot(color)}>{PLACEHOLDER_CHANNELS[pi]?.[0]}</span>
          <span>{PLACEHOLDER_CHANNELS[pi]} · {views}</span>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.title}>FEED TEST SIMULATOR</div>
      <div style={styles.subtitle}>
        See your thumbnail as viewers see it — at actual YouTube size, surrounded by competitors.
        Based on vidIQ's Feed Test: "Open YouTube and note the FIRST thumbnail you see. Ask yourself why."
      </div>

      <HelpBanner
        storageKey="feedtest-intro"
        text="vidIQ's feed test: open YouTube, note the FIRST thumbnail your eye goes to, then ask WHY. This simulator lets you do that with your own thumbnail. If it doesn't catch your eye within 1 second, iterate."
        icon="📺"
      />

      {/* Upload */}
      <div style={styles.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={styles.sectionTitle}>Upload Your Thumbnail<Tooltip text="Use your actual exported thumbnail at 1280×720. Compressed or cropped versions won't give you an accurate feed test — you need to see exactly what viewers will see. — vidIQ 2025" source="vidIQ 2025" /></div>
          {userThumb && (
            <button style={styles.clearBtn} onClick={() => { setUserThumb(null); setUserPosition(null) }}>
              Clear
            </button>
          )}
        </div>
        {!userThumb ? (
          <div
            style={styles.uploadArea}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            <div style={{ fontSize: 32 }}>📸</div>
            <div style={styles.uploadText}>Drop a thumbnail here or click to upload</div>
            <div style={{ ...styles.uploadText, fontSize: 12, marginTop: 4 }}>
              Recommended: 1280×720 (16:9)
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <img src={userThumb} style={{ width: 160, borderRadius: 6, border: '1px solid var(--border-subtle)' }} alt="Preview" />
            <div>
              <div style={{ fontSize: 13, color: '#4ade80', fontWeight: 600 }}>✓ Thumbnail loaded</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
                Placed randomly in the feed below
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Layout selector */}
      <div style={styles.card}>
        <div style={styles.sectionTitle}>Feed Layout<Tooltip text="70% of YouTube is watched on mobile where thumbnails render at ~160px wide. Details that look great on desktop become invisible on mobile. Always check BOTH views. — Paddy Galloway" source="Paddy Galloway" /></div>
        <div style={styles.layoutPills}>
          {FEED_LAYOUTS.map(l => (
            <span key={l.id} style={{ display: 'inline-flex', alignItems: 'center' }}>
              <button style={styles.pill(layout === l.id)} onClick={() => {
                setLayout(l.id)
                if (userThumb) {
                  const slots = l.id === 'home' ? 12 : l.id === 'mobile' ? 6 : 8
                  setUserPosition(Math.floor(Math.random() * slots))
                }
              }}>
                {l.id === 'home' ? '🖥️' : l.id === 'mobile' ? '📱' : '📎'} {l.label}
              </button>
              <Tooltip text={l.tip} source={l.id === 'sidebar' ? 'Chucky Appleby' : l.id === 'mobile' ? 'Paddy Galloway' : 'vidIQ 2025'} />
            </span>
          ))}
          {userThumb && (
            <span style={{ display: 'inline-flex', alignItems: 'center', marginLeft: 'auto' }}>
              <button style={styles.pill(false)} onClick={shufflePosition}>
                🔀 Shuffle Position
              </button>
              <Tooltip text="Your thumbnail's position in the feed changes how it performs. Test multiple positions — being sandwiched between bright thumbnails vs muted ones affects perceived contrast. — vidIQ 2025" source="vidIQ 2025" />
            </span>
          )}
        </div>

        {/* Feed grid */}
        <div style={{
          background: layout === 'mobile' ? '#0f0f0f' : 'transparent',
          padding: layout === 'mobile' ? 16 : 0,
          borderRadius: 12,
          maxWidth: layout === 'sidebar' ? 320 : '100%',
        }}>
          <div style={styles.feedGrid(currentLayout.cols, isMobile)}>
            {Array.from({ length: totalSlots }, (_, i) => renderSlot(i))}
          </div>
        </div>
      </div>

      {/* Expert tips */}
      <div style={styles.tip}>
        <div style={styles.tipTitle}>🧠 The Feed Test — Expert Insights</div>
        <div style={styles.tipText}>
          <strong>vidIQ:</strong> "Open YouTube and note the FIRST thumbnail you see.
          Ask: Bright colors? Recognizable face? Big text? Contrast? Negative space?"
          <br /><br />
          <strong>Paddy Galloway (10B+ views/year):</strong> "You have less than 1 second.
          The glance test — can you understand the thumbnail at a glance?"
          <br /><br />
          <strong>70% of YouTube is watched on mobile</strong> — always check the Mobile view.
          Details that look great full-screen become invisible at 160px wide.
          <br /><br />
          <strong>Key questions:</strong> Does your thumbnail pop or blend in?
          Would you click it if you didn't know it was yours?
          Can you tell what the video is about in under 1 second?
        </div>
      </div>

      <RelatedTools links={[
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Get a full score breakdown' },
        { tab: 'elements', label: '3-Element Checker', icon: '🔢', reason: 'Verify your elements are clear at small size' },
        { tab: 'platform', label: 'Platform Guide', icon: '📱', reason: 'How thumbnails render on different devices' },
      ]} />
    </div>
  )
}

export default FeedTestSimulator
