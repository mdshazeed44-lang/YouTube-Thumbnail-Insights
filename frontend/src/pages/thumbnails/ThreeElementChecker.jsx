import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import Tooltip, { HelpBanner } from './Tooltip'
import { useIsMobile } from './useMediaQuery'

const ELEMENT_TYPES = [
  { id: 'face', label: 'Face / Person', icon: '👤', desc: 'A person, face, or human figure', tooltip: { text: 'Faces are the single most powerful thumbnail element. The human brain processes faces before anything else. Ensure the expression is exaggerated and eyes are clearly visible — even at phone size.', source: 'Chucky Appleby (MrBeast\'s thumbnail designer)' } },
  { id: 'text', label: 'Text / Words', icon: '🔤', desc: 'Any text overlay on the thumbnail', tooltip: { text: '3 words maximum. Text should complement the title, never repeat it. If it\'s not instantly readable at mobile size, remove it entirely. Text competes with YouTube\'s own title below.', source: 'Paddy Galloway' } },
  { id: 'object', label: 'Object / Prop', icon: '📦', desc: 'A product, device, food, or physical item', tooltip: { text: 'Props add context and curiosity. Make sure the object is large enough to be recognizable at small size. Isolate it from busy backgrounds so it reads as a clear focal point.', source: 'vidIQ Thumbnail Masterclass' } },
  { id: 'graphic', label: 'Graphic / Icon', icon: '✨', desc: 'Arrows, circles, emojis, icons, effects', tooltip: { text: 'Graphics like arrows and circles direct the eye and add energy. But they count as an element — don\'t use them AND text AND a face AND an object. Every addition competes for attention.', source: 'Paddy Galloway' } },
  { id: 'background', label: 'Background (in focus)', icon: '🏔️', desc: 'A detailed or attention-grabbing background', tooltip: { text: 'Backgrounds should support, not compete. If your background is a focal point, it\'s using one of your 3 element slots. Consider blurring or desaturating to push focus to your subject.', source: 'vidIQ Thumbnail Masterclass' } },
  { id: 'logo', label: 'Logo / Brand', icon: '🏷️', desc: 'Channel logo or brand mark', tooltip: { text: 'Logos almost never add value in thumbnails — YouTube already shows your channel name. They waste one of your 3 element slots. Only use if your brand mark is universally recognizable.', source: 'vidIQ Thumbnail Masterclass' } },
  { id: 'number', label: 'Number / Stat', icon: '🔢', desc: 'A large number, price, or statistic', tooltip: { text: 'Large numbers create instant curiosity ("$10M", "365 Days"). Make them BIG — they should be the first thing the eye hits. Use contrasting colors so they pop at any size.', source: 'Paddy Galloway' } },
  { id: 'other', label: 'Other Element', icon: '➕', desc: 'Something else that draws attention', tooltip: { text: 'Any distinct visual that draws the eye counts as an element. If you need this category, ask: does this really add to the story? Every element beyond 3 creates cognitive overload.', source: 'Paddy Galloway' } },
]

const CLARITY_LEVELS = [
  { value: 3, label: 'Crystal clear', color: '#4ade80', desc: 'Instantly readable at mobile size', tooltip: { text: 'The viewer can identify this element in under half a second at phone size. This is the standard — if it doesn\'t hit "crystal clear", it needs work.', source: 'Chucky Appleby' } },
  { value: 2, label: 'Visible', color: '#facc15', desc: 'Can see it but takes a moment', tooltip: { text: 'You can make it out, but it requires a conscious effort. In a feed of 20+ thumbnails, "visible" usually means "ignored". Enlarge it, increase contrast, or simplify.', source: 'Paddy Galloway' } },
  { value: 1, label: 'Unclear', color: '#f87171', desc: 'Hard to make out at small size', tooltip: { text: 'If an element is unclear at mobile size, it\'s not just wasted — it\'s actively hurting you by adding visual noise without communicating anything. Remove or completely redesign it.', source: 'vidIQ Thumbnail Masterclass' } },
]

