import RelatedTools from './RelatedTools'
import React, { useState } from 'react';
import Tooltip, { HelpBanner } from './Tooltip';
import { useIsMobile } from './useMediaQuery';

const PROVEN_COMBOS = [
  { name: 'Black + White + Yellow', colors: ['#000000', '#FFFFFF', '#FFD700'], note: 'Currently top-performing. Black text on yellow box is trending.', source: 'vidIQ 2025', tooltip: 'This combo works because yellow is the fastest color the eye processes, black provides maximum contrast for text readability, and white gives breathing room. It\'s dominating right now.' },
  { name: 'Black + White + Red', colors: ['#000000', '#FFFFFF', '#E53935'], note: 'Classic urgency combo. Red draws the eye instantly.', source: 'vidIQ 2025', tooltip: 'The OG YouTube thumbnail palette. Red triggers urgency and arousal. Use for drama, news, warnings, or anything time-sensitive.' },
  { name: 'Black + White + Green', colors: ['#000000', '#FFFFFF', '#43A047'], note: 'Great for money/growth/nature topics.', source: 'vidIQ 2025', tooltip: 'Green = money/growth in viewers\' minds. This combo is dominant in finance but works for any "results" or "transformation" content.' },
  { name: 'Blue + Orange', colors: ['#1565C0', '#FF8F00'], note: 'Complementary colors — maximum visual tension.', source: 'vidIQ 2025', tooltip: 'Complementary colors (opposite on the color wheel) create the strongest visual tension. Blue + orange is the most common complementary pair in film and design.' },
  { name: 'Black + Orange', colors: ['#000000', '#FF8F00'], note: 'Bold, energetic. Works well for tech and gaming.', source: 'vidIQ 2025', tooltip: 'Orange on black is high-energy without the aggression of red. Popular in gaming, tech, and entertainment niches.' },
  { name: 'Blue + Yellow', colors: ['#1565C0', '#FFD700'], note: 'High contrast, eye-catching. Popular in education.', source: 'vidIQ 2025', tooltip: 'Blue builds trust while yellow grabs attention. This near-complementary pair works especially well for educational and explainer content.' },
  { name: 'Green + Purple', colors: ['#43A047', '#9C27B0'], note: 'Emerging trend — stands out because few use it.', source: 'vidIQ 2025', tooltip: 'This combo is gaining traction specifically because it\'s uncommon. In a sea of red+black and blue+orange thumbnails, green+purple pops immediately.' },
  { name: 'Green + Blue + Accent', colors: ['#43A047', '#42A5F5', '#FF5722'], note: 'Natural background (grass/sky) with a pop of color.', source: 'vidIQ 2025', tooltip: 'Use nature/outdoors as your background (free color), then add a bright accent element. The orange accent creates a focal point against the cool tones.' },
];

const TEXT_STRATEGIES = [
  { method: 'White text + black stroke', bg: '#666', text: '#FFFFFF', stroke: true, desc: 'Works on any background. Safe fallback.', tooltip: 'The universal safe choice. Black stroke ensures readability on literally any background — light, dark, busy, or plain. If in doubt, use this.', tipSource: 'vidIQ 2025' },
  { method: 'White text + black box', bg: '#000', text: '#FFFFFF', stroke: false, desc: 'High readability. Clean look.', tooltip: 'Semi-transparent black box behind white text. Clean and professional. Works when you need guaranteed readability over a complex image.', tipSource: 'vidIQ 2025' },
  { method: 'Black text + yellow box', bg: '#FFD700', text: '#000000', stroke: false, desc: 'Currently performing well. Very eye-catching.', tooltip: 'This is the current top performer. The yellow box acts as both a text background AND an attention magnet. Black text on yellow has the highest readability score of any color combo.', tipSource: 'vidIQ 2025' },
  { method: 'Black text + white box', bg: '#FFFFFF', text: '#000000', stroke: false, desc: 'Classic, clean. Good for professional niches.', tooltip: 'Simple and effective. Looks professional. Best for business, education, and tutorial niches where you want to signal credibility over hype.', tipSource: 'vidIQ 2025' },
  { method: 'Outer glow (fuzzy shadow)', bg: '#444', text: '#FFFFFF', glow: true, desc: 'Fuzzy drop shadow all around. Works on busy backgrounds.', tooltip: 'A diffused shadow around each letter creates a "halo" effect that separates text from any background. Subtler than a stroke but equally effective on busy images.', tipSource: 'vidIQ 2025' },
];

