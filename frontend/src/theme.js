/**
 * Shared theme constants for the YouTube Title Analyzer.
 * Dark Editorial Theme
 */

export const colors = {
  // Backgrounds
  bgPrimary: '#141416',
  bgCard: '#1B1B1F',
  bgInput: '#1B1B1F',
  bgElevated: '#1B1B1F',
  bgHover: '#222228',

  // Borders
  border: '#2A2A30',
  borderLight: '#2A2A30',
  borderAccent: 'rgba(181, 138, 246, 0.3)',

  // Text
  textPrimary: '#EAEAF0',
  textSecondary: '#8A8A94',
  textMuted: '#5A5A64',
  textDim: '#5A5A64',

  // Accent
  purple: '#B58AF6',
  purpleDark: '#7D5ECF',
  pink: '#f472b6',

  // Multiplier tiers
  tierGold: '#f59e0b',
  tierGoldLight: '#fbbf24',
  tierPurple: '#B58AF6',
  tierBlue: '#60a5fa',
  tierBlueDark: '#3b82f6',

  // Status
  success: '#4ade80',
  successBg: 'rgba(74, 222, 128, 0.15)',
  error: '#f87171',
  warning: '#f59e0b',
}

export const gradients = {
  accent: 'linear-gradient(135deg, #B58AF6 0%, #7D5ECF 100%)',
  accentDark: 'linear-gradient(135deg, #7D5ECF 0%, #5B3FA0 100%)',
  card: 'linear-gradient(135deg, #1B1B1F 0%, #222228 100%)',
  gold: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
  purple: 'linear-gradient(135deg, #B58AF6 0%, #7D5ECF 100%)',
  blue: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
  teal: 'linear-gradient(135deg, #2dd4bf 0%, #14b8a6 100%)',
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
}

export const borderRadius = {
  sm: '2px',
  md: '2px',
  lg: '2px',
  xl: '2px',
  pill: '2px',
  round: '50%',
}

export const shadows = {
  card: 'none',
  accent: '0 0 60px 0 rgba(181, 138, 246, 0.18)',
  gold: '0 0 12px rgba(251, 191, 36, 0.2), 0 0 24px rgba(245, 158, 11, 0.1)',
}

/**
 * Get multiplier tier info
 */
export function getMultiplierTier(multiplier) {
  if (multiplier >= 10) return { tier: 'gold', label: 'Mega Outlier', gradient: gradients.gold, color: colors.tierGold }
  if (multiplier >= 5) return { tier: 'purple', label: 'Viral', gradient: gradients.purple, color: colors.tierPurple }
  return { tier: 'blue', label: 'Strong', gradient: gradients.blue, color: colors.tierBlue }
}
