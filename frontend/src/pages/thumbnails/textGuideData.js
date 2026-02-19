export const accent = '#eab308'

export const wordCountExamples = [
  { count: 0, example: '(Image tells the full story)', verdict: '✅ Works if image is self-explanatory', color: '#4ade80' },
  { count: 1, example: 'EXPOSED', verdict: '✅ Maximum impact, instant read', color: '#4ade80' },
  { count: 2, example: 'SECRET GENIUS', verdict: '✅ Strong — adds intrigue fast', color: '#4ade80' },
  { count: 3, example: 'I WAS WRONG', verdict: '✅ Sweet spot — context + speed', color: '#4ade80' },
  { count: '4-5', example: 'THIS CHANGES EVERYTHING NOW', verdict: '⚠️ Acceptable if very readable', color: accent },
  { count: 6, example: 'HE BUILT THIS IN ONE DAY', verdict: '⚠️ Maximum — must use large bold font', color: accent },
  { count: '7+', example: 'THE REASON WHY NOBODY IS TALKING ABOUT THIS', verdict: '🚫 Too many — viewers scroll past', color: '#ef4444' },
]

export const fonts = [
  { name: 'Roboto', type: 'Sans-serif', note: 'Clean, modern, versatile', tier: 'Starter' },
  { name: 'Helvetica', type: 'Sans-serif', note: 'Classic, trusted, ultra-readable', tier: 'Starter' },
  { name: 'Montserrat', type: 'Sans-serif', note: 'Geometric, contemporary feel', tier: 'Starter' },
  { name: 'Poppins', type: 'Sans-serif', note: 'Friendly, rounded, approachable', tier: 'Starter' },
  { name: 'Gotham', type: 'Sans-serif', note: 'Bold, authoritative, professional', tier: 'Starter' },
  { name: 'Open Sans', type: 'Sans-serif', note: 'Neutral, high legibility', tier: 'Starter' },
  { name: 'Anton', type: 'Condensed', note: 'Tall, narrow — fits more text', tier: 'Squeezy' },
  { name: 'Impact', type: 'Condensed', note: 'Bold condensed — classic YouTube look', tier: 'Squeezy' },
]

export const readabilityHierarchy = [
  { rank: 1, factor: 'Size', rule: 'Bigger = more readable. Fill the space.', icon: '🔍' },
  { rank: 2, factor: 'Weight', rule: 'Bold = more readable. Never use light/thin weights.', icon: '💪' },
  { rank: 3, factor: 'Contrast', rule: 'High contrast against background. Light on dark or dark on light.', icon: '🎯' },
  { rank: 4, factor: 'Effects', rule: 'Stroke, shadow, or background box to separate from image.', icon: '✨' },
  { rank: 5, factor: 'Spacing', rule: "Don't cram letters. Give text room to breathe.", icon: '📏' },
]

export const textStrategies = [
  { name: 'White text + black stroke', reliability: 'S-Tier', desc: 'Works on ANY background. The universal safe choice.', colors: ['#FFFFFF', '#000000'] },
  { name: 'White text + outer glow', reliability: 'A-Tier', desc: 'Fuzzy drop shadow all around. Softer look, still readable.', colors: ['#FFFFFF', '#333333'] },
  { name: 'Black text + yellow box', reliability: 'S-Tier', desc: 'Currently performing very well. High contrast + attention-grabbing.', colors: ['#000000', '#FFD700'] },
  { name: 'White text + black box', reliability: 'A-Tier', desc: 'Classic, clean, reliable. Never fails.', colors: ['#FFFFFF', '#000000'] },
  { name: 'Black text + white box', reliability: 'A-Tier', desc: 'Clean and professional. Good for authority content.', colors: ['#000000', '#FFFFFF'] },
]

export const dangerZones = [
  { zone: 'Bottom-right corner', why: 'Video duration badge covers it', icon: '⏱️' },
  { zone: 'Bottom-left corner', why: 'Watch later / playlist icons can overlap', icon: '📋' },
  { zone: 'Very top edge', why: 'Can be clipped on some surfaces', icon: '✂️' },
]

export const brandExamples = [
  { channel: 'Colin & Samir', style: 'Yellow text box + guest format', color: '#FFD700' },
  { channel: 'Corridor Crew', style: 'Big yellow text at top', color: '#FFD700' },
  { channel: 'Dark Net Diaries', style: 'Specific noir aesthetic', color: '#8B8B96' },
  { channel: 'Nathan Barry Show', style: 'Consistent guest-quote layout', color: '#EAEAF0' },
]

export const styles = {
  card: {
    background: '#1B1B1F',
    border: '1px solid #2A2A30',
    borderRadius: 2,
    padding: '24px',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 700,
    color: '#EAEAF0',
    margin: '0 0 16px 0',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  quoteBox: {
    background: 'rgba(234,179,8,0.06)',
    borderLeft: `3px solid ${accent}`,
    padding: '12px 16px',
    margin: '12px 0',
    borderRadius: 2,
    color: '#EAEAF0',
    fontSize: 14,
    lineHeight: 1.6,
    fontStyle: 'italic',
  },
  sourceTag: {
    color: '#5A5A64',
    fontSize: 12,
    fontStyle: 'italic',
  },
  pill: {
    display: 'inline-block',
    background: 'rgba(234,179,8,0.12)',
    color: accent,
    fontSize: 12,
    fontWeight: 600,
    padding: '4px 10px',
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 8,
  },
  tipBox: {
    background: 'rgba(181,138,246,0.06)',
    borderLeft: '3px solid #B58AF6',
    padding: '12px 16px',
    margin: '12px 0',
    borderRadius: 2,
    color: '#EAEAF0',
    fontSize: 14,
    lineHeight: 1.6,
  },
}
