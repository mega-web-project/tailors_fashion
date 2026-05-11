export const colors = {
  primary: '#D4A373',
  background: '#0F0F0F',
  card: '#161616',
  surface: '#1E1E1E',
  white: '#FFFFFF',
  cream: '#FAF7F2',
  gray: '#9CA3AF',
  textPrimary: '#FFFFFF',
  textSecondary: '#B3B3B3',
  accent: '#D4A373',
  accentSoft: '#E6BE8A',
  border: 'rgba(255,255,255,0.10)',
  success: '#53D18D',
  danger: '#F26B6B',
};

export const luxuryTheme = {
  colors: {
    ...colors,
    backgroundSoft: '#151515',
    surfaceElevated: '#1C1C1C',
    surfaceGlass: 'rgba(255,255,255,0.06)',
    mutedText: '#B3B3B3',
    accentDark: '#9A744C',
    info: '#77A8FF',
  },
  gradients: {
    hero: ['#0F0F0F', '#1C1C1C'],
    gold: ['#D4A373', '#E6BE8A'],
    blush: ['#F7D7D7', '#D39B94', '#8A5B55'],
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 12,
    md: 18,
    lg: 24,
    xl: 30,
  },
};
