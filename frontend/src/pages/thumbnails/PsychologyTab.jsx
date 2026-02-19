import React, { useState } from 'react'
import RelatedTools from './RelatedTools'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const accent = '#eab308'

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

const sectionTitle = {
  fontSize: 18,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

const bulletItem = {
  color: '#EAEAF0',
  fontSize: 14,
  lineHeight: 1.7,
  margin: '0 0 6px 0',
  paddingLeft: 16,
  position: 'relative',
}

const source = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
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

const subHeading = {
  fontSize: 15,
  fontWeight: 600,
  color: '#EAEAF0',
  margin: '16px 0 8px 0',
}

const Bullet = ({ children, src }) => (
  <p style={bulletItem}>
    <span style={{ position: 'absolute', left: 0, color: accent }}>•</span>
    {children}
    {src && <span style={source}> — {src}</span>}
  </p>
)

const sections = [
  {
    icon: '👁️',
    title: 'The 3 C\'s Framework',
    pills: ['vidIQ 2025'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          Every thumbnail must achieve three things simultaneously. Miss one and you lose the click.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 12 }}>
          {[
            { label: '1. Catch the Eye', desc: 'Stand out in the feed against infinite competition' },
            { label: '2. Convey the Idea', desc: 'Communicate what the video is about instantly' },
            { label: '3. Create Curiosity', desc: 'Make viewers need to click to find out more' },
          ].map((c, i) => (
            <div key={i} style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid #2A2A30', borderRadius: 2, padding: '14px' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: accent, marginBottom: 4 }}>{c.label}</div>
              <div style={{ fontSize: 13, color: '#9A9AA8', lineHeight: 1.5 }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    icon: '🎯',
    title: 'The 3 Pillars of Interest',
    pills: ['MrBeast / Chucky Appleby'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          MrBeast's thumbnail designer breaks down why people click into three pillars:
        </p>
        <Bullet>
          <strong>Attention</strong> — Making something visually interesting enough to stop the scroll
        </Bullet>
        <Bullet>
          <strong>Trust</strong> — Built over time by delivering on promises. Your face becomes a trust signal once viewers know you.
        </Bullet>
        <Bullet>
          <strong>Curiosity</strong> — Creating a visual question that needs answering. The gap between what's shown and what's unknown.
        </Bullet>
        <div style={quoteBox}>
          "Make your viewer feel like they made the right decision. Don't make them feel like an idiot."
          <span style={source}> — Chucky Appleby / Paddy Galloway</span>
        </div>
      </>
    ),
  },
  {
    icon: '🌐',
    title: 'CCN Fit — Who Is This For?',
    pills: ['Paddy Galloway'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          Great viral ideas hit all three audience types. Before making a video, ask: "Would this interest someone who knows nothing about my niche AND my biggest fan?"
        </p>
        <Bullet src="Paddy Galloway">
          <strong>Core</strong> — Hardcore fans of the niche who watch everything
        </Bullet>
        <Bullet src="Paddy Galloway">
          <strong>Casual</strong> — People who dip in and out of the topic
        </Bullet>
        <Bullet src="Paddy Galloway">
          <strong>New</strong> — Viewers who've never seen your channel or niche before
        </Bullet>
        <p style={{ color: '#9A9AA8', fontSize: 13, lineHeight: 1.6, margin: '12px 0 0 0' }}>
          <strong style={{ color: '#EAEAF0' }}>Case study:</strong> Andrew Millison's permaculture video "How the UN is Holding Back the Sahara Desert" got 12M views in a tiny niche — because the thumbnail (desert vs lush green split) and title had CCN fit. Core fans loved it, casual viewers were curious, and new viewers understood it instantly.
        </p>
      </>
    ),
  },
  {
    icon: '🔍',
    title: 'The Feed Test',
    pills: ['vidIQ 2025'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          A practical exercise to train your "thumbnail eye":
        </p>
        <Bullet src="vidIQ">Open YouTube homepage and note the FIRST thumbnail you see</Bullet>
        <Bullet>Ask yourself <em>why</em> it caught your eye — bright colors? Recognizable face? Big text? Contrast? Negative space?</Bullet>
        <Bullet>Do this regularly. It trains pattern recognition for what actually stops the scroll.</Bullet>
        <p style={subHeading}>The Glance Test</p>
        <Bullet src="Paddy Galloway">Put your thumbnail on a Google Slide with blank slides before and after</Bullet>
        <Bullet>Flash onto the thumbnail for a split second</Bullet>
        <Bullet>If you can't process what's on screen instantly — it's too cluttered</Bullet>
      </>
    ),
  },
  {
    icon: '🧠',
    title: 'Curiosity Gap Creation',
    pills: ['All Sources'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          The most powerful psychological trigger: show enough to intrigue, but not enough to satisfy.
        </p>
        <Bullet>Don't give away the entire story in the thumbnail</Bullet>
        <Bullet>Show half the before/after, not both — let viewers click to see the result</Bullet>
        <Bullet>Pose a question visually that can only be answered by watching</Bullet>
        <Bullet src="Veritasium example">"96 Million Black Balls" — Why? What for? You have to click.</Bullet>
        <p style={subHeading}>Familiarity + Unexpectedness</p>
        <Bullet src="Colin & Samir">Winning thumbnails feel both familiar (fits niche expectations) and unexpected (has a unique element)</Bullet>
        <Bullet>Example: Space photography channel doing time-lapses is familiar. Dividing the thumbnail into thirds (10 min / 1 hour / 24 hours) is unexpected.</Bullet>
      </>
    ),
  },
  {
    icon: '😮',
    title: 'Face Psychology',
    pills: ['MrBeast / Chucky', 'Todd Sherman (YouTube)'],
    render: () => (
      <>
        <Bullet src="Todd Sherman">If viewers know and trust you, your face = instant click. If they don't know you, your face doesn't help much.</Bullet>
        <Bullet>Emotions in faces (shock, excitement, concern) create curiosity</Bullet>
        <Bullet>Eye direction matters: looking AT the viewer = connection; looking at a product = directing attention</Bullet>
        <p style={subHeading}>MrBeast's Mouth Test</p>
        <Bullet src="Chucky Appleby">Tested closed mouth vs open mouth on 30 videos</Bullet>
        <Bullet><strong>Closed mouth won 30/30 times on watch time</strong></Bullet>
        <Bullet>Conventional wisdom (expressive open mouth) lost to clean aesthetic</Bullet>
        <p style={subHeading}>For New Creators</p>
        <Bullet src="Todd Sherman">Focus on topic/value in the thumbnail first. Add your face once people start recognizing you.</Bullet>
        <Bullet>Authority builds over time through consistency — your face becomes a trust signal, not just a visual element</Bullet>
      </>
    ),
  },
  {
    icon: '⚡',
    title: 'The Promise → Payoff Contract',
    pills: ['All Sources'],
    render: () => (
      <>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px 0' }}>
          Every thumbnail makes a promise. Break it, and you break trust permanently.
        </p>
        <Bullet>The thumbnail is the <strong>promise</strong>, the intro is the <strong>payoff</strong></Bullet>
        <Bullet src="MrBeast / Chucky">Viewers hover over videos and see autoplay — deliver on the thumbnail promise in the first 30 seconds</Bullet>
        <Bullet>If you don't deliver immediately, viewers feel tricked → they leave → algorithm punishes → growth stops</Bullet>
        <p style={subHeading}>The Trust Equation</p>
        <Bullet src="MrBeast / Chucky">Trust = Previous Video Quality × Consistency</Bullet>
        <Bullet>Good thumbnail → click → good video → trust built → next thumbnail gets higher CTR</Bullet>
        <Bullet>Bad video → trust damaged → next thumbnail gets lower CTR, regardless of quality</Bullet>
        <div style={quoteBox}>
          "Thumbnails aren't just about one video. They're about building long-term brand trust."
          <span style={source}> — Chucky Appleby</span>
        </div>
      </>
    ),
  },
  {
    icon: '📐',
    title: 'Contrast & Negative Space',
    pills: ['vidIQ 2025', 'Paddy Galloway'],
    render: () => (
      <>
        <Bullet src="vidIQ">Busy thumbnails blend together. The thumbnail with the most negative space catches the eye in a cluttered feed.</Bullet>
        <Bullet>Example: A single peanut with tons of white space outperforms cluttered thumbnails with multiple elements</Bullet>
        <Bullet>When everyone in your niche uses one style/color, doing the opposite makes you stand out</Bullet>
        <Bullet>If all coding thumbnails are dark blue, a bright yellow thumbnail wins — but trends shift</Bullet>
        <p style={subHeading}>Simplicity + Exaggeration</p>
        <Bullet src="Paddy Galloway">The winning formula: <strong>Simple</strong> (easy to understand at a glance) + <strong>Exaggerated</strong> (on the verge of believable/unbelievable)</Bullet>
        <Bullet>Example: "World's most expensive saw" — adding gold effects and shine isn't clickbait. You're enhancing the truth, not lying.</Bullet>
      </>
    ),
  },
  {
    icon: '📊',
    title: 'Non-Linear Returns',
    pills: ['Paddy Galloway'],
    render: () => (
      <>
        <div style={quoteBox}>
          "YouTube is not linear. Small improvements in packaging create massive differences in outcomes."
          <span style={source}> — Paddy Galloway</span>
        </div>
        <Bullet src="Paddy Galloway">A 20% better thumbnail ≠ 20% more views. Could mean 2×, 10×, even 100× more views.</Bullet>
        <Bullet>Algorithm amplification + audience engagement create a snowball effect</Bullet>
        <Bullet>Most creators spend 5% on packaging, 95% on production. Top creators spend 20-30% on packaging.</Bullet>
        <Bullet>This is why thumbnail optimization has the highest ROI of anything you can do on YouTube</Bullet>
      </>
    ),
  },
]

const PsychologyTab = () => {
  return (
    <div>
      <div style={{ ...card, background: 'rgba(234,179,8,0.04)', borderColor: 'rgba(234,179,8,0.15)' }}>
        <p style={{ color: '#9A9AA8', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          <strong style={{ color: '#EAEAF0' }}>📚 Source material:</strong> Real insights from vidIQ's 2025 Thumbnail Masterclass, Paddy Galloway (10B+ views/year, works with MrBeast & Red Bull), Chucky Appleby (MrBeast's thumbnail designer), and Todd Sherman (YouTube's Sr Director of Growth & Discovery). Nothing invented — everything cited.
        </p>
      </div>
      {sections.map((section, i) => (
        <div key={i} style={card}>
          <h3 style={sectionTitle}>
            <span style={{ fontSize: 22 }}>{section.icon}</span>
            {section.title}
          </h3>
          <div style={{ marginBottom: 12 }}>
            {section.pills.map((p, j) => (
              <span key={j} style={pill}>{p}</span>
            ))}
          </div>
          {section.render()}
        </div>
      ))}
      <RelatedTools links={[
        { tab: 'frameworks', label: 'Expert Frameworks', icon: '📚', reason: '3 C\'s, CCN, and 3-element rule explained in depth' },
        { tab: 'faceguide', label: 'Face & Expression Guide', icon: '👤', reason: 'Psychology of faces, eye contact, and emotions' },
        { tab: 'audit', label: 'Audit Tool', icon: '🔍', reason: 'Rate your thumbnail against these psychology principles' },
        { tab: 'checklist', label: 'Checklist', icon: '✅', reason: 'MrBeast\'s actual thumbnail process' },
      ]} />
    </div>
  )
}

export default PsychologyTab
