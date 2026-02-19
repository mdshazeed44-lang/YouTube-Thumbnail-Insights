import RelatedTools from './RelatedTools'
import React, { useState } from 'react'
import {
  accent, wordCountExamples, fonts, readabilityHierarchy,
  textStrategies, dangerZones, brandExamples, styles as S,
} from './textGuideData'

const sections = [
  { id: 'wordcount', label: '📊 Word Count Rules', keys: () => wordCountExamples.flatMap(e => [e.example, e.verdict]) },
  { id: 'fonts', label: '🅰️ Font Selection', keys: () => fonts.flatMap(f => [f.name, f.type, f.note, f.tier]) },
  { id: 'readability', label: '📐 Readability Hierarchy', keys: () => readabilityHierarchy.flatMap(r => [r.factor, r.rule]) },
  { id: 'colorstrat', label: '🎨 Text Color Strategies', keys: () => textStrategies.flatMap(s => [s.name, s.desc, s.reliability]) },
  { id: 'placement', label: '📍 Placement & Danger Zones', keys: () => dangerZones.flatMap(d => [d.zone, d.why]) },
  { id: 'branding', label: '🏷️ Text as Branding', keys: () => brandExamples.flatMap(b => [b.channel, b.style]) },
  { id: 'mobile', label: '📱 The Mobile Test', keys: () => ['mobile', 'phone', '70%', '120px', '160px', 'readability'] },
]

