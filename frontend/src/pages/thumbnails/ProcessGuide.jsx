import RelatedTools from './RelatedTools'
import React, { useState } from 'react'

const accent = '#B58AF6'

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
  background: 'rgba(181,138,246,0.06)',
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

const stepCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '16px 20px',
  marginBottom: 12,
  display: 'flex',
  gap: 16,
  alignItems: 'flex-start',
}

const stepNumber = {
  background: accent,
  color: '#0A0A0C',
  fontWeight: 800,
  fontSize: 14,
  width: 32,
  height: 32,
  borderRadius: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
}

const stepTitle = {
  fontSize: 15,
  fontWeight: 700,
  color: '#EAEAF0',
  marginBottom: 4,
}

const stepDesc = {
  fontSize: 13,
  color: '#9898A0',
  lineHeight: 1.6,
}

const barContainer = {
  display: 'flex',
  height: 40,
  borderRadius: 2,
  overflow: 'hidden',
  marginBottom: 8,
}

const label = {
  fontSize: 12,
  color: '#9898A0',
  marginTop: 4,
}

const tipBox = {
  background: 'rgba(181,138,246,0.08)',
  border: '1px solid rgba(181,138,246,0.2)',
  borderRadius: 2,
  padding: '14px 18px',
  marginTop: 12,
  marginBottom: 8,
}

const tipText = {
  fontSize: 13,
  color: '#EAEAF0',
  lineHeight: 1.6,
}

const filterLabel = {
  fontSize: 13,
  color: '#EAEAF0',
  lineHeight: 1.5,
  marginBottom: 4,
}

const checkItem = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 0',
  fontSize: 13,
  color: '#9898A0',
}

const softwareCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '14px 18px',
  marginBottom: 10,
}

const badge = {
  display: 'inline-block',
  fontSize: 11,
  fontWeight: 600,
  padding: '2px 8px',
  borderRadius: 999,
  marginLeft: 8,
}

/* ── MrBeast's 10-Step Workflow ── */
const mrBeastSteps = [
  { title: 'Ideation — 50+ Concepts', desc: 'Generate 50+ thumbnail concepts per video. Volume is the key — most concepts will be bad, and that\'s the point. You\'re mining for the one that\'s undeniable.' },
  { title: 'Concept Art & Sketches', desc: 'Rough illustrator sketches to visualize the best ideas. Low-fidelity on purpose — you\'re testing composition, not polish.' },
  { title: 'Photoshop Mockups', desc: 'Build rough mockups with placeholder assets to test viability. Does the concept actually work as an image? Many don\'t survive this stage.' },
  { title: 'Team Review', desc: 'Show mockups to the team and get honest feedback. If you have to explain the thumbnail, it\'s not clear enough.' },
  { title: 'Custom Photo Shoot', desc: '"We don\'t go to Google for images. We shoot our own source so we get the angles we want." Every thumbnail gets a dedicated studio shoot.' },
  { title: 'Final Polish', desc: 'Professional editing, color grading, compositing. Multiple variations created from the shoot.' },
  { title: 'Create 3 Variations', desc: 'Build at least 3 distinct variations for A/B testing. Not minor tweaks — meaningfully different approaches.' },
  { title: 'Launch', desc: 'Go live with the strongest variant. The thumbnail was designed before the video was even filmed.' },
  { title: 'Monitor Results', desc: 'Track watch time (not just CTR). A thumbnail that gets clicks but loses viewers isn\'t successful.' },
  { title: 'Swap if Needed', desc: 'If the A/B test reveals a clear winner, swap. Sometimes the thumbnail you were least confident in wins.' },
]

/* ── Paddy Galloway's Idea Funnel ── */
const ideaSources = [
  { emoji: '🔄', name: 'Internal', desc: 'What\'s worked on your channel before' },
  { emoji: '👀', name: 'External', desc: 'What\'s working for competitors/other channels' },
  { emoji: '💡', name: 'Innovation', desc: 'New concepts you create' },
]

const filterQuestions = [
  'Does it have CCN fit? (Core + Casual + New audiences)',
  'Is it feasible to make?',
  'Can I create a good title + thumbnail for it?',
  'Am I excited to make it?',
]

/* ── Software Options ── */
const software = [
  { name: 'Canva', tier: 'free', desc: 'Easiest for beginners. Has paid tier for AI features.', best: 'Getting started fast' },
  { name: 'GIMP', tier: 'free', desc: 'Open-source Photoshop alternative. Steep learning curve.', best: 'Budget-conscious power users' },
  { name: 'Photopea', tier: 'free', desc: 'Free Photoshop in browser (has ads). Surprisingly capable.', best: 'Quick edits without installing anything' },
  { name: 'Photoshop', tier: 'paid', desc: 'Industry standard. What MrBeast\'s team uses.', best: 'Professional thumbnail production' },
  { name: 'Affinity', tier: 'paid', desc: 'One-time purchase (not subscription). Full pro features.', best: 'Pro tool without recurring cost' },
]

