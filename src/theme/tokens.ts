/**
 * Masters-inspired palette: deep green, cream canvas, restrained gold accent.
 * Single source of truth for UI colors and layout constants.
 */
export type AppTokens = {
  canvas: string;
  canvasElevated: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primaryMuted: string;
  accent: string;
  danger: string;
  dangerText: string;
  tabIconDefault: string;
  tabBarBg: string;
  /** Subtle shadow for cards (iOS); use with elevation on Android separately if needed */
  shadowColor: string;
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  space1: number;
  space2: number;
  space3: number;
  space4: number;
  space5: number;
  space6: number;
};

export const lightTokens: AppTokens = {
  canvas: '#F4F1EA',
  canvasElevated: '#FAF8F3',
  surface: '#FAF8F3',
  surfaceMuted: '#EDE9DF',
  border: '#C5CEC0',
  borderStrong: '#9AAA96',
  divider: '#D8D9D0',
  text: '#1A1F1C',
  textSecondary: '#2C3E30',
  textMuted: '#5C665E',
  textInverse: '#FAF8F3',
  primary: '#1B4332',
  primaryMuted: '#E4EBE6',
  accent: '#8A7340',
  danger: '#9B2335',
  dangerText: '#FFFFFF',
  tabIconDefault: '#8A9389',
  tabBarBg: '#EDE9DF',
  shadowColor: 'rgba(27, 67, 50, 0.12)',
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  space1: 4,
  space2: 8,
  space3: 12,
  space4: 16,
  space5: 20,
  space6: 24,
};

export const darkTokens: AppTokens = {
  canvas: '#0F1612',
  canvasElevated: '#141C18',
  surface: '#1A2420',
  surfaceMuted: '#222E28',
  border: '#2F3D35',
  borderStrong: '#4A5C52',
  divider: '#2A3530',
  text: '#F0EBE3',
  textSecondary: '#C9D4C8',
  textMuted: '#8A9389',
  textInverse: '#1A1F1C',
  primary: '#7CB89A',
  primaryMuted: '#24332C',
  accent: '#C4A35A',
  danger: '#E85D75',
  dangerText: '#0F1612',
  tabIconDefault: '#6B756D',
  tabBarBg: '#141C18',
  shadowColor: 'rgba(0, 0, 0, 0.35)',
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  space1: 4,
  space2: 8,
  space3: 12,
  space4: 16,
  space5: 20,
  space6: 24,
};