const COLOR_PSYCHOLOGY = [
  { color: '#E53935', name: 'Red', emotions: 'Urgency, excitement, danger, passion', bestFor: 'Breaking news, drama, warnings, "STOP" hooks', avoid: 'Calm/educational content', tooltip: 'Red is the highest-arousal color — it literally increases heart rate. MrBeast uses red sparingly for maximum impact. Pair with white text for readability.', tipSource: 'vidIQ 2025' },
  { color: '#FF8F00', name: 'Orange', emotions: 'Energy, enthusiasm, warmth, fun', bestFor: 'Tech, gaming, entertainment, calls-to-action', avoid: 'Serious/somber topics', tooltip: 'Orange sits between red\'s urgency and yellow\'s optimism. It\'s underused on YouTube which means it stands out more in most feeds.', tipSource: 'vidIQ 2025' },
  { color: '#FFD700', name: 'Yellow', emotions: 'Optimism, attention, caution, happiness', bestFor: 'Highlights, money topics, attention-grabbing text boxes', avoid: 'Hard to read as text on white', tooltip: 'Black text on yellow box is currently the top-performing text treatment on YouTube. Yellow demands attention because it\'s the color the human eye processes fastest.', tipSource: 'vidIQ 2025' },
  { color: '#43A047', name: 'Green', emotions: 'Growth, money, nature, success, safety', bestFor: 'Finance, investing, eco, health, "results" content', avoid: 'Oversaturated in finance niche', tooltip: 'Green signals "go" and "money" subconsciously. If your niche is saturated with green, consider pairing with purple for differentiation.', tipSource: 'vidIQ 2025' },
  { color: '#1565C0', name: 'Blue', emotions: 'Trust, calm, authority, professionalism', bestFor: 'Education, tech, business, tutorials', avoid: 'Can feel cold/corporate if overused', tooltip: 'Blue is YouTube\'s own brand color — so pure blue can blend into the UI. Use navy or electric blue instead, and always pair with a warm accent.', tipSource: 'Paddy Galloway' },
  { color: '#9C27B0', name: 'Purple', emotions: 'Luxury, creativity, mystery, premium', bestFor: 'Premium content, creative niches, standing out', avoid: 'Can feel garish if mismatched', tooltip: 'Purple is rare in most niches, making it an instant differentiator. Green + purple is an emerging high-performance combo precisely because so few use it.', tipSource: 'vidIQ 2025' },
  { color: '#000000', name: 'Black', emotions: 'Power, elegance, mystery, sophistication', bestFor: 'Backgrounds, text, contrast element', avoid: 'All-black thumbnails disappear in dark mode', tooltip: 'YouTube has dark mode — an all-black thumbnail vanishes. Always include at least one high-contrast element. Black works best as a background for bright text/objects.', tipSource: 'vidIQ 2025' },
  { color: '#FFFFFF', name: 'White', emotions: 'Clean, minimal, modern, space', bestFor: 'Text, backgrounds, breathing room', avoid: 'Gets lost on YouTube\'s white surfaces', tooltip: 'White space is powerful for directing focus — but YouTube\'s light mode background is white, so pure white edges disappear. Add a subtle border or shadow.', tipSource: 'vidIQ 2025' },
];

const swatch = (color, size = 32) => ({
  width: size,
  height: size,
  borderRadius: 4,
  background: color,
  border: '1px solid rgba(255,255,255,0.15)',
  display: 'inline-block',
  flexShrink: 0,
});

const card = {
  background: 'var(--bg-card, #1B1B1F)',
  border: '1px solid var(--border-subtle, #2a2a2e)',
  borderRadius: 8,
  padding: 20,
  marginBottom: 16,
};

const heading = {
  fontFamily: 'var(--font-primary, "Bebas Neue", sans-serif)',
  color: '#B58AF6',
  fontSize: 20,
  marginBottom: 12,
  letterSpacing: 1,
};

const subHeading = {
  color: '#ccc',
  fontSize: 14,
  marginBottom: 16,
  lineHeight: 1.5,
};

const tag = (bg) => ({
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 4,
  fontSize: 11,
  background: bg || 'rgba(181,138,246,0.15)',
  color: '#B58AF6',
  marginRight: 6,
});

