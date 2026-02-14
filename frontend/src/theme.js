/**
 * Shared theme constants for the YouTube Title Analyzer.
 * YouTube Dark Mode Theme
 */

export const colors = {
  // Backgrounds
  bgPrimary: '#0f0f0f',
  bgCard: '#181818',
  bgInput: '#121212',
  bgElevated: '#212121',
  bgHover: '#272727',

  // Borders
  border: '#303030',
  borderLight: '#303030',
  borderAccent: 'rgba(255, 0, 0, 0.3)',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#AAAAAA',
  textMuted: '#717171',
  textDim: '#717171',

  // Accent
  red: '#FF0000',
  redDark: '#cc0000',
  blue: '#3ea6ff',
  // Legacy aliases
  purple: '#FF0000',
  purpleDark: '#cc0000',
  pink: '#f472b6',

  // Multiplier tiers
  tierGold: '#f59e0b',
  tierGoldLight: '#fbbf24',
  tierPurple: '#FF0000',
  tierBlue: '#3ea6ff',
  tierBlueDark: '#065fd4',

  // Status
  success: '#4ade80',
  successBg: 'rgba(74, 222, 128, 0.15)',
  error: '#f87171',
  warning: '#f59e0b',
}

export const gradients = {
  accent: 'linear-gradient(135deg, #FF0000 0%, #cc0000 100%)',
  accentDark: 'linear-gradient(135deg, #cc0000 0%, #990000 100%)',
  card: 'linear-gradient(135deg, #181818 0%, #212121 100%)',
  gold: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
  purple: 'linear-gradient(135deg, #FF0000 0%, #cc0000 100%)',
  blue: 'linear-gradient(135deg, #3ea6ff 0%, #065fd4 100%)',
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
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  pill: '9999px',
  round: '50%',
}

export const shadows = {
  card: 'none',
  accent: '0 4px 16px rgba(0, 0, 0, 0.3)',
  gold: '0 0 12px rgba(251, 191, 36, 0.2), 0 0 24px rgba(245, 158, 11, 0.1)',
}

/**
 * Get multiplier tier info
 */
export function getMultiplierTier(multiplier) {
  if (multiplier >= 10) return { tier: 'gold', label: 'Mega Outlier', gradient: gradients.gold, color: colors.tierGold }
  if (multiplier >= 5) return { tier: 'red', label: 'Viral', gradient: gradients.accent, color: colors.red }
  return { tier: 'blue', label: 'Strong', gradient: gradients.blue, color: colors.tierBlue }
}
