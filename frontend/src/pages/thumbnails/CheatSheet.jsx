import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const cardStyle = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
}

const tagStyle = (color) => ({
  display: 'inline-block',
  background: color + '22',
  color: color,
  fontSize: 11,
  fontWeight: 700,
  padding: '3px 8px',
  borderRadius: 6,
  marginLeft: 8,
  letterSpacing: 0.5,
  textTransform: 'uppercase',
})

const ruleStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 12,
  padding: '10px 0',
  borderBottom: '1px solid var(--border-subtle)',
}

const iconCircle = (emoji) => (
  <span style={{
    fontSize: 20,
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#B58AF622',
    borderRadius: 8,
    flexShrink: 0,
  }}>{emoji}</span>
)

const Section = ({ title, icon, color, children }) => (
  <div style={{ ...cardStyle }}>
    <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ color: color || '#B58AF6' }}>{title}</span>
    </h3>
    {children}
  </div>
)

const Rule = ({ emoji, rule, detail, source }) => (
  <div style={ruleStyle}>
    {iconCircle(emoji)}
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 600, fontSize: 14, color: '#E0E0E0', marginBottom: 2 }}>{rule}</div>
      <div style={{ fontSize: 13, color: '#888' }}>{detail}</div>
      {source && <div style={{ fontSize: 11, color: '#666', marginTop: 3, fontStyle: 'italic' }}>— {source}</div>}
    </div>
  </div>
)

const DosDonts = ({ dos, donts }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
    <div>
      <div style={{ fontWeight: 700, fontSize: 13, color: '#4ade80', marginBottom: 8 }}>✅ DO</div>
      {dos.map((d, i) => (
        <div key={i} style={{ fontSize: 13, color: '#aaa', padding: '4px 0', display: 'flex', gap: 6 }}>
          <span style={{ color: '#4ade80' }}>•</span> {d}
        </div>
      ))}
    </div>
    <div>
      <div style={{ fontWeight: 700, fontSize: 13, color: '#f87171', marginBottom: 8 }}>❌ DON'T</div>
      {donts.map((d, i) => (
        <div key={i} style={{ fontSize: 13, color: '#aaa', padding: '4px 0', display: 'flex', gap: 6 }}>
          <span style={{ color: '#f87171' }}>•</span> {d}
        </div>
      ))}
    </div>
  </div>
)

const QuickNumber = ({ number, label, detail }) => (
  <div style={{
    background: '#B58AF612',
    border: '1px solid #B58AF633',
    borderRadius: 10,
    padding: '14px 16px',
    textAlign: 'center',
  }}>
    <div style={{ fontSize: 28, fontWeight: 800, color: '#B58AF6', fontFamily: 'var(--font-display, var(--font-primary))' }}>{number}</div>
    <div style={{ fontSize: 13, fontWeight: 600, color: '#E0E0E0', marginTop: 2 }}>{label}</div>
    <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>{detail}</div>
  </div>
)