export default function ColorAnalyzer() {
  const [activeSection, setActiveSection] = useState('combos');
  const [selectedCombo, setSelectedCombo] = useState(null);
  const isMobile = useIsMobile();
  const [nicheColor, setNicheColor] = useState('#1565C0');

  const sections = [
    { id: 'combos', label: '🎨 Proven Combos' },
    { id: 'psychology', label: '🧠 Color Psychology' },
    { id: 'text', label: '✏️ Text Strategies' },
    { id: 'contrast', label: '⚡ Contrast Checker' },
  ];

  const tabStyle = (active) => ({
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
    background: active ? '#B58AF6' : 'rgba(255,255,255,0.06)',
    color: active ? '#000' : '#999',
    transition: 'all 0.2s',
  });

  return (
    <div>
      <HelpBanner
        storageKey="color-intro"
        text="Color is the #1 factor in catching attention in the feed. Pick colors that contrast with YouTube's white (light mode) and dark grey (dark mode) backgrounds. Complementary colors (opposite on the color wheel) create the strongest pop."
        icon="🎨"
      />

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {sections.map(s => (
          <button key={s.id} style={tabStyle(activeSection === s.id)} onClick={() => setActiveSection(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      {activeSection === 'combos' && (
        <div>
          <p style={subHeading}>
            These color combinations are proven performers on YouTube thumbnails.
            <span style={tag()}> Source: vidIQ 2025 Masterclass</span>
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {PROVEN_COMBOS.map((combo, i) => (
              <div
                key={i}
                style={{
                  ...card,
                  marginBottom: 0,
                  cursor: 'pointer',
                  borderColor: selectedCombo === i ? '#B58AF6' : 'var(--border-subtle, #2a2a2e)',
                  transition: 'border-color 0.2s',
                }}
                onClick={() => setSelectedCombo(selectedCombo === i ? null : i)}
              >
                <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' }}>
                  {combo.colors.map((c, j) => <div key={j} style={swatch(c, 28)} />)}
                  <span style={{ color: '#eee', fontSize: 14, fontWeight: 600, marginLeft: 4 }}>{combo.name}</span>
                  <Tooltip text={combo.tooltip} source={combo.source} />
                </div>
                {/* Preview bar */}
                <div style={{ height: 40, borderRadius: 4, display: 'flex', overflow: 'hidden', marginBottom: 10 }}>
                  {combo.colors.map((c, j) => (
                    <div key={j} style={{ flex: 1, background: c }} />
                  ))}
                </div>
                {selectedCombo === i && (
                  <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.5 }}>
                    <p style={{ margin: '0 0 6px' }}>{combo.note}</p>
                    <span style={tag()}>{combo.source}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div style={{ ...card, marginTop: 16, background: 'rgba(181,138,246,0.06)' }}>
            <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6 }}>
              💡 <strong style={{ color: '#ccc' }}>Safe fallback:</strong> White text with black stroke/outline works on any background.
              <br />
              💡 <strong style={{ color: '#ccc' }}>Contrast trick:</strong> If everyone in your niche uses dark thumbnails, go bright. If they're all bright, go dark. — <em>Paddy Galloway</em>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'psychology' && (
        <div>
          <p style={subHeading}>What each color communicates to viewers — use this to match your thumbnail's emotional intent.</p>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))', gap: 12 }}>
            {COLOR_PSYCHOLOGY.map((cp, i) => (
              <div key={i} style={card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <div style={swatch(cp.color, 36)} />
                  <span style={{ color: '#eee', fontSize: 16, fontWeight: 700 }}>{cp.name}</span>
                  <Tooltip text={cp.tooltip} source={cp.tipSource} />
                </div>
                <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6 }}>
                  <div style={{ marginBottom: 6 }}>
                    <strong style={{ color: '#ccc' }}>Emotions:</strong> {cp.emotions}
                  </div>
                  <div style={{ marginBottom: 6 }}>
                    <span style={tag('rgba(67,160,71,0.15)')}>
                      <span style={{ color: '#66BB6A' }}>✓ Best for:</span>
                    </span>{' '}
                    {cp.bestFor}
                  </div>
                  <div>
                    <span style={tag('rgba(229,57,53,0.15)')}>
                      <span style={{ color: '#EF5350' }}>✗ Watch out:</span>
                    </span>{' '}
                    {cp.avoid}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'text' && (
        <div>
          <p style={subHeading}>
            Text readability is critical — viewers give you under 1 second. These are proven text treatments.
            <span style={tag()}> Source: vidIQ 2025</span>
          </p>
          {TEXT_STRATEGIES.map((ts, i) => (
            <div key={i} style={{ ...card, display: 'flex', gap: 16, alignItems: 'center', flexDirection: isMobile ? 'column' : 'row' }}>
              {/* Preview */}
              <div style={{
                width: 180, height: 64, borderRadius: 6, background: ts.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <span style={{
                  color: ts.text, fontSize: 20, fontWeight: 800,
                  fontFamily: 'Arial, sans-serif',
                  ...(ts.stroke ? { WebkitTextStroke: '1.5px #000', textShadow: '2px 2px 0 #000' } : {}),
                  ...(ts.glow ? { textShadow: '0 0 8px rgba(255,255,255,0.8), 0 0 16px rgba(255,255,255,0.4)' } : {}),
                }}>
                  SAMPLE
                </span>
              </div>
              <div>
                <div style={{ color: '#eee', fontSize: 14, fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center' }}>{ts.method}<Tooltip text={ts.tooltip} source={ts.tipSource} /></div>
                <div style={{ color: '#aaa', fontSize: 13 }}>{ts.desc}</div>
              </div>
            </div>
          ))}
          <div style={{ ...card, background: 'rgba(181,138,246,0.06)' }}>
            <div style={heading}>📏 Text Rules</div>
            <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.8 }}>
              • <strong style={{ color: '#ccc' }}>Word count:</strong> 1-6 words max. More words = must be extremely readable.<br />
              • <strong style={{ color: '#ccc' }}>Font:</strong> Sans-serif only (Roboto, Helvetica, Montserrat, Poppins, Gotham). No decorative fonts.<br />
              • <strong style={{ color: '#ccc' }}>Condensed fonts</strong> (Anton, Impact) to fit more text in tight space.<br />
              • <strong style={{ color: '#ccc' }}>Avoid:</strong> Bottom-right corner — video duration badge covers it.<br />
              • <strong style={{ color: '#ccc' }}>Safe zone:</strong> Top two-thirds of the thumbnail.<br />
              • <strong style={{ color: '#ccc' }}>Hierarchy:</strong> Size → Weight → Contrast → Effects → Spacing
            </div>
          </div>
        </div>
      )}

      {activeSection === 'contrast' && (
        <div>
          <p style={subHeading}>
            The #1 rule: your thumbnail must contrast with the feed around it. If your niche looks one way, go the other.
            <span style={tag()}> Source: Paddy Galloway</span>
          </p>
          <div style={card}>
            <div style={heading}>⚡ Feed Contrast Test</div>
            <p style={{ color: '#aaa', fontSize: 13, marginBottom: 16, lineHeight: 1.5 }}>
              Pick the dominant color in your niche's thumbnails. We'll show you what would stand out against it.
            </p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
              <label style={{ color: '#ccc', fontSize: 13 }}>Your niche's dominant color:</label>
              <input
                type="color"
                value={nicheColor}
                onChange={e => setNicheColor(e.target.value)}
                style={{ width: 48, height: 36, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'transparent' }}
              />
              <div style={swatch(nicheColor, 36)} />
            </div>
            {/* Simulated feed */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{ width: isMobile ? 64 : 120, height: isMobile ? 36 : 68, borderRadius: 4, background: nicheColor, opacity: 0.7 + (i * 0.05) }} />
              ))}
              <div style={{
                width: isMobile ? 64 : 120, height: isMobile ? 36 : 68, borderRadius: 4,
                background: invertColor(nicheColor),
                border: '2px solid #B58AF6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: nicheColor, fontSize: 11, fontWeight: 800 }}>YOU</span>
              </div>
              {[...Array(3)].map((_, i) => (
                <div key={i + 4} style={{ width: isMobile ? 64 : 120, height: isMobile ? 36 : 68, borderRadius: 4, background: nicheColor, opacity: 0.7 + (i * 0.05) }} />
              ))}
            </div>
            <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6 }}>
              <strong style={{ color: '#ccc' }}>Your contrast color:</strong>{' '}
              <span style={{ ...swatch(invertColor(nicheColor), 14), verticalAlign: 'middle', marginRight: 6 }} />
              {invertColor(nicheColor)}
              <br /><br />
              💡 This isn't about using the exact opposite — it's about <em>being different</em>. If all coding thumbnails are dark blue, a bright yellow thumbnail wins.
              <br />
              ⚠️ Trends shift. What works now might saturate later. Keep watching your niche.
            </div>
          </div>
          <div style={card}>
            <div style={heading}>🌗 Dark Mode Check</div>
            <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6 }}>
              YouTube has dark mode. Your thumbnail appears on white <em>and</em> dark backgrounds.
              <br /><br />
              • <strong style={{ color: '#E53935' }}>All-black thumbnails</strong> disappear in dark mode<br />
              • <strong style={{ color: '#E53935' }}>All-white thumbnails</strong> disappear in light mode<br />
              • <strong style={{ color: '#66BB6A' }}>Always have a visible border/contrast element</strong> that works on both
            </div>
          </div>
        </div>
      )}
      <RelatedTools links={[
        { tab: 'colorcombos', label: 'Color Combos Guide', icon: '🎨', reason: 'Proven color palettes that pop' },
        { tab: 'feedtest', label: 'Feed Test Simulator', icon: '📱', reason: 'See if your colors stand out in feed' },
        { tab: 'psychology', label: 'Color Psychology', icon: '🧠', reason: 'Why certain colors trigger clicks' },
      ]} />
    </div>
  );
}

function invertColor(hex) {
  const r = 255 - parseInt(hex.slice(1, 3), 16);
  const g = 255 - parseInt(hex.slice(3, 5), 16);
  const b = 255 - parseInt(hex.slice(5, 7), 16);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
