/* ProcessWorkflow — MrBeast steps, time allocation, idea funnel, thumbnail-first */
import React, { useState } from 'react'
import {
  accent, card, sectionTitle, quoteBox, sourceTag, stepCard, stepNumber,
  stepTitle, stepDesc, barContainer, tipBox, tipText, filterLabel, checkItem,
  softwareCard, mrBeastSteps, ideaSources, filterQuestions,
} from './processGuideData'

export default function ProcessWorkflow({ search = '' }) {
  const [expandedStep, setExpandedStep] = useState(null)
  const q = search.toLowerCase().trim()

  return (
    <>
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
        {mrBeastSteps.map((step, origIdx) => ({ step, origIdx })).filter(({ step }) => !q || step.title.toLowerCase().includes(q) || step.desc.toLowerCase().includes(q)).map(({ step, origIdx }) => (
          <div
            key={origIdx}
            style={{ ...stepCard, cursor: 'pointer', borderColor: expandedStep === origIdx ? accent : '#2A2A30' }}
            onClick={() => setExpandedStep(expandedStep === origIdx ? null : origIdx)}
          >
            <div style={stepNumber}>{origIdx + 1}</div>
            <div style={{ flex: 1 }}>
              <div style={stepTitle}>{step.title}</div>
              {expandedStep === origIdx && <div style={{ ...stepDesc, marginTop: 8 }}>{step.desc}</div>}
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
    </>
  )
}
