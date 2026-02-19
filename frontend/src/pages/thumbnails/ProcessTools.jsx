/* ProcessTools — Software recommendations + A/B testing section */
import React from 'react'
import {
  accent, card, sectionTitle, quoteBox, sourceTag, tipBox, tipText,
  checkItem, softwareCard, badge, software, abTestItems,
} from './processGuideData'

export default function ProcessTools({ search = '' }) {
  const q = search.toLowerCase().trim()
  const filteredSoftware = software.filter(sw => !q || sw.name.toLowerCase().includes(q) || sw.desc.toLowerCase().includes(q) || sw.best.toLowerCase().includes(q))
  const filteredAbTest = abTestItems.filter(item => !q || item.toLowerCase().includes(q))

  return (
    <>
      {/* Software */}
      <div style={card}>
        <div style={sectionTitle}>🛠️ Recommended Software</div>
        <p style={{ fontSize: 13, color: '#9898A0', lineHeight: 1.6, margin: '0 0 16px 0' }}>
          Tools recommended by vidIQ and used by top creators.
        </p>
        {filteredSoftware.map((sw, i) => (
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
          {filteredAbTest.map((item, i) => (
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
    </>
  )
}
