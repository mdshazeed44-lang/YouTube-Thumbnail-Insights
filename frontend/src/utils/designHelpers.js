export function getMultiplierColor(multiplier) {
  if (multiplier >= 25) return '#ef4444';
  if (multiplier >= 10) return '#f97316';
  if (multiplier >= 5) return '#eab308';
  return '#22c55e';
}

export function getMultiplierTier(multiplier) {
  if (multiplier >= 25) return 'MEGA-VIRAL';
  if (multiplier >= 10) return 'VIRAL';
  if (multiplier >= 5) return 'STRONG';
  return 'OUTLIER';
}

export function getMultiplierBadgeBg(multiplier) {
  if (multiplier >= 25) return 'rgba(239, 68, 68, 0.85)';
  if (multiplier >= 10) return 'rgba(249, 115, 22, 0.85)';
  if (multiplier >= 5) return 'rgba(234, 179, 8, 0.85)';
  return 'rgba(34, 197, 94, 0.85)';
}

const NICHE_COLORS = {
  'Fitness': '#22c55e',
  'Business & Finance': '#3b82f6',
  'Tech & AI': '#06b6d4',
  'AI & Programming': '#06b6d4',
  'Gaming': '#a855f7',
  'Marketing & Creator Economy': '#f97316',
  'Self-Improvement': '#eab308',
  'Finance & Investing': '#6366f1',
  'Health & Wellness': '#14b8a6',
  'Education': '#ec4899',
  'Lifestyle': '#8b5cf6',
  'Crypto': '#f59e0b',
  'Travel': '#14b8a6',
  'Cars': '#f97316',
};

export function getNicheColor(niche) {
  return NICHE_COLORS[niche] || '#94a3b8';
}

export function getNicheStyle(niche) {
  const color = getNicheColor(niche);
  return {
    color: color,
    border: `1px solid ${color}33`,
    background: 'transparent',
    fontSize: '11px',
    padding: '1px 8px',
    borderRadius: '999px',
    display: 'inline-block',
    whiteSpace: 'nowrap',
  };
}
