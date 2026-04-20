import { useColorScheme } from '@/components/useColorScheme';

import { darkTokens, lightTokens, type AppTokens } from '@/src/theme/tokens';
import { appTypography, fontFamily } from '@/src/theme/typography';

export type { AppTokens } from '@/src/theme/tokens';
export { darkTokens, lightTokens } from '@/src/theme/tokens';
export { appTypography, fontFamily } from '@/src/theme/typography';

export function useAppTheme(): AppTokens {
  const scheme = useColorScheme() ?? 'light';
  return scheme === 'dark' ? darkTokens : lightTokens;
}
