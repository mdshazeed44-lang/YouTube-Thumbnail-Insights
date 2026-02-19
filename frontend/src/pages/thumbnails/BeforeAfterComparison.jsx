import RelatedTools from './RelatedTools'
import React, { useState, useRef, useCallback } from 'react'
import { useIsMobile } from './useMediaQuery'

const cardStyle = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 12,
  padding: 24,
  marginBottom: 20,
}

const dropZoneBase = {
  border: '2px dashed var(--border-subtle)',
  borderRadius: 10,
  padding: 32,
  textAlign: 'center',
  cursor: 'pointer',
  transition: 'all 150ms ease',
  position: 'relative',
  overflow: 'hidden',
}

const labelStyle = {
  fontSize: 13,
  fontWeight: 600,
  color: '#B58AF6',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  marginBottom: 10,
}

const THUMBNAIL_ASPECT = 9 / 16 // height/width

function ImageUploader({ label, image, onImageSet, emoji }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => onImageSet(e.target.result)
    reader.readAsDataURL(file)
  }, [onImageSet])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        handleFile(item.getAsFile())
        break
      }
    }
  }, [handleFile])

  if (image) {
    return (
      <div>
        <div style={labelStyle}>{emoji} {label}</div>
        <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
          <img src={image} alt={label} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
          <button
            onClick={() => onImageSet(null)}
            style={{
              position: 'absolute', top: 8, right: 8,
              background: 'rgba(0,0,0,0.7)', color: '#fff', border: 'none',
              borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer',
              fontFamily: 'var(--font-primary)',
            }}
          >✕ Remove</button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={labelStyle}>{emoji} {label}</div>
      <div
        style={{ ...dropZoneBase, borderColor: dragging ? '#B58AF6' : 'var(--border-subtle)', background: dragging ? 'rgba(181,138,246,0.05)' : 'transparent' }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        onPaste={handlePaste}
        tabIndex={0}
      >
        <div style={{ fontSize: 36, marginBottom: 8 }}>{emoji}</div>
        <div style={{ color: '#888', fontSize: 14 }}>Drop image, click to upload, or paste</div>
        <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
      </div>
    </div>
  )
}

function SliderComparison({ before, after }) {
  const containerRef = useRef(null)
  const [sliderPos, setSliderPos] = useState(50)
  const [dragging, setDragging] = useState(false)

  const updatePos = useCallback((clientX) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
    setSliderPos(pct)
  }, [])

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    setDragging(true)
    updatePos(e.clientX)
  }, [updatePos])

  const handleMouseMove = useCallback((e) => {
    if (!dragging) return
    updatePos(e.clientX)
  }, [dragging, updatePos])

  const handleMouseUp = useCallback(() => setDragging(false), [])
  const handleTouchMove = useCallback((e) => updatePos(e.touches[0].clientX), [updatePos])

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', cursor: 'col-resize', userSelect: 'none', border: '1px solid var(--border-subtle)' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={(e) => { setDragging(true); updatePos(e.touches[0].clientX) }}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUp}
    >
      {/* After (full width behind) */}
      <img src={after} alt="After" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />

      {/* Before (clipped) */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: `${sliderPos}%`, height: '100%', overflow: 'hidden' }}>
        <img src={before} alt="Before" style={{ width: containerRef.current ? containerRef.current.offsetWidth : '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </div>

      {/* Slider line */}
      <div style={{ position: 'absolute', top: 0, left: `${sliderPos}%`, width: 3, height: '100%', background: '#B58AF6', transform: 'translateX(-50%)', pointerEvents: 'none' }} />

      {/* Handle */}
      <div style={{
        position: 'absolute', top: '50%', left: `${sliderPos}%`,
        transform: 'translate(-50%, -50%)',
        width: 40, height: 40, borderRadius: '50%',
        background: '#B58AF6', border: '3px solid #fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, color: '#fff', pointerEvents: 'none',
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
      }}>↔</div>

      {/* Labels */}
      <div style={{ position: 'absolute', top: 10, left: 12, background: 'rgba(0,0,0,0.6)', color: '#fff', padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, pointerEvents: 'none' }}>BEFORE</div>
      <div style={{ position: 'absolute', top: 10, right: 12, background: 'rgba(181,138,246,0.8)', color: '#fff', padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, pointerEvents: 'none' }}>AFTER</div>
    </div>
  )
}

const VIEWS = [
  { id: 'slider', label: 'Slider', icon: '↔️' },
  { id: 'side', label: 'Side by Side', icon: '⬜⬜' },
  { id: 'feed', label: 'Feed Size', icon: '📺' },
]

const ITERATION_TIPS = [
  { tip: 'Change ONE element at a time so you know what actually improved the thumbnail.', source: 'Chucky Appleby (MrBeast)' },
  { tip: 'Always check your iterations at mobile feed size — improvements that only work full-screen don\'t count.', source: 'Paddy Galloway' },
  { tip: 'MrBeast\'s team creates 50+ thumbnail concepts before filming, then narrows to the best 3-5.', source: 'Chucky Appleby' },
  { tip: 'If the "after" version doesn\'t make you click faster than the "before," it\'s not an improvement — it\'s just different.', source: 'vidIQ' },
  { tip: 'Test contrast and clarity first. Most thumbnails fail because they\'re muddy, not because the concept is wrong.', source: 'Paddy Galloway' },
]

