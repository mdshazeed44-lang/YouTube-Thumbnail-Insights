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

const badge = (color) => ({
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: 2,
  fontSize: 12,
  fontWeight: 600,
  background: `${color}18`,
  color,
  marginRight: 8,
})

const gridRow = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  gap: 16,
  marginBottom: 16,
}

const miniCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '16px',
}

const ExpandSection = ({ title, emoji, children }) => {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ ...miniCard, cursor: 'pointer' }} onClick={() => setOpen(!open)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#EAEAF0' }}>
          {emoji} {title}
        </span>
        <span style={{ color: '#5A5A64', fontSize: 18, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
      </div>
      {open && <div style={{ marginTop: 12, color: '#A0A0A8', fontSize: 14, lineHeight: 1.7 }} onClick={e => e.stopPropagation()}>{children}</div>}

      <RelatedTools links={[
        { tab: 'psychology', label: 'Psychology Deep Dive', icon: '🧠', reason: 'Why faces capture attention' },
        { tab: 'elements', label: '3-Element Checker', icon: '🔢', reason: 'Face as one of your 3 elements' },
        { tab: 'process', label: 'MrBeast\'s Process', icon: '🏭', reason: 'How MrBeast shoots thumbnail faces' },
      ]} />
    </div>
  )
}

const searchInput = {
  width: '100%',
  padding: '10px 14px 10px 36px',
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  color: '#EAEAF0',
  fontSize: 14,
  outline: 'none',
  marginBottom: 20,
  fontFamily: 'inherit',
}

const sections = [
  { id: 'when', title: '👤 When to Use Your Face', keywords: ['trust', 'recognition', 'familiar', 'new creator', 'small creator', 'brand', 'niche', 'growth', 'Todd Sherman', 'Paddy Galloway', 'skip', 'face'] },
  { id: 'eyes', title: '👁️ Eye Direction & Gaze Psychology', keywords: ['eye', 'gaze', 'looking', 'viewer', 'attention', 'curiosity', 'off-frame', 'connection', 'direction', 'subject'] },
  { id: 'mouth', title: '🧪 MrBeast\'s Mouth Test', keywords: ['mouth', 'open', 'closed', 'MrBeast', 'Chucky Appleby', 'watch time', 'CTR', 'exaggerated', 'shock', 'clean', 'aesthetic', 'retention'] },
  { id: 'emotions', title: '🎭 Emotions That Create Curiosity', keywords: ['emotion', 'concern', 'surprise', 'thought', 'determination', 'satisfaction', 'deadpan', 'reaction', 'worry', 'S-tier', 'A-tier'] },
  { id: 'element', title: '🖼️ Face as a Design Element', keywords: ['size', 'placement', 'cutout', 'contrast', 'visibility', 'multiple', 'crop', 'rule of thirds', '3-element', 'glow', 'outline', 'mobile'] },
  { id: 'decision', title: '⚡ Quick Decision', keywords: ['decision', 'should', 'recognize', 'reaction', 'readable', 'mobile', '4 elements'] },
]

export default function FaceGuide() {
  const [search, setSearch] = useState('')

  const filtered = search.trim()
    ? sections.filter(s => {
        const q = search.toLowerCase()
        return s.title.toLowerCase().includes(q) || s.keywords.some(k => k.toLowerCase().includes(q))
      })
    : sections

  const show = (id) => filtered.some(s => s.id === id)

  return (
    <div>
      <div style={{ position: 'relative', marginBottom: 4 }}>
        <span style={{ position: 'absolute', left: 12, top: 10, color: '#5A5A64', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
        <input
          style={searchInput}
          placeholder="Search face & expression guide..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>
      {search.trim() && (
        <p style={{ color: '#5A5A64', fontSize: 13, margin: '0 0 16px 0' }}>
          Showing {filtered.length} of {sections.length} sections
        </p>
      )}
      {filtered.length === 0 && (
        <div style={{ ...card, textAlign: 'center', padding: 40 }}>
          <p style={{ color: '#5A5A64', fontSize: 16, margin: 0 }}>No sections match "{search}"</p>
        </div>
      )}
      {show('when') && <div style={card}>
        <h3 style={sectionTitle}>👤 When to Use Your Face</h3>
        <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
          Faces are powerful — but only when recognition and trust are established. Using your face too early can actually hurt performance.
        </p>

        <div style={quoteBox}>
          "Thumbnails are competitive. If you're a big creator, your face helps because trust is built. If you're new, your face doesn't help because nobody knows you."
          <div style={{ ...sourceTag, marginTop: 8 }}>— Todd Sherman, YouTube Sr Director of Growth & Discovery</div>
        </div>

        <div style={gridRow}>
          <div style={miniCard}>
            <div style={{ marginBottom: 8 }}>
              <span style={badge('#22c55e')}>USE YOUR FACE</span>
            </div>
            <ul style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>
              <li>Audience already recognizes you</li>
              <li>You've built trust over many videos</li>
              <li>Your reaction IS the content (reviews, reactions)</li>
              <li>Face adds emotional context to the story</li>
              <li>Your face is a brand differentiator in the niche</li>
            </ul>
          </div>
          <div style={miniCard}>
            <div style={{ marginBottom: 8 }}>
              <span style={badge('#ef4444')}>SKIP YOUR FACE</span>
            </div>
            <ul style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>
              <li>You're a new/small creator</li>
              <li>Nobody knows what you look like yet</li>
              <li>The topic is the star, not you</li>
              <li>Your face would be a 4th element (3-element rule)</li>
              <li>Clean aesthetic performs better in your niche</li>
            </ul>
          </div>
        </div>

        <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '14px 16px' }}>
          <p style={{ color: accent, fontSize: 13, fontWeight: 600, margin: '0 0 6px 0' }}>💡 Growth Strategy</p>
          <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            Add your face once people start recognizing you. Until then, let the content and visuals do the work. Your face becomes valuable after it becomes familiar.
          </p>
          <div style={sourceTag}>— Paddy Galloway / Todd Sherman</div>
        </div>
      </div>

}
      {show('eyes') && <div style={card}>
        <h3 style={sectionTitle}>👁️ Eye Direction & Gaze Psychology</h3>
        <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
          Where your eyes look in the thumbnail directs viewer attention and creates different psychological effects.
        </p>

        <div style={gridRow}>
          <div style={miniCard}>
            <p style={{ color: accent, fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>👁️ → 👤 Looking AT the viewer</p>
            <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 8px 0' }}>
              Creates <strong style={{ color: '#EAEAF0' }}>direct connection</strong>. Feels personal, like you're talking to them. Best for trust-based content, advice, personal stories.
            </p>
            <div style={badge('#B58AF6')}>CONNECTION</div>
          </div>
          <div style={miniCard}>
            <p style={{ color: accent, fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>👁️ → 📦 Looking at the subject</p>
            <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 8px 0' }}>
              <strong style={{ color: '#EAEAF0' }}>Directs attention</strong> to the product, object, or key element. Viewer's eyes follow yours. Best for reviews, reveals, product content.
            </p>
            <div style={badge('#3b82f6')}>ATTENTION DIRECTION</div>
          </div>
          <div style={miniCard}>
            <p style={{ color: accent, fontSize: 15, fontWeight: 700, margin: '0 0 10px 0' }}>👁️ → ❓ Looking off-frame</p>
            <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 8px 0' }}>
              Creates <strong style={{ color: '#EAEAF0' }}>curiosity</strong> — what are they looking at? Something outside the frame. Best for mystery, exploration, story-driven content.
            </p>
            <div style={badge('#f59e0b')}>CURIOSITY</div>
          </div>
        </div>

        <div style={sourceTag}>Source: MrBeast team / Todd Sherman (YouTube)</div>
      </div>

}
      {show('mouth') && <div style={card}>
        <h3 style={sectionTitle}>🧪 MrBeast's Mouth Test</h3>
        <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 2, padding: '16px', marginBottom: 16 }}>
          <p style={{ color: '#ef4444', fontSize: 14, fontWeight: 600, margin: '0 0 8px 0' }}>⚠️ Conventional Wisdom: WRONG</p>
          <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            Everyone says "use exaggerated open-mouth expressions." MrBeast tested it — and the data says otherwise.
          </p>
        </div>

        <div style={quoteBox}>
          MrBeast tested closed mouth vs open mouth on 30 videos. <strong style={{ color: '#EAEAF0' }}>Closed mouth won 30/30 times on watch time.</strong>
          <div style={{ ...sourceTag, marginTop: 8 }}>— MrBeast / Chucky Appleby</div>
        </div>

        <div style={gridRow}>
          <div style={{ ...miniCard, borderColor: '#22c55e30' }}>
            <p style={{ color: '#22c55e', fontSize: 14, fontWeight: 600, margin: '0 0 8px 0' }}>✅ Closed Mouth — Clean Aesthetic</p>
            <ul style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>
              <li>Won 30/30 on watch time</li>
              <li>Feels more confident and composed</li>
              <li>Less "YouTubey" — more premium</li>
              <li>Doesn't scream for attention</li>
            </ul>
          </div>
          <div style={{ ...miniCard, borderColor: '#ef444430' }}>
            <p style={{ color: '#ef4444', fontSize: 14, fontWeight: 600, margin: '0 0 8px 0' }}>❌ Open Mouth — Exaggerated Shock</p>
            <ul style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>
              <li>Lost 30/30 on watch time</li>
              <li>May boost CTR but kills retention</li>
              <li>Viewers expect clickbait → disappointed</li>
              <li>Over-saturated — everyone does it</li>
            </ul>
          </div>
        </div>

        <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '14px 16px' }}>
          <p style={{ color: accent, fontSize: 13, fontWeight: 600, margin: '0 0 6px 0' }}>🔑 Key Insight</p>
          <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            Sometimes conventional wisdom (expressive face) loses to clean aesthetic. CTR isn't everything — watch time matters more. A calm, confident expression sets realistic expectations.
          </p>
          <div style={sourceTag}>— Chucky Appleby (MrBeast's thumbnail designer)</div>
        </div>
      </div>

}
      {show('emotions') && <div style={card}>
        <h3 style={sectionTitle}>🎭 Emotions That Create Curiosity</h3>
        <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
          Emotions in faces create curiosity — viewers want to know what caused that reaction. But the emotion must match the content.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { emoji: '😨', name: 'Concern / Worry', use: 'Warning content, exposés, "what you need to know"', tier: 'S' },
            { emoji: '😲', name: 'Genuine Surprise', use: 'Reveals, unexpected results, discoveries', tier: 'S' },
            { emoji: '🤔', name: 'Deep Thought', use: 'Analysis, explanations, "let me break this down"', tier: 'A' },
            { emoji: '😤', name: 'Determination', use: 'Challenges, ambitious goals, competitions', tier: 'A' },
            { emoji: '😊', name: 'Subtle Satisfaction', use: 'Results, reviews, positive outcomes', tier: 'B' },
            { emoji: '😐', name: 'Deadpan / Unimpressed', use: 'Contrast with absurd content, comedy', tier: 'B' },
          ].map((e, i) => (
            <div key={i} style={miniCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 24 }}>{e.emoji}</span>
                <span style={badge(e.tier === 'S' ? '#22c55e' : e.tier === 'A' ? '#3b82f6' : '#f59e0b')}>{e.tier}-TIER</span>
              </div>
              <p style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, margin: '0 0 4px 0' }}>{e.name}</p>
              <p style={{ color: '#5A5A64', fontSize: 13, lineHeight: 1.5, margin: 0 }}>{e.use}</p>
            </div>
          ))}
        </div>

        <div style={quoteBox}>
          "Emotions in faces (shock, excitement, concern) create curiosity" — but the MrBeast data shows subtlety wins. Match the emotion to the content, don't exaggerate for clicks.
          <div style={{ ...sourceTag, marginTop: 8 }}>— MrBeast team / Todd Sherman</div>
        </div>
      </div>

}
      {show('element') && <div style={card}>
        <h3 style={sectionTitle}>🖼️ Face as a Design Element</h3>
        <p style={{ color: '#A0A0A8', fontSize: 14, lineHeight: 1.7, margin: '0 0 16px 0' }}>
          Your face is one of your 3 allowed elements (Paddy Galloway's rule). Use it deliberately — it should earn its place.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <ExpandSection title="Size & Placement" emoji="📐">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li><strong style={{ color: '#EAEAF0' }}>Face should be large enough to read at mobile size</strong> — if your expression isn't visible in a small thumbnail, it's wasted space</li>
              <li>Use rule of thirds: place face on left or right third line</li>
              <li>Leave room for the other 2 elements — don't let your face dominate unless it IS the content</li>
              <li>Crop tight — head and shoulders, not full body (at thumbnail size, full body = tiny face)</li>
            </ul>
          </ExpandSection>

          <ExpandSection title="Cutout vs In-Scene" emoji="✂️">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li><strong style={{ color: '#EAEAF0' }}>Cutout face (removed background):</strong> Cleaner, more control, easier to compose with other elements</li>
              <li><strong style={{ color: '#EAEAF0' }}>In-scene face:</strong> More authentic, tells a story, shows context</li>
              <li>Cutouts work better for reaction/commentary content</li>
              <li>In-scene works better for vlogs, travel, experience content</li>
            </ul>
          </ExpandSection>

          <ExpandSection title="Contrast & Visibility" emoji="🔆">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>Face must contrast with the background — dark face on dark bg disappears</li>
              <li>Add subtle glow, outline, or shadow behind cutout faces</li>
              <li>Skin tones are warm — pair with cool backgrounds (blue, teal) for natural contrast</li>
              <li>At the "glance test" speed, your face must pop instantly</li>
            </ul>
            <div style={sourceTag}>— Paddy Galloway's Glance Test</div>
          </ExpandSection>

          <ExpandSection title="Multiple Faces" emoji="👥">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>Two faces = versus/collaboration format (natural and proven)</li>
              <li>Three+ faces = usually too cluttered unless grouped as one cluster element</li>
              <li>If using guest's face: they must be recognizable to YOUR audience, otherwise they're just a stranger</li>
              <li>Multiple faces work when there's clear visual hierarchy (one larger, one smaller)</li>
            </ul>
            <div style={sourceTag}>— Paddy Galloway (3-element rule)</div>
          </ExpandSection>
        </div>
      </div>

}
      {show('decision') && <div style={card}>
        <h3 style={sectionTitle}>⚡ Quick Decision: Should You Use Your Face?</h3>
        <div style={{ background: '#141416', border: '1px solid #2A2A30', borderRadius: 2, padding: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { q: 'Do your viewers recognize your face?', yes: 'Your face adds trust & familiarity', no: 'Face won\'t help — use objects/text instead' },
              { q: 'Is your reaction part of the story?', yes: 'Show it — but keep it subtle (closed mouth wins)', no: 'Face may be a wasted element slot' },
              { q: 'Will the face be readable at mobile size?', yes: 'Good — crop tight, make expression clear', no: 'Either crop tighter or drop the face' },
              { q: 'Would adding your face make it 4+ elements?', yes: 'Drop something else or drop the face', no: 'You have room — use it if it adds value' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, alignItems: 'start' }}>
                <p style={{ color: '#EAEAF0', fontSize: 14, fontWeight: 600, margin: 0 }}>{item.q}</p>
                <p style={{ color: '#22c55e', fontSize: 13, margin: 0 }}>✅ Yes → {item.yes}</p>
                <p style={{ color: '#ef4444', fontSize: 13, margin: 0 }}>❌ No → {item.no}</p>
              </div>
            ))}
          </div>
        </div>
      </div>}
    </div>
  )
}
