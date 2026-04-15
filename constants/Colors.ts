import { darkTokens, lightTokens } from '@/src/theme/tokens';

/** @deprecated Prefer useAppTheme() for new code; kept for Expo tab bar + legacy useThemeColor keys. */
export default {
  light: {
    text: lightTokens.text,
    background: lightTokens.canvas,
    tint: lightTokens.primary,
    tabIconDefault: lightTokens.tabIconDefault,
    tabIconSelected: lightTokens.primary,
  },
  dark: {
    text: darkTokens.text,
    background: darkTokens.canvas,
    tint: darkTokens.primary,
    tabIconDefault: darkTokens.tabIconDefault,
    tabIconSelected: darkTokens.primary,
  },
};