const BeforeAfterComparison = () => {
  const isMobile = useIsMobile()
  const [before, setBefore] = useState(null)
  const [after, setAfter] = useState(null)
  const [viewMode, setViewMode] = useState('slider')
  const [notes, setNotes] = useState('')

  const bothUploaded = before && after

  return (
    <div>
      <div style={cardStyle}>
        <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700 }}>🔄 Before / After Comparison</h2>
        <p style={{ color: '#888', margin: '0 0 20px', fontSize: 14 }}>
          Compare thumbnail iterations side-by-side. Great thumbnails are rarely nailed on the first try —
          MrBeast's team creates 50+ concepts per video.
          <span style={{ color: '#666', fontSize: 12, marginLeft: 6 }}>— Chucky Appleby</span>
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: bothUploaded ? '1fr' : (isMobile ? '1fr' : '1fr 1fr'), gap: isMobile ? 16 : 20 }}>
          {!bothUploaded && (
            <>
              <ImageUploader label="Before" emoji="📸" image={before} onImageSet={setBefore} />
              <ImageUploader label="After" emoji="✨" image={after} onImageSet={setAfter} />
            </>
          )}
        </div>
      </div>

      {bothUploaded && (
        <>
          {/* View mode toggle */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
            {VIEWS.map(v => (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id)}
                style={{
                  background: viewMode === v.id ? '#B58AF6' : 'var(--bg-card)',
                  color: viewMode === v.id ? '#fff' : '#999',
                  border: viewMode === v.id ? 'none' : '1px solid var(--border-subtle)',
                  padding: isMobile ? '6px 12px' : '8px 18px', borderRadius: 8, fontSize: isMobile ? 12 : 13,
                  fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-primary)',
                  flex: isMobile ? '1 1 auto' : 'none',
                }}
              >{v.icon} {isMobile ? '' : ` ${v.label}`}</button>
            ))}
            {!isMobile && <div style={{ flex: 1 }} />}
            <button
              onClick={() => { setBefore(null); setAfter(null); setNotes('') }}
              style={{
                background: 'transparent', color: '#666', border: '1px solid var(--border-subtle)',
                padding: '8px 16px', borderRadius: 8, fontSize: 13, cursor: 'pointer',
                fontFamily: 'var(--font-primary)',
              }}
            >🔄 Reset</button>
          </div>

          {/* Comparison views */}
          <div style={cardStyle}>
            {viewMode === 'slider' && <SliderComparison before={before} after={after} />}

            {viewMode === 'side' && (
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
                <div>
                  <div style={labelStyle}>📸 Before</div>
                  <img src={before} alt="Before" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border-subtle)' }} />
                  <button onClick={() => setBefore(null)} style={{ marginTop: 8, background: 'transparent', border: '1px solid var(--border-subtle)', color: '#888', padding: '4px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>Replace</button>
                </div>
                <div>
                  <div style={labelStyle}>✨ After</div>
                  <img src={after} alt="After" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 10, border: '1px solid #B58AF6' }} />
                  <button onClick={() => setAfter(null)} style={{ marginTop: 8, background: 'transparent', border: '1px solid var(--border-subtle)', color: '#888', padding: '4px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>Replace</button>
                </div>
              </div>
            )}

            {viewMode === 'feed' && (
              <div>
                <p style={{ color: '#888', fontSize: 13, margin: '0 0 16px' }}>
                  Thumbnails at actual YouTube home feed size (320×180px) — this is what viewers really see.
                </p>
                <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#666', marginBottom: 6, fontWeight: 600 }}>BEFORE</div>
                    <img src={before} alt="Before" style={{ width: isMobile ? '100%' : 320, height: isMobile ? 'auto' : 180, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-subtle)' }} />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#B58AF6', marginBottom: 6, fontWeight: 600 }}>AFTER</div>
                    <img src={after} alt="After" style={{ width: isMobile ? '100%' : 320, height: isMobile ? 'auto' : 180, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 8, border: '1px solid #B58AF6' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div style={cardStyle}>
            <div style={labelStyle}>📝 Iteration Notes</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you change? Why? What are you testing?"
              style={{
                width: '100%', minHeight: 80, background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)', borderRadius: 8,
                color: '#ccc', padding: 12, fontSize: 14, resize: 'vertical',
                fontFamily: 'var(--font-primary)', boxSizing: 'border-box',
              }}
            />
          </div>
        </>
      )}

      {/* Expert tips */}
      <div style={cardStyle}>
        <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700 }}>💡 Iteration Tips from the Experts</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {ITERATION_TIPS.map((t, i) => (
            <div key={i} style={{ padding: '12px 16px', background: 'rgba(181,138,246,0.05)', borderRadius: 8, borderLeft: '3px solid #B58AF6' }}>
              <div style={{ fontSize: 14, color: '#ccc', lineHeight: 1.5 }}>{t.tip}</div>
              <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>— {t.source}</div>
            </div>
          ))}
        </div>
      </div>

      <RelatedTools links={[
        { tab: 'abtesting', label: 'A/B Testing Guide', icon: '🧪', reason: 'How to properly test thumbnail changes' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Score each version objectively' },
        { tab: 'mistakes', label: 'Common Mistakes', icon: '⚠️', reason: 'Make sure your "after" fixes real issues' },
      ]} />
    </div>
  )
}

export default BeforeAfterComparison