const TextGuide = () => {
  const [activeSection, setActiveSection] = useState(null)
  const [search, setSearch] = useState('')
  const toggle = (id) => setActiveSection(activeSection === id ? null : id)

  const q = search.toLowerCase().trim()
  const visible = (id) => {
    if (!q) return true
    const sec = sections.find(s => s.id === id)
    if (!sec) return true
    return sec.label.toLowerCase().includes(q) || sec.keys().some(k => k.toLowerCase().includes(q))
  }

  const matchCount = q ? sections.filter(s => visible(s.id)).length : null

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: '#EAEAF0', margin: '0 0 8px 0' }}>🔤 Text on Thumbnails</h2>
        <p style={{ color: '#8B8B96', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          Less is more. Every word must earn its place — viewers give you under 1 second.
        </p>
      </div>

      {/* Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Search text guide… (fonts, colors, placement, branding)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            flex: 1, background: 'var(--bg-card, #1B1B1F)',
            border: '1px solid var(--border-subtle, #2A2A30)', borderRadius: 2,
            padding: '10px 14px', color: '#EAEAF0', fontSize: 13, outline: 'none',
          }}
        />
        {matchCount !== null && (
          <span style={{ color: '#8B8B96', fontSize: 12, whiteSpace: 'nowrap' }}>
            {matchCount}/{sections.length} sections
          </span>
        )}
      </div>

      {/* Word Count Rules */}
      {visible('wordcount') && <div style={S.card}>
        <h3 style={S.sectionTitle}>📊 Word Count Rules</h3>
        <div style={S.quoteBox}>
          "Viewers give you under 1 second. More words = must be very readable. Sometimes 0 words works if the image tells the full story."
          <div style={{ ...S.sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ marginTop: 16 }}>
          {wordCountExamples.map((ex, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
              background: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent', borderRadius: 2,
            }}>
              <div style={{ minWidth: 40, textAlign: 'center', fontSize: 18, fontWeight: 700, color: ex.color }}>{ex.count}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{ex.example}</div>
                <div style={{ color: '#8B8B96', fontSize: 12, marginTop: 2 }}>{ex.verdict}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={S.tipBox}>
          <strong>💡 Rule of thumb:</strong> The title handles context. The thumbnail handles emotion and curiosity. If you need 7+ words on the thumbnail, your image isn't doing enough work.
        </div>
      </div>

      }

      {/* Font Selection */}
      {visible('fonts') && <div style={S.card}>
        <h3 style={S.sectionTitle}>🅰️ Font Selection</h3>
        <div style={S.quoteBox}>
          "Sans-serif fonts — no decorative tails. Maximum readability at small sizes."
          <div style={{ ...S.sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, marginTop: 16 }}>
          {fonts.map((f, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #2A2A30', borderRadius: 2, padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ color: '#EAEAF0', fontSize: 16, fontWeight: 700 }}>{f.name}</span>
                <span style={{
                  ...S.pill, marginRight: 0, marginBottom: 0,
                  background: f.tier === 'Squeezy' ? 'rgba(181,138,246,0.12)' : 'rgba(234,179,8,0.12)',
                  color: f.tier === 'Squeezy' ? '#B58AF6' : accent,
                }}>{f.tier}</span>
              </div>
              <div style={{ color: '#8B8B96', fontSize: 12 }}>{f.type} — {f.note}</div>
            </div>
          ))}
        </div>
        <div style={S.tipBox}>
          <strong>💡 Squeezy fonts</strong> (Anton, Impact) are condensed — tall, narrow letters that let you fit more text when you absolutely need extra words. Use sparingly.
        </div>
      </div>

      }

      {/* Readability Hierarchy */}
      {visible('readability') && <div style={S.card}>
        <h3 style={S.sectionTitle}>📐 Readability Hierarchy</h3>
        <p style={{ color: '#8B8B96', fontSize: 14, margin: '0 0 16px 0' }}>
          When text isn't readable, check these factors in order of importance:
        </p>
        <div>
          {readabilityHierarchy.map((item) => (
            <div key={item.rank} style={{
              display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 0',
              borderBottom: item.rank < 5 ? '1px solid #2A2A30' : 'none',
            }}>
              <div style={{
                minWidth: 36, height: 36, borderRadius: '50%',
                background: `rgba(234,179,8,${0.3 - item.rank * 0.04})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 700, color: accent,
              }}>{item.rank}</div>
              <div>
                <div style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 600, marginBottom: 2 }}>{item.icon} {item.factor}</div>
                <div style={{ color: '#8B8B96', fontSize: 13 }}>{item.rule}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      }

      {/* Text Color Strategies */}
      {visible('colorstrat') && <div style={S.card}>
        <h3 style={S.sectionTitle}>🎨 Text Color Strategies</h3>
        <div style={S.quoteBox}>
          "White text with black stroke/outline works on any background — it's the safe fallback."
          <div style={{ ...S.sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
        <div style={{ marginTop: 16 }}>
          {textStrategies.map((s, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 14, padding: '14px',
              background: 'rgba(255,255,255,0.02)', border: '1px solid #2A2A30', borderRadius: 2, marginBottom: 8,
            }}>
              <div style={{ display: 'flex', gap: 4, minWidth: 52 }}>
                {s.colors.map((c, j) => (
                  <div key={j} style={{
                    width: 24, height: 24, borderRadius: 2, background: c,
                    border: (c === '#FFFFFF' || c === '#000000') ? '1px solid #444' : 'none',
                  }} />
                ))}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{s.name}</span>
                  <span style={{
                    ...S.pill, marginRight: 0, marginBottom: 0,
                    background: s.reliability === 'S-Tier' ? 'rgba(74,222,128,0.12)' : 'rgba(234,179,8,0.12)',
                    color: s.reliability === 'S-Tier' ? '#4ade80' : accent,
                  }}>{s.reliability}</span>
                </div>
                <div style={{ color: '#8B8B96', fontSize: 13 }}>{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={S.tipBox}>
          <strong>💡 Currently trending:</strong> Black text on yellow box is performing especially well right now. Colin & Samir and Corridor Crew both use yellow text/box as their visual signature.
          <div style={{ ...S.sourceTag, marginTop: 6 }}>— vidIQ 2025</div>
        </div>
      </div>

      }

      {/* Text Placement & Danger Zones */}
      {visible('placement') && <div style={S.card}>
        <h3 style={S.sectionTitle}>📍 Placement & Danger Zones</h3>
        <div style={{
          position: 'relative', width: '100%', maxWidth: 480, aspectRatio: '16/9',
          background: '#0D0D0F', border: '1px solid #2A2A30', borderRadius: 2, margin: '0 auto 16px', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: 8, left: 8, right: 8, bottom: '33%',
            border: '2px dashed rgba(74,222,128,0.4)', borderRadius: 2,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: 'rgba(74,222,128,0.6)', fontSize: 14, fontWeight: 600 }}>✅ SAFE ZONE — Top ⅔</span>
          </div>
          <div style={{
            position: 'absolute', bottom: 8, right: 8, background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.4)', borderRadius: 2, padding: '4px 8px', fontSize: 11, color: '#ef4444',
          }}>⏱️ 12:34</div>
          <div style={{
            position: 'absolute', bottom: 8, left: 8, background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.4)', borderRadius: 2, padding: '4px 8px', fontSize: 11, color: '#ef4444',
          }}>📋 Watch Later</div>
        </div>
        <div>
          {dangerZones.map((d, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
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
        <div style={{ ...S.quoteBox, marginTop: 16 }}>
          "Avoid the bottom-right corner — the video duration badge covers it."
          <div style={{ ...S.sourceTag, marginTop: 8 }}>— vidIQ 2025 Thumbnail Masterclass</div>
        </div>
      </div>

      }

      {/* Branding with Text */}
      {visible('branding') && <div style={S.card}>
        <h3 style={S.sectionTitle}>🏷️ Text as Branding</h3>
        <p style={{ color: '#8B8B96', fontSize: 14, margin: '0 0 16px 0', lineHeight: 1.6 }}>
          Consistent text styling IS your brand. Not logos — recognizable visual patterns.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {brandExamples.map((ex, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #2A2A30', borderRadius: 2, padding: '14px' }}>
              <div style={{ width: 32, height: 4, borderRadius: 2, background: ex.color, marginBottom: 10 }} />
              <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{ex.channel}</div>
              <div style={{ color: '#8B8B96', fontSize: 12 }}>{ex.style}</div>
            </div>
          ))}
        </div>
        <div style={S.tipBox}>
          <strong>💡 Good branding:</strong> Consistent font + consistent colors + consistent composition. Bad branding: slapping a logo on your thumbnail.
          <div style={{ ...S.sourceTag, marginTop: 6 }}>— vidIQ 2025</div>
        </div>
      </div>

      }

      {/* Mobile Test Reminder */}
      {visible('mobile') && <div style={{ ...S.card, background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)' }}>
        <h3 style={{ ...S.sectionTitle, color: '#ef4444' }}>📱 The Mobile Test</h3>
        <div style={S.quoteBox}>
          "70% of YouTube is watched on mobile. What looks great on your 27" monitor might be unreadable on a phone."
          <div style={{ ...S.sourceTag, marginTop: 8 }}>— vidIQ 2025</div>
        </div>
        <p style={{ color: '#EAEAF0', fontSize: 14, lineHeight: 1.6, margin: '12px 0 0 0' }}>
          <strong>Always test at 120–160px wide</strong> — that's the actual thumbnail size on mobile. If your text isn't readable at that size, it doesn't exist.
        </p>
      </div>

      }

      {q && matchCount === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#8B8B96', fontSize: 14 }}>
          No sections match "<strong style={{ color: '#EAEAF0' }}>{search}</strong>"
        </div>
      )}

      <RelatedTools links={[
        { tab: 'synergy', label: 'Title+Thumbnail Synergy', icon: '🔗', reason: 'Don\'t repeat your title in the thumbnail' },
        { tab: 'colorcombos', label: 'Color Combos', icon: '🎨', reason: 'Text color contrast matters' },
        { tab: 'platform', label: 'Platform Guide', icon: '📱', reason: 'Text readability by device' },
      ]} />
    </div>
  )
}

export default TextGuide
