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

const combos = [
  {
    name: 'Black + White + Yellow',
    colors: ['#000000', '#FFFFFF', '#FFD700'],
    why: 'Maximum contrast with a warm attention-grabbing accent. The most reliable combo on YouTube.',
    use: 'Universal — works for any niche. Great for bold text overlays.',
    tier: 'S-Tier',
  },
  {
    name: 'Black + White + Red',
    colors: ['#000000', '#FFFFFF', '#E53935'],
    why: 'Red triggers urgency and importance. High emotional response.',
    use: 'Drama, news, warnings, reaction content, competitive topics.',
    tier: 'S-Tier',
  },
  {
    name: 'Black + White + Green',
    colors: ['#000000', '#FFFFFF', '#43A047'],
    why: 'Green signals money, growth, and positivity. Clean contrast.',
    use: 'Finance, investing, business, success stories, eco/health content.',
    tier: 'S-Tier',
  },
  {
    name: 'Blue + Orange',
    colors: ['#1565C0', '#FF8F00'],
    why: 'Complementary colors — maximum visual tension. Used in Hollywood movie posters for decades.',
    use: 'Tech, travel, adventure, anything that needs cinematic energy.',
    tier: 'A-Tier',
  },
  {
    name: 'Black + Orange',
    colors: ['#1A1A1A', '#FF6D00'],
    why: 'Dark background makes orange pop aggressively. High energy feel.',
    use: 'Gaming, sports, action content, product launches.',
    tier: 'A-Tier',
  },
  {
    name: 'Blue + Yellow',
    colors: ['#1565C0', '#FFD600'],
    why: 'Warm/cool contrast that feels inviting and trustworthy.',
    use: 'Education, tutorials, explainers, family content.',
    tier: 'A-Tier',
  },
  {
    name: 'Green + Purple',
    colors: ['#2E7D32', '#7B1FA2'],
    why: 'Emerging trend — stands out because few creators use it. Novel pairing.',
    use: 'Unique positioning, creative content, standing out in saturated niches.',
    tier: 'B-Tier (Emerging)',
  },
  {
    name: 'Green Grass + Blue Sky + Accent',
    colors: ['#4CAF50', '#42A5F5', '#FF5722'],
    why: 'Natural outdoor palette with a pop of color. Feels real and inviting.',
    use: 'Outdoor, travel, sports, lifestyle, vlog content.',
    tier: 'A-Tier',
  },
]

const textStrategies = [
  {
    label: 'White text + Black stroke',
    preview: { bg: 'linear-gradient(135deg, #2196F3, #E91E63)', text: '#FFFFFF', stroke: true },
    note: 'Works on ANY background. The safest option.',
  },
  {
    label: 'Black text + Yellow box',
    preview: { bg: '#FFD600', text: '#000000', stroke: false },
    note: 'Currently performing well. High contrast, easy to read at small sizes.',
  },
  {
    label: 'White text + Black box',
    preview: { bg: '#1A1A1A', text: '#FFFFFF', stroke: false },
    note: 'Clean, professional. Works when you need text on busy backgrounds.',
  },
  {
    label: 'White text + Outer glow',
    preview: { bg: 'linear-gradient(135deg, #333, #555)', text: '#FFFFFF', glow: true },
    note: 'Fuzzy drop shadow all around. Softer than hard stroke.',
  },
]

const contrastPrinciple = {
  title: 'The Contrast Principle',
  insight: 'Would your thumbnail stand out if the entire feed was filled with the opposite style? A bright thumbnail in a sea of dark ones wins. A dark, moody thumbnail among bright ones wins.',
  source: 'vidIQ',
}

const Swatch = ({ colors, size = 40 }) => (
  <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
    {colors.map((c, i) => (
      <div key={i} style={{
        width: size,
        height: size,
        background: c,
        borderRadius: 4,
        border: c === '#FFFFFF' || c === '#FFD600' ? '1px solid #3A3A44' : '1px solid transparent',
      }} />
    ))}
  </div>
)

const TierBadge = ({ tier }) => {
  const colors = {
    'S-Tier': { bg: 'rgba(234,179,8,0.15)', color: accent },
    'A-Tier': { bg: 'rgba(76,175,80,0.15)', color: '#66BB6A' },
    'B-Tier (Emerging)': { bg: 'rgba(171,71,188,0.15)', color: '#CE93D8' },
  }
  const c = colors[tier] || colors['A-Tier']
  return (
    <span style={{ ...pill, background: c.bg, color: c.color }}>{tier}</span>
  )
}

