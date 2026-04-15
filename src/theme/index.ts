import { useColorScheme } from '@/components/useColorScheme';

import { darkTokens, lightTokens, type AppTokens } from '@/src/theme/tokens';

export type { AppTokens } from '@/src/theme/tokens';
export { darkTokens, lightTokens } from '@/src/theme/tokens';

export function useAppTheme(): AppTokens {
  const scheme = useColorScheme() ?? 'light';
  return scheme === 'dark' ? darkTokens : lightTokens;
}
