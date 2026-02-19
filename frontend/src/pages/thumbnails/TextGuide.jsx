import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const accent = '#eab308'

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
  background: 'rgba(234,179,8,0.06)',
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

const pill = {
  display: 'inline-block',
  background: 'rgba(234,179,8,0.12)',
  color: accent,
  fontSize: 12,
  fontWeight: 600,
  padding: '4px 10px',
  borderRadius: 999,
  marginRight: 8,
  marginBottom: 8,
}

const tipBox = {
  background: 'rgba(181,138,246,0.06)',
  borderLeft: '3px solid #B58AF6',
  padding: '12px 16px',
  margin: '12px 0',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.6,
}

const wordCountExamples = [
  { count: 0, example: '(Image tells the full story)', verdict: '✅ Works if image is self-explanatory', color: '#4ade80' },
  { count: 1, example: 'EXPOSED', verdict: '✅ Maximum impact, instant read', color: '#4ade80' },
  { count: 2, example: 'SECRET GENIUS', verdict: '✅ Strong — adds intrigue fast', color: '#4ade80' },
  { count: 3, example: 'I WAS WRONG', verdict: '✅ Sweet spot — context + speed', color: '#4ade80' },
  { count: '4-5', example: 'THIS CHANGES EVERYTHING NOW', verdict: '⚠️ Acceptable if very readable', color: accent },
  { count: 6, example: 'HE BUILT THIS IN ONE DAY', verdict: '⚠️ Maximum — must use large bold font', color: accent },
  { count: '7+', example: 'THE REASON WHY NOBODY IS TALKING ABOUT THIS', verdict: '🚫 Too many — viewers scroll past', color: '#ef4444' },
]

const fonts = [
  { name: 'Roboto', type: 'Sans-serif', note: 'Clean, modern, versatile', tier: 'Starter' },
  { name: 'Helvetica', type: 'Sans-serif', note: 'Classic, trusted, ultra-readable', tier: 'Starter' },
  { name: 'Montserrat', type: 'Sans-serif', note: 'Geometric, contemporary feel', tier: 'Starter' },
  { name: 'Poppins', type: 'Sans-serif', note: 'Friendly, rounded, approachable', tier: 'Starter' },
  { name: 'Gotham', type: 'Sans-serif', note: 'Bold, authoritative, professional', tier: 'Starter' },
  { name: 'Open Sans', type: 'Sans-serif', note: 'Neutral, high legibility', tier: 'Starter' },
  { name: 'Anton', type: 'Condensed', note: 'Tall, narrow — fits more text', tier: 'Squeezy' },
  { name: 'Impact', type: 'Condensed', note: 'Bold condensed — classic YouTube look', tier: 'Squeezy' },
]

const readabilityHierarchy = [
  { rank: 1, factor: 'Size', rule: 'Bigger = more readable. Fill the space.', icon: '🔍' },
  { rank: 2, factor: 'Weight', rule: 'Bold = more readable. Never use light/thin weights.', icon: '💪' },
  { rank: 3, factor: 'Contrast', rule: 'High contrast against background. Light on dark or dark on light.', icon: '🎯' },
  { rank: 4, factor: 'Effects', rule: 'Stroke, shadow, or background box to separate from image.', icon: '✨' },
  { rank: 5, factor: 'Spacing', rule: "Don't cram letters. Give text room to breathe.", icon: '📏' },
]

const textStrategies = [
  { name: 'White text + black stroke', reliability: 'S-Tier', desc: 'Works on ANY background. The universal safe choice.', colors: ['#FFFFFF', '#000000'] },
  { name: 'White text + outer glow', reliability: 'A-Tier', desc: 'Fuzzy drop shadow all around. Softer look, still readable.', colors: ['#FFFFFF', '#333333'] },
  { name: 'Black text + yellow box', reliability: 'S-Tier', desc: 'Currently performing very well. High contrast + attention-grabbing.', colors: ['#000000', '#FFD700'] },
  { name: 'White text + black box', reliability: 'A-Tier', desc: 'Classic, clean, reliable. Never fails.', colors: ['#FFFFFF', '#000000'] },
  { name: 'Black text + white box', reliability: 'A-Tier', desc: 'Clean and professional. Good for authority content.', colors: ['#000000', '#FFFFFF'] },
]

const dangerZones = [
  { zone: 'Bottom-right corner', why: 'Video duration badge covers it', icon: '⏱️' },
  { zone: 'Bottom-left corner', why: 'Watch later / playlist icons can overlap', icon: '📋' },
  { zone: 'Very top edge', why: 'Can be clipped on some surfaces', icon: '✂️' },
]

