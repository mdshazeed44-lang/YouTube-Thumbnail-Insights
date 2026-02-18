import React from 'react'

const mistakes = [
  {
    icon: '🎣',
    name: 'Misleading Clickbait',
    bad: 'Images unrelated to content — hurts reputation, causes high bounce rate, algorithm punishes you.',
    fix: 'Use accurate, compelling imagery that represents the actual video content.',
    source: 'vidIQ',
  },
  {
    icon: '📝',
    name: 'Too Much Text',
    bad: 'Cluttered thumbnails with walls of words that nobody can read at small size.',
    fix: 'Keep to 3-7 words max. Let the title do the heavy lifting.',
    source: 'vidIQ',
  },
  {
    icon: '📱',
    name: 'Forgetting Mobile',
    bad: 'Text too small, too many elements — unreadable on phone screens where 50%+ of traffic comes from.',
    fix: 'Always preview at thumbnail size. Design mobile-first.',
    source: 'vidIQ',
  },
  {
    icon: '🖼️',
    name: 'Low-Quality Images',
    bad: 'Blurry or pixelated images signal low effort and get fewer clicks.',
    fix: 'Use high-resolution images (up to 2MB). Crisp, clean visuals only.',
    source: 'vidIQ',
  },
  {
    icon: '🔁',
    name: 'Repeating the Title',
    bad: 'Thumbnail text that copies the title word-for-word wastes valuable visual space.',
    fix: 'Complement the title — add new information or visual context.',
    source: 'vidIQ',
  },
  {
    icon: '🎭',
    name: 'Fake Emotions',
    bad: 'Exaggerated expressions that don\'t match content — viewers can tell and it damages trust.',
    fix: 'Use genuine reactions. Authenticity builds long-term audience loyalty.',
    source: 'ThumbnailTest',
  },
  {
    icon: '🌀',
    name: 'No Focal Point',
    bad: 'Everything competing for attention — the eye has nowhere to land.',
    fix: 'One dominant element. Clear visual hierarchy: Face → Text → Background.',
    source: 'vidIQ',
  },
  {
    icon: '📦',
    name: 'Generic Imagery',
    bad: 'Stock photos with no personality — looks like every other video.',
    fix: 'Use specific, original imagery. Show YOUR face, YOUR setup, YOUR story.',
    source: 'ThumbnailTest',
  },
  {
    icon: '🎨',
    name: 'Ignoring Brand Consistency',
    bad: 'Every thumbnail looks completely different — no recognizable channel identity.',
    fix: 'Establish recurring colors, fonts, layout patterns. Be instantly recognizable.',
    source: 'vidIQ, Ed Lawrence',
  },
  {
    icon: '🚫',
    name: 'Never Testing',
    bad: 'Publishing once and forgetting — never knowing if a better thumbnail would perform better.',
    fix: 'A/B test thumbnails. Update underperforming ones. Iterate based on data.',
    source: 'vidIQ',
  },
]

const MistakesTab = () => {
  return (
    <div>
      {mistakes.map((m, i) => (
        <div key={i} style={{
          background: '#1B1B1F', border: '1px solid #2A2A30', borderRadius: 2,
          padding: 24, marginBottom: 12, display: 'grid', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 24 }}>{m.icon}</span>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#EAEAF0', margin: 0 }}>
                {i + 1}. {m.name}
              </h3>
              <span style={{
                display: 'inline-block', background: 'rgba(234,179,8,0.12)', color: '#eab308',
                fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, marginTop: 4,
              }}>
                {m.source}
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{
              background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 2, padding: 14,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                ❌ The Mistake
              </div>
              <p style={{ color: '#EAEAF0', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{m.bad}</p>
            </div>
            <div style={{
              background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)',
              borderRadius: 2, padding: 14,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#22c55e', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}>
                ✅ The Fix
              </div>
              <p style={{ color: '#EAEAF0', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{m.fix}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default MistakesTab