const CheatSheet = () => {
  const [expandedSection, setExpandedSection] = useState(null)
  const [search, setSearch] = useState('')

  const q = search.trim().toLowerCase()

  const matchText = (...texts) => {
    if (!q) return true
    return texts.some(t => t && t.toLowerCase().includes(q))
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700 }}>
          📋 Quick Reference Cheat Sheet
        </h2>
        <p style={{ fontSize: 14, color: '#888', margin: 0 }}>
          Every key thumbnail principle on one page — sourced from MrBeast's team, Paddy Galloway, vidIQ, and YouTube's Sr Director of Growth
        </p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          placeholder="Search cheat sheet... (e.g. contrast, mobile, text)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 8,
            color: '#E0E0E0',
            fontSize: 14,
            outline: 'none',
            boxSizing: 'border-box',
          }}
          onFocus={e => e.target.style.borderColor = '#B58AF6'}
          onBlur={e => e.target.style.borderColor = 'var(--border-subtle)'}
        />
        {q && (
          <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
            Filtering for "{search.trim()}"
          </div>
        )}
      </div>

      {/* Key Numbers */}
      {(() => {
        const nums = [
          { number: '≤ 3', label: 'Elements Max', detail: 'More = cognitive overload' },
          { number: '3-5', label: 'Words Max', detail: '6 absolute ceiling' },
          { number: '70%', label: 'Mobile Views', detail: 'Always test small size' },
          { number: '50+', label: 'Concepts First', detail: "MrBeast's ideation rule" },
          { number: '30s', label: 'Deliver Promise', detail: 'Match thumb to intro' },
          { number: '50K+', label: 'Test Impressions', detail: 'Before judging results' },
        ].filter(n => matchText(n.number, n.label, n.detail))
        return nums.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
            {nums.map((n, i) => <QuickNumber key={i} {...n} />)}
          </div>
        )
      })()}

      {/* Core Frameworks */}
      {(() => {
        const rules = [
          { emoji: '3️⃣', rule: "The 3 C's — Catch, Convey, Create", detail: 'Catch the eye → Convey the idea → Create curiosity. Every thumbnail must do all three.', source: 'vidIQ' },
          { emoji: '🎯', rule: 'CCN Fit — Core, Casual, New', detail: "Would this interest your biggest fan AND someone who's never seen your channel?", source: 'Paddy Galloway' },
          { emoji: '🤝', rule: 'Title + Thumbnail = Complementary Pair', detail: 'Never repeat the title in the thumbnail. They tell different parts of the same story.', source: 'vidIQ / Paddy Galloway' },
          { emoji: '⚡', rule: 'The Glance Test', detail: "Flash your thumbnail for a split second. If you can't instantly process it, it's too cluttered.", source: 'Paddy Galloway' },
        ].filter(r => matchText(r.rule, r.detail, r.source, 'core frameworks'))
        return rules.length > 0 && (
          <Section title="Core Frameworks" icon="🧠" color="#B58AF6">
            {rules.map((r, i) => <Rule key={i} {...r} />)}
            <div style={{ borderBottom: 'none' }} />
          </Section>
        )
      })()}

      {/* Design Rules */}
      {(() => {
        const rules = [
          { emoji: '🖼️', rule: '3-Element Rule', detail: 'Keep visual focus points to 3 or fewer. Multiple grouped items count as one.', source: 'Paddy Galloway' },
          { emoji: '🔲', rule: 'Negative Space Wins', detail: 'The thumbnail with the most empty space catches the eye in a cluttered feed.', source: 'vidIQ' },
          { emoji: '📐', rule: 'Rule of Thirds', detail: 'Place key elements on the third lines. Creates order, reduces clutter.', source: 'vidIQ' },
          { emoji: '✨', rule: 'Simplicity + Exaggeration', detail: 'Easy to understand at a glance, but pushed to the verge of believable/unbelievable.', source: 'Paddy Galloway' },
        ].filter(r => matchText(r.rule, r.detail, r.source, 'design essentials'))
        return rules.length > 0 && (
          <Section title="Design Essentials" icon="🎨" color="#eab308">
            {rules.map((r, i) => <Rule key={i} {...r} />)}
            <div style={{ borderBottom: 'none' }} />
          </Section>
        )
      })()}

      {/* Color Quick Ref */}
      {(() => {
        const rules = [
          { emoji: '🎨', rule: 'Proven Combos', detail: 'Black + White + Yellow/Green/Red. Blue + Orange (complementary). Yellow backgrounds for attention.', source: 'vidIQ' },
          { emoji: '🔴', rule: 'Color Psychology', detail: 'Red = urgency. Yellow = optimism. Blue = trust. Green = growth. Purple = premium.', source: 'vidIQ' },
          { emoji: '⚡', rule: 'Contrast is King', detail: 'High contrast between subject and background. If it all blends together, it fails.', source: 'All sources' },
          { emoji: '🔄', rule: 'Break the Pattern', detail: 'If every competitor uses dark blue, go bright yellow. Stand out from your feed neighbours.', source: 'vidIQ' },
        ].filter(r => matchText(r.rule, r.detail, r.source, 'color rules'))
        return rules.length > 0 && (
          <Section title="Color Rules" icon="🌈" color="#06b6d4">
            {rules.map((r, i) => <Rule key={i} {...r} />)}
            <div style={{ borderBottom: 'none' }} />
          </Section>
        )
      })()}

      {/* Text Rules */}
      {(() => {
        const allText = [
          '3-5 words maximum', 'Bold, high-contrast fonts', "Text that adds context the image can't",
          'Readable at mobile size (120px wide)', 'One text element only',
          'Repeat the video title', 'Paragraphs or sentences', 'Small, thin fonts',
          'Text over busy backgrounds without outline/shadow', 'Text competing with face/subject',
        ]
        const show = matchText('text on thumbnails', ...allText)
        return show && (
          <Section title="Text on Thumbnails" icon="🔤" color="#f97316">
            <DosDonts
              dos={['3-5 words maximum', 'Bold, high-contrast fonts', "Text that adds context the image can't", 'Readable at mobile size (120px wide)', 'One text element only']}
              donts={['Repeat the video title', 'Paragraphs or sentences', 'Small, thin fonts', 'Text over busy backgrounds without outline/shadow', 'Text competing with face/subject']}
            />
          </Section>
        )
      })()}

      {/* Faces */}
      {(() => {
        const rules = [
          { emoji: '😶', rule: 'Closed Mouth > Open Mouth', detail: 'MrBeast tested 30 videos — closed mouth won every time on watch time.', source: 'Chucky Appleby' },
          { emoji: '👁️', rule: 'Eye Direction Matters', detail: 'Looking at viewer = connection. Looking at object = directing attention to it.', source: 'MrBeast / Todd Sherman' },
          { emoji: '😱', rule: 'Genuine Emotion', detail: 'Shock, excitement, concern — creates curiosity. But only if authentic.', source: 'All sources' },
          { emoji: '🤷', rule: 'Face Only Works with Trust', detail: "If viewers know you, your face = instant click. If they don't, it doesn't help.", source: 'Todd Sherman' },
        ].filter(r => matchText(r.rule, r.detail, r.source, 'face expression'))
        return rules.length > 0 && (
          <Section title="Face & Expression" icon="👤" color="#ec4899">
            {rules.map((r, i) => <Rule key={i} {...r} />)}
            <div style={{ borderBottom: 'none' }} />
          </Section>
        )
      })()}

      {/* Testing */}
      {(() => {
        const rules = [
          { emoji: '📊', rule: 'Watch Time > CTR', detail: "A thumbnail that gets clicks but loses viewers isn't successful. Watch time is the real metric.", source: 'MrBeast / Todd Sherman' },
          { emoji: '3️⃣', rule: 'Test 3 Variations', detail: "Run 3 thumbnails through YouTube's test feature. Winner vs 2 new in multi-round testing.", source: 'Chucky Appleby' },
          { emoji: '⏰', rule: '50K+ Impressions', detail: 'Let tests run to at least 50,000 impressions before judging results.', source: 'MrBeast team' },
          { emoji: '🔄', rule: "Changing Thumbs ≠ Algorithm Boost", detail: "YouTube doesn't re-index. All lift comes from audience reaction, not algorithm favoritism.", source: 'Todd Sherman' },
        ].filter(r => matchText(r.rule, r.detail, r.source, 'testing optimization'))
        return rules.length > 0 && (
          <Section title="Testing & Optimization" icon="🧪" color="#4ade80">
            {rules.map((r, i) => <Rule key={i} {...r} />)}
            <div style={{ borderBottom: 'none' }} />
          </Section>
        )
      })()}

      {/* Common Mistakes Quick List */}
      {(() => {
        const mistakes = [
          { mistake: 'Logo in thumbnail', fix: 'Use consistent style instead' },
          { mistake: 'Too much text', fix: '3-5 words max' },
          { mistake: 'Title = thumbnail', fix: 'Make them complementary' },
          { mistake: 'Designing for desktop', fix: 'Test at mobile size first' },
          { mistake: 'No negative space', fix: 'Empty space catches the eye' },
          { mistake: 'Overthinking (hours)', fix: '1-2 hour limit, then ship' },
          { mistake: 'Stock images', fix: 'Shoot your own source photos' },
          { mistake: 'Low contrast colours', fix: 'Subject must pop from background' },
        ].filter(m => matchText(m.mistake, m.fix, 'mistakes avoid'))
        return mistakes.length > 0 && (
          <Section title="Top Mistakes to Avoid" icon="⚠️" color="#f87171">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {mistakes.map((item, i) => (
                <div key={i} style={{
                  background: '#f8717112',
                  border: '1px solid #f8717122',
                  borderRadius: 8,
                  padding: '10px 12px',
                  fontSize: 13,
                }}>
                  <div style={{ color: '#f87171', fontWeight: 600, marginBottom: 3 }}>✗ {item.mistake}</div>
                  <div style={{ color: '#888', fontSize: 12 }}>→ {item.fix}</div>
                </div>
              ))}
            </div>
          </Section>
        )
      })()}

      {/* Process */}
      {(() => {
        const steps = [
          { step: '1', label: 'Ideation', detail: '50+ thumbnail concepts' },
          { step: '2', label: 'Concept Art', detail: 'Quick illustrator sketches' },
          { step: '3', label: 'Rough Mockups', detail: 'Photoshop with rough assets' },
          { step: '4', label: 'Source Shooting', detail: 'Custom photo shoot — never stock' },
          { step: '5', label: 'Final Polish', detail: 'Multiple variations created' },
          { step: '6', label: 'A/B Test', detail: '3 variations, 50K+ impressions' },
        ].filter(s => matchText(s.label, s.detail, 'process mrbeast funnel'))
        return steps.length > 0 && (
          <Section title="The Process (MrBeast's Funnel)" icon="🏭" color="#a78bfa">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {steps.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
                  <span style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: '#B58AF6', color: '#000', fontWeight: 800,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, flexShrink: 0,
                  }}>{s.step}</span>
                  <div>
                    <span style={{ fontWeight: 600, color: '#E0E0E0', fontSize: 14 }}>{s.label}</span>
                    <span style={{ color: '#888', fontSize: 13, marginLeft: 8 }}>{s.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )
      })()}

      {/* Golden Rules */}
      {(() => {
        const rules = [
          'The thumbnail is a promise. The first 30 seconds is the payoff.',
          'Design for mobile first — 70% of viewers are on phones.',
          'Title and thumbnail are ONE package — they must complement, not repeat.',
          'Watch time beats CTR. A click that bounces hurts you.',
          "Ship at 80-90%. You'll never get 100% of possible views.",
        ].filter(r => matchText(r, 'golden rules'))
        return rules.length > 0 && (
          <div style={{
            ...cardStyle,
            background: 'linear-gradient(135deg, #B58AF615, #eab30815)',
            border: '1px solid #B58AF644',
          }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700, color: '#B58AF6' }}>
              ⭐ The 5 Golden Rules
            </h3>
            {rules.map((rule, i) => (
              <div key={i} style={{
                display: 'flex', gap: 10, alignItems: 'flex-start',
                padding: '8px 0',
                borderBottom: i < rules.length - 1 ? '1px solid #B58AF622' : 'none',
              }}>
                <span style={{ color: '#eab308', fontWeight: 800, fontSize: 16, lineHeight: '20px' }}>{i + 1}</span>
                <span style={{ fontSize: 14, color: '#ccc', lineHeight: '20px' }}>{rule}</span>
              </div>
            ))}
          </div>
        )
      })()}

      {/* No results */}
      {q && (() => {
        // Check if anything rendered by testing all content
        const allContent = [
          'elements max', 'words max', 'mobile views', 'concepts first', 'deliver promise', 'test impressions',
          'catch convey create', 'ccn fit', 'complementary pair', 'glance test',
          '3-element rule', 'negative space', 'rule of thirds', 'simplicity exaggeration',
          'proven combos', 'color psychology', 'contrast is king', 'break the pattern',
          'text on thumbnails', 'closed mouth', 'eye direction', 'genuine emotion', 'face only works',
          'watch time ctr', 'test 3 variations', '50k impressions', 'changing thumbs algorithm',
          'logo', 'too much text', 'title thumbnail', 'desktop', 'negative space', 'overthinking', 'stock images', 'low contrast',
          'ideation', 'concept art', 'rough mockups', 'source shooting', 'final polish', 'a/b test',
          'promise', 'mobile', 'complement', 'watch time', 'ship',
        ]
        const hasMatch = allContent.some(c => c.includes(q)) || q.length === 0
        return !hasMatch ? (
          <div style={{
            textAlign: 'center', padding: '40px 20px', color: '#666',
            background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
            borderRadius: 12,
          }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#888' }}>No matching rules found</div>
            <div style={{ fontSize: 13, marginTop: 6 }}>Try searching for "contrast", "mobile", "text", "color", or "face"</div>
          </div>
        ) : null
      })()}

      <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: '#555' }}>
        Sourced from vidIQ, Paddy Galloway, Chucky Appleby (MrBeast), Todd Sherman (YouTube), Colin & Samir
      </div>

      <RelatedTools links={[
        { tab: 'frameworks', label: 'Frameworks Hub', icon: '📐', reason: 'Deep dive into each framework' },
        { tab: 'checklist', label: 'Pre-Publish Checklist', icon: '✅', reason: 'Use before every upload' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Score your thumbnail' },
      ]} />
    </div>
  )
}

export default CheatSheet
