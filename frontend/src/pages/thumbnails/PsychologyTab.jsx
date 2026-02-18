import React from 'react'

const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

const pill = {
  display: 'inline-block',
  background: 'rgba(234,179,8,0.12)',
  color: '#eab308',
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

const sections = [
  {
    icon: '⏱️',
    title: 'The 3-Second Rule',
    pills: ['Derral Eves', 'ThumbnailTest'],
    items: [
      { text: 'Viewers decide whether to click in 3 seconds', src: 'Derral Eves + ThumbnailTest' },
      { text: 'Must accomplish 3 things: grab attention, raise curiosity, communicate clearly', src: null },
      { text: 'If it doesn\'t work in 3 seconds at thumbnail size, it doesn\'t work', src: null },
    ],
  },
  {
    icon: '🎨',
    title: 'Color Theory',
    pills: ['ThumbnailTest', 'vidIQ'],
    items: [
      { text: 'Red, Orange, Yellow = most attention-grabbing colors', src: null },
      { text: 'High contrast color pairs are essential for readability', src: null },
      { text: 'Stand out from YouTube\'s red/black/white palette', src: 'ThumbnailTest' },
      { text: 'Dark background → light text, Light background → dark text', src: null },
    ],
  },
  {
    icon: '😮',
    title: 'Human Faces',
    pills: ['Paddy Galloway', 'ThumbnailTest', 'MrBeast'],
    items: [
      { text: 'Humans are hardwired to look at faces first — strongest visual anchor', src: null },
      { text: 'Mirror neurons triggered by emotional expressions — viewers feel what they see', src: null },
      { text: 'Surprise/Shock retains 70-90% of viewers', src: 'Paddy Galloway' },
      { text: 'Best emotions: Surprise, Excitement, Curiosity, Happiness', src: null },
      { text: '⚠️ Fake emotions damage trust — viewers can tell', src: 'ThumbnailTest' },
      { text: 'MrBeast uses faces even in massive production videos — they always work', src: 'MrBeast' },
    ],
  },
  {
    icon: '✏️',
    title: 'Text Rules',
    pills: ['vidIQ', 'ThumbnailTest'],
    items: [
      { text: '3-7 words maximum — any more and it becomes unreadable', src: null },
      { text: 'Bold, large fonts that are readable on mobile', src: null },
      { text: 'High contrast text against background', src: null },
      { text: 'Complement the title — don\'t repeat it word-for-word', src: 'vidIQ' },
      { text: '50%+ of traffic is mobile — always test at small size', src: 'vidIQ' },
    ],
  },
  {
    icon: '🖼️',
    title: 'Composition',
    pills: ['vidIQ', 'Film Booth', 'Ed Lawrence'],
    items: [
      { text: 'One focal point — don\'t overwhelm the viewer', src: 'vidIQ' },
      { text: 'Rule of thirds for balanced, natural composition', src: null },
      { text: 'Visual hierarchy: Face → Text → Background', src: null },
      { text: 'Brand consistency: recurring colors, text placement, logo', src: 'Ed Lawrence' },
      { text: 'Example: Film Booth\'s yellow/black branding — instantly recognizable', src: 'Film Booth' },
    ],
  },
]

const PsychologyTab = () => {
  return (
    <div>
      {sections.map((section, i) => (
        <div key={i} style={card}>
          <h3 style={sectionTitle}>
            <span style={{ fontSize: 22 }}>{section.icon}</span>
            {section.title}
          </h3>
          <div style={{ marginBottom: 16 }}>
            {section.pills.map((p, j) => (
              <span key={j} style={pill}>{p}</span>
            ))}
          </div>
          <div>
            {section.items.map((item, k) => (
              <p key={k} style={bulletItem}>
                <span style={{ position: 'absolute', left: 0, color: '#eab308' }}>•</span>
                {item.text}
                {item.src && <span style={source}> — {item.src}</span>}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default PsychologyTab
