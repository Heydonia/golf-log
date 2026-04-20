import type { TextStyle } from 'react-native';

export const fontFamily = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  bodyExtraBold: 'Inter_800ExtraBold',
  headingSemiBold: 'Montserrat_600SemiBold',
  headingBold: 'Montserrat_700Bold',
  headingExtraBold: 'Montserrat_800ExtraBold',
} as const;

export const appTypography: Record<
  | 'titleLg'
  | 'titleMd'
  | 'sectionTitle'
  | 'body'
  | 'bodyStrong'
  | 'meta'
  | 'score'
  | 'kpiValue'
  | 'buttonLabel'
  | 'tabLabel',
  TextStyle
> = {
  titleLg: { fontFamily: fontFamily.headingExtraBold, fontSize: 26 },
  titleMd: { fontFamily: fontFamily.headingBold, fontSize: 20 },
  sectionTitle: { fontFamily: fontFamily.headingBold, fontSize: 17, letterSpacing: 0.2 },
  body: { fontFamily: fontFamily.body, fontSize: 15 },
  bodyStrong: { fontFamily: fontFamily.bodySemiBold, fontSize: 16 },
  meta: { fontFamily: fontFamily.bodyMedium, fontSize: 13 },
  score: { fontFamily: fontFamily.bodyExtraBold, fontSize: 18 },
  kpiValue: { fontFamily: fontFamily.bodyExtraBold, fontSize: 22 },
  buttonLabel: { fontFamily: fontFamily.headingSemiBold, fontSize: 16 },
  tabLabel: { fontFamily: fontFamily.headingSemiBold, fontSize: 12 },
};