const styles = {
  container: {
    padding: '24px',
    maxWidth: 800,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'var(--font-display, "Bebas Neue", sans-serif)',
    letterSpacing: '0.5px',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    lineHeight: 1.5,
  },
  source: {
    fontSize: 11,
    color: '#B58AF6',
    marginTop: 4,
    fontStyle: 'italic',
  },
  section: {
    background: 'var(--bg-card, #1B1B1F)',
    border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
    borderRadius: 2,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#fff',
    marginBottom: 12,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
    gap: 8,
  },
  elementBtn: (selected) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 12px',
    background: selected ? 'rgba(181, 138, 246, 0.15)' : 'rgba(255,255,255,0.03)',
    border: `1px solid ${selected ? '#B58AF6' : 'rgba(255,255,255,0.08)'}`,
    borderRadius: 2,
    cursor: 'pointer',
    transition: 'all 0.15s',
    color: selected ? '#fff' : 'rgba(255,255,255,0.6)',
    fontSize: 13,
  }),
  elementIcon: {
    fontSize: 18,
    flexShrink: 0,
  },
  clarityRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 0',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
  },
  clarityLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 14,
    color: '#fff',
  },
  clarityBtns: {
    display: 'flex',
    gap: 6,
  },
  clarityBtn: (active, color) => ({
    padding: '4px 10px',
    fontSize: 11,
    fontWeight: 600,
    background: active ? color + '22' : 'transparent',
    border: `1px solid ${active ? color : 'rgba(255,255,255,0.1)'}`,
    borderRadius: 2,
    color: active ? color : 'rgba(255,255,255,0.4)',
    cursor: 'pointer',
    transition: 'all 0.15s',
  }),
  verdict: (type) => ({
    padding: 20,
    background: type === 'good' ? 'rgba(74,222,128,0.08)' : type === 'warn' ? 'rgba(250,204,21,0.08)' : 'rgba(248,113,113,0.08)',
    border: `1px solid ${type === 'good' ? 'rgba(74,222,128,0.3)' : type === 'warn' ? 'rgba(250,204,21,0.3)' : 'rgba(248,113,113,0.3)'}`,
    borderRadius: 2,
    marginBottom: 16,
  }),
  verdictTitle: (type) => ({
    fontSize: 16,
    fontWeight: 700,
    color: type === 'good' ? '#4ade80' : type === 'warn' ? '#facc15' : '#f87171',
    marginBottom: 6,
  }),
  verdictText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 1.6,
  },
  tip: {
    display: 'flex',
    gap: 8,
    padding: '8px 0',
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 1.5,
  },
  resetBtn: {
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 2,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    cursor: 'pointer',
    marginTop: 8,
  },
}

