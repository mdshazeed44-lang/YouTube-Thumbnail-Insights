/* Process Guide — shared constants, styles & data */

export const accent = '#B58AF6'

export const card = {
  background: '#1B1B1F',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '24px',
  marginBottom: 20,
}

export const sectionTitle = {
  fontSize: 20,
  fontWeight: 700,
  color: '#EAEAF0',
  margin: '0 0 16px 0',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

export const quoteBox = {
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

export const sourceTag = {
  color: '#5A5A64',
  fontSize: 12,
  fontStyle: 'italic',
}

export const stepCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '16px 20px',
  marginBottom: 12,
  display: 'flex',
  gap: 16,
  alignItems: 'flex-start',
}

export const stepNumber = {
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

export const stepTitle = {
  fontSize: 15,
  fontWeight: 700,
  color: '#EAEAF0',
  marginBottom: 4,
}

export const stepDesc = {
  fontSize: 13,
  color: '#9898A0',
  lineHeight: 1.6,
}

export const barContainer = {
  display: 'flex',
  height: 40,
  borderRadius: 2,
  overflow: 'hidden',
  marginBottom: 8,
}

export const tipBox = {
  background: 'rgba(181,138,246,0.08)',
  border: '1px solid rgba(181,138,246,0.2)',
  borderRadius: 2,
  padding: '14px 18px',
  marginTop: 12,
  marginBottom: 8,
}

export const tipText = {
  fontSize: 13,
  color: '#EAEAF0',
  lineHeight: 1.6,
}

export const filterLabel = {
  fontSize: 13,
  color: '#EAEAF0',
  lineHeight: 1.5,
  marginBottom: 4,
}

export const checkItem = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 0',
  fontSize: 13,
  color: '#9898A0',
}

export const softwareCard = {
  background: '#141416',
  border: '1px solid #2A2A30',
  borderRadius: 2,
  padding: '14px 18px',
  marginBottom: 10,
}

export const badge = {
  display: 'inline-block',
  fontSize: 11,
  fontWeight: 600,
  padding: '2px 8px',
  borderRadius: 999,
  marginLeft: 8,
}

/* ── Data ── */

export const mrBeastSteps = [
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

export const ideaSources = [
  { emoji: '🔄', name: 'Internal', desc: 'What\'s worked on your channel before' },
  { emoji: '👀', name: 'External', desc: 'What\'s working for competitors/other channels' },
  { emoji: '💡', name: 'Innovation', desc: 'New concepts you create' },
]

export const filterQuestions = [
  'Does it have CCN fit? (Core + Casual + New audiences)',
  'Is it feasible to make?',
  'Can I create a good title + thumbnail for it?',
  'Am I excited to make it?',
]

export const software = [
  { name: 'Canva', tier: 'free', desc: 'Easiest for beginners. Has paid tier for AI features.', best: 'Getting started fast' },
  { name: 'GIMP', tier: 'free', desc: 'Open-source Photoshop alternative. Steep learning curve.', best: 'Budget-conscious power users' },
  { name: 'Photopea', tier: 'free', desc: 'Free Photoshop in browser (has ads). Surprisingly capable.', best: 'Quick edits without installing anything' },
  { name: 'Photoshop', tier: 'paid', desc: 'Industry standard. What MrBeast\'s team uses.', best: 'Professional thumbnail production' },
  { name: 'Affinity', tier: 'paid', desc: 'One-time purchase (not subscription). Full pro features.', best: 'Pro tool without recurring cost' },
]

export const abTestItems = [
  'Different emotional expressions (not just minor tweaks)',
  'With face vs without face',
  'Different color schemes',
  'Different compositions (left vs right, close vs wide)',
  'Text vs no text',
  'Different background environments',
]