const TextPreview = ({ strategy }) => {
  const { preview, label, note } = strategy
  return (
    <div style={{
      background: '#141416',
      border: '1px solid #2A2A30',
      borderRadius: 2,
      padding: 16,
      marginBottom: 12,
    }}>
      <div style={{
        background: preview.bg,
        borderRadius: 4,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
      }}>
        <span style={{
          fontSize: 22,
          fontWeight: 800,
          color: preview.text,
          textShadow: preview.stroke
            ? '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
            : preview.glow ? '0 0 8px rgba(0,0,0,0.8), 0 0 16px rgba(0,0,0,0.4)' : 'none',
          padding: '4px 12px',
          borderRadius: 3,
          ...(preview.bg.startsWith('#') ? {} : {}),
        }}>
          SAMPLE TEXT
        </span>
      </div>
      <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#8A8A94', fontSize: 13 }}>{note}</div>
    </div>
  )
}

const ColorCombosGuide = () => {
  const [expanded, setExpanded] = useState(null)

  return (
    <div>
      <div style={card}>
        <h2 style={sectionTitle}>🎨 Proven Color Combinations</h2>
        <p style={{ color: '#8A8A94', fontSize: 14, margin: '0 0 8px 0' }}>
          These palettes are backed by performance data from top-performing YouTube thumbnails.
        </p>
        <p style={sourceTag}>Source: vidIQ 2025 Thumbnail Masterclass</p>

        <div style={{ marginTop: 20 }}>
          {combos.map((combo, i) => (
            <div
              key={i}
              onClick={() => setExpanded(expanded === i ? null : i)}
              style={{
                background: '#141416',
                border: '1px solid #2A2A30',
                borderRadius: 2,
                padding: '16px 20px',
                marginBottom: 8,
                cursor: 'pointer',
                transition: 'border-color 150ms ease',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#3A3A44'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#2A2A30'}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <Swatch colors={combo.colors} size={32} />
                  <span style={{ color: '#EAEAF0', fontSize: 15, fontWeight: 600 }}>{combo.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <TierBadge tier={combo.tier} />
                  <span style={{ color: '#5A5A64', fontSize: 18, transition: 'transform 200ms', transform: expanded === i ? 'rotate(180deg)' : 'rotate(0)' }}>▾</span>
                </div>
              </div>

              {expanded === i && (
                <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #2A2A30' }}>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ color: accent, fontSize: 12, fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Why it works</div>
                    <div style={{ color: '#CDCDD4', fontSize: 14, lineHeight: 1.6 }}>{combo.why}</div>
                  </div>
                  <div>
                    <div style={{ color: accent, fontSize: 12, fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Best for</div>
                    <div style={{ color: '#CDCDD4', fontSize: 14, lineHeight: 1.6 }}>{combo.use}</div>
                  </div>
                  {/* Simulated thumbnail preview */}
                  <div style={{ marginTop: 16 }}>
                    <div style={{ color: '#5A5A64', fontSize: 12, marginBottom: 6 }}>Preview</div>
                    <div style={{
                      width: '100%',
                      height: 100,
                      borderRadius: 4,
                      background: `linear-gradient(135deg, ${combo.colors[0]} 0%, ${combo.colors[0]} 50%, ${combo.colors.length > 2 ? combo.colors[2] : combo.colors[1]} 50%, ${combo.colors.length > 2 ? combo.colors[2] : combo.colors[1]} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                    }}>
                      <span style={{
                        fontSize: 20,
                        fontWeight: 800,
                        color: combo.colors.includes('#FFFFFF') ? '#FFFFFF' : combo.colors[1],
                        textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
                        letterSpacing: 1,
                      }}>
                        YOUR TITLE
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contrast Principle */}
      <div style={card}>
        <h2 style={sectionTitle}>⚡ {contrastPrinciple.title}</h2>
        <div style={quoteBox}>
          "{contrastPrinciple.insight}"
        </div>
        <p style={sourceTag}>— {contrastPrinciple.source}</p>

        <div style={{
          marginTop: 20,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 12,
        }}>
          <div style={{
            background: '#141416',
            border: '1px solid #2A2A30',
            borderRadius: 2,
            padding: 16,
          }}>
            <div style={{ color: accent, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>In a dark feed...</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['#2A2A30', '#2A2A30', '#FFD600', '#2A2A30'].map((c, i) => (
                <div key={i} style={{
                  flex: 1, height: 48, background: c, borderRadius: 3,
                  border: c === '#FFD600' ? `2px solid ${accent}` : '1px solid #3A3A44',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {c === '#FFD600' && <span style={{ fontSize: 10, fontWeight: 700 }}>YOU</span>}
                </div>
              ))}
            </div>
            <div style={{ color: '#8A8A94', fontSize: 12, marginTop: 8 }}>→ Go bright. Stand out.</div>
          </div>
          <div style={{
            background: '#141416',
            border: '1px solid #2A2A30',
            borderRadius: 2,
            padding: 16,
          }}>
            <div style={{ color: accent, fontSize: 13, fontWeight: 600, marginBottom: 8 }}>In a bright feed...</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['#E0E0E0', '#1A1A2E', '#E0E0E0', '#E0E0E0'].map((c, i) => (
                <div key={i} style={{
                  flex: 1, height: 48, background: c, borderRadius: 3,
                  border: c === '#1A1A2E' ? `2px solid ${accent}` : '1px solid #CCC',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {c === '#1A1A2E' && <span style={{ fontSize: 10, fontWeight: 700, color: '#FFF' }}>YOU</span>}
                </div>
              ))}
            </div>
            <div style={{ color: '#8A8A94', fontSize: 12, marginTop: 8 }}>→ Go dark. Stand out.</div>
          </div>
        </div>
      </div>

      {/* Text Color Strategies */}
      <div style={card}>
        <h2 style={sectionTitle}>🔤 Text Color Strategies</h2>
        <p style={{ color: '#8A8A94', fontSize: 14, margin: '0 0 4px 0' }}>
          Most reliable text color: <strong style={{ color: '#EAEAF0' }}>White</strong>. Problem: won't show on white backgrounds. Solutions below.
        </p>
        <p style={{ ...sourceTag, marginBottom: 20 }}>Source: vidIQ 2025 Thumbnail Masterclass</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {textStrategies.map((s, i) => (
            <TextPreview key={i} strategy={s} />
          ))}
        </div>

        <div style={{ ...quoteBox, marginTop: 16 }}>
          "Safe fallback: White text with black stroke/outline works on any background."
        </div>
        <p style={sourceTag}>— vidIQ</p>
      </div>

      {/* Quick Tips */}
      <div style={card}>
        <h2 style={sectionTitle}>💡 Color Quick Tips</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {[
            { tip: 'Limit your palette to 2-3 colors max', why: 'More colors = visual noise = scroll past' },
            { tip: 'Use one bold accent color for your focal point', why: 'Draws the eye to the most important element' },
            { tip: 'Check your thumbnail in dark mode AND light mode', why: 'YouTube users split between both' },
            { tip: 'Complementary colors (opposite on color wheel) create maximum tension', why: 'Blue+Orange, Red+Green, Purple+Yellow' },
            { tip: 'Desaturated backgrounds make saturated subjects pop', why: 'The eye goes to the most vivid element' },
            { tip: "Study your niche's feed — then do the opposite", why: "If everyone uses blue, you use orange" },
          ].map((item, i) => (
            <div key={i} style={{
              background: '#141416',
              border: '1px solid #2A2A30',
              borderRadius: 2,
              padding: '12px 16px',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
            }}>
              <span style={{ color: accent, fontSize: 16, marginTop: 1 }}>→</span>
              <div>
                <div style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600 }}>{item.tip}</div>
                <div style={{ color: '#8A8A94', fontSize: 13, marginTop: 2 }}>{item.why}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <RelatedTools links={[
        { tab: 'color', label: 'Color Analyzer', icon: '🔬', reason: 'Analyze your thumbnail\'s palette' },
        { tab: 'psychology', label: 'Color Psychology', icon: '🧠', reason: 'Why these combos work' },
        { tab: 'branding', label: 'Branding Guide', icon: '🏷️', reason: 'Integrate colors into your brand' },
      ]} />
    </div>
  )
}

export default ColorCombosGuide
