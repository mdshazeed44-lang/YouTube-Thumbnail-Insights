import React, { useState } from 'react'
import { useIsMobile } from './useMediaQuery'
import Tooltip, { HelpBanner } from './Tooltip'
import RelatedTools from './RelatedTools'
import BriefOutput from './BriefOutput'
import { STYLES, NICHES, EMOTION_OPTIONS, generateBrief } from './briefGeneratorData'

const BriefGenerator = () => {
  const isMobile = useIsMobile()
  const [topic, setTopic] = useState('')
  const [hook, setHook] = useState('')
  const [title, setTitle] = useState('')
  const [niche, setNiche] = useState('')
  const [emotion, setEmotion] = useState(null)
  const [hasFace, setHasFace] = useState(true)
  const [brief, setBrief] = useState(null)

  const handleGenerate = () => {
    if (!topic.trim()) return
    const result = generateBrief({
      topic: topic.trim(),
      hook: hook.trim(),
      title: title.trim(),
      niche,
      emotion,
      hasface: hasFace,
    })
    setBrief(result)
  }

  return (
    <div>
      <div style={{ ...STYLES.card, borderLeft: '3px solid #B58AF6' }}>
        <p style={{ fontSize: 14, color: '#8a8a96', margin: 0, lineHeight: 1.6 }}>
          <strong style={{ color: '#B58AF6' }}>📋 Thumbnail Brief Generator</strong> — Input your video topic
          and hook, get 5 expert-grounded thumbnail concepts with specific element layouts, text advice, color
          suggestions, and a validation checklist. Based on frameworks from Paddy Galloway, Chucky Appleby (MrBeast),
          and vidIQ.
        </p>
      </div>

      <HelpBanner
        storageKey="brief-intro"
        text="Paddy Galloway's team creates 50+ thumbnail concepts before filming. This generator gives you 5 expert-grounded starting points — use them as springboards, not final answers. The best thumbnails come from iterating on concepts."
        icon="📋"
      />

      {/* Input Form */}
      <div style={STYLES.card}>
        <h3 style={STYLES.sectionTitle}>📝 Video Details</h3>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={STYLES.label}>Video Topic *<Tooltip text="The topic determines which thumbnail patterns work best. Tech topics benefit from product shots + reaction faces, while lifestyle works better with aspirational scenes. — Paddy Galloway" source="Paddy Galloway" /></label>
            <input
              style={STYLES.input}
              placeholder="e.g., Tesla's new $25K car"
              value={topic}
              onChange={e => setTopic(e.target.value)}
            />
          </div>
          <div>
            <label style={STYLES.label}>Title (if decided)<Tooltip text="Title and thumbnail should COMPLEMENT, not repeat. If the title says 'I Quit My Job', the thumbnail should show WHY (the emotion, the moment) — never just text the title again. — Paddy Galloway" source="Paddy Galloway" /></label>
            <input
              style={STYLES.input}
              placeholder="e.g., This Changes Everything for Tesla"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={STYLES.label}>Main Hook / Angle<Tooltip text="The hook is the 'curiosity gap' your thumbnail must create. Chucky Appleby (MrBeast) says the thumbnail should make viewers ask a question that only clicking can answer. Your hook defines what that question is." source="Chucky Appleby" /></label>
          <textarea
            style={STYLES.textarea}
            placeholder="What's the most interesting/surprising thing about this video? e.g., 'Tesla quietly released specs that beat every competitor by 2x'"
            value={hook}
            onChange={e => setHook(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={STYLES.label}>Niche<Tooltip text="Different niches have different thumbnail 'languages'. Finance viewers expect clean, data-heavy layouts. Gaming viewers expect bright, chaotic energy. Matching niche expectations while standing out is the key balance. — vidIQ 2025" source="vidIQ 2025" /></label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {NICHES.map(n => (
                <button
                  key={n}
                  onClick={() => setNiche(n)}
                  style={{
                    ...STYLES.tag,
                    background: niche === n ? '#B58AF6' : 'rgba(181,138,246,0.1)',
                    color: niche === n ? '#000' : '#B58AF6',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label style={STYLES.label}>Will there be a face?<Tooltip text="Faces with genuine emotion are the #1 click driver. Todd Sherman (YouTube Sr Director) confirmed faces trigger automatic emotional response. MrBeast tests show exaggerated expressions outperform neutral by 30%+. No face = you need a stronger visual hook." source="Todd Sherman / MrBeast" /></label>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              {[true, false].map(v => (
                <button
                  key={String(v)}
                  onClick={() => setHasFace(v)}
                  style={{
                    ...STYLES.tag,
                    background: hasFace === v ? '#B58AF6' : 'rgba(181,138,246,0.1)',
                    color: hasFace === v ? '#000' : '#B58AF6',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '6px 16px',
                    fontSize: 13,
                  }}
                >
                  {v ? '👤 Yes' : '🚫 No face'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={STYLES.label}>Target Emotion<Tooltip text="vidIQ's 3 C's framework: Curiosity, Contrast, Comprehension. Every thumbnail needs an emotional trigger. Pick the ONE emotion you want viewers to feel — trying to convey multiple emotions creates confusion and kills CTR." source="vidIQ 2025" /></label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {EMOTION_OPTIONS.map(e => (
              <button
                key={e.label}
                onClick={() => setEmotion(e)}
                style={{
                  background: emotion?.label === e.label ? e.color + '33' : 'rgba(255,255,255,0.04)',
                  border: emotion?.label === e.label ? `2px solid ${e.color}` : '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: '8px 14px',
                  cursor: 'pointer',
                  color: '#e0e0e0',
                  fontSize: 13,
                  fontFamily: 'var(--font-primary)',
                }}
              >
                <span style={{ marginRight: 4 }}>{e.emoji}</span>
                {e.label}
              </button>
            ))}
          </div>
        </div>

        <button
          style={{ ...STYLES.button, opacity: topic.trim() ? 1 : 0.4 }}
          onClick={handleGenerate}
          disabled={!topic.trim()}
        >
          📋 Generate Thumbnail Brief
        </button>
      </div>

      <BriefOutput brief={brief} />

      <RelatedTools links={[
        { tab: 'synergy', label: 'Title+Thumbnail Synergy', icon: '🔗', reason: 'Ensure brief aligns with your title' },
        { tab: 'frameworks', label: 'Expert Frameworks', icon: '📐', reason: 'Ground your brief in proven systems' },
        { tab: 'colorcombos', label: 'Color Combos Guide', icon: '🎨', reason: 'Pick colors for your brief' },
      ]} />
    </div>
  )
}

export default BriefGenerator