export default function ProcessGuide() {
  const [expandedStep, setExpandedStep] = useState(null)

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      {/* Hero */}
      <div style={{ ...card, borderLeft: `3px solid ${accent}` }}>
        <div style={sectionTitle}>🏭 Thumbnail Process Guide</div>
        <p style={{ fontSize: 14, color: '#9898A0', lineHeight: 1.7, margin: 0 }}>
          The biggest gap between amateur and professional thumbnails isn't skill — it's process.
          Top creators spend 20-30% of total production time on ideation, titles, and thumbnails.
          Most creators spend 5%. This guide covers how the best in the world actually work.
        </p>
        <span style={sourceTag}>Sources: Chucky Appleby (MrBeast), Paddy Galloway, vidIQ</span>
      </div>

      {/* Time Allocation */}
      <div style={card}>
        <div style={sectionTitle}>⏱️ Time Allocation Reality Check</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          Where you spend your time determines your ceiling.
        </p>

        <p style={{ fontSize: 12, color: '#5A5A64', marginBottom: 6 }}>Most creators:</p>
        <div style={barContainer}>
          <div style={{ background: '#3A3A44', flex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 11, color: '#9898A0', fontWeight: 600 }}>5% Packaging</span>
          </div>
          <div style={{ background: '#2A2A30', flex: 95, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 11, color: '#5A5A64', fontWeight: 600 }}>95% Production</span>
          </div>
        </div>

        <p style={{ fontSize: 12, color: accent, marginBottom: 6, marginTop: 16 }}>Top creators:</p>
        <div style={barContainer}>
          <div style={{ background: accent, flex: 25, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 11, color: '#0A0A0C', fontWeight: 700 }}>25% Packaging</span>
          </div>
          <div style={{ background: '#2A2A30', flex: 75, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 11, color: '#5A5A64', fontWeight: 600 }}>75% Production</span>
          </div>
        </div>

        <div style={quoteBox}>
          "YouTube is not linear. Small improvements in packaging create massive differences in outcomes.
          A 20% better title could mean 2×, 10×, or even 100× more views."
          <div style={{ ...sourceTag, marginTop: 8 }}>— Paddy Galloway</div>
        </div>
      </div>

      {/* MrBeast's 10-Step Process */}
      <div style={card}>
        <div style={sectionTitle}>🎯 MrBeast's 10-Step Thumbnail Process</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          From Chucky Appleby, MrBeast's thumbnail designer. This is the actual production pipeline
          used by the biggest creator on YouTube.
        </p>

        {mrBeastSteps.map((step, i) => (
          <div
            key={i}
            style={{ ...stepCard, cursor: 'pointer', borderColor: expandedStep === i ? accent : '#2A2A30' }}
            onClick={() => setExpandedStep(expandedStep === i ? null : i)}
          >
            <div style={stepNumber}>{i + 1}</div>
            <div style={{ flex: 1 }}>
              <div style={stepTitle}>{step.title}</div>
              {expandedStep === i && (
                <div style={{ ...stepDesc, marginTop: 8 }}>{step.desc}</div>
              )}
            </div>
          </div>
        ))}

        <div style={quoteBox}>
          "We don't go to Google for images. We shoot our own source so we get the angles we want."
          <div style={{ ...sourceTag, marginTop: 8 }}>— Chucky Appleby, MrBeast's Thumbnail Designer</div>
        </div>

        <div style={tipBox}>
          <div style={tipText}>
            <strong style={{ color: accent }}>Adapt for your level:</strong> You don't need a studio.
            But you DO need the mindset — thumbnail comes before filming, multiple concepts before committing,
            and honest feedback before publishing.
          </div>
        </div>
      </div>

      {/* Paddy's Idea Funnel */}
      <div style={card}>
        <div style={sectionTitle}>🔻 Paddy Galloway's Idea Funnel</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          Before you design a thumbnail, you need the right idea. Paddy works with MrBeast, Red Bull,
          and channels generating 10B+ views/year. Here's his framework.
        </p>

        <p style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0', marginBottom: 12 }}>Three Idea Sources:</p>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {ideaSources.map((s, i) => (
            <div key={i} style={{ ...softwareCard, flex: '1 1 200px' }}>
              <div style={{ fontSize: 24, marginBottom: 6 }}>{s.emoji}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0', marginBottom: 4 }}>{s.name}</div>
              <div style={{ fontSize: 13, color: '#9898A0' }}>{s.desc}</div>
            </div>
          ))}
        </div>

        <p style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0', marginBottom: 12 }}>Filter Every Idea Through:</p>
        {filterQuestions.map((q, i) => (
          <div key={i} style={checkItem}>
            <span style={{ color: accent, fontSize: 16 }}>☐</span>
            <span style={filterLabel}>{q}</span>
          </div>
        ))}

        <div style={tipBox}>
          <div style={tipText}>
            <strong style={{ color: accent }}>Output:</strong> 10 one-page idea briefs — each with a thumbnail sketch,
            title, why it works, and a rough log line. Get feedback from team/friends, pick top 3-4.
          </div>
        </div>
        <span style={sourceTag}>— Paddy Galloway</span>
      </div>

      {/* Thumbnail-First Mindset */}
      <div style={card}>
        <div style={sectionTitle}>🧠 The Thumbnail-First Mindset</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          The single biggest process shift that separates hobbyists from professionals:
          <strong style={{ color: '#EAEAF0' }}> design the thumbnail before you film the video.</strong>
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div style={{ ...softwareCard, borderTop: '2px solid #ef4444' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#ef4444', marginBottom: 8 }}>❌ Amateur Process</div>
            <div style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6 }}>
              Film video → Edit → "I need a thumbnail" → Screenshot from video → Add text → Upload
            </div>
          </div>
          <div style={{ ...softwareCard, borderTop: `2px solid ${accent}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: accent, marginBottom: 8 }}>✅ Pro Process</div>
            <div style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6 }}>
              Concept thumbnail → Can I make this compelling? → Plan shoot around thumbnail needs → Film → Custom photo shoot → Polish thumbnail
            </div>
          </div>
        </div>

        <div style={quoteBox}>
          If you can't imagine a compelling thumbnail for a video idea, the idea might not be worth making.
          The thumbnail is your first quality gate.
          <div style={{ ...sourceTag, marginTop: 8 }}>— Derived from MrBeast/Chucky/Paddy workflow</div>
        </div>
      </div>

      {/* Software */}
      <div style={card}>
        <div style={sectionTitle}>🛠️ Recommended Software</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          Tools recommended by vidIQ and used by top creators.
        </p>

        {software.map((sw, i) => (
          <div key={i} style={softwareCard}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0' }}>{sw.name}</span>
              <span style={{
                ...badge,
                background: sw.tier === 'free' ? 'rgba(34,197,94,0.12)' : 'rgba(181,138,246,0.12)',
                color: sw.tier === 'free' ? '#22c55e' : accent,
              }}>
                {sw.tier === 'free' ? 'Free' : 'Paid'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.5 }}>{sw.desc}</div>
            <div style={{ fontSize: 12, color: '#5A5A64', marginTop: 4 }}>Best for: {sw.best}</div>
          </div>
        ))}

        <div style={tipBox}>
          <div style={tipText}>
            <strong style={{ color: accent }}>AI for ideation:</strong> MrBeast uses AI to generate 100 different
            concept variations (e.g., 100 different house designs for a "$1M house" video). Use AI for volume
            in the concept phase, then execute the best ideas manually.
          </div>
        </div>
        <span style={sourceTag}>— vidIQ 2025 Thumbnail Masterclass</span>
      </div>

      {/* A/B Testing */}
      <div style={card}>
        <div style={sectionTitle}>🔬 A/B Testing: What Actually Matters</div>

        <div style={{ ...tipBox, borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.06)' }}>
          <div style={{ ...tipText, color: '#ef4444', fontWeight: 700, marginBottom: 6 }}>
            Watch Time {'>'} Click-Through Rate
          </div>
          <div style={tipText}>
            YouTube gives you watch time results (not just CTR) because a thumbnail that gets clicks
            but loses viewers isn't successful. A thumbnail with fewer clicks but longer watch time = better.
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#EAEAF0', marginBottom: 12 }}>What to A/B test:</div>
          {[
            'Different emotional expressions (not just minor tweaks)',
            'With face vs without face',
            'Different color schemes',
            'Different compositions (left vs right, close vs wide)',
            'Text vs no text',
            'Different background environments',
          ].map((item, i) => (
            <div key={i} style={{ ...checkItem, padding: '5px 0' }}>
              <span style={{ color: accent }}>→</span>
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div style={{ ...quoteBox, marginTop: 16 }}>
          Test meaningfully different approaches, not minor variations.
          Changing the font size isn't an A/B test. Changing the entire concept is.
          <div style={{ ...sourceTag, marginTop: 8 }}>— MrBeast/Chucky/Todd Sherman</div>
        </div>
        <span style={sourceTag}>— Todd Sherman (YouTube Sr Director of Growth & Discovery), Chucky Appleby</span>
      </div>

      <RelatedTools links={[
        { tab: 'checklist', label: 'Pre-Publish Checklist', icon: '✅', reason: 'Streamline your process' },
        { tab: 'brief', label: 'Brief Generator', icon: '📋', reason: 'Start your process with a brief' },
        { tab: 'abtesting', label: 'A/B Testing Guide', icon: '🧪', reason: 'Test like MrBeast does' },
      ]} />
    </div>
  )
}
