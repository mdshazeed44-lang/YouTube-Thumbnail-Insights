/**
 * Shared theme constants for the YouTube Title Analyzer.
 * Import from here instead of hardcoding colors in components.
 */

export const colors = {
  // Backgrounds
  bgPrimary: '#0f0f1a',
  bgCard: '#1a1a2e',
  bgInput: '#0f0f1e',
  bgElevated: '#2a2a3e',
  bgHover: '#3a3a4e',

  // Borders
  border: '#2a2a3e',
  borderLight: '#3a3a4e',
  borderAccent: '#a855f740',

  // Text
  textPrimary: '#e5e7eb',
  textSecondary: '#9ca3af',
  textMuted: '#6b7280',
  textDim: '#4b5563',

  // Accent
  purple: '#a855f7',
  purpleDark: '#9333ea',
  pink: '#ec4899',

  // Multiplier tiers
  tierGold: '#f59e0b',
  tierGoldLight: '#fbbf24',
  tierPurple: '#a855f7',
  tierBlue: '#3b82f6',
  tierBlueDark: '#2563eb',

  // Status
  success: '#10b981',
  successBg: '#22c55e',
  error: '#ef4444',
  warning: '#f59e0b',
}

export const gradients = {
  accent: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
  accentDark: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
  card: 'linear-gradient(135deg, #2a2a3e 0%, #1a1a2e 100%)',
  gold: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
  purple: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
  blue: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
  teal: 'linear-gradient(135deg, #064e3b 0%, #0d9488 100%)',
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
}

export const borderRadius = {
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  pill: '20px',
  round: '50%',
}

export const shadows = {
  card: '0 2px 8px rgba(0,0,0,0.3)',
  accent: '0 4px 20px rgba(168, 85, 247, 0.4)',
  gold: '0 0 12px rgba(251, 191, 36, 0.5), 0 0 24px rgba(245, 158, 11, 0.3)',
}

/**
 * Get multiplier tier info
 */
export function getMultiplierTier(multiplier) {
  if (multiplier >= 10) return { tier: 'gold', label: 'Mega Outlier', gradient: gradients.gold, color: colors.tierGold }
  if (multiplier >= 5) return { tier: 'purple', label: 'Viral', gradient: gradients.purple, color: colors.tierPurple }
  return { tier: 'blue', label: 'Strong', gradient: gradients.blue, color: colors.tierBlue }
}
