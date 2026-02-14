export function getMultiplierColor(multiplier) {
  if (multiplier >= 25) return '#f87171';
  if (multiplier >= 10) return '#fb923c';
  if (multiplier >= 5) return '#f59e0b';
  return '#4ade80';
}

export function getMultiplierTier(multiplier) {
  if (multiplier >= 25) return 'MEGA-VIRAL';
  if (multiplier >= 10) return 'VIRAL';
  if (multiplier >= 5) return 'STRONG';
  return 'OUTLIER';
}

export function getMultiplierBadgeBg(multiplier) {
  if (multiplier >= 25) return 'rgba(248, 113, 113, 0.85)';
  if (multiplier >= 10) return 'rgba(251, 146, 60, 0.85)';
  if (multiplier >= 5) return 'rgba(245, 158, 11, 0.85)';
  return 'rgba(74, 222, 128, 0.85)';
}

const NICHE_COLORS = {
  'Fitness': '#4ade80',
  'Business & Finance': '#60a5fa',
  'Tech & AI': '#22d3ee',
  'AI & Programming': '#22d3ee',
  'Gaming': '#B58AF6',
  'Marketing & Creator Economy': '#fb923c',
  'Self-Improvement': '#facc15',
  'Finance & Investing': '#818cf8',
  'Health & Wellness': '#2dd4bf',
  'Education': '#f472b6',
  'Lifestyle': '#a78bfa',
  'Crypto': '#f59e0b',
  'Travel': '#2dd4bf',
  'Cars': '#fb923c',
};

export function getNicheColor(niche) {
  return NICHE_COLORS[niche] || '#5A5A64';
}

export function getNicheStyle(niche) {
  const color = getNicheColor(niche);
  return {
    color: color,
    border: `1px solid ${color}33`,
    background: 'transparent',
    fontSize: '11px',
    padding: '1px 8px',
    borderRadius: '2px',
    display: 'inline-block',
    whiteSpace: 'nowrap',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  };
}