const TextGuide = () => {
  const [activeSection, setActiveSection] = useState(null)

  const toggle = (id) => setActiveSection(activeSection === id ? null : id)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0' }}>🔤 Text on Thumbnails</h2>
        <p style={{ color: '#8B8B96', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          Less is more. Every word must earn its place — viewers give you under 1 second.
        </p>
      </div>

      {/* Word Count Rules */}
      <div style={card}>
        <h3 style={sectionTitle}>📊 Word Count Rules</h3>
        <div style={quoteBox}>
          "Viewers give you under 1 second. More words = must be very readable. Sometimes 0 words works if the image tells the full story."
          <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ marginTop: 16 }}>
          {wordCountExamples.map((ex, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              background: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent',
              borderRadius: 2,
            }}>
              <div style={{
                minWidth: 40,
                textAlign: 'center',
                fontSize: 18,
                fontWeight: 700,
                color: ex.color,
              }}>
                {ex.count}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{ex.example}</div>
                <div style={{ color: '#8B8B96', fontSize: 12, marginTop: 2 }}>{ex.verdict}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={tipBox}>
          <strong>💡 Rule of thumb:</strong> The title handles context. The thumbnail handles emotion and curiosity. If you need 7+ words on the thumbnail, your image isn't doing enough work.
        </div>
      </div>

      {/* Font Selection */}
      <div style={card}>
        <h3 style={sectionTitle}>🅰️ Font Selection</h3>
        <div style={quoteBox}>
          "Sans-serif fonts — no decorative tails. Maximum readability at small sizes."
          <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, marginTop: 16 }}>
          {fonts.map((f, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid #2A2A30',
              borderRadius: 2,
              padding: '14px 16px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 700 }}>{f.name}</span>
                <span style={{
                  ...pill,
                  marginRight: 0,
                  marginBottom: 0,
                  background: f.tier === 'Squeezy' ? 'rgba(181,138,246,0.12)' : 'rgba(234,179,8,0.12)',
                  color: f.tier === 'Squeezy' ? '#B58AF6' : accent,
                }}>{f.tier}</span>
              </div>
              <div style={{ color: '#8B8B96', fontSize: 12 }}>{f.type} — {f.note}</div>
            </div>
          ))}
        </div>
        <div style={tipBox}>
          <strong>💡 Squeezy fonts</strong> (Anton, Impact) are condensed — tall, narrow letters that let you fit more text when you absolutely need extra words. Use sparingly.
        </div>
      </div>

      {/* Readability Hierarchy */}
      <div style={card}>
        <h3 style={sectionTitle}>📐 Readability Hierarchy</h3>
        <p style={{ color: '#8B8B96', fontSize: 14, margin: '0 0 16px 0' }}>
          When text isn't readable, check these factors in order of importance:
        </p>
        <div>
          {readabilityHierarchy.map((item) => (
            <div key={item.rank} style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14,
              padding: '12px 0',
              borderBottom: item.rank < 5 ? '1px solid #2A2A30' : 'none',
            }}>
              <div style={{
                minWidth: 36,
                height: 36,
                borderRadius: '50%',
                background: `rgba(234,179,8,${0.3 - item.rank * 0.04})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                fontWeight: 700,
                color: accent,
              }}>
                {item.rank}
              </div>
              <div>
                <div style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 600, marginBottom: 2 }}>
                  {item.icon} {item.factor}
                </div>
                <div style={{ color: '#8B8B96', fontSize: 13 }}>{item.rule}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Text Color Strategies */}
      <div style={card}>
        <h3 style={sectionTitle}>🎨 Text Color Strategies</h3>
        <div style={quoteBox}>
          "White text with black stroke/outline works on any background — it's the safe fallback."
          <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ marginTop: 16 }}>
          {textStrategies.map((s, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid #2A2A30',
              borderRadius: 2,
              marginBottom: 8,
            }}>
              {/* Color preview */}
              <div style={{ display: 'flex', gap: 4, minWidth: 52 }}>
                {s.colors.map((c, j) => (
                  <div key={j} style={{
                    width: 24,
                    height: 24,
                    borderRadius: 2,
                    background: c,
                    border: c === '#FFFFFF' ? '1px solid #444' : c === '#000000' ? '1px solid #444' : 'none',
                  }} />
                ))}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{s.name}</span>
                  <span style={{
                    ...pill,
                    marginRight: 0,
                    marginBottom: 0,
                    background: s.reliability === 'S-Tier' ? 'rgba(74,222,128,0.12)' : 'rgba(234,179,8,0.12)',
                    color: s.reliability === 'S-Tier' ? '#4ade80' : accent,
                  }}>{s.reliability}</span>
                </div>
                <div style={{ color: '#8B8B96', fontSize: 13 }}>{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={tipBox}>
          <strong>💡 Currently trending:</strong> Black text on yellow box is performing especially well right now. Colin & Samir and Corridor Crew both use yellow text/box as their visual signature.
          <div style={{ ...sourceTag, marginTop: 6 }}>— vidIQ 2025</div>
        </div>
      </div>

      {/* Text Placement & Danger Zones */}
      <div style={card}>
        <h3 style={sectionTitle}>📍 Placement & Danger Zones</h3>
        {/* Thumbnail mock showing safe/danger zones */}
        <div style={{
          position: 'relative',
          width: '100%',
          maxWidth: 480,
          aspectRatio: '16/9',
          background: '#0D0D0F',
          border: '1px solid #2A2A30',
          borderRadius: 2,
          margin: '0 auto 16px',
          overflow: 'hidden',
        }}>
          {/* Safe zone */}
          <div style={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 8,
            bottom: '33%',
            border: '2px dashed rgba(74,222,128,0.4)',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <span style={{ color: 'rgba(74,222,128,0.6)', fontSize: 14, fontWeight: 600 }}>✅ SAFE ZONE — Top ⅔</span>
          </div>
          {/* Bottom-right danger */}
          <div style={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.4)',
            borderRadius: 2,
            padding: '4px 8px',
            fontSize: 11,
            color: '#ef4444',
          }}>⏱️ 12:34</div>
          {/* Bottom-left danger */}
          <div style={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.4)',
            borderRadius: 2,
            padding: '4px 8px',
            fontSize: 11,
            color: '#ef4444',
          }}>📋 Watch Later</div>
        </div>
        <div>
          {dangerZones.map((d, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 0',
              borderBottom: i < dangerZones.length - 1 ? '1px solid #2A2A30' : 'none',
            }}>
              <span style={{ fontSize: 18 }}>{d.icon}</span>
              <div>
                <span style={{ color: '#ef4444', fontSize: 14, fontWeight: 600 }}>{d.zone}</span>
                <span style={{ color: '#8B8B96', fontSize: 13 }}> — {d.why}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ ...quoteBox, marginTop: 16 }}>
          "Avoid the bottom-right corner — the video duration badge covers it."
          <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
      </div>

      {/* Branding with Text */}
      <div style={card}>
        <h3 style={sectionTitle}>🏷️ Text as Branding</h3>
        <p style={{ color: '#8B8B96', fontSize: 14, margin: '0 0 16px 0', lineHeight: 1.6 }}>
          Consistent text styling IS your brand. Not logos — recognizable visual patterns.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { channel: 'Colin & Samir', style: 'Yellow text box + guest format', color: '#FFD700' },
            { channel: 'Corridor Crew', style: 'Big yellow text at top', color: '#FFD700' },
            { channel: 'Dark Net Diaries', style: 'Specific noir aesthetic', color: '#8B8B96' },
            { channel: 'Nathan Barry Show', style: 'Consistent guest-quote layout', color: '#EAEAF0' },
          ].map((ex, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid #2A2A30',
              borderRadius: 2,
              padding: '14px',
            }}>
              <div style={{ width: 32, height: 4, borderRadius: 2, background: ex.color, marginBottom: 10 }} />
              <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{ex.channel}</div>
              <div style={{ color: '#8B8B96', fontSize: 12 }}>{ex.style}</div>
            </div>
          ))}
        </div>
        <div style={tipBox}>
          <strong>💡 Good branding:</strong> Consistent font + consistent colors + consistent composition. Bad branding: slapping a logo on your thumbnail.
          <div style={{ ...sourceTag, marginTop: 6 }}>— vidIQ 2025</div>
        </div>
      </div>

      {/* Mobile Test Reminder */}
      <div style={{
        ...card,
        background: 'rgba(239,68,68,0.05)',
        border: '1px solid rgba(239,68,68,0.2)',
      }}>
        <h3 style={{ ...sectionTitle, color: '#ef4444' }}>📱 The Mobile Test</h3>
        <div style={quoteBox}>
          "70% of YouTube is watched on mobile. What looks great on your 27" monitor might be unreadable on a phone."
          <div style={{ ...sourceTag, marginTop: 8 }}>— vidIQ 2025</div>
        </div>
        <p style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.6, margin: '12px 0 0 0' }}>
          <strong>Always test at 120–160px wide</strong> — that's the actual thumbnail size on mobile. If your text isn't readable at that size, it doesn't exist.
        </p>
      </div>

      <RelatedTools links={[
        { tab: 'synergy', label: 'Title+Thumbnail Synergy', icon: '🔗', reason: 'Don\'t repeat your title in the thumbnail' },
        { tab: 'colorcombos', label: 'Color Combos', icon: '🎨', reason: 'Text color contrast matters' },
        { tab: 'platform', label: 'Platform Guide', icon: '📱', reason: 'Text readability by device' },
      ]} />
    </div>
  )
}

export default TextGuide