function ThreeElementChecker() {
  const isMobile = useIsMobile()
  const [selected, setSelected] = useState([])
  const [clarity, setClarity] = useState({})
  const [customLabel, setCustomLabel] = useState('')

  const toggleElement = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id])
    if (selected.includes(id)) {
      setClarity(prev => { const n = { ...prev }; delete n[id]; return n })
    }
  }

  const addCustom = () => {
    if (!customLabel.trim()) return
    const id = 'custom_' + Date.now()
    ELEMENT_TYPES.push({ id, label: customLabel.trim(), icon: '🔹', desc: 'Custom element' })
    setSelected(prev => [...prev, id])
    setCustomLabel('')
  }

  const count = selected.length
  const allRated = selected.length > 0 && selected.every(id => clarity[id] !== undefined)
  const unclearCount = selected.filter(id => clarity[id] === 1).length
  const avgClarity = selected.length > 0 ? selected.reduce((s, id) => s + (clarity[id] || 0), 0) / selected.length : 0

  const getVerdict = () => {
    if (count <= 3 && avgClarity >= 2.5) return { type: 'good', title: '✅ Clean & Focused', text: 'Your thumbnail follows the 3-element rule with strong clarity. This will process instantly in the feed.' }
    if (count <= 3 && unclearCount > 0) return { type: 'warn', title: '⚠️ Good Count, Weak Clarity', text: `You have ${count} elements (good), but ${unclearCount} ${unclearCount === 1 ? 'is' : 'are'} unclear at mobile size. Simplify or enlarge the weak elements.` }
    if (count === 4) return { type: 'warn', title: '⚠️ Borderline — Consider Cutting One', text: '4 elements is pushing it. Can any two be grouped into one focal point? Remember: clusters count as one element if they form a single point of focus.' }
    if (count >= 5) return { type: 'bad', title: '🚫 Too Cluttered', text: `${count} elements will cause cognitive overload. Viewers process thumbnails in milliseconds — they'll scroll past. Cut to 3 max.` }
    return null
  }

  const reset = () => { setSelected([]); setClarity({}) }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.title}>3-ELEMENT CHECKER</div>
        <div style={styles.subtitle}>
          Identify every distinct focal point in your thumbnail, then rate each for clarity at mobile size.
          The goal: 3 or fewer elements, all instantly readable.
        </div>
        <div style={styles.source}>Source: Paddy Galloway — "Keep visual focus points to 3 or fewer"</div>
      </div>

      <HelpBanner
        storageKey="3element-intro"
        text="MrBeast's team tests every thumbnail with a 'glance test' — can you identify all elements in under a second? If not, simplify. Select your elements below, then rate each for how clear they are at phone size."
        icon="👁️"
      />

      {/* Step 1: Select elements */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>
          Step 1: What's in your thumbnail? <span style={{ color: count <= 3 ? '#4ade80' : count === 4 ? '#facc15' : '#f87171', marginLeft: 8 }}>({count} selected)</span>
        </div>
        <div style={{ ...styles.grid, gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(140px, 1fr))' : 'repeat(auto-fill, minmax(170px, 1fr))' }}>
          {ELEMENT_TYPES.map(el => (
            <button key={el.id} style={styles.elementBtn(selected.includes(el.id))} onClick={() => toggleElement(el.id)} title={el.desc}>
              <span style={styles.elementIcon}>{el.icon}</span>
              <span>{el.label}</span>
              {el.tooltip && <Tooltip text={el.tooltip.text} source={el.tooltip.source} inline />}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            value={customLabel}
            onChange={e => setCustomLabel(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustom()}
            placeholder="Add custom element..."
            style={{ flex: 1, padding: '6px 10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 2, color: '#fff', fontSize: 13, outline: 'none' }}
          />
          <button onClick={addCustom} style={{ ...styles.resetBtn, marginTop: 0, color: '#B58AF6', borderColor: '#B58AF6' }}>Add</button>
        </div>
      </div>

      {/* Step 2: Rate clarity */}
      {selected.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Step 2: Rate each element's clarity at mobile size</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 12 }}>
            Imagine your thumbnail at the size it appears in a YouTube feed on a phone. Can you make out each element?
          </div>
          {selected.map(id => {
            const el = ELEMENT_TYPES.find(e => e.id === id) || { icon: '🔹', label: id }
            return (
              <div key={id} style={{ ...styles.clarityRow, flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? 8 : 0 }}>
                <div style={styles.clarityLabel}>
                  <span>{el.icon}</span>
                  <span>{el.label}</span>
                </div>
                <div style={{ ...styles.clarityBtns, flexWrap: 'wrap' }}>
                  {CLARITY_LEVELS.map(cl => (
                    <span key={cl.value} style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <button style={styles.clarityBtn(clarity[id] === cl.value, cl.color)} onClick={() => setClarity(prev => ({ ...prev, [id]: cl.value }))}>
                        {cl.label}
                      </button>
                      {cl.tooltip && <Tooltip text={cl.tooltip.text} source={cl.tooltip.source} inline />}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 8, fontStyle: 'italic' }}>
            "When you design in Photoshop, it's the whole screen. But on YouTube, it's much smaller." — Chucky Appleby (MrBeast's thumbnail designer)
          </div>
        </div>
      )}

      {/* Verdict */}
      {allRated && (() => {
        const v = getVerdict()
        if (!v) return null
        return (
          <div style={styles.verdict(v.type)}>
            <div style={styles.verdictTitle(v.type)}>{v.title}</div>
            <div style={styles.verdictText}>{v.text}</div>
          </div>
        )
      })()}

      {/* Tips based on selection */}
      {selected.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Quick Tips</div>
          {selected.includes('text') && (
            <div style={styles.tip}>📝 Text should be 3 words max. If it's not readable at phone size, remove it entirely. — Paddy Galloway</div>
          )}
          {selected.includes('background') && (
            <div style={styles.tip}>🏔️ If your background is a focal point, make sure it doesn't compete with your subject. Consider blurring or desaturating it.</div>
          )}
          {selected.includes('logo') && (
            <div style={styles.tip}>🏷️ Logos rarely add value in thumbnails. Your channel name is already shown by YouTube. Consider removing it. — vidIQ</div>
          )}
          {count >= 4 && (
            <div style={styles.tip}>🧩 Cluster trick: Multiple items grouped together count as ONE element if they form a single focal point. Can you combine any? — Paddy Galloway</div>
          )}
          {unclearCount > 0 && (
            <div style={styles.tip}>🔍 Use the Glance Test: Flash your thumbnail for a split second. If you can't process it instantly, simplify. — Paddy Galloway</div>
          )}
          {selected.includes('face') && (
            <div style={styles.tip}>👤 Faces are the most powerful thumbnail element. Make sure the expression is exaggerated and the eyes are clearly visible. — Chucky Appleby</div>
          )}
        </div>
      )}

      {selected.length > 0 && (
        <button style={styles.resetBtn} onClick={reset}>Reset Checker</button>
      )}

      <RelatedTools links={[
        { tab: 'frameworks', label: 'Expert Frameworks', icon: '📐', reason: 'Learn the 3-element rule in depth' },
        { tab: 'feedtest', label: 'Feed Test', icon: '📱', reason: 'Test if elements read at feed size' },
        { tab: 'faceguide', label: 'Face & Expression Guide', icon: '😮', reason: 'Optimize your face element' },
      ]} />
    </div>
  )
}

export default ThreeElementChecker
